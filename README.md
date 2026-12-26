# CivicFix — cloud deployment

Independent academic demonstration, not an official civic reporting service.

This is a clean deployment copy of the source reviewed on December 26, 2026. It does not contain local database records, uploads, Git history or local application settings.

## Render configuration

Create a new **private** GitHub repository containing this folder. Before pushing, review copied images and only publish images for which you have permission. Do not upload your original project archive, database dumps, credentials or test-user information.

- Web Service, Docker runtime, free instance, Singapore region (if available), repository root as build context.
- Health check path: `/healthz`.
- Java 25 and Maven are selected in Dockerfile to match the supplied pom.xml.
- Use the free TiDB Starter instance with spending limit $0.00.

Add these environment variables in Render's secret configuration, not in source:

| Variable | Value |
|---|---|
| CIVICFIX_DB_URL | `jdbc:mysql://YOUR_TIDB_HOST:4000/civicfix?sslMode=VERIFY_IDENTITY` |
| CIVICFIX_DB_USER | Full TiDB-prefixed database username |
| CIVICFIX_DB_PASSWORD | Database password for that account |
| CIVICFIX_BOOTSTRAP_ADMIN_EMAIL | Your private administrator email |
| CIVICFIX_BOOTSTRAP_ADMIN_PASSWORD | Unique password of at least 12 characters and at most 72 UTF-8 bytes |
| CIVICFIX_MAIL_FROM | Verified Brevo sender email |
| CIVICFIX_BREVO_API_KEY | Brevo HTTPS API key |

Reset links use the Render-provided RENDER_EXTERNAL_URL automatically. If needed, set CIVICFIX_RESET_BASE_URL to the actual HTTPS site origin, without a path. Never use localhost in that value.

Use the full TiDB host from the Connect dialog. Allowlist the outbound CIDR ranges listed in Render's service Connect > Outbound tab in TiDB's network access settings. Prefer a dedicated TiDB application user with privileges scoped to civicfix.* instead of root. The first deployment needs schema creation/update privileges; do not grant global privileges. TLS verifies the host using Java's normal trusted CA roots. If a trust error occurs, obtain TiDB's official CA certificate and configure the truststore; never disable verification.

Configure Brevo on its free plan, verify the sender and generate an API key. If Brevo IP restrictions are enabled, permit the Render outbound ranges. Brevo may replace a Gmail sender address with its own domain; its sender verification and transactional email activation must succeed before testing reset email. No Gmail app password is required in Render.

First successful startup creates an administrator only if no administrator exists, and seeds eight categories plus seven demonstration departments if both tables are empty. The existing local accounts and complaints are not transferred. Sign in with your private administrator credentials and use the admin dashboard to create department accounts. Remove the bootstrap admin password and email from Render after the first successful login (do not remove the database credentials or mail API key). No existing account is promoted or assigned a default password.

## Limitations

- Free Render instances can sleep or restart; sessions and pending reset tokens are in memory and expire on restart. A new reset can be requested. First access after sleep can be slow.
- Compressed, validated JPEG/PNG complaint and repair photos (5 MiB, up to 20 million input pixels; photos above 12 million pixels are downsampled) are stored in TiDB, not on Render's ephemeral storage. Only one upload is processed at a time to respect limited memory; retry a busy response.
- The citizen profile photo control was already disabled by the uploaded frontend; this deployment does not add that feature.
- Cloud database schema generation, image storage, account workflow and email delivery have not been run against live services by the assistant. Check a successful Docker build and startup, then verify one representative report with photo and a reset email.
- This is a free student demo. Do not enter real citizen complaints, sensitive personal information, or private images. Use fictional reports and test accounts with email inboxes you control.
