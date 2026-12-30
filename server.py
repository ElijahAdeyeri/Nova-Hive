import atexit
import base64
import hashlib
import hmac
import ipaddress
import json
import math
import os
import re
import secrets
import sqlite3
import smtplib
import ssl
import threading
import time
import urllib.parse
import urllib.request
from contextlib import contextmanager
from email.message import EmailMessage
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parent


def load_environment_file(path):
    if not path.is_file():
        return

    for line_number, raw_line in enumerate(path.read_text(encoding="utf-8-sig").splitlines(), 1):
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[len("export "):].lstrip()

        key, separator, value = line.partition("=")
        key = key.strip()
        if not separator or not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", key):
            raise ValueError(f"Invalid environment entry in {path.name} on line {line_number}.")

        value = value.strip()
        if value[:1] in ("'", '"'):
            if len(value) < 2 or value[-1] != value[0]:
                raise ValueError(f"Unclosed quoted value in {path.name} on line {line_number}.")
            value = value[1:-1]
        else:
            value = re.split(r"\s+#", value, maxsplit=1)[0].rstrip()

        if key not in os.environ:
            os.environ[key] = value


load_environment_file(ROOT / ".env")

DATABASE_PATH = Path(os.environ.get("NOVA_HIVE_DATABASE", ROOT / "data" / "nova_hive.sqlite3"))
APP_ENV = os.environ.get("APP_ENV", "development").strip().lower()
HOST = "0.0.0.0" if APP_ENV == "production" else os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "8000"))
SESSION_LIFETIME = 7 * 24 * 60 * 60
VERIFICATION_LIFETIME = 24 * 60 * 60
REGISTRATION_CODE_LIFETIME = 10 * 60
REGISTRATION_CODE_MAX_ATTEMPTS = 5
REGISTRATION_CODE_RESEND_DELAY = 30
REGISTRATION_CODE_MAX_RESENDS = 3
PASSWORD_RESET_LIFETIME = 60 * 60
SESSION_COOKIE = "nova_hive_session"
GOOGLE_OAUTH_STATE_COOKIE = "nova_hive_google_state"
GOOGLE_OAUTH_STATE_LIFETIME = 10 * 60
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
SMTP_HOST = os.environ.get("SMTP_HOST", "").strip()
SMTP_PORT = int(os.environ.get("SMTP_PORT", "587"))
SMTP_USERNAME = os.environ.get("SMTP_USERNAME", "").strip()
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "")
SMTP_FROM = os.environ.get("SMTP_FROM", SMTP_USERNAME).strip()
SMTP_USE_SSL = os.environ.get("SMTP_USE_SSL", "").lower() in ("1", "true", "yes")
PUBLIC_BASE_URL = os.environ.get(
    "PUBLIC_BASE_URL", "https://nova-hive-nfzm.vercel.app"
).rstrip("/")
TRUST_PROXY = os.environ.get("TRUST_PROXY", "").lower() in ("1", "true", "yes")
GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "").strip()
GOOGLE_CLIENT_SECRET = os.environ.get("GOOGLE_CLIENT_SECRET", "")
PAYSTACK_SECRET_KEY = os.environ.get("PAYSTACK_SECRET_KEY", "").strip()
SUPPORTED_LANGUAGES = frozenset(("en", "fr", "es", "pt"))
SUPPORTED_CURRENCIES = frozenset(("NGN", "USD", "GBP", "EUR"))
PAYMENT_CATALOG = {
    "travel-organizers": ("Shoe Travel Pouch Set", 12500),
    "milano-tote": ("Olive Weekend Duffle", 36000),
    "weekend-outfit": ("Blue Polka-Dot Dress", 42000),
    "gift-edit": ("Shoe Storage Bag Pair", 9500),
    "weekender-duffle": ("Grey Weekender Duffle", 40000),
    "occasion-bag": ("Everyday Black Backpack", 28000),
    "charcoal-backpack": ("Charcoal Commuter Backpack", 30000),
    "summer-trousers": ("Taupe Wide-Leg Trousers", 25000),
    "cream-trousers": ("Cream Tailored Trousers", 28000),
    "brown-trousers": ("Brown Straight-Leg Trousers", 23000),
    "mens-briefs": ("Men's Briefs 3-Pack", 14500),
    "burgundy-boxers": ("Burgundy Boxer Briefs", 15500),
    "minimal-sneakers": ("White Platform Sneakers", 38000),
    "crystal-sandals": ("Blue-Pattern Statement Sneakers", 58000),
    "contrast-sneakers": ("Black-and-White Court Sneakers", 52000),
}
COUNTRY_CODES = frozenset(
    """
    AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ
    CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO
    FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE
    JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO
    MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW
    PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM
    TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW
    """.split()
)
TIME_ZONE_PATTERN = re.compile(r"^[A-Za-z_+-]+(?:/[A-Za-z0-9_+.-]+)*$")
_exchange_rates_cache = None
_exchange_rates_fetched_at = 0
_postgres_pools = {}
_postgres_pools_lock = threading.Lock()


def smtp_configuration_error():
    if not SMTP_HOST or not SMTP_FROM:
        return (
            "Email delivery is not configured. Set SMTP_HOST and SMTP_FROM in the "
            "project .env file (or environment variables)."
        )
    if bool(SMTP_USERNAME) != bool(SMTP_PASSWORD):
        return (
            "SMTP authentication is incomplete. Set both SMTP_USERNAME and "
            "SMTP_PASSWORD in the project .env file, or leave both blank if your "
            "mail relay does not require authentication."
        )
    return None


def smtp_is_configured():
    return smtp_configuration_error() is None


def google_oauth_is_configured():
    return bool(GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET)


def google_callback_uri():
    return f"{PUBLIC_BASE_URL}/api/auth/google/callback"


