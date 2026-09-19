# Expenso Deployment Runbook

**Golden rule:** *There is no testing instance. `main` **is** production. Anything you
push to `main` goes live within a few minutes. The live database is only ever
**migrated** — never wiped, never re-imported.*

---

## What's deployed where

| | Web panel | API |
|---|---|---|
| URL | `https://clodexit.com` | `https://api.clodexit.com` |
| Source | `expenso_web/` (React + Vite) | `expenso-api/` (Laravel 12) |
| Server path | `/home/u144637425/domains/clodexit.com/public_html/` | `/home/u144637425/domains/clodexit.com/public_html/expenso-api/` |
| Doc root | `public_html/` | `public_html/expenso-api/public` |
| Database | — | `u144637425_expenso` (MySQL, localhost) |
| Git branch | `main` | `main` |

Hosting: Hostinger shared. SSH: `ssh -p 65002 u144637425@82.112.229.203`

Note the API folder lives *inside* the web root, so the two deploys touch the same
parent directory. The workflow is written to be careful about this — the web deploy
only replaces `index.html`, `assets/`, and the static files, and never touches
`expenso-api/`.

---

## One-time setup

### 1. Create the GitHub repository

On github.com → **New repository** → name it `expenso` → **Private** → do **not**
add a README/.gitignore/licence (this repo already has them).

Then, from `C:\Users\rajith.rk\Projects\Expenso`:

```powershell
git remote add origin https://github.com/<your-username>/expenso.git
git push -u origin main
```

### 2. Add the repository secrets

GitHub repo → **Settings** ▸ **Secrets and variables** ▸ **Actions** ▸
**New repository secret**. Add all six:

| Secret | Value |
|---|---|
| `SSH_HOST` | `82.112.229.203` |
| `SSH_PORT` | `65002` |
| `SSH_USER` | `u144637425` |
| `SSH_PASSWORD` | *your Hostinger SSH password* |
| `API_PATH` | `/home/u144637425/domains/clodexit.com/public_html/expenso-api` |
| `WEB_PATH` | `/home/u144637425/domains/clodexit.com/public_html` |

Optional — only if the API URL ever changes. Under the **Variables** tab (not
Secrets): `VITE_API_URL` = `https://api.clodexit.com/api/v1`. If unset, the
workflow uses that value as its built-in default.

### 3. Confirm the server `.env` is in place

The `.env` is **never** in Git and is **never** uploaded. It must already exist at
`…/public_html/expenso-api/.env` — the deploy aborts if it's missing. Its contents
are the production values (see `expenso-api/.env.production` locally, which is
gitignored).

---

## Every deploy

### Automatic (the normal path)

```powershell
git add -A
git commit -m "what changed"
git push
```

That's it. Pushing to `main` runs **Deploy to LIVE**, which:

1. `composer install --no-dev` → packs `expenso-api/` → uploads → extracts
2. `npm ci && npm run build` → packs `expenso_web/dist/` → uploads → swaps in
3. Runs `php artisan migrate --force`
4. Clears config / route / view / application caches
5. Smoke-tests both URLs

Watch it under the repo's **Actions** tab. Takes roughly 2–4 minutes.

### Manual (pick and choose)

Actions ▸ **Deploy to LIVE** ▸ **Run workflow**:

- **What to deploy** — `both` (default), `api` only, or `web` only.
- **Run database migrations** — untick to skip `migrate` (useful for a
  frontend-only hotfix, or when you want to run a migration by hand first).

Use this when you've pushed several commits and only want to release now, or to
re-deploy the current `main` without a new commit.

### Going manual-only

If auto-deploy on push feels too risky, edit
`.github/workflows/deploy-live.yml` and comment out the `push:` block at the top:

```yaml
on:
  # push:
  #   branches: [main]
  workflow_dispatch:
    ...
```

Deploys then only happen when you click **Run workflow**.

---

## Safety rules

1. **`main` is live.** Do experimental work on a branch; merge to `main` only when
   you're ready for it to be on the internet.
2. **`.env` lives only on the server.** It's gitignored, excluded from the upload
   package, and the deploy refuses to run if it's gone.
3. **Migrations are one-way.** Write migrations that are safe to run against real
   data. Never `migrate:fresh`, never `migrate:refresh`, never a seeder that
   truncates.
