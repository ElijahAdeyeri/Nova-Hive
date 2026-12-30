import os
import sys
import types
import unittest
import uuid
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from unittest.mock import patch

import server


class FakeDriverError(Exception):
    pass


class FakeIntegrityError(FakeDriverError):
    pass


class FakeCursor:
    def __init__(self, rows=(), column_names=()):
        self._rows = list(rows)
        self._column_names = column_names
        self.description = [(name,) for name in column_names]
        self.rowcount = len(self._rows)

    def fetchone(self):
        return self._rows.pop(0) if self._rows else None

    def fetchall(self):
        rows = self._rows
        self._rows = []
        return rows


class FakePostgresConnection:
    def __init__(self):
        self.statements = []

    def execute(self, statement, parameters=()):
        self.statements.append((statement, parameters))
        if statement.startswith("SELECT"):
            return FakeCursor([(7, "Ada")], ("id", "name"))
        return FakeCursor()

    def commit(self):
        pass

    def rollback(self):
        pass

    def close(self):
        pass


class DatabaseBackendTests(unittest.TestCase):
    def test_production_database_configuration_cannot_fall_back_to_sqlite(self):
        with patch.object(server, "APP_ENV", "production"), patch.dict(
            os.environ, {"DATABASE_URL": ""}
        ):
            with self.assertRaisesRegex(server.DatabaseError, "SQLite is local-only"):
                server.connect_database()

    def test_postgres_queries_use_native_placeholders_and_hybrid_rows(self):
        raw_connection = FakePostgresConnection()
        connection = server.DatabaseConnection(
            raw_connection, "postgres", FakeDriverError, FakeIntegrityError
        )

        with connection:
            row = connection.execute(
                "SELECT id, name FROM users WHERE id = ?", (7,)
            ).fetchone()

        self.assertEqual(raw_connection.statements[0], (
            "SELECT id, name FROM users WHERE id = %s", (7,)
        ))
        self.assertEqual(row["name"], "Ada")
        self.assertEqual(row[0], 7)
        self.assertEqual(tuple(row), (7, "Ada"))
        self.assertEqual(dict(row), {"id": 7, "name": "Ada"})

    def test_postgres_begin_immediate_serializes_user_check_then_write(self):
        raw_connection = FakePostgresConnection()
        connection = server.DatabaseConnection(
            raw_connection, "postgres", FakeDriverError, FakeIntegrityError
        )

        connection.execute("BEGIN IMMEDIATE")

        self.assertEqual(
            raw_connection.statements,
            [("LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE", ())],
        )

    def test_postgres_connections_are_reused_and_returned_to_the_pool(self):
        created_pools = []

        class FakeConnectionPool:
            @staticmethod
            def check_connection(connection):
                if connection is None:
                    raise AssertionError("A connection is required.")

            def __init__(self, **kwargs):
                self.kwargs = kwargs
                self.connection = FakePostgresConnection()
                self.get_count = 0
                self.put_count = 0
                created_pools.append(self)

            def wait(self, timeout):
                self.wait_timeout = timeout

            def getconn(self, timeout):
                self.get_count += 1
                self.get_timeout = timeout
                return self.connection

            def putconn(self, connection):
                self.put_count += 1
                self.returned_connection = connection

            def close(self):
                pass

        pool_module = types.ModuleType("psycopg_pool")
        pool_module.ConnectionPool = FakeConnectionPool
        pool_module.PoolTimeout = type("PoolTimeout", (Exception,), {})
        psycopg_module = types.ModuleType("psycopg")
        psycopg_module.Error = FakeDriverError
        psycopg_module.IntegrityError = FakeIntegrityError

        with patch.dict(
            sys.modules,
            {"psycopg": psycopg_module, "psycopg_pool": pool_module},
        ), patch.dict(os.environ, {"DATABASE_URL": "postgresql://test.invalid/db"}), patch.object(
            server, "_postgres_pools", {}
        ):
            connection = server.connect_database()
            with connection:
                connection.execute("SELECT 1")
            connection.close()
            second_connection = server.connect_database()
            with second_connection:
                second_connection.execute("SELECT 1")
            second_connection.close()
            same_pool = server.get_postgres_pool("postgresql://test.invalid/db")

        self.assertEqual(len(created_pools), 1)
        self.assertIs(same_pool, created_pools[0])
        self.assertEqual(created_pools[0].get_count, 2)
        self.assertEqual(created_pools[0].put_count, 2)

    def test_postgres_schema_translates_sqlite_types_and_identity_columns(self):
        schema = server.postgres_schema(
            "id INTEGER PRIMARY KEY, user_id INTEGER REFERENCES users(id), "
            "secret BLOB"
        )

        self.assertIn("id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY", schema)
        self.assertIn("user_id BIGINT REFERENCES users(id)", schema)
        self.assertIn("secret BYTEA", schema)


@unittest.skipUnless(
    os.environ.get("NOVA_HIVE_TEST_DATABASE_URL"),
    "Set NOVA_HIVE_TEST_DATABASE_URL to run the isolated PostgreSQL persistence test.",
)
class PostgreSQLPersistenceTests(unittest.TestCase):
    def test_users_and_sessions_persist_across_connections(self):
        import psycopg

        base_url = os.environ["NOVA_HIVE_TEST_DATABASE_URL"]
        schema_name = "nova_hive_test_" + uuid.uuid4().hex
        with psycopg.connect(base_url, autocommit=True) as admin:
            admin.execute(f'CREATE SCHEMA "{schema_name}"')

        parsed_url = urlsplit(base_url)
        query = parse_qsl(parsed_url.query, keep_blank_values=True)
        query.append(("options", f"-csearch_path={schema_name}"))
        scoped_url = urlunsplit(
            (
                parsed_url.scheme,
                parsed_url.netloc,
                parsed_url.path,
                urlencode(query),
                parsed_url.fragment,
            )
        )
        try:
            with patch.dict(os.environ, {"DATABASE_URL": scoped_url}):
                server.initialize_database()
                with server.database_connection() as connection:
                    user_id = connection.execute(
                        """
                        INSERT INTO users
                            (name, email, password_hash, password_salt, created_at)
                        VALUES (?, ?, ?, ?, ?)
                        RETURNING id
                        """,
                        ("Persistent Shopper", "persist@example.test", b"hash", b"salt", 1),
                    ).fetchone()["id"]
                    connection.execute(
                        "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
                        (b"persistent-session", user_id, 9999999999),
                    )

                with server.database_connection() as first_connection:
                    with server.database_connection() as second_connection:
                        self.assertIsNot(
                            first_connection._connection,
                            second_connection._connection,
                        )
                        row = second_connection.execute(
                            """
                            SELECT users.email, sessions.token_hash
                            FROM users JOIN sessions ON sessions.user_id = users.id
                            WHERE users.id = ?
                            """,
                            (user_id,),
                        ).fetchone()

                self.assertEqual(row["email"], "persist@example.test")
                self.assertEqual(row["token_hash"], b"persistent-session")
        finally:
            with psycopg.connect(base_url, autocommit=True) as admin:
                admin.execute(f'DROP SCHEMA "{schema_name}" CASCADE')
