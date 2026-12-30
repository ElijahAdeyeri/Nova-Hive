# Nova Hive setup

The storefront includes a Python backend for account registration, email verification, sign-in, sessions, logout, and password recovery. Local development uses SQLite and Python's standard library. Production can use PostgreSQL by setting the server-only `DATABASE_URL`; install the PostgreSQL driver with `python -m pip install -r requirements.txt`.

## Run locally

1. Install Python 3.10 or newer if it is not already installed.
2. From this folder, run `python server.py` (on Windows, `py server.py` also works).
3. Open `http://127.0.0.1:8000` in your browser. Keep the terminal running while you use the site. Do not open the HTML files directly from disk or use VS Code Live Server; those options serve the pages without the authentication API.

The shopping dashboard at `http://127.0.0.1:8000/dashboard.html` is available without signing in. Account-specific authentication features still require an account.

When first opened over HTTPS or localhost while online, Nova Hive caches its storefront pages and local assets. After that first visit, the home, About, and dashboard pages can load offline. Sign-in, account changes, and other backend API actions still require a connection; they continue to use real backend responses.

The server creates `data/nova_hive.sqlite3` automatically when `DATABASE_URL` is unset. Set `NOVA_HIVE_DATABASE` to change the local SQLite path, or set `HOST` and `PORT` to change the listening address. In production, `DATABASE_URL` is required; the server will not silently fall back to SQLite on temporary hosting storage.

## Production deployment

The Vercel project serves the static storefront and a small Node.js API proxy; it does not run this project's `server.py` as a persistent HTTP server. The frontend calls same-origin `/api/...` URLs. The `/api/:path*` rewrite sends those requests to `api/index.js`, which forwards them to the origin configured in Vercel's `NOVA_HIVE_API_ORIGIN` environment variable, preserving the session cookie and proxy headers. If the origin is missing or invalid, the proxy returns an explicit 503 response. For local development, the Python server continues to serve the frontend and API together.

The homepage, About page, and dashboard remain usable without an account. Authentication and other account features use the backend API, with request failures reported in the relevant form.

1. Push the project changes to the Git repository connected to Vercel. The Vercel deployment excludes `.env`, the local database, and Python source files.
2. For a no-cost pilot, create a managed PostgreSQL project with Neon Free and copy its pooled PostgreSQL connection URL. Set that URL as Render's server-side `DATABASE_URL` when applying `render.yaml`; do not put it in Vercel or frontend code. The schema is created idempotently and versioned on startup. The existing local SQLite file is not copied or migrated by this code.
3. Apply `render.yaml` as a Render Blueprint. It runs `pip install -r requirements.txt` and `python server.py` on Render's assigned port, binding to `0.0.0.0`. Copy the actual public URL assigned by Render; no backend URL is assumed by the project.
4. In Vercel Project Settings, add `NOVA_HIVE_API_ORIGIN` with the actual Render origin (scheme and hostname only, no path or trailing slash), apply it to Production, then redeploy Vercel. Do not change production settings until the backend URL and health endpoint have been verified.
5. In Render's Environment settings, add the SMTP variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM`, and `SMTP_USE_SSL`) and Google OAuth secrets (`GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`). Keep them in Render's server-side environment only.
6. To enable payments, an eligible adult must create and approve NovaHive's Paystack merchant account. Set `PAYSTACK_SECRET_KEY` in Render's server-side environment only; use a test key while testing and never put a secret key in Vercel or frontend files. Configure the Paystack webhook URL as `https://nova-hive-nfzm.vercel.app/api/payments/paystack/webhook`. The Vercel proxy preserves the raw webhook body so the backend can validate `x-paystack-signature`. Verify successful test card and bank-transfer payments, failed and abandoned checkout, order persistence, and webhook retries before enabling live payments. A payment return or webhook is not trusted by itself: the backend queries Paystack's verify API and checks the order reference, currency, and amount.
6. In Google Cloud Console, add this authorized redirect URI to the OAuth client:

   `https://nova-hive-nfzm.vercel.app/api/auth/google/callback`

   The production backend uses the Vercel URL as `PUBLIC_BASE_URL`, so password-reset links and Google callbacks return to the storefront.
