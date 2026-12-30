import http.cookiejar
import hashlib
import hmac
import json
import os
import re
import sqlite3
import subprocess
import sys
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from unittest.mock import patch

import server


def token_from_email(call_args, parameter):
    match = re.search(r"[?&]{}=([A-Za-z0-9_-]+)".format(parameter), call_args.args[2])
    if match is None:
        raise AssertionError("Expected a token link in the sent email")
    return match.group(1)


def code_from_email(call_args):
    match = re.search(r"verification (?:number|code) is: (\d{6})", call_args.args[2])
    if match is None:
        raise AssertionError("Expected a six-digit code in the sent email")
    return match.group(1)


class NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class AuthenticationTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory(dir=server.ROOT)
        server.DATABASE_PATH = Path(self.temp_dir.name) / "nova_hive.sqlite3"
        server.initialize_database()
        self.httpd = server.ThreadingHTTPServer(("127.0.0.1", 0), server.StorefrontHandler)
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()
        self.base_url = "http://127.0.0.1:{}".format(self.httpd.server_port)
        self.cookies = http.cookiejar.CookieJar()
        self.client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.cookies))

    def tearDown(self):
        self.httpd.shutdown()
        self.httpd.server_close()
        self.thread.join(timeout=5)
        self.temp_dir.cleanup()

    def request(self, path, payload=None, origin=None, extra_headers=None, method=None):
        body = None if payload is None else json.dumps(payload).encode("utf-8")
        headers = {}
        if payload is not None:
            headers["Content-Type"] = "application/json"
        if origin is not None:
            headers["Origin"] = origin
        if extra_headers:
            headers.update(extra_headers)
        request = urllib.request.Request(
            self.base_url + path,
            data=body,
            headers=headers,
            method=method,
        )
        try:
            response = self.client.open(request, timeout=5)
        except urllib.error.HTTPError as error:
            response = error
        content = response.read()
        if not content:
            result = {}
        elif "application/json" in response.headers.get("Content-Type", ""):
            result = json.loads(content)
        else:
            result = content.decode("utf-8", errors="replace")
        return response.status, result, response.headers

    def request_raw(self, path, body, extra_headers=None):
        headers = {"Content-Type": "application/json"}
        if extra_headers:
            headers.update(extra_headers)
        request = urllib.request.Request(
            self.base_url + path,
            data=body,
            headers=headers,
            method="POST",
        )
        try:
            response = self.client.open(request, timeout=5)
        except urllib.error.HTTPError as error:
            response = error
        content = response.read()
        result = json.loads(content) if content else {}
        return response.status, result, response.headers

    def request_without_redirect(self, path, extra_headers=None):
        headers = extra_headers or {}
        request = urllib.request.Request(self.base_url + path, headers=headers)
        client = urllib.request.build_opener(
            NoRedirectHandler(),
            urllib.request.HTTPCookieProcessor(self.cookies),
        )
        try:
            response = client.open(request, timeout=5)
        except urllib.error.HTTPError as error:
            response = error
        try:
            response.read()
            return response.status, response.headers
        finally:
            response.close()

    def create_verified_account(self, account):
        with patch("server.SMTP_HOST", "smtp.example.test"), patch(
            "server.SMTP_FROM", "shop@example.test"
        ), patch("server.send_email") as send_email:
            status, result, _ = self.request("/api/register", account, self.base_url)
            self.assertEqual(status, 201)
            self.assertTrue(result["requiresVerification"])
            code = code_from_email(send_email.call_args)
            status, result, headers = self.request(
                "/api/register/verify-code",
                {"email": account["email"], "challenge": result["challenge"], "code": code},
                self.base_url,
            )
            self.assertEqual(status, 200)
            self.assertIn("HttpOnly", headers["Set-Cookie"])
            return result["user"]

    def create_pending_order(self, email, payment_method="card"):
        self.create_verified_account(
            {
                "name": "Nova " + email.split("@", 1)[0],
                "email": email,
                "password": "A secure password1!",
            }
        )
        initialize_calls = []

        def initialize(path, payload=None):
            initialize_calls.append((path, payload))
            return {
                "authorization_url": "https://checkout.paystack.com/test-access-code",
                "reference": payload["reference"],
            }

        with patch("server.PAYSTACK_SECRET_KEY", "sk_test_nova_hive"), patch(
            "server.paystack_api_request", side_effect=initialize
        ):
            status, result, _ = self.request(
                "/api/payments/initialize",
                {
                    "payment_method": payment_method,
                    "address": "12 Market Road",
                    "items": [{"id": "travel-organizers", "quantity": 2, "price": 1}],
                },
                origin=self.base_url,
            )
        self.assertEqual(status, 201)
        return result, initialize_calls

    def test_health_endpoint_reports_database_readiness(self):
        status, result, _ = self.request("/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(result, {"status": "ok"})

    def test_production_server_binds_all_interfaces_even_with_local_host_override(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            environment = {
                "APP_ENV": "production",
                "HOST": "127.0.0.1",
                "PORT": "9123",
                "NOVA_HIVE_DATABASE": str(Path(temp_dir) / "nova_hive.sqlite3"),
            }
            for name in ("PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP"):
                if name in os.environ:
                    environment[name] = os.environ[name]

            result = subprocess.run(
                [sys.executable, "-c", "import server; print(server.HOST, server.PORT)"],
                cwd=server.ROOT,
                env=environment,
                capture_output=True,
                text=True,
                check=True,
            )

        self.assertEqual(result.stdout.strip(), "0.0.0.0 9123")

    def test_production_origin_is_accepted_through_trusted_proxy(self):
        production_origin = "https://nova-hive-nfzm.vercel.app"
        with patch.object(server, "PUBLIC_BASE_URL", production_origin), patch.object(
            server, "TRUST_PROXY", True
        ):
            status, result, headers = self.request(
                "/api/logout", {}, origin=production_origin
            )
        self.assertEqual(status, 200)
        self.assertEqual(result, {"user": None})
        self.assertIn("; Secure", headers["Set-Cookie"])

    def test_registration_login_session_and_logout(self):
        account = {"name": "Nova Shopper", "email": "SHOPPER@example.com", "password": "A secure password1!"}
        with patch("server.SMTP_HOST", "smtp.example.test"), patch(
            "server.SMTP_FROM", "shop@example.test"
        ), patch("server.send_email") as send_email:
            status, result, headers = self.request("/api/register", account, self.base_url)
            self.assertEqual(status, 201)
            self.assertEqual(result["user"]["email"], "shopper@example.com")
            self.assertTrue(result["requiresVerification"])
            self.assertNotIn("Set-Cookie", headers)
            registration_challenge = result["challenge"]

        with server.database_connection() as connection:
            password_hash, = connection.execute(
                "SELECT password_hash FROM users WHERE email = ?",
                ("shopper@example.com",),
            ).fetchone()
        self.assertNotEqual(password_hash, b"A secure password1!")

        status, _, _ = self.request(
            "/api/login",
            {"email": "shopper@example.com", "password": "A secure password1!"},
            self.base_url,
        )
        self.assertEqual(status, 403)

        registration_code = code_from_email(send_email.call_args)
        status, _, _ = self.request(
            "/api/register/verify-code",
            {
                "email": "shopper@example.com",
                "challenge": registration_challenge,
                "code": "000000" if registration_code != "000000" else "000001",
            },
            self.base_url,
        )
        self.assertEqual(status, 401)
        with server.database_connection() as connection:
            connection.execute(
                "UPDATE email_verification_codes SET last_sent_at = ? WHERE user_id = 1",
                (int(time.time()) - 31,),
            )
        with patch("server.SMTP_HOST", "smtp.example.test"), patch(
            "server.SMTP_FROM", "shop@example.test"
        ), patch("server.send_email") as send_email:
            status, resend_result, _ = self.request(
                "/api/register/resend-code",
                {"email": "shopper@example.com", "challenge": registration_challenge},
                self.base_url,
            )
            self.assertEqual(status, 200)
            new_registration_code = code_from_email(send_email.call_args)
        status, _, _ = self.request(
            "/api/register/verify-code",
            {
                "email": "shopper@example.com",
                "challenge": registration_challenge,
                "code": registration_code,
            },
            self.base_url,
        )
        self.assertEqual(status, 400)
        status, _, headers = self.request(
            "/api/register/verify-code",
            {
                "email": "shopper@example.com",
                "challenge": resend_result["challenge"],
                "code": new_registration_code,
            },
            self.base_url,
        )
        self.assertEqual(status, 200)
        self.assertIn("HttpOnly", headers["Set-Cookie"])
        self.assertIn("SameSite=Lax", headers["Set-Cookie"])

        status, result, _ = self.request("/api/me")
        self.assertEqual(status, 200)
        self.assertEqual(result["user"]["name"], "Nova Shopper")
        status, _, _ = self.request("/api/logout", {}, self.base_url)
        self.assertEqual(status, 200)

        status, wrong_credentials, _ = self.request(
            "/api/login",
            {"email": "SHOPPER@example.com", "password": "wrong password"},
            self.base_url,
        )
        self.assertEqual(status, 401)

        status, missing_account, _ = self.request(
            "/api/login",
            {"email": "missing@example.com", "password": "A secure password1!"},
            self.base_url,
        )
        self.assertEqual(status, 401)
        self.assertEqual(missing_account["error"], wrong_credentials["error"])
        self.assertEqual(missing_account["error"], "Invalid email or password.")

        with patch("server.send_email") as send_email:
            status, result, headers = self.request(
                "/api/login",
                {"email": "SHOPPER@example.com", "password": "A secure password1!"},
                self.base_url,
            )
            self.assertEqual(status, 200)
            self.assertEqual(result["user"]["id"], 1)
            self.assertIn("HttpOnly", headers["Set-Cookie"])
            self.assertIn("SameSite=Lax", headers["Set-Cookie"])
            self.assertNotIn("Max-Age=", headers["Set-Cookie"])
            self.assertNotIn("requiresCode", result)
            send_email.assert_not_called()

        status, _, _ = self.request("/api/logout", {}, self.base_url)
        self.assertEqual(status, 200)
        status, _, headers = self.request(
            "/api/login",
            {
                "email": "SHOPPER@example.com",
                "password": "A secure password1!",
                "remember": True,
            },
            self.base_url,
        )
        self.assertEqual(status, 200)
        self.assertIn(f"Max-Age={server.SESSION_LIFETIME}", headers["Set-Cookie"])
        self.assertIn("HttpOnly", headers["Set-Cookie"])
        self.request("/api/logout", {}, self.base_url)
        status, result, _ = self.request("/api/me")
        self.assertIsNone(result["user"])

    def test_rejects_duplicate_account_invalid_password_and_cross_origin(self):
        account = {"name": "Nova Shopper", "email": "shopper@example.com", "password": "A secure password1!"}
        self.create_verified_account(account)
        self.assertEqual(self.request("/api/register", account, self.base_url)[0], 409)
        self.assertEqual(
            self.request(
                "/api/register",
                {"name": "Nova Shopper", "email": "other@example.com", "password": "short"},
                self.base_url,
            )[0],
            400,
        )
        self.assertEqual(self.request("/api/logout", {}, "http://attacker.example")[0], 403)

    def test_registration_rejects_passwords_missing_required_character_classes(self):
        weak_passwords = (
            "lowercase1!",
            "UPPERCASE1!",
            "NoDigits!!",
            "NoSymbol123",
        )
        for index, password in enumerate(weak_passwords):
            status, result, _ = self.request(
                "/api/register",
                {
                    "name": "Nova Shopper",
                    "email": "weak{}@example.com".format(index),
                    "password": password,
                },
                self.base_url,
            )
            self.assertEqual(status, 400)
            self.assertIn("uppercase letter", result["error"])

    def test_password_reset_rejects_passwords_missing_required_character_classes(self):
        status, result, _ = self.request(
            "/api/password-reset/complete",
            {"token": "not-used", "password": "lowercase1!"},
            self.base_url,
        )
        self.assertEqual(status, 400)
        self.assertIn("uppercase letter", result["error"])

    def test_static_server_does_not_expose_database_files(self):
        private_directory = Path(self.temp_dir.name).name
        status, _, _ = self.request("/{}/nova_hive.sqlite3".format(private_directory))
        self.assertEqual(status, 404)
        status, _, _ = self.request("/{}/".format(private_directory))
        self.assertEqual(status, 404)
        with tempfile.TemporaryDirectory(dir=server.ROOT / "data") as data_directory:
            private_file = Path(data_directory) / "nova_hive.sqlite3"
            private_file.write_bytes(b"private test data")
            private_path = private_file.relative_to(server.ROOT).as_posix()
            status, _, _ = self.request("/" + private_path)
            self.assertEqual(status, 404)

    def test_dashboard_is_available_to_guests_and_signed_in_users(self):
        self.assertIsNone(self.request("/api/me")[1]["user"])
        for path in ("/dashboard.html", "/dash%62oard.html"):
            status, content, _ = self.request(path)
            self.assertEqual(status, 200)
            self.assertIn('data-product-grid', content)

        self.create_verified_account(
            {"name": "Nova Shopper", "email": "dashboard@example.com", "password": "A secure password1!"}
        )
        status, content, _ = self.request("/dashboard.html")
        self.assertEqual(status, 200)
        self.assertIn('data-cart-panel', content)
        self.assertIn('data-address-dialog', content)
        self.assertIn('data-payment-status-dialog', content)
        self.assertIn('data-payment-status-orders', content)
        self.assertIn('data-payment-method', content)
        self.assertNotIn('data-card-number', content)
        self.assertNotIn('data-card-cvc', content)
        self.assertNotIn('data-bank-receipt', content)
        self.assertIn('Paystack', content)
        self.assertIn('data-orders-grid', content)
        self.assertIn('data-first-name-dialog', content)
        self.assertIn('data-profile-completion-dialog', content)
        self.assertIn("Welcome to NovaHive!", content)
        self.assertIn("Complete Your Profile", content)

    def test_paystack_initialization_uses_server_prices_and_persists_pending_order(self):
        status, result, _ = self.request(
            "/api/payments/initialize",
            {
                "payment_method": "card",
                "address": "12 Market Road",
                "items": [{"id": "travel-organizers", "quantity": 1}],
            },
            origin=self.base_url,
        )
        self.assertEqual(status, 401)

        result, calls = self.create_pending_order("payments@example.com")
        endpoint, payload = calls[0]
        self.assertEqual(endpoint, "/transaction/initialize")
        self.assertEqual(payload["amount"], 2500000)
        self.assertEqual(payload["currency"], "NGN")
        self.assertEqual(payload["channels"], ["card"])
        self.assertEqual(payload["email"], "payments@example.com")
        self.assertEqual(result["status"], "pending")
        self.assertEqual(result["amountMinor"], 2500000)

        status, orders, _ = self.request("/api/orders")
        self.assertEqual(status, 200)
        self.assertEqual(len(orders["orders"]), 1)
        order = orders["orders"][0]
        self.assertEqual(order["reference"], result["reference"])
        self.assertEqual(order["status"], "pending")
        self.assertEqual(order["items"][0]["price"], 12500)

    def test_payment_verification_checks_amount_and_maps_failed_and_abandoned(self):
        result, _ = self.create_pending_order("verify@example.com")
        reference = result["reference"]
        with patch("server.PAYSTACK_SECRET_KEY", "sk_test_nova_hive"), patch(
            "server.paystack_api_request",
            return_value={
                "reference": reference,
                "amount": 2500001,
                "currency": "NGN",
                "status": "success",
            },
        ):
            status, response, _ = self.request(
                "/api/payments/verify",
                {"reference": reference},
                origin=self.base_url,
            )
        self.assertEqual(status, 409)
        self.assertIn("amount", response["error"])
        status, orders, _ = self.request("/api/orders")
        self.assertEqual(status, 200)
        self.assertEqual(orders["orders"][0]["status"], "pending")

        with patch("server.PAYSTACK_SECRET_KEY", "sk_test_nova_hive"), patch(
            "server.paystack_api_request",
            return_value={
                "reference": reference,
                "amount": 2500000,
                "currency": "NGN",
                "status": "failed",
            },
        ):
            status, response, _ = self.request(
                "/api/payments/verify",
                {"reference": reference},
                origin=self.base_url,
            )
        self.assertEqual(status, 200)
        self.assertEqual(response["order"]["status"], "failed")

        cancelled, _ = self.create_pending_order("cancelled@example.com")
        with patch("server.PAYSTACK_SECRET_KEY", "sk_test_nova_hive"), patch(
            "server.paystack_api_request",
            return_value={
                "reference": cancelled["reference"],
                "amount": 2500000,
                "currency": "NGN",
                "status": "abandoned",
            },
        ):
            status, response, _ = self.request(
                "/api/payments/verify",
                {"reference": cancelled["reference"]},
                origin=self.base_url,
            )
        self.assertEqual(status, 200)
        self.assertEqual(response["order"]["status"], "cancelled")

    def test_paystack_bank_transfer_webhook_requires_signature_and_verifies_transaction(self):
        result, calls = self.create_pending_order(
            "bank-transfer@example.com", payment_method="bank-transfer"
        )
        self.assertEqual(calls[0][1]["channels"], ["bank_transfer"])
        reference = result["reference"]
        secret = "sk_test_nova_hive"
        body = json.dumps(
            {"event": "charge.success", "data": {"reference": reference}}
        ).encode("utf-8")
        signature = hmac.new(secret.encode("utf-8"), body, hashlib.sha512).hexdigest()

        with patch("server.PAYSTACK_SECRET_KEY", secret), patch(
            "server.paystack_api_request"
        ) as verify_transaction:
            status, _, _ = self.request_raw(
                "/api/payments/paystack/webhook",
                body,
                {"x-paystack-signature": "invalid"},
            )
            self.assertEqual(status, 401)
            verify_transaction.assert_not_called()

            verify_transaction.return_value = {
                "reference": reference,
                "amount": 2500000,
                "currency": "NGN",
                "status": "success",
            }
            status, response, _ = self.request_raw(
                "/api/payments/paystack/webhook",
                body,
                {"x-paystack-signature": signature},
            )
        self.assertEqual(status, 200)
        self.assertEqual(response["status"], "paid")
        verify_transaction.assert_called_once_with(
            "/transaction/verify/" + reference
        )

        status, orders, _ = self.request("/api/orders")
        self.assertEqual(status, 200)
        self.assertEqual(orders["orders"][0]["status"], "paid")

    def test_profile_requires_authentication_and_saves_validated_fields(self):
        status, result, _ = self.request("/api/profile")
        self.assertEqual(status, 401)
        self.assertIn("Sign in", result["error"])

        self.create_verified_account(
            {"name": "Nova Shopper", "email": "profile@example.com", "password": "A secure password1!"}
        )
        status, result, _ = self.request("/api/profile")
        self.assertEqual(status, 200)
        self.assertEqual(result["profile"]["name"], "Nova Shopper")
        self.assertEqual(result["profile"]["surname"], "")
        self.assertEqual(result["profile"]["email"], "profile@example.com")

        profile_image = (
            "data:image/png;base64,"
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l7sAAAAASUVORK5CYII="
        )
        status, result, _ = self.request(
            "/api/profile",
            {
                "name": "NovaMember",
                "surname": "Shopper",
                "phone": "+234 800 000 0000",
                "address": "12 Market Road",
                "gender": "prefer-not-to-say",
                "profile_image": profile_image,
            },
            origin=self.base_url,
            method="PUT",
        )
        self.assertEqual(status, 200)
        self.assertEqual(result["profile"]["name"], "NovaMember")
        self.assertEqual(result["profile"]["surname"], "Shopper")
        self.assertEqual(result["profile"]["address"], "12 Market Road")
        self.assertEqual(result["profile"]["profile_image"], profile_image)
        self.assertEqual(self.request("/api/me")[1]["user"]["name"], "NovaMember")
        status, result, _ = self.request(
            "/api/profile",
            {
                "name": "NovaMember",
                "surname": "",
                "phone": "",
                "address": "",
                "gender": "invalid",
                "profile_image": "",
            },
            origin=self.base_url,
            method="PUT",
        )
        self.assertEqual(status, 400)
        self.assertIn("gender", result["error"])
        self.assertEqual(
            self.request(
                "/api/profile",
                {"name": "Attacker"},
                origin="http://attacker.example",
                method="PUT",
            )[0],
            403,
        )

        with patch("server.SMTP_HOST", "smtp.example.test"), patch(
            "server.SMTP_FROM", "shop@example.test"
        ), patch("server.send_email") as send_email:
            status, result, _ = self.request(
                "/api/profile/email",
                {"email": "new-profile@example.com"},
                origin=self.base_url,
            )
            self.assertEqual(status, 200)
            self.assertTrue(result["requiresVerification"])
            verification_code = code_from_email(send_email.call_args)
            status, result, _ = self.request(
                "/api/profile/email/verify",
                {"challenge": result["challenge"], "code": verification_code},
                origin=self.base_url,
            )
        self.assertEqual(status, 200)
        self.assertEqual(result["profile"]["email"], "new-profile@example.com")
        self.assertEqual(
            self.request("/api/me")[1]["user"]["email"],
            "new-profile@example.com",
        )

    def test_username_save_requires_authentication_and_rejects_duplicates(self):
        self.create_verified_account(
            {"name": "Nova Shopper", "email": "username@example.com", "password": "A secure password1!"}
        )
        status, result, _ = self.request(
            "/api/username",
            {"username": "NovaMember"},
            origin=self.base_url,
        )
        self.assertEqual(status, 200)
        self.assertEqual(result["profile"]["name"], "NovaMember")

        self.create_verified_account(
            {"name": "Second User", "email": "second-username@example.com", "password": "A secure password1!"}
        )
        status, result, _ = self.request(
            "/api/username",
            {"username": "novamember"},
            origin=self.base_url,
        )
        self.assertEqual(status, 409)
        self.assertIn("already taken", result["error"])

        status, result, _ = self.request(
            "/api/profile",
            {
                "name": "NOVAMEMBER",
                "surname": "",
                "phone": "",
                "address": "",
                "gender": "",
                "profile_image": "",
            },
            origin=self.base_url,
            method="PUT",
        )
        self.assertEqual(status, 409)
        self.assertIn("already taken", result["error"])

        with patch("server.SMTP_HOST", "smtp.example.test"), patch(
            "server.SMTP_FROM", "shop@example.test"
        ), patch("server.send_email"):
            status, result, _ = self.request(
                "/api/register",
                {
                    "name": "NOVAMEMBER",
                    "email": "duplicate-username@example.com",
                    "password": "A secure password1!",
                },
                origin=self.base_url,
            )
        self.assertEqual(status, 409)
        self.assertIn("already taken", result["error"])

        status, result, _ = self.request(
            "/api/username",
            {"username": ""},
            origin=self.base_url,
        )
        self.assertEqual(status, 400)
        self.assertIn("1 and 60", result["error"])

        self.request("/api/logout", {}, self.base_url)
        status, result, _ = self.request(
            "/api/username",
            {"username": "Guest User"},
            origin=self.base_url,
        )
        self.assertEqual(status, 401)
        self.assertIn("Sign in", result["error"])

    def test_language_region_preferences_require_authentication_and_persist(self):
        status, result, _ = self.request("/api/preferences")
        self.assertEqual(status, 401)
        self.assertIn("Sign in", result["error"])

        account = {
            "name": "Locale Shopper",
            "email": "locale@example.com",
            "password": "A secure password1!",
        }
        self.create_verified_account(account)
        status, result, _ = self.request("/api/preferences")
        self.assertEqual(status, 200)
        self.assertEqual(
            result["preferences"],
            {"language": "en", "country": "NG", "currency": "NGN", "time_zone": ""},
        )

        preferences = {
            "language": "fr",
            "country": "GB",
            "currency": "GBP",
            "time_zone": "Africa/Lagos",
        }
        status, result, _ = self.request(
            "/api/preferences",
            preferences,
            origin=self.base_url,
            method="PUT",
        )
        self.assertEqual(status, 200)
        self.assertEqual(result["preferences"], preferences)
        status, result, _ = self.request("/api/preferences")
        self.assertEqual(status, 200)
        self.assertEqual(result["preferences"], preferences)
        self.request("/api/logout", {}, origin=self.base_url)
        status, result, _ = self.request(
            "/api/login",
            {"email": account["email"], "password": account["password"]},
            origin=self.base_url,
        )
        self.assertEqual(status, 200)
        status, result, _ = self.request("/api/preferences")
        self.assertEqual(status, 200)
        self.assertEqual(result["preferences"], preferences)

        for key, invalid_value in (
            ("language", "ar"),
            ("language", "de"),
            ("country", "ZZ"),
            ("currency", "JPY"),
            ("time_zone", "../invalid"),
        ):
            invalid_preferences = dict(preferences)
            invalid_preferences[key] = invalid_value
            status, result, _ = self.request(
                "/api/preferences",
                invalid_preferences,
                origin=self.base_url,
                method="PUT",
            )
            self.assertEqual(status, 400, key)
            self.assertIn("Choose", result["error"])

        status, result, _ = self.request(
            "/api/preferences",
            preferences,
            origin="https://attacker.example",
            method="PUT",
        )
        self.assertEqual(status, 403)
        self.assertIn("Cross-origin", result["error"])

    def test_exchange_rate_endpoint_returns_live_rates_and_surfaces_failures(self):
        rates = {
            "base": "NGN",
            "rates": {"USD": 0.0006, "GBP": 0.0005, "EUR": 0.00055},
            "updated": "Wed, 23 Dec 2026 00:00:01 +0000",
            "source": "open.er-api.com",
        }
        with patch("server.current_exchange_rates", return_value=rates):
            status, result, _ = self.request("/api/exchange-rates")
        self.assertEqual(status, 200)
        self.assertEqual(result, rates)

        with patch(
            "server.current_exchange_rates",
            side_effect=RuntimeError("Live exchange rates are temporarily unavailable."),
        ):
            status, result, _ = self.request("/api/exchange-rates")
        self.assertEqual(status, 502)
        self.assertIn("unavailable", result["error"])

    def test_existing_database_is_migrated_without_changing_existing_accounts(self):
        old_database = Path(self.temp_dir.name) / "older-schema.sqlite3"
        original_database = server.DATABASE_PATH
        server.DATABASE_PATH = old_database
        try:
            with sqlite3.connect(old_database) as connection:
                connection.execute(
                    """
                    CREATE TABLE users (
                        id INTEGER PRIMARY KEY,
                        name TEXT NOT NULL,
                        email TEXT NOT NULL UNIQUE,
                        password_hash BLOB NOT NULL,
                        password_salt BLOB NOT NULL,
                        created_at INTEGER NOT NULL
                    )
                    """
                )
                connection.execute(
                    """
                    INSERT INTO users (name, email, password_hash, password_salt, created_at)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    ("Existing Shopper", "existing@example.com", b"hash", b"salt", 1),
                )
            connection.close()

            server.initialize_database()

            with server.database_connection() as connection:
                connection.execute(
                    "UPDATE users SET language = 'ar' WHERE email = ?",
                    ("existing@example.com",),
                )

            server.initialize_database()

            with server.database_connection() as connection:
                user = connection.execute(
                    """
                    SELECT name, email, email_verified, language, country, currency, time_zone
                    FROM users WHERE email = ?
                    """,
                    ("existing@example.com",),
                ).fetchone()
            self.assertEqual(user["name"], "Existing Shopper")
            self.assertEqual(user["email_verified"], 1)
            self.assertEqual(user["language"], "en")
            self.assertEqual(user["country"], "NG")
            self.assertEqual(user["currency"], "NGN")
            self.assertEqual(user["time_zone"], "")
        finally:
            server.DATABASE_PATH = original_database

    def test_registration_requires_smtp_configuration(self):
        with patch.object(server, "SMTP_HOST", ""), patch.object(server, "SMTP_FROM", ""):
            status, result, _ = self.request(
                "/api/register",
                {"name": "Nova Shopper", "email": "verify@example.com", "password": "A secure password1!"},
                self.base_url,
            )
        self.assertEqual(status, 503)
        self.assertIn("SMTP_HOST and SMTP_FROM", result["error"])
        with server.database_connection() as connection:
            user = connection.execute(
                "SELECT id FROM users WHERE email = ?",
                ("verify@example.com",),
            ).fetchone()
        self.assertIsNone(user)

    def test_registration_rejects_incomplete_smtp_authentication(self):
        with patch.object(server, "SMTP_HOST", "smtp.example.test"), patch.object(
            server, "SMTP_FROM", "shop@example.test"
        ), patch.object(server, "SMTP_USERNAME", "shop@example.test"), patch.object(
            server, "SMTP_PASSWORD", ""
        ):
            status, result, _ = self.request(
                "/api/register",
                {"name": "Nova Shopper", "email": "verify@example.com", "password": "A secure password1!"},
                self.base_url,
            )
        self.assertEqual(status, 503)
        self.assertIn("Set both SMTP_USERNAME and SMTP_PASSWORD", result["error"])

    def test_google_sign_in_creates_verified_user_and_session(self):
        identity = {
            "sub": "google-user-123",
            "email": "Google.Member@example.com",
            "email_verified": True,
            "name": "Google Member",
        }
        with patch.object(server, "GOOGLE_CLIENT_ID", "client-id"), patch.object(
            server, "GOOGLE_CLIENT_SECRET", "client-secret"
        ), patch.object(server, "PUBLIC_BASE_URL", self.base_url), patch(
            "server.exchange_google_code", return_value=identity
        ) as exchange:
            status, headers = self.request_without_redirect("/api/auth/google/start")
            self.assertEqual(status, 302)
            authorization = parse_qs(urlsplit(headers["Location"]).query)
            self.assertEqual(authorization["client_id"], ["client-id"])
            self.assertEqual(authorization["code_challenge_method"], ["S256"])
            state = authorization["state"][0]
            self.assertIn("HttpOnly", headers["Set-Cookie"])
            self.assertIn("SameSite=Lax", headers["Set-Cookie"])

            status, headers = self.request_without_redirect(
                "/api/auth/google/callback?code=mock-code&state=" + state
            )
            self.assertEqual(status, 302)
            self.assertEqual(headers["Location"], "/dashboard.html")
            self.assertIn("HttpOnly", headers["Set-Cookie"])
            self.assertEqual(exchange.call_args.args[0], "mock-code")
            self.assertGreaterEqual(len(exchange.call_args.args[1]), 43)

        status, result, _ = self.request("/api/me")
        self.assertEqual(status, 200)
        self.assertEqual(result["user"]["email"], "google.member@example.com")
        with server.database_connection() as connection:
            user = connection.execute(
                "SELECT name, email_verified FROM users WHERE email = ?",
                ("google.member@example.com",),
            ).fetchone()
            linked_account = connection.execute(
                "SELECT google_subject FROM google_accounts WHERE user_id = ?",
                (result["user"]["id"],),
            ).fetchone()
        self.assertEqual(user["name"], "Google Member")
        self.assertEqual(user["email_verified"], 1)
        self.assertEqual(linked_account["google_subject"], "google-user-123")

        status, _, _ = self.request("/api/logout", {}, self.base_url)
        self.assertEqual(status, 200)
        self.assertIsNone(self.request("/api/me")[1]["user"])

    def test_google_sign_in_links_existing_member_and_rejects_unverified_email(self):
        existing = self.create_verified_account(
            {"name": "Existing Member", "email": "member@example.com", "password": "Secure password1!"}
        )
        identity = {
            "sub": "google-existing-123",
            "email": "MEMBER@example.com",
            "email_verified": True,
            "name": "Different Google Display Name",
        }
        with patch.object(server, "GOOGLE_CLIENT_ID", "client-id"), patch.object(
            server, "GOOGLE_CLIENT_SECRET", "client-secret"
        ), patch.object(server, "PUBLIC_BASE_URL", self.base_url), patch(
            "server.exchange_google_code", return_value=identity
        ):
            status, headers = self.request_without_redirect("/api/auth/google/start")
            self.assertEqual(status, 302)
            state = parse_qs(urlsplit(headers["Location"]).query)["state"][0]
            status, headers = self.request_without_redirect(
                "/api/auth/google/callback?code=mock-code&state=" + state
            )
            self.assertEqual(status, 302)
            self.assertEqual(headers["Location"], "/dashboard.html")

        self.assertEqual(self.request("/api/me")[1]["user"]["id"], existing["id"])
        with server.database_connection() as connection:
            self.assertEqual(
                connection.execute("SELECT COUNT(*) FROM users").fetchone()[0],
                1,
            )
            self.assertEqual(
                connection.execute(
                    "SELECT google_subject FROM google_accounts WHERE user_id = ?",
                    (existing["id"],),
                ).fetchone()[0],
                "google-existing-123",
            )

        self.cookies.clear()
        unverified_identity = dict(identity, sub="google-unverified-123", email="unverified@example.com")
        unverified_identity["email_verified"] = False
        with patch.object(server, "GOOGLE_CLIENT_ID", "client-id"), patch.object(
            server, "GOOGLE_CLIENT_SECRET", "client-secret"
        ), patch.object(server, "PUBLIC_BASE_URL", self.base_url), patch(
            "server.exchange_google_code", return_value=unverified_identity
        ):
            status, headers = self.request_without_redirect("/api/auth/google/start")
            state = parse_qs(urlsplit(headers["Location"]).query)["state"][0]
            status, headers = self.request_without_redirect(
                "/api/auth/google/callback?code=mock-code&state=" + state
            )
            self.assertEqual(status, 302)
            self.assertIn("reason=unverified-email", headers["Location"])
        with server.database_connection() as connection:
            self.assertIsNone(
                connection.execute(
                    "SELECT id FROM users WHERE email = ?",
                    ("unverified@example.com",),
                ).fetchone()
            )

    def test_google_sign_in_requires_configuration_and_valid_state(self):
        with patch.object(server, "GOOGLE_CLIENT_ID", ""), patch.object(
            server, "GOOGLE_CLIENT_SECRET", ""
        ):
            status, headers = self.request_without_redirect("/api/auth/google/start")
        self.assertEqual(status, 302)
        self.assertIn("reason=not-configured", headers["Location"])

        with patch.object(server, "GOOGLE_CLIENT_ID", "client-id"), patch.object(
            server, "GOOGLE_CLIENT_SECRET", "client-secret"
        ), patch.object(server, "PUBLIC_BASE_URL", self.base_url):
            status, headers = self.request_without_redirect("/api/auth/google/start")
            self.assertEqual(status, 302)
            valid_state = parse_qs(urlsplit(headers["Location"]).query)["state"][0]
            status, headers = self.request_without_redirect(
                "/api/auth/google/callback?code=mock-code&state=invalid-state"
            )
        self.assertEqual(status, 302)
        self.assertIn("reason=invalid-state", headers["Location"])
        with server.database_connection() as connection:
            self.assertIsNone(
                connection.execute(
                    "SELECT id FROM users WHERE email = ?",
                    ("google.member@example.com",),
                ).fetchone()
            )
            self.assertIsNotNone(
                connection.execute(
                    "SELECT state_hash FROM google_oauth_states WHERE state_hash = ?",
                    (server.make_token_hash(valid_state),),
                ).fetchone()
            )

    def test_local_environment_file_load_preserves_existing_environment(self):
        environment_file = Path(self.temp_dir.name) / ".env"
        environment_file.write_text(
            "# SMTP settings\n"
            "SMTP_HOST=smtp.from-file.example\n"
            'SMTP_FROM="shop@example.test"\n'
            "export SMTP_PASSWORD=app-password # comment\n",
            encoding="utf-8",
        )
        with patch.dict(os.environ, {"SMTP_HOST": "smtp.from-process.example"}, clear=True):
            server.load_environment_file(environment_file)
            self.assertEqual(os.environ["SMTP_HOST"], "smtp.from-process.example")
            self.assertEqual(os.environ["SMTP_FROM"], "shop@example.test")
            self.assertEqual(os.environ["SMTP_PASSWORD"], "app-password")

    def test_password_reset_invalidates_existing_sessions(self):
        self.create_verified_account(
            {"name": "Nova Shopper", "email": "reset@example.com", "password": "Old secure password1!"}
        )
        with patch("server.SMTP_HOST", "smtp.example.test"), patch("server.SMTP_FROM", "shop@example.test"), patch(
            "server.send_email"
        ) as send_email:
            status, result, _ = self.request(
                "/api/password-reset",
                {"email": "missing@example.com"},
                self.base_url,
            )
            self.assertEqual(status, 404)
            self.assertIn("No account was found", result["error"])
            self.assertEqual(send_email.call_count, 0)

            status, _, _ = self.request(
                "/api/password-reset",
                {"email": "reset@example.com"},
                self.base_url,
            )
            self.assertEqual(status, 200)
            token = token_from_email(send_email.call_args, "reset")

            status, result, _ = self.request(
                "/api/password-reset/complete",
                {"token": token, "password": "New secure password1!"},
                self.base_url,
            )
            self.assertEqual(status, 200)
            self.assertEqual(result["user"]["email"], "reset@example.com")
            self.assertIsNone(self.request("/api/me")[1]["user"])

            self.assertEqual(
                self.request(
                    "/api/login",
                    {"email": "reset@example.com", "password": "Old secure password1!"},
                    self.base_url,
                )[0],
                401,
            )
            self.assertEqual(
                self.request(
                    "/api/login",
                    {"email": "reset@example.com", "password": "New secure password1!"},
                    self.base_url,
                )[0],
                200,
            )

    def test_login_rate_limit_returns_retry_after(self):
        self.create_verified_account(
            {"name": "Nova Shopper", "email": "limit@example.com", "password": "A secure password1!"}
        )
        for _ in range(5):
            status, _, _ = self.request(
                "/api/login",
                {"email": "limit@example.com", "password": "wrong password"},
                self.base_url,
            )
            self.assertEqual(status, 401)

        status, _, headers = self.request(
            "/api/login",
            {"email": "limit@example.com", "password": "A secure password1!"},
            self.base_url,
        )
        self.assertEqual(status, 429)
        self.assertGreater(int(headers["Retry-After"]), 0)

    def test_reverse_proxy_rate_limits_use_validated_client_ip(self):
        with patch("server.TRUST_PROXY", True):
            for _ in range(5):
                status, _, _ = self.request(
                    "/api/register",
                    {},
                    self.base_url,
                    {"X-Real-IP": "198.51.100.10"},
                )
                self.assertEqual(status, 400)

            status, _, _ = self.request(
                "/api/register",
                {},
                self.base_url,
                {"X-Real-IP": "198.51.100.10"},
            )
            self.assertEqual(status, 429)

            status, _, _ = self.request(
                "/api/register",
                {},
                self.base_url,
                {"X-Real-IP": "198.51.100.11"},
            )
            self.assertEqual(status, 400)

            for _ in range(5):
                status, _, _ = self.request(
                    "/api/register",
                    {},
                    self.base_url,
                    {"X-Real-IP": "not-an-ip"},
                )
                self.assertEqual(status, 400)

            status, _, _ = self.request(
                "/api/register",
                {},
                self.base_url,
                {"X-Real-IP": "not-an-ip"},
            )
            self.assertEqual(status, 429)


if __name__ == "__main__":
    unittest.main()