4. **Take a DB export before a risky migration** — hPanel ▸ phpMyAdmin ▸ Export,
   and keep the copy off the server.
5. **Uploads survive deploys.** The tar is extracted *over* the tree and never
   deletes server files, so anything under `storage/app/` is safe. The one
   exception is `public_html/assets/`, which is deliberately wiped and replaced
   each web deploy (its filenames are content-hashed, so old ones are dead).

---

## Rolling back

Every deploy is a commit, so a rollback is just a deploy of an older commit:

```powershell
git revert <bad-commit-sha>
git push
```

If the bad commit included a migration, reverse the migration on the server by
hand *before* redeploying:

```bash
ssh -p 65002 u144637425@82.112.229.203
cd ~/domains/clodexit.com/public_html/expenso-api
php artisan migrate:rollback --step=1 --force
```

---

## Manual deploy (fallback, if Actions is down)

```powershell
# Backend
cd expenso-api
composer install --no-dev --optimize-autoloader
# Frontend
cd ..\expenso_web
npm run build
```

Upload `expenso-api/` (minus `.env`) and `expenso_web/dist/*` to their paths via
SFTP, then over SSH:

```bash
cd ~/domains/clodexit.com/public_html/expenso-api
php artisan migrate --force
php artisan config:clear && php artisan route:clear && php artisan view:clear && php artisan cache:clear
```

> Do **not** use hPanel File Manager's ZIP extract — it creates numbered
> directories (`app.467`, `app.2038`) instead of merging. Use SFTP or `tar` over
> SSH.

---

## Known gotchas

- **Vite env order.** `expenso_web/.env` overrides `.env.production` in some
  local runs. The workflow sidesteps this entirely by passing `VITE_API_URL` as a
  real environment variable, which beats both files.
- **PHP binary.** Hostinger's default `php` may not be 8.2+. The deploy script
  probes `php`, `php8.4`, `php8.3`, `php8.2` and uses the first one at 8.2 or
  above, so this is handled automatically.
- **`config:cache` is deliberately not run.** Clearing only (rather than caching)
  keeps `.env` changes on the server picked up immediately without a redeploy.

---

## Clearing the live records

`.github/workflows/clear-live-data.yml` ("CLEAR LIVE DATA") empties the record
tables — `expenses`, `incomes`, `savings`, `debts`, `tasks`, and optionally
`user_category_budgets`. Accounts, families, categories, saving categories,
app settings, tokens and sessions are left alone, so nobody is logged out and
the app simply comes up empty.

This is a deliberate exception to the golden rule at the top of this file, and
it is kept in `main` on purpose as a standing maintenance tool.

**To run it:** Actions ▸ "CLEAR LIVE DATA" ▸ Run workflow ▸ set the first
dropdown to `YES - remove all data` ▸ Run workflow.

Safeguards:

- **Manual dispatch only.** No `push:` trigger, so no commit can set it off.
- **Defaults to cancel.** The confirmation is a dropdown, not a text box — it
  was free text once, the browser autofilled a stale value into it, and the run
  failed. Left alone, the workflow does nothing.
- **Backs up first,** with `mysqldump` to `~/expenso-backups/` on the server,
  and refuses to delete anything if that dump is empty, fails its gzip check, or
  lacks its completion marker.
- **Verifies afterwards** with a real `COUNT(*)` per table.
- **Explicit table list.** A table added to the schema later is *not* cleared
  automatically — add it to `TARGETS` in the workflow if it should be.

To restore: `zcat ~/expenso-backups/<file>.sql.gz | mysql -u<user> -p <db>`.
The run's own log prints the exact path of the backup it took.

### Gotchas found the hard way

- **Connect via the unix socket, not TCP.** `DB_HOST=localhost` resolves to the
  IPv6 loopback `::1`, and the MySQL grant is for `localhost`/`127.0.0.1` — so a
  TCP connection is refused with "Access denied" even though the password is
  correct. Laravel is unaffected because PDO uses the socket. The workflow probes
  socket → `127.0.0.1` → `.env` host and uses the first that authenticates.
- **The socket drops occasionally.** Each `mysql` call is a new connection, and
  a run once failed on the closing summary with `ERROR 2002` *after* the clear
  had succeeded. Reads retry once, and the closing report is non-fatal.
