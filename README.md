# Nova Hive setup

The storefront includes a Python backend for account registration, email verification, sign-in, sessions, logout, and password recovery. It uses SQLite and Python's standard library, so no third-party packages are needed.

## Run locally

1. Install Python 3.10 or newer if it is not already installed.
2. From this folder, run `python server.py` (on Windows, `py server.py` also works).
3. Open `http://127.0.0.1:8000` in your browser. Keep the terminal running while you use the site. Do not open the HTML files directly from disk or use VS Code Live Server; those options serve the pages without the authentication API.

The shopping dashboard at `http://127.0.0.1:8000/dashboard.html` is available without signing in. Account-specific authentication features still require an account.

The server creates `data/nova_hive.sqlite3` automatically. Set `NOVA_HIVE_DATABASE` to change the database path, or set `HOST` and `PORT` to change the listening address.

## Production deployment

The Vercel project serves the static storefront and a small Node.js API proxy; it does not run this project's `server.py` as a persistent HTTP server. The frontend calls same-origin `/api/...` URLs. The `/api/:path*` rewrite sends those requests to `api/index.js`, which forwards them to the origin configured in Vercel's `NOVA_HIVE_API_ORIGIN` environment variable, preserving the session cookie and proxy headers. If the origin is missing or invalid, the proxy returns an explicit 503 response instead of claiming the backend is online. For local development, the Python server continues to serve the frontend and API together.

The homepage, About page, and dashboard remain usable if the backend is unavailable. A compact connection indicator checks the site and `/api/health`, retries safe GET checks, and offers a manual retry. Login and sign-up forms remain available; authentication succeeds only after the backend verifies the request. Temporary authentication outages are shown inline rather than redirecting users away from the form.

1. Push the project changes to the Git repository connected to Vercel. The Vercel deployment excludes `.env`, the local database, and Python source files.
2. In Render, create a Blueprint from that same repository and apply `render.yaml`. This starts `server.py` on Render's supplied port and binds to `0.0.0.0`. The blueprint uses a paid Starter web service and a persistent disk mounted at `/var/data`; SQLite is configured at `/var/data/nova_hive.sqlite3`. Do not remove the disk or scale this SQLite service to multiple instances. Copy the actual public URL assigned by Render.
3. In Vercel Project Settings, add the environment variable `NOVA_HIVE_API_ORIGIN` with the actual Render service origin (scheme and hostname only, no path or trailing slash). Redeploy Vercel after setting it. No backend URL is assumed in the project source.
4. In the Render service's Environment settings, add the SMTP variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM`, and `SMTP_USE_SSL`) and Google OAuth secrets (`GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`). Keep them in Render's server-side environment only. The project `.env` is local-only and ignored by deployments.
5. In Google Cloud Console, add this authorized redirect URI to the OAuth client:

   `https://nova-hive-rdxi.vercel.app/api/auth/google/callback`

   The production backend uses the Vercel URL as `PUBLIC_BASE_URL`, so password-reset links and Google callbacks return to the storefront.
6. Check `https://nova-hive-rdxi.vercel.app/api/health`; it should return `{"status":"ok"}`. This check also verifies that the backend can query its database.

The existing local SQLite database is not uploaded or copied automatically. Before enabling production account access, make a private backup and securely migrate that database to `/var/data/nova_hive.sqlite3` on the Render disk; never commit or upload the database through the Vercel static deployment. The live Vercel deployment must be redeployed with `.vercelignore` and the `/data/...` block in `vercel.json` to stop serving the old static data path.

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

Google sign-in uses the existing Python server and SQLite account/session database. In Google Cloud Console, configure the OAuth consent screen and create an OAuth client ID for a **Web application**. Add this exact authorized redirect URI:

- Local: `http://127.0.0.1:8000/api/auth/google/callback`
- Production: `https://nova-hive-rdxi.vercel.app/api/auth/google/callback`

Put the resulting client ID and client secret in the local `.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Keep the client secret server-side; never add it to HTML or JavaScript. Restart the server after changing the values. Google sign-in requires network access to Google OAuth endpoints.

The flow uses one-time state validation, a short-lived HttpOnly/SameSite cookie, PKCE, and the server-side OAuth code exchange. NovaHive only accepts Google identities with a verified email. If that email already belongs to a Nova Hive account, Google sign-in links to that existing account rather than creating a duplicate. Password-based registration, sign-in, email verification, and password recovery remain available.

Run the authentication regression tests with:

```powershell
py -m unittest discover -s tests -v
```

These tests mock Google’s token/user-info responses; complete a real Google sign-in in a browser after setting your own Google OAuth client values.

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

Accounts are created with an email address and a password of 8–128 characters containing an uppercase letter, a lowercase letter, a number, and a symbol. Passwords are stored as salted scrypt hashes, not plaintext. Sign-in sessions use random, server-side tokens stored hashed in SQLite and an HTTP-only cookie.

The shopping dashboard is available to guests. The letters in the Nova Hive wordmark drop into place one at a time on page load unless reduced motion is enabled. The menu button is in the sidebar and moves to the top bar when the sidebar is collapsed. Notifications, theme, sign-in or log-out, and cart controls stay in the top bar. Signed-in users can click their sidebar avatar to choose a profile photo, then save it in Settings; profile photos are limited to 1 MB and PNG, JPEG, or WebP. Users can also edit their username, surname, phone, address, gender, and profile photo under Settings. An account email change takes effect only after entering a six-digit code sent to the new address. Favourites, cart contents, and recently viewed products are stored in the browser. Each product can be added from its product card once; use the cart's +/− controls to adjust its quantity up to 99. The cart and notification panels open near their top-bar buttons with a caret and a blurred backdrop. The Continue to pay action requires a selected payment method, but payment processing is not integrated and no real payment or order is created. The image viewer can zoom and pan the available product photo; add separate image files to a product to show other angles.

The Settings page also includes Language & Region preferences for English, French, Spanish, and Portuguese; a searchable country list; NGN, USD, GBP, and EUR display currencies; and IANA time zones, including Africa/Lagos. Nigeria is the default country, while browser locale and time-zone detection are used when available. Registered customers' preferences are saved to their existing SQLite account and restored on sign-in; guest preferences are saved in that browser. Product catalog prices remain in NGN and are converted for display using exchange rates from `open.er-api.com`. Currency conversion requires the server to have internet access; the latest successful rates are cached temporarily, and stale rates are not used after seven days.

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

Login and registration are limited to five attempts per client IP per 15 minutes. Code verification, code resends, and password-reset requests have additional limits. These basic limits are stored in SQLite and are intended as a baseline, not a substitute for edge-level abuse protection.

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