7. Check `https://nova-hive-nfzm.vercel.app/api/health`; it should return `{"status":"ok"}`. This check also verifies that the backend can query its database.

### Free pilot limitations and customer-data safeguards

Render Free web services sleep after 15 minutes without traffic, may take about a minute to wake, and have an ephemeral filesystem. A SQLite file on Render Free would be lost on spin-down, restart, or redeploy, so this configuration requires the external PostgreSQL URL and refuses to use SQLite in production. Render Free also has a monthly instance-hour allowance and is documented by Render as unsuitable for production ([limits](https://render.com/docs/free)).

Neon's Free Postgres storage persists independently of the Render service, but the free plan has finite compute, storage, and network-transfer quotas; compute scales to zero after inactivity, and the free tier does not include scheduled snapshots or an uptime SLA ([plan limits](https://neon.com/docs/introduction/plans)). Use Neon's pooled URL for the running web app ([pooling guide](https://neon.com/docs/connect/connection-pooling)); the backend reuses up to 10 pooled connections per service instance to avoid a new connection handshake for each request. Pooling reduces warm-request overhead but cannot eliminate a database or Render cold start. Treat this as a pilot only: configure and regularly test a separate encrypted database backup before storing live customer orders, and verify a restore. Free-tier persistence is not the same as a verified backup or production availability.

Supabase Free is another managed PostgreSQL option, but its free projects can pause after a week of inactivity, have a smaller database quota, and do not provide downloadable database backups on the free tier ([pricing](https://supabase.com/pricing), [backup guidance](https://supabase.com/docs/guides/deployment/going-into-prod#backups)). Provider limits and prices change; check the linked provider documentation before creating a service. Do not assume any free tier protects customer data without a tested backup and restore plan.

The local SQLite database is not modified, uploaded, or migrated automatically. Before enabling production account access, make a private backup and plan a separate, verified SQLite-to-PostgreSQL migration. Never commit or upload the database through the Vercel static deployment. The live Vercel deployment must be redeployed with `.vercelignore` and the `/data/...` block in `vercel.json` to stop serving the old static data path.

### Configure email locally

The server reads `.env` from the project folder at startup. Create your private config from the template:

```powershell
Copy-Item .env.example .env
notepad .env
```

Set `SMTP_HOST`, `SMTP_USERNAME`, `SMTP_PASSWORD`, and `SMTP_FROM` to values from your email provider. `SMTP_PORT=587` uses STARTTLS; use `SMTP_PORT=465` with `SMTP_USE_SSL=1` only if your provider specifies implicit TLS. Leave both username and password blank only if your SMTP relay does not require authentication. `SMTP_FROM` must be an address the provider allows you to send as. Operating-system environment variables take precedence over values in `.env`.

For Gmail, use `smtp.gmail.com`, port `587`, your full Gmail address as the username and sender, and a Google app password (requires 2-Step Verification). Do not use your normal Google account password. For other providers, use their documented SMTP host, port, TLS mode, username, and app-specific password.

Restart `py server.py` after editing `.env`. To test delivery, register a new account from the storefront using an email address you can access. NovaHive sends the six-digit verification code to that address; enter it in the verification prompt. Sign-in also sends a code. Do not print or paste the password or verification code into logs or support messages.

### Configure Google sign-in

Google sign-in uses the existing Python server and its configured account/session database (SQLite locally, PostgreSQL when `DATABASE_URL` is set). In Google Cloud Console, configure the OAuth consent screen and create an OAuth client ID for a **Web application**. Add this exact authorized redirect URI:

- Local: `http://127.0.0.1:8000/api/auth/google/callback`
- Production: `https://nova-hive-nfzm.vercel.app/api/auth/google/callback`

Put the resulting client ID and client secret in the local `.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Keep the client secret server-side; never add it to HTML or JavaScript. Restart the server after changing the values. Google sign-in requires network access to Google OAuth endpoints.

The flow uses one-time state validation, a short-lived HttpOnly/SameSite cookie, PKCE, and the server-side OAuth code exchange. NovaHive only accepts Google identities with a verified email. If that email already belongs to a Nova Hive account, Google sign-in links to that existing account rather than creating a duplicate. Password-based registration, sign-in, email verification, and password recovery remain available.

Run the authentication and database-backend regression tests with:

```powershell
py -m unittest discover -s tests -v
```

These tests mock Google’s token/user-info responses; complete a real Google sign-in in a browser after setting your own Google OAuth client values.

The PostgreSQL persistence test is skipped unless `NOVA_HIVE_TEST_DATABASE_URL` is set to a dedicated PostgreSQL test database's direct connection URL. It creates a unique temporary schema, checks user/session data across separate connections, and drops only that schema afterward.

### Start automatically on Windows

To run the local storefront in the background when your Windows account signs in, open PowerShell in this project folder and run:

```powershell
.\deploy\install-windows-task.ps1
```

The installer registers and starts a per-user Task Scheduler task. It listens only on `127.0.0.1:8000` and retries after a server failure. The task starts when this Windows user signs in; the computer must be awake and signed in for the local site to be available. This is not a public internet deployment. For a storefront that stays online independently of this computer, use the VPS setup below.

To check or stop the task:

```powershell
Get-ScheduledTask -TaskName "NovaHive Local Server"
Get-ScheduledTaskInfo -TaskName "NovaHive Local Server"
Stop-ScheduledTask -TaskName "NovaHive Local Server"
```

To remove automatic startup:

```powershell
Unregister-ScheduledTask -TaskName "NovaHive Local Server" -Confirm:$false
```

The scheduled task loads SMTP settings from the project's `.env` file whenever it starts. Restart the task after changing `.env`:

```powershell
Stop-ScheduledTask -TaskName "NovaHive Local Server"
Start-ScheduledTask -TaskName "NovaHive Local Server"
```

Alternatively, SMTP values set as Windows user environment variables override the `.env` values. Never put real SMTP credentials in `.env.example`, source code, or the task script.

Accounts are created with an email address and a password of 8–128 characters containing an uppercase letter, a lowercase letter, a number, and a symbol. Passwords are stored as salted scrypt hashes, not plaintext. Sign-in sessions use random, server-side tokens stored hashed in the configured database and an HTTP-only cookie. The sign-in form's Remember me option controls whether the session cookie persists for seven days or only for the current browser session.

The shopping dashboard is available to guests. The letters in the Nova Hive wordmark drop into place one at a time on page load unless reduced motion is enabled. The menu button is in the sidebar and moves to the top bar when the sidebar is collapsed. Notifications, theme, sign-in or log-out, and cart controls stay in the top bar. Signed-in users can click their sidebar avatar to choose a profile photo, then save it in Settings; profile photos are limited to 1 MB and PNG, JPEG, or WebP. Users can also edit their username, surname, phone, address, gender, and profile photo under Settings. An account email change takes effect only after entering a six-digit code sent to the new address. Favourites, cart contents, and recently viewed products are stored in the browser. Each product can be added from its product card once; use the cart's +/− controls to adjust its quantity up to 99. The cart and notification panels open near their top-bar buttons with a caret and a blurred backdrop. Paystack checkout creates a server-side pending order using backend catalog prices; orders become paid only after the backend verifies the transaction. Card data is entered only on Paystack, while both the customer return handler and the signature-verified webhook can reconcile payment status. Paystack only supports NGN checkout in the current integration.

The Settings page also includes Language & Region preferences for English, French, Spanish, and Portuguese; a searchable country list; NGN, USD, GBP, and EUR display currencies; and IANA time zones, including Africa/Lagos. Nigeria is the default country, while browser locale and time-zone detection are used when available. Registered customers' preferences are saved to their configured database account and restored on sign-in; guest preferences are saved in that browser. Product catalog prices remain in NGN and are converted for display using exchange rates from `open.er-api.com`. Currency conversion requires the server to have internet access; the latest successful rates are cached temporarily, and stale rates are not used after seven days.

## SMTP, verification, and password recovery

Sign-in checks the email and password, then creates a session without sending a verification code. SMTP is needed for new-account email verification and password recovery.

New accounts must verify their email with a six-digit code before they can sign in. The code expires after 10 minutes and allows up to five attempts; a replacement can be requested after 30 seconds, up to three times. After verification, sign-in requires only the account email and password. Configure SMTP before members register or request password recovery. Password recovery sends a one-time reset link. The app stores only hashes of verification codes and reset tokens; password-reset links expire after one hour. Resetting a password invalidates existing sessions.

For a one-off local run, the same settings can be supplied as environment variables instead of a `.env` file. In PowerShell, for example:

```powershell
$env:SMTP_HOST = "smtp.gmail.com"
$env:SMTP_PORT = "587"
$env:SMTP_USERNAME = "your-email@gmail.com"
$env:SMTP_PASSWORD = "your-provider-app-password"
$env:SMTP_FROM = "your-email@gmail.com"
$env:PUBLIC_BASE_URL = "http://127.0.0.1:8000"

py server.py
```

Port 587 uses STARTTLS by default. For implicit TLS, set `SMTP_USE_SSL=1` and use your provider's SSL port (commonly 465). Use an email provider's app password/API-generated SMTP credential, never your personal mailbox password, and do not commit credentials to the project.

Login and registration are limited to five attempts per client IP per 15 minutes. Code verification, code resends, and password-reset requests have additional limits. These basic limits are stored in the configured database and are intended as a baseline, not a substitute for edge-level abuse protection.

## VPS deployment

The deployment files in `deploy/` configure the app as a systemd service that starts at boot and restarts after failures, with Nginx proxying public HTTPS traffic to the app on loopback. Do not expose port 8000 directly to the internet.

1. Assuming you control `novahive.com`, point its DNS to the VPS (an A record for `@` and `www` to the VPS IPv4 address, or a CNAME from `www` to the root domain). Allow SSH, HTTP, and HTTPS in the firewall.
2. Copy the project to `/opt/novahive`. Ensure `www-data` can read the application files. Create the persistent database directory:

   ```sh
   sudo install -d -o www-data -g www-data -m 0750 /var/lib/novahive
   sudo install -d -m 0750 /etc/novahive
   ```

3. Create `/etc/novahive/novahive.env` from `.env.example`. Set `NOVA_HIVE_DATABASE=/var/lib/novahive/nova_hive.sqlite3`, `PUBLIC_BASE_URL=https://novahive.com`, `HOST=127.0.0.1`, and `TRUST_PROXY=1`, and enter SMTP credentials from your email provider. Restrict the file to root:

   ```sh
   sudo cp /opt/novahive/.env.example /etc/novahive/novahive.env
   sudo chown root:root /etc/novahive/novahive.env
   sudo chmod 0600 /etc/novahive/novahive.env
   ```

4. The Nginx template is configured for `novahive.com` and `www.novahive.com`. Install it as an Nginx site, then test and reload Nginx:

   ```sh
   sudo cp /opt/novahive/deploy/nginx.conf /etc/nginx/sites-available/novahive
   sudo ln -s /etc/nginx/sites-available/novahive /etc/nginx/sites-enabled/novahive
   sudo nginx -t
   sudo systemctl reload nginx
   ```

5. Install TLS with your VPS provider's recommended certificate tool (for example, Certbot with its Nginx integration). Confirm the resulting HTTPS Nginx configuration keeps `X-Forwarded-Proto $scheme`.
6. Install the systemd service and start it:

   ```sh
   sudo cp /opt/novahive/deploy/novahive.service /etc/systemd/system/novahive.service
   sudo systemctl daemon-reload
   sudo systemctl enable --now novahive
   sudo systemctl status novahive
   ```

7. Check `https://novahive.com/api/me` returns `{"user":null}` when signed out. Use `sudo journalctl -u novahive -f` to inspect service logs.

The systemd unit runs as `www-data`, keeps SQLite data in `/var/lib/novahive`, and restarts the server after failures and machine reboots. Restart the service after changing environment settings. Confirm your VPS permits outbound SMTP connections to your email provider; some hosts block SMTP and require an approved relay or an email API integration.

## Production security

Use HTTPS, keep the application bound to loopback behind a reverse proxy, and persist the SQLite data directory. `TRUST_PROXY=1` makes rate limits use the validated `X-Real-IP` header supplied by the trusted local Nginx proxy; do not enable it when clients can connect directly to the app. Nginx must set `X-Forwarded-Proto` so the session cookie receives the `Secure` attribute on HTTPS.
