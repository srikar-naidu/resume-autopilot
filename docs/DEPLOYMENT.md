# Production deployment

## Recommended setup

- **Web app and server functions:** Vercel (native Next.js hosting).
- **Postgres and private file storage:** Supabase. The app already uses Supabase Postgres; Supabase Storage keeps uploaded and generated résumés durable across serverless invocations.

Vercel's function filesystem is ephemeral, so production file storage is configured to fail closed rather than silently saving private résumés to a temporary disk.

## 1. Prepare Supabase

1. Create or select a Supabase project and save its database password.
2. Create a **private** Storage bucket named `resume-files` (or choose another name and set `SUPABASE_STORAGE_BUCKET` accordingly). Never make this bucket public.
3. If this is a fresh database, apply [`../supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql) in the Supabase SQL Editor, or run `npx prisma db push` locally with the production `DIRECT_URL` configured. Do not initialize a database that already contains the app's tables.
4. Copy the Supavisor **Transaction pooler** URI for runtime (`DATABASE_URL`, port `6543`) and the **Session pooler** or direct URI for Prisma schema changes (`DIRECT_URL`, port `5432` or `5432` direct host). Use the exact host and username shown by Supabase; percent-encode special characters in the password.
5. Copy the project URL and the server-side `service_role` key. The service-role key bypasses Storage policies, so keep it only in server environment variables. Do not prefix it with `NEXT_PUBLIC_`.

The app's `SUPABASE_SERVICE_ROLE_KEY` is used only by server code to access the private bucket. Never expose it to client code or commit it.

## 2. Configure GitHub OAuth

Create a GitHub OAuth App under **GitHub → Settings → Developer settings → OAuth Apps**:

- Homepage URL: `https://YOUR-DEPLOYMENT-DOMAIN`
- Authorization callback URL: `https://YOUR-DEPLOYMENT-DOMAIN/api/auth/callback/github`

Set `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET` in Vercel. When adding a custom domain later, add its callback URL to the OAuth App and update `AUTH_URL`.

## 3. Import and configure Vercel

1. Push the repository to GitHub and import it in Vercel.
2. Keep the framework preset as **Next.js**, root directory as the repository root, and Node.js version at **20.x or newer**. The project already runs `prisma generate` during install/build; use `npm run build` as the build command.
3. Add these variables in **Project → Settings → Environment Variables** for Production (and Preview if you want preview deployments to use the same services):

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | Supabase Transaction pooler URL |
   | `DIRECT_URL` | Supabase Session pooler or direct database URL |
   | `SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `SUPABASE_SERVICE_ROLE_KEY` | Server-side service-role key |
   | `SUPABASE_STORAGE_BUCKET` | `resume-files` |
   | `AUTH_SECRET` | A new random secret |
   | `AUTH_URL` | `https://YOUR-DEPLOYMENT-DOMAIN` |
   | `AUTH_GITHUB_ID` | GitHub OAuth client ID |
   | `AUTH_GITHUB_SECRET` | GitHub OAuth client secret |
   | `TOKEN_ENCRYPTION_KEY` | The existing key for this database, or a new random 32-byte key if the database has no encrypted GitHub tokens |
   | `AUTH_DEV_MODE` | `false` |

   Generate each random value independently with Node:

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

   Use one output for `AUTH_SECRET`. If this is a fresh database, use a separate output for `TOKEN_ENCRYPTION_KEY`; if reusing a database with GitHub connections, use the same encryption key that was used to store those tokens or users will need to reconnect GitHub. Never commit either value. Set `GROQ_API_KEY` only if you want optional AI-assisted extraction.

4. Deploy. Visit `/api/health`; it should return `{"ok":true,"service":"resume-autopilot"}`.
5. Sign in with GitHub, upload a small test résumé, generate a version, and confirm the original/generated files load from Preview. Also verify GitHub sync and sign-out.

For OAuth on Vercel Preview deployments, configure an OAuth callback URL for the preview hostname or test OAuth only on the production/custom domain. GitHub OAuth Apps have a single callback URL field.

## 4. Move existing local résumé files (if needed)

The database may already contain `storagePath` values pointing at the local `storage/` folder. Those files do not get deployed with Vercel, and an existing database row is not enough to restore them. Before switching traffic:

1. Keep the local `storage/` folder and configure `.env` with the same database, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and bucket as the deployment.
2. Run a dry run: `npm run storage:migrate:dry-run`.
3. Check the counts. Then run `npm run storage:migrate` to upload the local originals/versions into the private bucket and update their database paths.
4. Verify Preview and History on the deployed site before deleting any local copies.

The migration command updates database paths only after each corresponding upload succeeds. It skips records already using Supabase Storage.

If you do not need old local files, users can instead re-upload their original résumé on the deployed site; historical local-only PDF versions will remain unavailable.

## Environment safety

- `AUTH_DEV_MODE=true` is accepted only outside production. Production always omits the development Credentials provider and simulated GitHub sync.
- `TOKEN_ENCRYPTION_KEY` must decode to exactly 32 bytes in production; the development fallback is disabled there.
- Private file operations require both `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in production.
- Production Supabase reads and writes are user-scoped; resume files are served only after the app checks the authenticated user against the database record.
- Do not add secrets to GitHub Actions, client-side variables, source files, screenshots, or commits. If a key has been exposed, rotate it in its provider dashboard.

## Deployment notes

- Resume uploads are limited to 8 MB by app validation, but Vercel Functions accept request bodies up to 4.5 MB by default. For uploads above that platform limit, Vercel currently offers a 20 MiB public beta for Node.js with Fluid Compute, Performance (4 GB) memory on Pro/Enterprise, and `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1`; otherwise, keep uploads below the default limit or move them to an authenticated direct-to-storage flow. Check Vercel's current limits before enabling the beta.
- GitHub sync scans all public owned non-fork repositories, so runtime duration depends on repository count and GitHub API rate limits. Check the sync status in the GitHub page after the first production sync.
- Keep Vercel functions and Supabase in nearby regions to reduce database and file-storage latency.
- `DIRECT_URL` is used for Prisma schema tooling; the running app uses `DATABASE_URL`.