def exchange_google_code(code, code_verifier):
    token_request = urllib.request.Request(
        "https://oauth2.googleapis.com/token",
        data=urllib.parse.urlencode(
            {
                "client_id": GOOGLE_CLIENT_ID,
                "client_secret": GOOGLE_CLIENT_SECRET,
                "code": code,
                "code_verifier": code_verifier,
                "grant_type": "authorization_code",
                "redirect_uri": google_callback_uri(),
            }
        ).encode("ascii"),
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    with urllib.request.urlopen(token_request, timeout=15) as response:
        token_data = json.loads(response.read())
    if not isinstance(token_data, dict):
        raise RuntimeError("Google returned an invalid token response.")
    access_token = token_data.get("access_token")
    if not isinstance(access_token, str) or not access_token:
        raise RuntimeError("Google did not return an access token.")

    userinfo_request = urllib.request.Request(
        "https://openidconnect.googleapis.com/v1/userinfo",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    with urllib.request.urlopen(userinfo_request, timeout=15) as response:
        identity = json.loads(response.read())
    if not isinstance(identity, dict):
        raise RuntimeError("Google returned an invalid account response.")
    return identity


def send_email(recipient, subject, body):
    configuration_error = smtp_configuration_error()
    if configuration_error:
        raise RuntimeError(configuration_error)

    message = EmailMessage()
    message["From"] = SMTP_FROM
    message["To"] = recipient
    message["Subject"] = subject
    message.set_content(body)
    timeout = 20
    if SMTP_USE_SSL:
        with smtplib.SMTP_SSL(
            SMTP_HOST,
            SMTP_PORT,
            timeout=timeout,
            context=ssl.create_default_context(),
        ) as smtp:
            if SMTP_USERNAME:
                smtp.login(SMTP_USERNAME, SMTP_PASSWORD)
            smtp.send_message(message)
    else:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=timeout) as smtp:
            smtp.ehlo()
            smtp.starttls(context=ssl.create_default_context())
            smtp.ehlo()
            if SMTP_USERNAME:
                smtp.login(SMTP_USERNAME, SMTP_PASSWORD)
            smtp.send_message(message)


class DatabaseError(Exception):
    pass


class DatabaseIntegrityError(DatabaseError):
    pass


class DatabaseRow:
    def __init__(self, column_names, values):
        self._column_names = tuple(column_names)
        self._values = tuple(values)
        self._column_indexes = {
            name: index for index, name in enumerate(self._column_names)
        }

    def __getitem__(self, key):
        if isinstance(key, str):
            key = self._column_indexes[key]
        return self._values[key]

    def __iter__(self):
        return iter(self._values)

    def __len__(self):
        return len(self._values)

    def keys(self):
        return self._column_names


class DatabaseCursor:
    def __init__(self, cursor):
        self._cursor = cursor
        description = cursor.description or ()
        self._column_names = tuple(
            column.name if hasattr(column, "name") else column[0]
            for column in description
        )

    def _row(self, values):
        return None if values is None else DatabaseRow(self._column_names, values)

    def fetchone(self):
        return self._row(self._cursor.fetchone())

    def fetchall(self):
        return [self._row(values) for values in self._cursor.fetchall()]

    def __iter__(self):
        return self

    def __next__(self):
        row = self.fetchone()
        if row is None:
            raise StopIteration
        return row

    @property
    def rowcount(self):
        return self._cursor.rowcount


class DatabaseConnection:
    def __init__(
        self, connection, backend, error_type, integrity_error_type, release=None
    ):
        self._connection = connection
        self.backend = backend
        self._error_type = error_type
        self._integrity_error_type = integrity_error_type
        self._release = release

    def _database_error(self, error):
        if isinstance(error, self._integrity_error_type):
            raise DatabaseIntegrityError(str(error)) from error
        if isinstance(error, self._error_type):
            raise DatabaseError(str(error)) from error
        raise error

    def execute(self, statement, parameters=()):
        try:
            if self.backend == "postgres":
                if statement.strip().upper() == "BEGIN IMMEDIATE":
                    # Preserve SQLite's serialized check-then-write transaction behavior.
                    cursor = self._connection.execute(
                        "LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE"
                    )
                else:
                    cursor = self._connection.execute(
                        statement.replace("?", "%s"), parameters
                    )
            else:
                cursor = self._connection.execute(statement, parameters)
        except self._error_type as error:
            self._database_error(error)
        return DatabaseCursor(cursor)

    def executescript(self, script):
        for statement in script.split(";"):
            if statement.strip():
                self.execute(statement)

    def __enter__(self):
        return self

    def __exit__(self, exception_type, exception, traceback):
        try:
            if exception_type is None and exception is None and traceback is None:
                self._connection.commit()
            else:
                self._connection.rollback()
        except self._error_type as error:
            self._database_error(error)
        return False

    def close(self):
        if self._release is not None:
            self._release(self._connection)
            return
        try:
            self._connection.close()
        except self._error_type as error:
            self._database_error(error)


def get_postgres_pool(database_url):
    try:
        from psycopg_pool import ConnectionPool, PoolTimeout
    except ImportError as error:
        raise DatabaseError(
            "PostgreSQL support requires the psycopg pool package."
        ) from error

    with _postgres_pools_lock:
        pool = _postgres_pools.get(database_url)
        if pool is None:
            try:
                pool = ConnectionPool(
                    conninfo=database_url,
                    min_size=1,
                    max_size=10,
                    timeout=30,
                    kwargs={"connect_timeout": 10},
                    check=ConnectionPool.check_connection,
                    open=True,
                )
                pool.wait(timeout=30)
            except PoolTimeout as error:
                raise DatabaseError(
                    "Timed out connecting to the PostgreSQL database."
                ) from error
            _postgres_pools[database_url] = pool
        return pool


def close_postgres_pools():
    with _postgres_pools_lock:
        pools = tuple(_postgres_pools.values())
        _postgres_pools.clear()
    for pool in pools:
        pool.close()


atexit.register(close_postgres_pools)


def connect_database():
    database_url = os.environ.get("DATABASE_URL", "").strip()
    if database_url:
        if not database_url.startswith(("postgresql://", "postgres://")):
            raise DatabaseError("DATABASE_URL must be a PostgreSQL connection URL.")
        try:
            import psycopg
            from psycopg_pool import PoolTimeout
        except ImportError as error:
            raise DatabaseError(
                "PostgreSQL support requires the psycopg and psycopg_pool packages."
            ) from error
        try:
            pool = get_postgres_pool(database_url)
            connection = pool.getconn(timeout=30)
        except PoolTimeout as error:
            raise DatabaseError(
                "Timed out waiting for a PostgreSQL database connection."
            ) from error
        except psycopg.Error as error:
            raise DatabaseError(str(error)) from error
        return DatabaseConnection(
            connection,
            "postgres",
            psycopg.Error,
            psycopg.IntegrityError,
            release=pool.putconn,
        )

    if APP_ENV == "production":
        raise DatabaseError(
            "DATABASE_URL must be configured in production; SQLite is local-only."
        )
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    try:
        connection = sqlite3.connect(DATABASE_PATH, timeout=10)
    except sqlite3.Error as error:
        raise DatabaseError(str(error)) from error
    connection.row_factory = sqlite3.Row
    try:
        connection.execute("PRAGMA foreign_keys = ON")
    except sqlite3.Error as error:
        connection.close()
        raise DatabaseError(str(error)) from error
    return DatabaseConnection(
        connection, "sqlite", sqlite3.Error, sqlite3.IntegrityError
    )


@contextmanager
def database_connection():
    connection = connect_database()
    try:
        with connection:
            yield connection
    finally:
        connection.close()


def postgres_schema(schema):
    return (
        schema.replace(
            "id INTEGER PRIMARY KEY,",
            "id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,",
            1,
        )
        .replace("user_id INTEGER", "user_id BIGINT")
        .replace("BLOB", "BYTEA")
    )


def current_exchange_rates():
    global _exchange_rates_cache, _exchange_rates_fetched_at

    now = time.time()
    if _exchange_rates_cache is not None and now - _exchange_rates_fetched_at < 6 * 60 * 60:
        return _exchange_rates_cache

    request = urllib.request.Request(
        "https://open.er-api.com/v6/latest/NGN",
        headers={"User-Agent": "NovaHive/1.0"},
    )
    try:
        with urllib.request.urlopen(request, timeout=5) as response:
            result = json.loads(response.read().decode("utf-8"))
        rates = result.get("rates")
        if result.get("result") != "success" or not isinstance(rates, dict):
            raise ValueError("The exchange-rate service returned an invalid response.")
        selected_rates = {
            currency: rates.get(currency)
            for currency in ("USD", "GBP", "EUR")
        }
        if any(
            not isinstance(rate, (int, float))
            or not math.isfinite(rate)
            or rate <= 0
            for rate in selected_rates.values()
        ):
            raise ValueError("The exchange-rate service omitted a supported currency.")
        _exchange_rates_cache = {
            "base": "NGN",
            "rates": selected_rates,
            "updated": result.get("time_last_update_utc", ""),
            "source": "open.er-api.com",
        }
        _exchange_rates_fetched_at = now
        return _exchange_rates_cache
    except (OSError, ValueError, urllib.error.URLError) as error:
        if _exchange_rates_cache is not None and now - _exchange_rates_fetched_at < 7 * 24 * 60 * 60:
            return _exchange_rates_cache
        raise RuntimeError("Live exchange rates are temporarily unavailable.") from error


def initialize_database():
    with database_connection() as connection:
        if connection.backend == "sqlite":
            connection.execute("BEGIN")
        schema = """
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version INTEGER PRIMARY KEY,
                applied_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                surname TEXT NOT NULL DEFAULT '',
                email TEXT NOT NULL UNIQUE,
                password_hash BLOB NOT NULL,
                password_salt BLOB NOT NULL,
                created_at INTEGER NOT NULL,
                email_verified INTEGER NOT NULL DEFAULT 1,
                phone TEXT NOT NULL DEFAULT '',
                address TEXT NOT NULL DEFAULT '',
                gender TEXT NOT NULL DEFAULT '',
                profile_image TEXT NOT NULL DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash BLOB PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                expires_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS sessions_expires_at ON sessions(expires_at);
            CREATE TABLE IF NOT EXISTS auth_tokens (
                token_hash BLOB PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                purpose TEXT NOT NULL,
                expires_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS auth_tokens_expires_at ON auth_tokens(expires_at);
            CREATE TABLE IF NOT EXISTS email_verification_codes (
                user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                challenge_hash BLOB NOT NULL,
                code_hash BLOB NOT NULL,
                expires_at INTEGER NOT NULL,
                attempts INTEGER NOT NULL DEFAULT 0,
                resend_count INTEGER NOT NULL DEFAULT 0,
                last_sent_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS auth_rate_limits (
                bucket BLOB PRIMARY KEY,
                attempts INTEGER NOT NULL,
                window_started_at INTEGER NOT NULL,
                blocked_until INTEGER NOT NULL DEFAULT 0
            );
            CREATE TABLE IF NOT EXISTS google_accounts (
                google_subject TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
                created_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS google_oauth_states (
                state_hash BLOB PRIMARY KEY,
                code_verifier TEXT NOT NULL,
                expires_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS profile_email_changes (
                user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                pending_email TEXT NOT NULL,
                challenge_hash BLOB NOT NULL,
                code_hash BLOB NOT NULL,
                expires_at INTEGER NOT NULL,
                attempts INTEGER NOT NULL DEFAULT 0
            );
            CREATE INDEX IF NOT EXISTS google_oauth_states_expires_at
                ON google_oauth_states(expires_at);
            CREATE TABLE IF NOT EXISTS orders (
                id TEXT PRIMARY KEY,
                reference TEXT NOT NULL UNIQUE,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'failed', 'cancelled')),
                payment_method TEXT NOT NULL CHECK (payment_method IN ('card', 'bank-transfer')),
                amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
                currency TEXT NOT NULL,
                address TEXT NOT NULL,
                items_json TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS orders_user_created_at
                ON orders(user_id, created_at DESC);
            """
        if connection.backend == "postgres":
            schema = postgres_schema(schema)
        connection.executescript(schema)

        migration = connection.execute(
            "SELECT version FROM schema_migrations WHERE version = ?", (1,)
        ).fetchone()
        if migration is None:
            if connection.backend == "sqlite":
                user_columns = {
                    row["name"] for row in connection.execute("PRAGMA table_info(users)")
                }
            else:
                user_columns = {
                    row["name"]
                    for row in connection.execute(
                        """
                        SELECT column_name AS name
                        FROM information_schema.columns
                        WHERE table_schema = current_schema() AND table_name = ?
                        """,
                        ("users",),
                    )
                }
            for column, definition in (
                ("email_verified", "INTEGER NOT NULL DEFAULT 1"),
                ("surname", "TEXT NOT NULL DEFAULT ''"),
                ("phone", "TEXT NOT NULL DEFAULT ''"),
                ("address", "TEXT NOT NULL DEFAULT ''"),
                ("gender", "TEXT NOT NULL DEFAULT ''"),
                ("profile_image", "TEXT NOT NULL DEFAULT ''"),
                ("language", "TEXT NOT NULL DEFAULT 'en'"),
                ("country", "TEXT NOT NULL DEFAULT 'NG'"),
                ("currency", "TEXT NOT NULL DEFAULT 'NGN'"),
                ("time_zone", "TEXT NOT NULL DEFAULT ''"),
            ):
                if column not in user_columns:
                    connection.execute(
                        f"ALTER TABLE users ADD COLUMN {column} {definition}"
                    )
            connection.execute(
                "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)",
                (1, int(time.time())),
            )
        connection.execute("UPDATE users SET language = 'en' WHERE language = 'ar'")


def paystack_api_request(path, payload=None):
    if not PAYSTACK_SECRET_KEY:
        raise RuntimeError("Paystack is not configured.")
    body = None if payload is None else json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        "https://api.paystack.co" + path,
        data=body,
        headers={
            "Authorization": "Bearer " + PAYSTACK_SECRET_KEY,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="GET" if body is None else "POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            result = json.loads(response.read().decode("utf-8"))
    except (OSError, ValueError, UnicodeDecodeError) as error:
        raise RuntimeError(
            "Paystack could not be reached or returned an invalid response."
        ) from error
    if not isinstance(result, dict) or result.get("status") is not True:
        raise RuntimeError("Paystack did not accept the payment request.")
    return result.get("data")


def normalize_order_items(items):
    if not isinstance(items, list) or not items or len(items) > 50:
        raise ValueError("Choose at least one product to continue.")
    normalized = []
    seen = set()
    for item in items:
        if not isinstance(item, dict):
            raise ValueError("The cart contains an invalid product.")
        product_id = item.get("id")
        quantity = item.get("quantity")
        if (
            not isinstance(product_id, str)
            or product_id not in PAYMENT_CATALOG
            or not isinstance(quantity, int)
            or isinstance(quantity, bool)
            or quantity < 1
            or quantity > 99
            or product_id in seen
        ):
            raise ValueError("The cart contains an invalid product or quantity.")
        seen.add(product_id)
        name, price = PAYMENT_CATALOG[product_id]
        normalized.append(
            {"id": product_id, "name": name, "quantity": quantity, "price": price}
        )
    return normalized


def order_public_data(row):
    return {
        "id": row["id"],
        "reference": row["reference"],
        "status": row["status"],
        "paymentMethod": row["payment_method"],
        "amountMinor": row["amount_minor"],
        "currency": row["currency"],
        "address": row["address"],
        "items": json.loads(row["items_json"]),
        "createdAt": row["created_at"],
    }


def apply_paystack_verification(reference, payment_data):
    if not isinstance(payment_data, dict):
        raise ValueError("Paystack returned an invalid verification response.")
    if payment_data.get("reference") != reference:
        raise ValueError("The verified payment reference does not match the order.")
    with database_connection() as connection:
        order = connection.execute(
            "SELECT * FROM orders WHERE reference = ?", (reference,)
        ).fetchone()
        if order is None:
            return None
        amount = payment_data.get("amount")
        currency = payment_data.get("currency")
        if (
            not isinstance(amount, int)
            or isinstance(amount, bool)
            or amount != order["amount_minor"]
            or currency != order["currency"]
        ):
            raise ValueError("The verified payment amount does not match the order.")

        provider_status = payment_data.get("status")
        if provider_status == "success":
            new_status = "paid"
        elif provider_status == "failed":
            new_status = "failed"
        elif provider_status == "abandoned":
            new_status = "cancelled"
        else:
            new_status = "pending"
        if order["status"] != "paid" and new_status != "pending":
            connection.execute(
                """
                UPDATE orders SET status = ?, updated_at = ?
                WHERE reference = ? AND status != 'paid'
                """,
                (new_status, int(time.time()), reference),
            )
        updated = connection.execute(
            "SELECT * FROM orders WHERE reference = ?", (reference,)
        ).fetchone()
        return order_public_data(updated)


def hash_password(password, salt):
    return hashlib.scrypt(password.encode("utf-8"), salt=salt, n=16384, r=8, p=1)


def new_password_validation_error(password):
    if not isinstance(password, str) or len(password) < 8 or len(password) > 128:
        return "Password must be between 8 and 128 characters."
    if (
        not any(character.islower() for character in password)
        or not any(character.isupper() for character in password)
        or not any(character.isdigit() for character in password)
        or not any(not character.isalnum() and not character.isspace() for character in password)
    ):
        return "Password must include an uppercase letter, a lowercase letter, a number, and a symbol."
    return None


def public_user(user):
    return {"id": user["id"], "name": user["name"], "email": user["email"]}


def username_validation_error(username):
    if not isinstance(username, str) or not username.strip() or len(username.strip()) > 60:
        return "Username must be between 1 and 60 characters."
    return None


def username_is_available(connection, username, excluding_user_id=None):
    normalized_username = username.strip().casefold()
    rows = connection.execute(
        "SELECT id, name FROM users WHERE id != ?",
        (excluding_user_id or -1,),
    )
    return all(
        row["name"].strip().casefold() != normalized_username
        for row in rows
    )


def make_token_hash(token):
    return hashlib.sha256(token.encode("ascii")).digest()


def create_auth_token(connection, user_id, purpose, lifetime):
    token = secrets.token_urlsafe(32)
    token_hash = make_token_hash(token)
    connection.execute(
        "DELETE FROM auth_tokens WHERE user_id = ? AND purpose = ?",
        (user_id, purpose),
    )
    connection.execute(
        """
        INSERT INTO auth_tokens (token_hash, user_id, purpose, expires_at)
        VALUES (?, ?, ?, ?)
        """,
        (token_hash, user_id, purpose, int(time.time()) + lifetime),
    )
    return token


def hash_login_code(challenge, code):
    return hashlib.sha256(f"{challenge}:{code}".encode("ascii")).digest()


def mask_email(email):
    local_part, domain = email.split("@", 1)
    if len(local_part) < 3:
        masked_local = local_part[0] + "**"
    else:
        masked_local = local_part[0] + ("*" * min(6, len(local_part) - 2)) + local_part[-1]
    return f"{masked_local}@{domain}"


class StorefrontHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def translate_path(self, path):
        translated = Path(super().translate_path(path)).resolve()
        if translated.name == ".env" or translated.name.startswith(".env."):
            return str(ROOT / "__private__")
        private_data_directory = (ROOT / "data").resolve()
        try:
            translated.relative_to(private_data_directory)
        except ValueError:
            pass
        else:
            return str(private_data_directory / "__private__")
        database_directory = DATABASE_PATH.parent.resolve()
        if database_directory != ROOT.resolve():
            try:
                translated.relative_to(database_directory)
            except ValueError:
                pass
            else:
                return str(database_directory / "__private__")
        elif translated == DATABASE_PATH.resolve() or translated.name in (
            DATABASE_PATH.name + "-wal",
            DATABASE_PATH.name + "-shm",
        ):
            return str(ROOT / "__private__")
        return str(translated)

    def send_json(self, status, payload, headers=None):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if headers:
            for name, value in headers:
                self.send_header(name, value)
        self.end_headers()
        self.wfile.write(body)

    def read_json(self, max_bytes=4096):
        content_type = self.headers.get("Content-Type", "").split(";", 1)[0].strip().lower()
        if content_type != "application/json":
            raise ValueError("Send this request as JSON.")
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError as error:
            raise ValueError("Invalid request body.") from error
        if length < 1 or length > max_bytes:
            raise ValueError("Invalid request body.")
        try:
            payload = json.loads(self.rfile.read(length))
        except (json.JSONDecodeError, UnicodeDecodeError) as error:
            raise ValueError("Invalid request body.") from error
        if not isinstance(payload, dict):
            raise ValueError("Invalid request body.")
        return payload

    def request_is_same_origin(self):
        origin = self.headers.get("Origin")
        if not origin:
            return True
        parsed_origin = urlsplit(origin)
        allowed_hosts = {self.headers.get("Host", "").lower()}
        if TRUST_PROXY:
            allowed_hosts.add(urlsplit(PUBLIC_BASE_URL).netloc.lower())
            allowed_hosts.add(self.headers.get("X-Forwarded-Host", "").lower())
        return (
            parsed_origin.netloc.lower() in allowed_hosts
            and parsed_origin.scheme in ("http", "https")
        )

    def session_cookie(self, token, max_age=None):
        secure = (
            self.headers.get("X-Forwarded-Proto", "").lower() == "https"
            or (TRUST_PROXY and urlsplit(PUBLIC_BASE_URL).scheme == "https")
        )
        value = f"{SESSION_COOKIE}={token}; Path=/; HttpOnly; SameSite=Lax"
        if max_age is not None:
            value += f"; Max-Age={max_age}"
        if secure:
            value += "; Secure"
        return ("Set-Cookie", value)

    def google_state_cookie(self, state, max_age):
        secure = (
            self.headers.get("X-Forwarded-Proto", "").lower() == "https"
            or (TRUST_PROXY and urlsplit(PUBLIC_BASE_URL).scheme == "https")
        )
        value = (
            f"{GOOGLE_OAUTH_STATE_COOKIE}={state}; Path=/; HttpOnly; "
            f"SameSite=Lax; Max-Age={max_age}"
        )
        if secure:
            value += "; Secure"
        return ("Set-Cookie", value)

    def cookie_value(self, cookie_name):
        for item in self.headers.get("Cookie", "").split(";"):
            name, separator, value = item.strip().partition("=")
            if separator and name == cookie_name:
                return value
        return None

    def send_redirect(self, location, headers=None):
        self.send_response(302)
        self.send_header("Location", location)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Length", "0")
        if headers:
            for name, value in headers:
                self.send_header(name, value)
        self.end_headers()

    def redirect_google_error(self, reason):
        self.send_redirect(
            f"/index.html?google=error&reason={urllib.parse.quote(reason)}",
            [self.google_state_cookie("", 0)],
        )

    def current_user(self):
        token = None
        for item in self.headers.get("Cookie", "").split(";"):
            name, separator, value = item.strip().partition("=")
            if separator and name == SESSION_COOKIE:
                token = value
                break
        if not token:
            return None
        now = int(time.time())
        with database_connection() as connection:
            row = connection.execute(
                """
                SELECT users.id, users.name, users.email
                FROM sessions
                JOIN users ON users.id = sessions.user_id
                WHERE sessions.token_hash = ? AND sessions.expires_at > ?
                """,
                (hashlib.sha256(token.encode("ascii", errors="ignore")).digest(), now),
            ).fetchone()
            connection.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
        return row

    def create_session(self, user_id):
        token = secrets.token_urlsafe(32)
        expires_at = int(time.time()) + SESSION_LIFETIME
        with database_connection() as connection:
            connection.execute("DELETE FROM sessions WHERE expires_at <= ?", (int(time.time()),))
            connection.execute(
                "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
                (hashlib.sha256(token.encode("ascii")).digest(), user_id, expires_at),
            )
        return token

    def rate_limit_retry_after(self, action, limit, window):
        remote_address = self.client_address[0]
        if TRUST_PROXY:
            forwarded_address = self.headers.get("X-Real-IP", "").strip()
            try:
                remote_address = str(ipaddress.ip_address(forwarded_address))
            except ValueError:
                pass
        bucket = hashlib.sha256(f"{action}:{remote_address}".encode("utf-8")).digest()
        now = int(time.time())
        with database_connection() as connection:
            connection.execute(
                "DELETE FROM auth_rate_limits WHERE window_started_at < ?",
                (now - 24 * 60 * 60,),
            )
            row = connection.execute(
                "SELECT attempts, window_started_at, blocked_until FROM auth_rate_limits WHERE bucket = ?",
                (bucket,),
            ).fetchone()
            if row is not None and row["blocked_until"] > now:
                return row["blocked_until"] - now
            if row is None or now - row["window_started_at"] >= window:
                connection.execute(
                    """
                    INSERT INTO auth_rate_limits
                        (bucket, attempts, window_started_at, blocked_until)
                    VALUES (?, 1, ?, 0)
                    ON CONFLICT (bucket) DO UPDATE SET
                        attempts = excluded.attempts,
                        window_started_at = excluded.window_started_at,
                        blocked_until = excluded.blocked_until
                    """,
                    (bucket, now),
                )
                return 0
            if row["attempts"] >= limit:
                blocked_until = now + window
                connection.execute(
                    "UPDATE auth_rate_limits SET blocked_until = ? WHERE bucket = ?",
                    (blocked_until, bucket),
                )
                return window
            connection.execute(
                "UPDATE auth_rate_limits SET attempts = attempts + 1 WHERE bucket = ?",
                (bucket,),
            )
        return 0

    def do_GET(self):
        request_path = urlsplit(self.path).path
        if request_path == "/api/health":
            try:
                with database_connection() as connection:
                    connection.execute("SELECT 1").fetchone()
            except DatabaseError as error:
                self.log_error("Health check database failure: %s", error)
                self.send_json(503, {"status": "unavailable", "error": "Database unavailable."})
            else:
                self.send_json(200, {"status": "ok"})
            return
        if request_path == "/api/exchange-rates":
            try:
                self.send_json(200, current_exchange_rates())
            except RuntimeError as error:
                self.send_json(502, {"error": str(error)})
            return
        if request_path in ("/api/auth/google/start", "/api/auth/google/callback"):
            action = "google-start" if request_path.endswith("/start") else "google-callback"
            retry_after = self.rate_limit_retry_after(action, 10, 15 * 60)
            if retry_after:
                self.redirect_google_error("rate-limited")
                return
            if request_path.endswith("/start"):
                self.start_google_auth()
            else:
                self.complete_google_auth()
            return
        if request_path == "/api/me":
            user = self.current_user()
            if user is None:
                self.send_json(200, {"user": None})
            else:
                self.send_json(200, {"user": public_user(user)})
            return
        if request_path == "/api/orders":
            user = self.current_user()
            if user is None:
                self.send_json(401, {"error": "Sign in to view your orders."})
                return
            with database_connection() as connection:
                orders = connection.execute(
                    "SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC",
                    (user["id"],),
                ).fetchall()
            self.send_json(200, {"orders": [order_public_data(row) for row in orders]})
            return
        if request_path == "/api/profile":
            user = self.current_user()
            if user is None:
                self.send_json(401, {"error": "Sign in to view your profile."})
                return
            with database_connection() as connection:
                profile = connection.execute(
                    """
                    SELECT name, surname, email, phone, address, gender, profile_image
                    FROM users WHERE id = ?
                    """,
                    (user["id"],),
                ).fetchone()
            if profile is None:
                self.send_json(404, {"error": "Profile not found."})
                return
            self.send_json(200, {"profile": dict(profile)})
            return
        if request_path == "/api/preferences":
            user = self.current_user()
            if user is None:
                self.send_json(401, {"error": "Sign in to view your preferences."})
                return
            with database_connection() as connection:
                preferences = connection.execute(
                    """
                    SELECT language, country, currency, time_zone
                    FROM users WHERE id = ?
                    """,
                    (user["id"],),
                ).fetchone()
            if preferences is None:
                self.send_json(404, {"error": "Preferences not found."})
                return
            self.send_json(200, {"preferences": dict(preferences)})
            return
        if request_path.startswith("/api/"):
            self.send_json(404, {"error": "Not found."})
            return
        super().do_GET()

    def start_google_auth(self):
        if not google_oauth_is_configured():
            self.redirect_google_error("not-configured")
            return

        state = secrets.token_urlsafe(32)
        code_verifier = secrets.token_urlsafe(64)
        code_challenge = base64.urlsafe_b64encode(
            hashlib.sha256(code_verifier.encode("ascii")).digest()
        ).rstrip(b"=").decode("ascii")
        now = int(time.time())
        with database_connection() as connection:
            connection.execute("DELETE FROM google_oauth_states WHERE expires_at <= ?", (now,))
            connection.execute(
                """
                INSERT INTO google_oauth_states (state_hash, code_verifier, expires_at)
                VALUES (?, ?, ?)
                """,
                (make_token_hash(state), code_verifier, now + GOOGLE_OAUTH_STATE_LIFETIME),
            )

        authorization_url = "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode(
            {
                "client_id": GOOGLE_CLIENT_ID,
                "redirect_uri": google_callback_uri(),
                "response_type": "code",
                "scope": "openid email profile",
                "state": state,
                "code_challenge": code_challenge,
                "code_challenge_method": "S256",
                "prompt": "select_account",
            }
        )
        self.send_redirect(
            authorization_url,
            [self.google_state_cookie(state, GOOGLE_OAUTH_STATE_LIFETIME)],
        )

    def complete_google_auth(self):
        query = urllib.parse.parse_qs(urlsplit(self.path).query, keep_blank_values=True)
        state_values = query.get("state", [])
        state = state_values[0] if len(state_values) == 1 else ""
        cookie_state = self.cookie_value(GOOGLE_OAUTH_STATE_COOKIE)
        if (
            not state
            or len(state) > 256
            or not cookie_state
            or not hmac.compare_digest(state, cookie_state)
        ):
            self.redirect_google_error("invalid-state")
            return

        now = int(time.time())
        state_hash = make_token_hash(state)
        with database_connection() as connection:
            oauth_state = connection.execute(
                """
                SELECT code_verifier, expires_at
                FROM google_oauth_states WHERE state_hash = ?
                """,
                (state_hash,),
            ).fetchone()
            connection.execute(
                "DELETE FROM google_oauth_states WHERE state_hash = ?",
                (state_hash,),
            )
        if oauth_state is None or oauth_state["expires_at"] <= now:
            self.redirect_google_error("expired-state")
            return

        if query.get("error"):
            self.redirect_google_error("cancelled")
            return
        code_values = query.get("code", [])
        code = code_values[0] if len(code_values) == 1 else ""
        if not code or len(code) > 2048:
            self.redirect_google_error("invalid-response")
            return

        try:
            identity = exchange_google_code(code, oauth_state["code_verifier"])
        except (OSError, RuntimeError, ValueError):
            self.redirect_google_error("exchange-failed")
            return

        subject = identity.get("sub")
        email = identity.get("email")
        if (
            not isinstance(subject, str)
            or not subject
            or len(subject) > 255
            or not isinstance(email, str)
            or len(email) > 254
            or not EMAIL_PATTERN.fullmatch(email.strip())
            or identity.get("email_verified") is not True
        ):
            self.redirect_google_error("unverified-email")
            return

        try:
            user = self.get_or_create_google_user(
                subject,
                email.strip().lower(),
                identity.get("name"),
            )
        except ValueError:
            self.redirect_google_error("account-link-conflict")
            return

        session_token = self.create_session(user["id"])
        self.send_redirect(
            "/dashboard.html",
            [
                self.session_cookie(session_token, SESSION_LIFETIME),
                self.google_state_cookie("", 0),
            ],
        )

    def get_or_create_google_user(self, subject, email, google_name):
        now = int(time.time())
        with database_connection() as connection:
            connection.execute("BEGIN IMMEDIATE")
            linked_user = connection.execute(
                """
                SELECT users.id, users.name, users.email
                FROM google_accounts
                JOIN users ON users.id = google_accounts.user_id
                WHERE google_accounts.google_subject = ?
                """,
                (subject,),
            ).fetchone()
            if linked_user is not None:
                return linked_user

            user = connection.execute(
                "SELECT id, name, email, email_verified FROM users WHERE email = ?",
                (email,),
            ).fetchone()
            if user is None:
                name = google_name.strip() if isinstance(google_name, str) else ""
                if not name:
                    name = email.split("@", 1)[0]
                name = name[:60]
                salt = secrets.token_bytes(16)
                password_hash = hash_password(secrets.token_urlsafe(48), salt)
                cursor = connection.execute(
                    """
                    INSERT INTO users
                        (name, email, password_hash, password_salt, created_at, email_verified)
                    VALUES (?, ?, ?, ?, ?, 1)
                    RETURNING id
                    """,
                    (name, email, password_hash, salt, now),
                )
                user_id = cursor.fetchone()["id"]
                user = connection.execute(
                    "SELECT id, name, email FROM users WHERE id = ?",
                    (user_id,),
                ).fetchone()
            elif not user["email_verified"]:
                connection.execute(
                    "UPDATE users SET email_verified = 1 WHERE id = ?",
                    (user["id"],),
                )
                connection.execute(
                    "DELETE FROM email_verification_codes WHERE user_id = ?",
                    (user["id"],),
                )
                connection.execute(
                    "DELETE FROM auth_tokens WHERE user_id = ? AND purpose = 'email-verification'",
                    (user["id"],),
                )

            existing_google_link = connection.execute(
                "SELECT google_subject FROM google_accounts WHERE user_id = ?",
                (user["id"],),
            ).fetchone()
            if existing_google_link is not None:
                raise ValueError("This account is linked to a different Google account.")
            connection.execute(
                """
                INSERT INTO google_accounts (google_subject, user_id, created_at)
                VALUES (?, ?, ?)
                """,
                (subject, user["id"], now),
            )
            return connection.execute(
                "SELECT id, name, email FROM users WHERE id = ?",
                (user["id"],),
            ).fetchone()

    def do_POST(self):
        request_path = urlsplit(self.path).path
        if not request_path.startswith("/api/"):
            self.send_json(404, {"error": "Not found."})
            return
        if request_path == "/api/payments/paystack/webhook":
            self.handle_paystack_webhook()
            return
        if not self.request_is_same_origin():
            self.send_json(403, {"error": "Cross-origin requests are not allowed."})
            return
        rate_limits = {
            "/api/login": ("login", 5, 15 * 60),
            "/api/register": ("register", 5, 15 * 60),
            "/api/username": ("username", 10, 15 * 60),
            "/api/register/resend-code": ("registration-code-resend", 3, 60 * 60),
            "/api/verify": ("verify", 10, 15 * 60),
            "/api/register/verify-code": ("verify", 10, 15 * 60),
            "/api/password-reset": ("password-reset", 3, 60 * 60),
            "/api/password-reset/complete": ("password-reset-complete", 5, 15 * 60),
            "/api/profile/email": ("profile-email-change", 3, 60 * 60),
            "/api/profile/email/verify": ("profile-email-verify", 10, 15 * 60),
            "/api/payments/initialize": ("payment-initialize", 8, 60 * 60),
            "/api/payments/verify": ("payment-verify", 20, 15 * 60),
        }
        rate_limit = rate_limits.get(request_path)
        if rate_limit:
            retry_after = self.rate_limit_retry_after(*rate_limit)
            if retry_after:
                self.send_json(
                    429,
                    {"error": "Too many attempts. Please wait before trying again."},
                    [("Retry-After", str(retry_after))],
                )
                return
        try:
            payload = self.read_json(
                max_bytes=16 * 1024
                if request_path in ("/api/payments/initialize", "/api/payments/verify")
                else 4096
            )
        except ValueError as error:
            self.send_json(400, {"error": str(error)})
            return

        if request_path == "/api/register":
            self.register(payload)
        elif request_path == "/api/login":
            self.login(payload)
        elif request_path == "/api/username":
            self.save_username(payload)
        elif request_path == "/api/verify":
            self.verify_email(payload)
        elif request_path == "/api/register/verify-code":
            self.verify_registration_code(payload)
        elif request_path == "/api/register/resend-code":
            self.resend_registration_code(payload)
        elif request_path == "/api/password-reset":
            self.request_password_reset(payload)
        elif request_path == "/api/password-reset/complete":
            self.complete_password_reset(payload)
        elif request_path == "/api/logout":
            self.logout()
        elif request_path == "/api/profile/email":
            self.start_profile_email_change(payload)
        elif request_path == "/api/profile/email/verify":
            self.verify_profile_email_change(payload)
        elif request_path == "/api/payments/initialize":
            self.initialize_payment(payload)
        elif request_path == "/api/payments/verify":
            self.verify_payment(payload)
        else:
            self.send_json(404, {"error": "Not found."})

    def initialize_payment(self, payload):
        user = self.current_user()
        if user is None:
            self.send_json(401, {"error": "Sign in to place an order."})
            return
        if not PAYSTACK_SECRET_KEY:
            self.send_json(503, {"error": "Paystack payments are not configured yet."})
            return
        payment_method = payload.get("payment_method")
        if payment_method not in ("card", "bank-transfer"):
            self.send_json(400, {"error": "Choose card or bank transfer through Paystack."})
            return
        address = payload.get("address")
        if not isinstance(address, str) or not address.strip() or len(address.strip()) > 300:
            self.send_json(400, {"error": "Enter a delivery address between 1 and 300 characters."})
            return
        try:
            items = normalize_order_items(payload.get("items"))
        except ValueError as error:
            self.send_json(400, {"error": str(error)})
            return

        amount_minor = sum(item["price"] * item["quantity"] for item in items) * 100
        reference = "NH-" + secrets.token_urlsafe(24)
        now = int(time.time())
        with database_connection() as connection:
            connection.execute(
                """
                INSERT INTO orders (
                    id, reference, user_id, status, payment_method, amount_minor,
                    currency, address, items_json, created_at, updated_at
                ) VALUES (?, ?, ?, 'pending', ?, ?, 'NGN', ?, ?, ?, ?)
                """,
                (
                    reference,
                    reference,
                    user["id"],
                    payment_method,
                    amount_minor,
                    address.strip(),
                    json.dumps(items, separators=(",", ":")),
                    now,
                    now,
                ),
            )

        channels = ["card"] if payment_method == "card" else ["bank_transfer"]
        try:
            result = paystack_api_request(
                "/transaction/initialize",
                {
                    "email": user["email"],
                    "amount": amount_minor,
                    "currency": "NGN",
                    "reference": reference,
                    "callback_url": PUBLIC_BASE_URL + "/dashboard.html",
                    "channels": channels,
                    "metadata": {
                        "order_id": reference,
                        "payment_method": payment_method,
                    },
                },
            )
        except RuntimeError as error:
            with database_connection() as connection:
                connection.execute(
                    "UPDATE orders SET status = 'failed', updated_at = ? WHERE reference = ? AND status = 'pending'",
                    (int(time.time()), reference),
                )
            status = 503 if str(error) == "Paystack is not configured." else 502
            self.send_json(status, {"error": str(error)})
            return

        authorization_url = result.get("authorization_url") if isinstance(result, dict) else None
        returned_reference = result.get("reference") if isinstance(result, dict) else None
        parsed_url = urlsplit(authorization_url or "")
        if (
            returned_reference != reference
            or parsed_url.scheme != "https"
            or parsed_url.hostname != "checkout.paystack.com"
        ):
            with database_connection() as connection:
                connection.execute(
                    "UPDATE orders SET status = 'failed', updated_at = ? WHERE reference = ? AND status = 'pending'",
                    (int(time.time()), reference),
                )
            self.send_json(502, {"error": "Paystack returned an invalid checkout response."})
            return
        self.send_json(
            201,
            {
                "authorization_url": authorization_url,
                "reference": reference,
                "status": "pending",
                "amountMinor": amount_minor,
                "currency": "NGN",
            },
        )

    def verify_payment(self, payload):
        user = self.current_user()
        if user is None:
            self.send_json(401, {"error": "Sign in to verify your order."})
            return
        reference = payload.get("reference")
        if not isinstance(reference, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,100}", reference):
            self.send_json(400, {"error": "Invalid payment reference."})
            return
        with database_connection() as connection:
            order = connection.execute(
                "SELECT reference FROM orders WHERE reference = ? AND user_id = ?",
                (reference, user["id"]),
            ).fetchone()
        if order is None:
            self.send_json(404, {"error": "Order not found."})
            return
        try:
            verification = paystack_api_request(
                "/transaction/verify/" + urllib.parse.quote(reference, safe="")
            )
            result = apply_paystack_verification(reference, verification)
        except RuntimeError as error:
            self.send_json(502, {"error": str(error)})
            return
        except ValueError as error:
            self.send_json(409, {"error": str(error)})
            return
        if result is None:
            self.send_json(404, {"error": "Order not found."})
            return
        self.send_json(200, {"order": result})

    def handle_paystack_webhook(self):
        if not PAYSTACK_SECRET_KEY:
            self.send_json(503, {"error": "Paystack is not configured."})
            return
        if self.headers.get("Content-Type", "").split(";", 1)[0].strip().lower() != "application/json":
            self.send_json(400, {"error": "Invalid webhook content type."})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self.send_json(400, {"error": "Invalid webhook body."})
            return
        if length < 1 or length > 1024 * 1024:
            self.send_json(400, {"error": "Invalid webhook body."})
            return
        raw_body = self.rfile.read(length)
        if len(raw_body) != length:
            self.send_json(400, {"error": "Incomplete webhook body."})
            return
        supplied_signature = self.headers.get("x-paystack-signature", "")
        expected_signature = hmac.new(
            PAYSTACK_SECRET_KEY.encode("utf-8"), raw_body, hashlib.sha512
        ).hexdigest()
        if not hmac.compare_digest(supplied_signature, expected_signature):
            self.send_json(401, {"error": "Invalid webhook signature."})
            return
        try:
            event = json.loads(raw_body.decode("utf-8"))
        except (json.JSONDecodeError, UnicodeDecodeError):
            self.send_json(400, {"error": "Invalid webhook JSON."})
            return
        if not isinstance(event, dict):
            self.send_json(400, {"error": "Invalid webhook event."})
            return
        if event.get("event") != "charge.success":
            self.send_json(200, {"received": True})
            return
        event_data = event.get("data")
        reference = event_data.get("reference") if isinstance(event_data, dict) else None
        if not isinstance(reference, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,100}", reference):
            self.send_json(400, {"error": "Invalid payment reference."})
            return
        try:
            verification = paystack_api_request(
                "/transaction/verify/" + urllib.parse.quote(reference, safe="")
            )
            result = apply_paystack_verification(reference, verification)
        except RuntimeError as error:
            self.log_error("Paystack webhook verification failed: %s", error)
            self.send_json(502, {"error": "Payment verification is temporarily unavailable."})
            return
        except ValueError as error:
            self.log_error("Paystack webhook payment mismatch: %s", error)
            self.send_json(409, {"error": "The payment does not match the order."})
            return
        if result is None:
            self.send_json(404, {"error": "Order not found."})
            return
        self.send_json(200, {"received": True, "status": result["status"]})

    def save_username(self, payload):
        user = self.current_user()
        if user is None:
            self.send_json(401, {"error": "Sign in to choose a username."})
            return
        username = payload.get("username")
        validation_error = username_validation_error(username)
        if validation_error:
            self.send_json(400, {"error": validation_error})
            return
        username = username.strip()
        try:
            with database_connection() as connection:
                connection.execute("BEGIN IMMEDIATE")
                if not username_is_available(connection, username, user["id"]):
                    self.send_json(409, {"error": "That username is already taken."})
                    return
                connection.execute(
                    "UPDATE users SET name = ? WHERE id = ?",
                    (username, user["id"]),
                )
                profile = connection.execute(
                    """
                    SELECT name, surname, email, phone, address, gender, profile_image
                    FROM users WHERE id = ?
                    """,
                    (user["id"],),
                ).fetchone()
        except DatabaseIntegrityError:
            self.send_json(409, {"error": "That username is already taken."})
            return
        self.send_json(200, {"profile": dict(profile)})

    def start_profile_email_change(self, payload):
        user = self.current_user()
        if user is None:
            self.send_json(401, {"error": "Sign in to change your email address."})
            return
        email = payload.get("email")
        if not isinstance(email, str) or len(email) > 254 or not EMAIL_PATTERN.fullmatch(email.strip()):
            self.send_json(400, {"error": "Enter a valid email address."})
            return
        normalized_email = email.strip().lower()
        if normalized_email == user["email"]:
            self.send_json(200, {"unchanged": True, "email": normalized_email})
            return
        with database_connection() as connection:
            existing_user = connection.execute(
                "SELECT 1 FROM users WHERE email = ? AND id != ?",
                (normalized_email, user["id"]),
            ).fetchone()
        if existing_user is not None:
            self.send_json(409, {"error": "An account with that email already exists."})
            return
        configuration_error = smtp_configuration_error()
        if configuration_error:
            self.send_json(503, {"error": configuration_error})
            return

        challenge = secrets.token_urlsafe(32)
        verification_code = f"{secrets.randbelow(1_000_000):06d}"
        now = int(time.time())
        with database_connection() as connection:
            connection.execute(
                """
                INSERT INTO profile_email_changes
                    (user_id, pending_email, challenge_hash, code_hash, expires_at, attempts)
                VALUES (?, ?, ?, ?, ?, 0)
                ON CONFLICT (user_id) DO UPDATE SET
                    pending_email = excluded.pending_email,
                    challenge_hash = excluded.challenge_hash,
                    code_hash = excluded.code_hash,
                    expires_at = excluded.expires_at,
                    attempts = excluded.attempts
                """,
                (
                    user["id"],
                    normalized_email,
                    make_token_hash(challenge),
                    hash_login_code(challenge, verification_code),
                    now + REGISTRATION_CODE_LIFETIME,
                ),
            )
        try:
            send_email(
                normalized_email,
                "Verify your new Nova Hive email address",
                (
                    f"Hello {user['name']},\n\n"
                    f"Your email change verification code is: {verification_code}\n\n"
                    "Enter this six-digit code in your Nova Hive profile settings. "
                    "It expires in 10 minutes. If you did not request this change, ignore this email."
                ),
            )
        except (OSError, RuntimeError, smtplib.SMTPException):
            with database_connection() as connection:
                connection.execute(
                    "DELETE FROM profile_email_changes WHERE user_id = ?",
                    (user["id"],),
                )
            self.send_json(
                502,
                {"error": "We couldn't send the verification email. Check the SMTP settings and try again."},
            )
            return
        self.send_json(
            200,
            {
                "requiresVerification": True,
                "challenge": challenge,
                "email": mask_email(normalized_email),
            },
        )

    def verify_profile_email_change(self, payload):
        user = self.current_user()
        if user is None:
            self.send_json(401, {"error": "Sign in to verify your email address."})
            return
        challenge = payload.get("challenge")
        code = payload.get("code")
        if (
            not isinstance(challenge, str)
            or not challenge
            or len(challenge) > 128
            or not isinstance(code, str)
            or not re.fullmatch(r"\d{6}", code)
        ):
            self.send_json(400, {"error": "Enter the six-digit verification code."})
            return
        now = int(time.time())
        challenge_hash = make_token_hash(challenge)
        with database_connection() as connection:
            pending = connection.execute(
                """
                SELECT pending_email, code_hash, expires_at, attempts
                FROM profile_email_changes
                WHERE user_id = ? AND challenge_hash = ?
                """,
                (user["id"], challenge_hash),
            ).fetchone()
            if pending is None:
                self.send_json(404, {"error": "Email change request not found. Request a new code."})
                return
            if pending["expires_at"] <= now:
                connection.execute(
                    "DELETE FROM profile_email_changes WHERE user_id = ?",
                    (user["id"],),
                )
                self.send_json(400, {"error": "Verification code expired. Request a new code."})
                return
            if pending["attempts"] >= REGISTRATION_CODE_MAX_ATTEMPTS:
                self.send_json(429, {"error": "Too many incorrect codes. Request a new code."})
                return
            if not hmac.compare_digest(
                pending["code_hash"],
                hash_login_code(challenge, code),
            ):
                connection.execute(
                    "UPDATE profile_email_changes SET attempts = attempts + 1 WHERE user_id = ?",
                    (user["id"],),
                )
                self.send_json(401, {"error": "That verification code is incorrect."})
                return
            existing_user = connection.execute(
                "SELECT 1 FROM users WHERE email = ? AND id != ?",
                (pending["pending_email"], user["id"]),
            ).fetchone()
            if existing_user is not None:
                connection.execute(
                    "DELETE FROM profile_email_changes WHERE user_id = ?",
                    (user["id"],),
                )
                self.send_json(409, {"error": "An account with that email already exists."})
                return
            connection.execute(
                "UPDATE users SET email = ?, email_verified = 1 WHERE id = ?",
                (pending["pending_email"], user["id"]),
            )
            connection.execute(
                "DELETE FROM auth_tokens WHERE user_id = ? AND purpose = 'password-reset'",
                (user["id"],),
            )
            connection.execute(
                "DELETE FROM profile_email_changes WHERE user_id = ?",
                (user["id"],),
            )
            profile = connection.execute(
                """
                SELECT name, surname, email, phone, address, gender, profile_image
                FROM users WHERE id = ?
                """,
                (user["id"],),
            ).fetchone()
        self.send_json(200, {"profile": dict(profile)})

    def do_PUT(self):
        request_path = urlsplit(self.path).path
        if request_path not in ("/api/profile", "/api/preferences"):
            self.send_json(404, {"error": "Not found."})
            return
        if not self.request_is_same_origin():
            self.send_json(403, {"error": "Cross-origin requests are not allowed."})
            return
        user = self.current_user()
        if user is None:
            message = (
                "Sign in to update your preferences."
                if request_path == "/api/preferences"
                else "Sign in to update your profile."
            )
            self.send_json(401, {"error": message})
            return
        if request_path == "/api/preferences":
            try:
                payload = self.read_json()
            except ValueError as error:
                self.send_json(400, {"error": str(error)})
                return
            language = payload.get("language")
            country = payload.get("country")
            currency = payload.get("currency")
            time_zone = payload.get("time_zone")
            if not isinstance(language, str) or language not in SUPPORTED_LANGUAGES:
                self.send_json(400, {"error": "Choose a supported language."})
                return
            if not isinstance(country, str) or country not in COUNTRY_CODES:
                self.send_json(400, {"error": "Choose a supported country."})
                return
            if not isinstance(currency, str) or currency not in SUPPORTED_CURRENCIES:
                self.send_json(400, {"error": "Choose a supported currency."})
                return
            if (
                not isinstance(time_zone, str)
                or len(time_zone) > 100
                or not TIME_ZONE_PATTERN.fullmatch(time_zone)
            ):
                self.send_json(400, {"error": "Choose a valid time zone."})
                return
            with database_connection() as connection:
                connection.execute(
                    """
                    UPDATE users
                    SET language = ?, country = ?, currency = ?, time_zone = ?
                    WHERE id = ?
                    """,
                    (language, country, currency, time_zone, user["id"]),
                )
            self.send_json(
                200,
                {
                    "preferences": {
                        "language": language,
                        "country": country,
                        "currency": currency,
                        "time_zone": time_zone,
                    }
                },
            )
            return
        try:
            payload = self.read_json(max_bytes=1_500_000)
        except ValueError as error:
            self.send_json(400, {"error": str(error)})
            return

        name = payload.get("name")
        surname = payload.get("surname", "")
        phone = payload.get("phone", "")
        address = payload.get("address", "")
        gender = payload.get("gender", "")
        profile_image = payload.get("profile_image", "")
        validation_error = username_validation_error(name)
        if validation_error:
            self.send_json(400, {"error": validation_error})
            return
        if not isinstance(surname, str) or len(surname.strip()) > 60:
            self.send_json(400, {"error": "Surname must be 60 characters or fewer."})
            return
        if not isinstance(phone, str) or len(phone.strip()) > 32:
            self.send_json(400, {"error": "Phone number must be 32 characters or fewer."})
            return
        if not isinstance(address, str) or len(address.strip()) > 300:
            self.send_json(400, {"error": "Address must be 300 characters or fewer."})
            return
        if gender not in ("", "female", "male", "non-binary", "other", "prefer-not-to-say"):
            self.send_json(400, {"error": "Choose a valid gender option."})
            return
        if not isinstance(profile_image, str):
            self.send_json(400, {"error": "Choose a supported profile image."})
            return
        if profile_image:
            image_match = re.fullmatch(
                r"data:image/(?P<format>png|jpeg|webp);base64,(?P<data>[A-Za-z0-9+/]+={0,2})",
                profile_image,
            )
            if image_match is None:
                self.send_json(400, {"error": "Use a PNG, JPEG, or WebP profile image."})
                return
            try:
                image_bytes = base64.b64decode(image_match.group("data"), validate=True)
            except ValueError:
                self.send_json(400, {"error": "The profile image data is invalid."})
                return
            if len(image_bytes) > 1_048_576:
                self.send_json(400, {"error": "Profile images must be 1 MB or smaller."})
                return
            image_format = image_match.group("format")
            valid_image_signatures = {
                "png": image_bytes.startswith(b"\x89PNG\r\n\x1a\n"),
                "jpeg": image_bytes.startswith(b"\xff\xd8\xff"),
                "webp": image_bytes.startswith(b"RIFF") and image_bytes[8:12] == b"WEBP",
            }
            if not valid_image_signatures[image_format]:
                self.send_json(400, {"error": "The profile image file does not match its format."})
                return

        with database_connection() as connection:
            connection.execute("BEGIN IMMEDIATE")
            if not username_is_available(connection, name, user["id"]):
                self.send_json(409, {"error": "That username is already taken."})
                return
            connection.execute(
                """
                UPDATE users
                SET name = ?, surname = ?, phone = ?, address = ?, gender = ?, profile_image = ?
                WHERE id = ?
                """,
                (
                    name.strip(),
                    surname.strip(),
                    phone.strip(),
                    address.strip(),
                    gender,
                    profile_image,
                    user["id"],
                ),
            )
            profile = connection.execute(
                """
                SELECT name, surname, email, phone, address, gender, profile_image
                FROM users WHERE id = ?
                """,
                (user["id"],),
            ).fetchone()
        self.send_json(200, {"profile": dict(profile)})

    def register(self, payload):
        name = payload.get("name")
        email = payload.get("email")
        password = payload.get("password")
        validation_error = username_validation_error(name)
        if validation_error:
            self.send_json(400, {"error": "Enter a username between 1 and 60 characters."})
            return
        if not isinstance(email, str) or len(email) > 254 or not EMAIL_PATTERN.fullmatch(email.strip()):
            self.send_json(400, {"error": "Enter a valid email address."})
            return
        password_error = new_password_validation_error(password)
        if password_error:
            self.send_json(400, {"error": password_error})
            return

        normalized_email = email.strip().lower()
        with database_connection() as connection:
            existing_user = connection.execute(
                "SELECT 1 FROM users WHERE email = ?",
                (normalized_email,),
            ).fetchone()
        if existing_user is not None:
            self.send_json(409, {"error": "An account with that email already exists."})
            return

        configuration_error = smtp_configuration_error()
        if configuration_error:
            self.send_json(503, {"error": configuration_error})
            return

        salt = secrets.token_bytes(16)
        password_hash = hash_password(password, salt)
        challenge = secrets.token_urlsafe(32)
        verification_code = f"{secrets.randbelow(1_000_000):06d}"
        try:
            with database_connection() as connection:
                connection.execute("BEGIN IMMEDIATE")
                if not username_is_available(connection, name):
                    self.send_json(409, {"error": "That username is already taken."})
                    return
                cursor = connection.execute(
                    """
                    INSERT INTO users
                        (name, email, password_hash, password_salt, created_at, email_verified)
                    VALUES (?, ?, ?, ?, ?, ?)
                    RETURNING id
                    """,
                    (
                        name.strip(),
                        normalized_email,
                        password_hash,
                        salt,
                        int(time.time()),
                        0,
                    ),
                )
                user_id = cursor.fetchone()["id"]
                user = connection.execute(
                    "SELECT id, name, email FROM users WHERE id = ?", (user_id,)
                ).fetchone()
                connection.execute(
                    """
                    INSERT INTO email_verification_codes
                        (user_id, challenge_hash, code_hash, expires_at, last_sent_at)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (
                        user_id,
                        make_token_hash(challenge),
                        hash_login_code(challenge, verification_code),
                        int(time.time()) + REGISTRATION_CODE_LIFETIME,
                        int(time.time()),
                    ),
                )
        except DatabaseIntegrityError:
            self.send_json(409, {"error": "An account with that email already exists."})
            return

        try:
            send_email(
                normalized_email,
                "Your Nova Hive email verification code",
                (
                    f"Hello {name.strip()},\n\n"
                    f"Your Nova Hive verification code is: {verification_code}\n\n"
                    "Enter this six-digit code to verify your email and activate your account. "
                    "It expires in 10 minutes. If you did not create this account, ignore this email."
                ),
            )
        except (OSError, RuntimeError, smtplib.SMTPException):
            with database_connection() as connection:
                connection.execute("DELETE FROM users WHERE id = ?", (user["id"],))
            self.send_json(
                502,
                {"error": "We couldn't send the verification email. Check the SMTP settings and try again."},
            )
            return

        self.send_json(
            201,
            {"user": public_user(user), "requiresVerification": True, "challenge": challenge},
        )

    def login(self, payload):
        email = payload.get("email")
        password = payload.get("password")
        if not isinstance(email, str) or not isinstance(password, str):
            self.send_json(400, {"error": "Enter your email and password."})
            return
        normalized_email = email.strip().lower()
        if len(normalized_email) > 254 or not EMAIL_PATTERN.fullmatch(normalized_email):
            self.send_json(400, {"error": "Enter a valid email address."})
            return

        with database_connection() as connection:
            user = connection.execute(
                """
                SELECT id, name, email, password_hash, password_salt, email_verified
                FROM users WHERE email = ?
                """,
                (normalized_email,),
            ).fetchone()
        if user is None:
            self.send_json(401, {"error": "Invalid email or password."})
            return
        if len(password) > 128:
            self.send_json(401, {"error": "Invalid email or password."})
            return
        if not hmac.compare_digest(hash_password(password, user["password_salt"]), user["password_hash"]):
            self.send_json(401, {"error": "Invalid email or password."})
            return
        if not user["email_verified"]:
            self.send_json(403, {"error": "Verify your email address to activate your account before signing in."})
            return
        session_token = self.create_session(user["id"])
        remember = payload.get("remember") is True
        self.send_json(
            200,
            {"user": public_user(user)},
            [self.session_cookie(session_token, SESSION_LIFETIME if remember else None)],
        )

    def verify_email(self, payload):
        token = payload.get("token")
        if not isinstance(token, str) or not token or len(token) > 256:
            self.send_json(400, {"error": "This verification link is invalid or has expired."})
            return

        now = int(time.time())
        with database_connection() as connection:
            user = connection.execute(
                """
                SELECT users.id, users.name, users.email
                FROM auth_tokens
                JOIN users ON users.id = auth_tokens.user_id
                WHERE auth_tokens.token_hash = ?
                    AND auth_tokens.purpose = 'email-verification'
                    AND auth_tokens.expires_at > ?
                """,
                (make_token_hash(token), now),
            ).fetchone()
            if user is None:
                self.send_json(400, {"error": "This verification link is invalid or has expired."})
                return
            connection.execute("UPDATE users SET email_verified = 1 WHERE id = ?", (user["id"],))
            connection.execute(
                "DELETE FROM auth_tokens WHERE user_id = ? AND purpose = 'email-verification'",
                (user["id"],),
            )

        session_token = self.create_session(user["id"])
        self.send_json(
            200,
            {"user": public_user(user)},
            [self.session_cookie(session_token, SESSION_LIFETIME)],
        )

    def verify_registration_code(self, payload):
        email = payload.get("email")
        code = payload.get("code")
        challenge = payload.get("challenge")
        if (
            not isinstance(email, str)
            or len(email) > 254
            or not EMAIL_PATTERN.fullmatch(email.strip())
            or not isinstance(code, str)
            or not re.fullmatch(r"\d{6}", code)
            or not isinstance(challenge, str)
            or not challenge
            or len(challenge) > 256
        ):
            self.send_json(400, {"error": "Enter the email address and six-digit verification code."})
            return

        now = int(time.time())
        with database_connection() as connection:
            row = connection.execute(
                """
                SELECT users.id, users.name, users.email, email_verification_codes.code_hash,
                    email_verification_codes.expires_at, email_verification_codes.attempts
                FROM users
                JOIN email_verification_codes ON email_verification_codes.user_id = users.id
                WHERE users.email = ? AND users.email_verified = 0
                    AND email_verification_codes.challenge_hash = ?
                """,
                (email.strip().lower(), make_token_hash(challenge)),
            ).fetchone()
            if (
                row is None
                or row["expires_at"] <= now
                or row["attempts"] >= REGISTRATION_CODE_MAX_ATTEMPTS
            ):
                self.send_json(400, {"error": "This verification code is invalid or has expired. Create a new account to try again."})
                return

            submitted_hash = hash_login_code(challenge, code)
            if not hmac.compare_digest(submitted_hash, row["code_hash"]):
                connection.execute(
                    "UPDATE email_verification_codes SET attempts = attempts + 1 WHERE user_id = ?",
                    (row["id"],),
                )
                self.send_json(401, {"error": "That verification code is incorrect. Check your email and try again."})
                return

            connection.execute("UPDATE users SET email_verified = 1 WHERE id = ?", (row["id"],))
            connection.execute("DELETE FROM email_verification_codes WHERE user_id = ?", (row["id"],))

        session_token = self.create_session(row["id"])
        self.send_json(
            200,
            {"user": public_user(row)},
            [self.session_cookie(session_token, SESSION_LIFETIME)],
        )

    def resend_registration_code(self, payload):
        email = payload.get("email")
        challenge = payload.get("challenge")
        if (
            not isinstance(email, str)
            or len(email) > 254
            or not EMAIL_PATTERN.fullmatch(email.strip())
            or not isinstance(challenge, str)
            or not challenge
            or len(challenge) > 256
        ):
            self.send_json(400, {"error": "Enter a valid email address and request a new verification code."})
            return
        configuration_error = smtp_configuration_error()
        if configuration_error:
            self.send_json(503, {"error": configuration_error})
            return

        normalized_email = email.strip().lower()
        now = int(time.time())
        with database_connection() as connection:
            row = connection.execute(
                """
                SELECT users.id, users.name, users.email, email_verification_codes.resend_count,
                    email_verification_codes.last_sent_at
                FROM users
                JOIN email_verification_codes ON email_verification_codes.user_id = users.id
                WHERE users.email = ? AND users.email_verified = 0
                    AND email_verification_codes.challenge_hash = ?
                """,
                (normalized_email, make_token_hash(challenge)),
            ).fetchone()
        if row is None:
            self.send_json(404, {"error": "No unverified account was found for that email address."})
            return
        if row["resend_count"] >= REGISTRATION_CODE_MAX_RESENDS:
            self.send_json(429, {"error": "You've requested too many verification codes. Try again later."})
            return
        seconds_since_last_code = now - row["last_sent_at"]
        if seconds_since_last_code < REGISTRATION_CODE_RESEND_DELAY:
            retry_after = REGISTRATION_CODE_RESEND_DELAY - seconds_since_last_code
            self.send_json(
                429,
                {"error": "Please wait before requesting another verification code."},
                [("Retry-After", str(retry_after))],
            )
            return

        challenge = secrets.token_urlsafe(32)
        verification_code = f"{secrets.randbelow(1_000_000):06d}"
        try:
            send_email(
                row["email"],
                "Your new Nova Hive email verification code",
                (
                    f"Hello {row['name']},\n\n"
                    f"Your new Nova Hive verification code is: {verification_code}\n\n"
                    "Enter this six-digit code to verify your email and activate your account. "
                    "It expires in 10 minutes. If you did not create this account, ignore this email."
                ),
            )
        except (OSError, RuntimeError, smtplib.SMTPException):
            self.send_json(
                502,
                {"error": "We couldn't send a new verification code. Check the SMTP settings and try again."},
            )
            return

        with database_connection() as connection:
            connection.execute(
                """
                UPDATE email_verification_codes
                SET challenge_hash = ?, code_hash = ?, expires_at = ?, attempts = 0,
                    resend_count = resend_count + 1, last_sent_at = ?
                WHERE user_id = ?
                """,
                (
                    make_token_hash(challenge),
                    hash_login_code(challenge, verification_code),
                    now + REGISTRATION_CODE_LIFETIME,
                    now,
                    row["id"],
                ),
            )
        self.send_json(
            200,
            {"challenge": challenge, "message": f"A new verification code was sent to {mask_email(row['email'])}."},
        )

    def request_password_reset(self, payload):
        email = payload.get("email")
        if not isinstance(email, str) or len(email) > 254 or not EMAIL_PATTERN.fullmatch(email.strip()):
            self.send_json(400, {"error": "Enter a valid email address."})
            return

        normalized_email = email.strip().lower()
        with database_connection() as connection:
            user = connection.execute(
                "SELECT id, name, email FROM users WHERE email = ?",
                (normalized_email,),
            ).fetchone()
        if user is None:
            self.send_json(404, {"error": "No account was found for that email address. Check it or create an account."})
            return
        configuration_error = smtp_configuration_error()
        if configuration_error:
            self.send_json(503, {"error": configuration_error})
            return

        reset_email = user["email"]
        reset_name = user["name"]
        with database_connection() as connection:
            reset_token = create_auth_token(
                connection,
                user["id"],
                "password-reset",
                PASSWORD_RESET_LIFETIME,
            )

        if reset_token:
            reset_url = f"{PUBLIC_BASE_URL}/?reset={reset_token}"
            try:
                send_email(
                    reset_email,
                    "Reset your Nova Hive password",
                    (
                        f"Hello {reset_name},\n\n"
                        "Set a new password by opening this link:\n"
                        f"{reset_url}\n\n"
                        "This link expires in one hour. If you did not request a reset, ignore this email."
                    ),
                )
            except (OSError, RuntimeError, smtplib.SMTPException):
                with database_connection() as connection:
                    connection.execute(
                        "DELETE FROM auth_tokens WHERE token_hash = ?",
                        (make_token_hash(reset_token),),
                    )
                self.send_json(
                    502,
                    {"error": "We couldn't send the password reset email. Check the SMTP settings and try again."},
                )
                return

        self.send_json(
            200,
            {"message": "If an account exists for that email, a password reset link has been sent."},
        )

    def complete_password_reset(self, payload):
        token = payload.get("token")
        password = payload.get("password")
        if not isinstance(token, str) or not token or len(token) > 256:
            self.send_json(400, {"error": "This password reset link is invalid or has expired."})
            return
        password_error = new_password_validation_error(password)
        if password_error:
            self.send_json(400, {"error": password_error})
            return

        now = int(time.time())
        salt = secrets.token_bytes(16)
        password_hash = hash_password(password, salt)
        with database_connection() as connection:
            user = connection.execute(
                """
                SELECT users.id, users.name, users.email
                FROM auth_tokens
                JOIN users ON users.id = auth_tokens.user_id
                WHERE auth_tokens.token_hash = ?
                    AND auth_tokens.purpose = 'password-reset'
                    AND auth_tokens.expires_at > ?
                """,
                (make_token_hash(token), now),
            ).fetchone()
            if user is None:
                self.send_json(400, {"error": "This password reset link is invalid or has expired."})
                return
            connection.execute(
                """
                UPDATE users
                SET password_hash = ?, password_salt = ?
                WHERE id = ?
                """,
                (password_hash, salt, user["id"]),
            )
            connection.execute("DELETE FROM auth_tokens WHERE user_id = ?", (user["id"],))
            connection.execute("DELETE FROM sessions WHERE user_id = ?", (user["id"],))

        self.send_json(200, {"user": public_user(user)})

    def logout(self):
        token = None
        for item in self.headers.get("Cookie", "").split(";"):
            name, separator, value = item.strip().partition("=")
            if separator and name == SESSION_COOKIE:
                token = value
                break
        if token:
            with database_connection() as connection:
                connection.execute(
                    "DELETE FROM sessions WHERE token_hash = ?",
                    (hashlib.sha256(token.encode("ascii", errors="ignore")).digest(),),
                )
        self.send_json(
            200,
            {"user": None},
            [self.session_cookie("", 0)],
        )

    def log_message(self, format, *args):
        super().log_message(format, *args)

    def log_request(self, code="-", size="-"):
        if urlsplit(self.path).path == "/api/auth/google/callback":
            self.log_message(
                '"%s %s %s" %s %s',
                self.command,
                "/api/auth/google/callback",
                self.request_version,
                code,
                size,
            )
            return
        super().log_request(code, size)


if __name__ == "__main__":
    initialize_database()
    server = ThreadingHTTPServer((HOST, PORT), StorefrontHandler)
    print(f"Nova Hive is listening on {HOST}:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
