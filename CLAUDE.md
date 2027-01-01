# Expenso — project context

Shared context for everyone working on this repo. Claude Code loads this file automatically at the
start of every session, on every machine. **If you learn something the other person would need,
add it here and commit it** — that is how we stay on the same page.

> Two people work on this repo from two laptops. Read "Working together" before pushing anything.

---

## What this is

A full-stack family expense manager:

| Part | Stack | Folder |
|---|---|---|
| Mobile app | Flutter (Android) | `expenso_app/` |
| API | Laravel + Sanctum, MySQL | `expenso-api/` |
| Web panel | React 18 + TypeScript + Vite + Tailwind + React Query v5 + React Router v6 + Recharts + Axios + Zod + React Hook Form | `expenso_web/` |

Hosted on Hostinger shared hosting. Font is Helvetica Neue (system font — no Google Fonts import).

**Live:** web panel at https://clodexit.com, API at https://api.clodexit.com/api/v1

---

## Working together

Two people push to this repo. **`main` is production** — see Deployment below.

### The rules

1. **Never commit directly to `main`.** Always branch:
   ```bash
   git checkout main && git pull
   git checkout -b feature/what-youre-doing
   ```
2. **Pull before you start.** Every session, every time.
3. **Open a Pull Request** to merge into `main`. The other person can see what's going live.
4. **Merging the PR deploys to the live site.** Treat merge as "ship it", not "save it".
5. **Tell the other person before you merge** if the change is large or touches the database.

### Keeping context in sync

- **Shared knowledge → this file.** Architecture decisions, gotchas, conventions, "why we did it
  that way". Commit it like code.
- **Your own working preferences → your local Claude memory.** Those are personal and should not
  be forced on the other person.
- Chat transcripts do not sync and are not meant to. If a conversation produced a decision that
  matters, write the decision here.

---

## Credentials — none live in this repo

Real values live in `.env` files (gitignored) and in each person's password manager.
`.env.example` shows the shape. **Never paste real credentials into this file, a commit message,
or a chat.**

What you need locally: `expenso-api/.env` and `expenso_web/.env`. Ask the other person if you
don't have them; do not reconstruct them from memory.

Server SSH details, the production DB password, the seeded admin login and the super-admin
credentials are all in the password manager, not here.

---

## Running locally

```bash
# 1. MySQL (XAMPP)
Start-Process -FilePath "C:\xampp\mysql\bin\mysqld.exe" -ArgumentList "--defaults-file=C:\xampp\mysql\bin\my.ini" -WindowStyle Hidden

# 2. API
cd expenso-api && php artisan serve --port=8000

# 3. Web panel
cd expenso_web && npm run dev     # http://localhost:3000
```

The Flutter app needs the Flutter SDK installed (`flutter pub get`, then `flutter run`).

---

## Deployment

**`main` IS production. There is no testing instance.** This was a deliberate choice.

GitHub Actions (`.github/workflows/deploy-live.yml`) deploys on every push to `main` — which now
means *on every PR merge*. There is also a manual run: Actions ▸ "Deploy to LIVE" ▸ Run workflow,
where you can pick api / web / both and whether to run migrations.

**Fix deployment problems through the pipeline, never by SSH-ing in and patching the server by
hand.** The repo stays the single source of truth. Honour this even when a manual fix is faster.

The old manual zip-upload route survives only as a documented fallback in `DEPLOYMENT_RUNBOOK.md`.

### Hostinger gotchas

- Zip extraction creates numbered directories (`app.467`, `app.2038`). Upload individual files,
  never zips. Recovery pattern if it happens: `cp -rf app.XXXX/. app/`
- `api.clodexit.com` document root points at `expenso-api/public`

---

## API conventions

- Base: `https://api.clodexit.com/api/v1`
- Every response is wrapped: `{success, message, data, meta?}`
- Auth is Sanctum; the token is stored as `expenso_token` in localStorage
- The response interceptor unwraps the envelope; paginated responses expose
  `{data, current_page, last_page, per_page, total}`

### Field names that differ from what you'd guess

- Expense: `expense_date`, `notes` (required, shown as Description); filters are `date_from` / `date_to`
- Debt: `monthly_emi`, `total_emis`, `paid_emis`, `emi_debit_day` (optional),
  `expense_category_id` (optional), `last_emi_recorded_date`

### Tables

`users`, `categories`, `category_budgets`, `month_cycles`, `push_subscriptions`, `expenses`, `incomes`, `savings`, `debts`, `user_category_budgets`,
`app_settings`, `families`, `tasks`. Expenses/incomes/savings/debts use soft deletes.

---

## Roles and families

Three roles: `super_admin` (platform), `admin` (family admin), `user` (family member).

Login checks `email_verified_at` and family status, returning error codes `EMAIL_NOT_VERIFIED`,
`FAMILY_PENDING`, `FAMILY_REJECTED`. Family registration is `POST /v1/auth/register-family`
(public, returns no token). Middleware alias `family.approved` guards family data routes.

`FRONTEND_URL` must be set in the API `.env` or email links break.

### Switching accounts on one device

The profile menu switches between accounts signed in on that browser (`src/lib/savedAccounts.ts`,
`expenso_accounts` in localStorage). Each account is signed in with its password once per device;
after that, switching swaps the active `expenso_token`. Rules to keep:

- **No API endpoint may issue a token for another user**: a member could then become the family admin.
- Switching does a full page load on purpose, so no cached data from the previous account shows.
- *Log out* signs out every saved account on the device. The super admin is never saved.
- Tokens last 30 days (Sanctum `expiration`), after which that account must sign in again.

---

## Security rules to keep

- **Every lookup by id must be limited to the caller's family.** Use `Category::visibleTo($familyId)`,
  `User::forFamily()`, and `VisibleToFamily::in('table')` for validation, never a bare
  `findOrFail($id)` or `exists:table,id`.
- `expenso_web/public/.htaccess` blocks `clodexit.com/expenso-api/*`: the API folder sits inside the
  web root and its log file was once publicly downloadable. Don't remove that rule.
- The same file sets the Content-Security-Policy. Anything loaded from a new host (font, image, API)
  must be added there or the browser blocks it. It does not apply in the Vite dev server.
- CORS allows only the web panel's addresses (`config/cors.php`). Passwords use `Password::defaults()`
  (8+, mixed case, a number). Changing a password signs out that user's other devices.
- App lock (`src/lib/appLock.ts`, Profile page) is an optional fingerprint/PIN screen lock per device.
  It is not a second login; the API knows nothing about it.
- Libraries: `composer audit` and `npm audit --omit=dev`. `composer.json` pins `platform.php` to 8.2 to
  match the deploy. On XAMPP run composer as `php -d extension=gd -d extension=zip composer.phar ...`.

---

## Theming

**One fixed theme ("Midnight Navy") for everyone — there is no theme switcher.** The Theme &
Colors pages, the light/dark toggle and `ThemeLoader` were removed on purpose; don't bring them back.

- Tokens are defined once in `:root` in `expenso_web/src/index.css`: `--accent*`, `--sidebar-color`,
  `--header-color`, `--card-{networth,income,expenses,balance,savings,budget,alert}-color`.
  Card tokens are gradients, so only ever use them as `background`.
- `tailwind.config.js` defines one `navy` scale and uses it for `primary`, `blue`, `indigo` and `sky`
  (so any blue-ish class comes out navy), maps `gray` to `slate`, and softens the `shadow-*` scale.
  `bg-primary-600` and `var(--accent)` are the same navy (#1F3D7A).
- Helper classes: `.brand-mark` (gradient logo tile), `.auth-bg` (auth page canvas),
  `.stat-sheen` (gradient stat-card highlight).
- The API's `app_settings` table and `/settings` endpoints still exist but the web panel no longer
  calls them. `/settings` and `/admin/settings` redirect to the dashboards.

Don't hardcode colours in components — use the Tailwind `primary`/`gray` scales or the variables.

---

## Known traps

- **Vite env loading order:** `.env` (not `.env.production`) controls the build URL. This has
  bitten us before.
- **401 interceptor** in `src/api/client.ts` must skip the redirect when on an auth endpoint or
  when no token is stored — otherwise any public-page API call (historically `ThemeLoader` → `/settings`) causes
  an infinite refresh loop.
- **Carbon month-end overflow** in `DashboardService` — fixed once, watch for it in new date maths.
- **Email sending must stay outside DB transactions** (learned from
  `FamilyRegistrationController`) so registration still succeeds when SMTP fails.
- `src/api/client.ts` must use `import.meta.env.VITE_API_URL`, never a hardcoded localhost.

---

## Dashboard business rules

- **"This month" is the family's month cycle, not always the calendar month.** The family admin can
  press *Start new month* on the dashboard (`month_cycles` table, `MonthCycleService`). A cycle runs
  from its start date to the day before the next start; the current one ends one month after its
  start (or on the end date the admin picked), or today if the admin is late starting the next. No
  cycle started → calendar month. The start/undo buttons show only in the Admin view.
  Dashboard, monthly budgets, monthly balance/savings, admin analytics (with no month param) and the
  member monthly summary all use it. 6-month trend charts stay on calendar months.
- Expense `notes` (shown as **Description**) is required.
- **Budgets are kept per month** in `category_budgets` (`BudgetService`): a row applies from its
  `effective_from` month until a later row replaces it, so a change affects the current month and later
  ones, never earlier ones. A null limit means removed. Earlier months are read-only.
  `categories.budget_*` is the old storage and is no longer read or written.
- **Budget Planner** = `/admin/categories` (categories + setting budgets). **Budget Tracker** =
  `/admin/budgets` and `/budgets` (spending against budgets, any month).
- Bank Import, Calendar, Savings and Savings Categories were taken out of the menus on purpose. Their
  pages and data still exist, because savings still count in the monthly balance; the dashboard's
  Savings card still links to Savings.

## Expense reminders (Web Push)

- At **09:00 and 22:00 IST** every device where a family member (admin/user) is logged in gets a
  push: "enter pending expenses". Tapping it opens a full-screen reminder in the app with one
  button, *Add expense* → `/expenses/new`. The notification's own button goes straight there.
- Works through the installed PWA / browser (`public/push-sw.js`, imported into the Workbox SW).
  Android Chrome: works. iPhone: only after *Add to Home Screen* (iOS 16.4+). A browser cannot draw
  over the lock screen, or open itself when a push arrives, like a native alarm. That needs the Flutter app (full-screen intent).
- Devices: `push_subscriptions` table. Logging in re-points a device to the new user; logging out
  deletes it. Expired devices are pruned automatically on send.
- VAPID keys live only in the server `.env`. `php artisan expenso:push-keys` (run by every deploy)
  creates them once and never replaces them. **Never rotate them**: every device would silently stop.
- Trigger: Laravel scheduler (`routes/console.php`) via the server cron that the deploy installs
  (best effort). The **EXPENSE REMINDERS** GitHub workflow is the fallback and manual trigger.
  `expenso:send-reminders` sends each slot at most once a day, so both triggers can run.
- Local: on XAMPP set `OPENSSL_CONF=C:\xampp\php\extras\ssl\openssl.cnf` before `expenso:push-keys`.
  The Vite dev server has no service worker. Test push with `vite build` + `vite preview`.

- `net_balance` = `income - expenses - monthSavings` (savings *are* deducted from monthly balance)
- Net worth = `allTimeIncome - allTimeExpenses` (savings implicitly included)
- Monthly savings = non-recurring dated this month + recurring where `DAY(date) <= today`
- All-time recurring savings are cumulative: `amount × months_active`
- Financial health alert fires when
  `remaining_balance < remaining_budget_requirements + upcoming_emi_within_7_days`

---

## Module status

Built and deployed: Expenses, Income, GPay CSV import, Budgets (two-tier: admin default + user
override), Savings, Debts & EMIs, Reports (PDF/Excel export), Multi-family +
super admin, Forgot password, Mobile responsiveness, Task Planner, Admin Budget page, Admin User
Expenses page.

Pending: the Flutter app is scaffolded but has never been run — needs the SDK installed.

---

## Agents

`.claude/agents/` holds four project agents — `ba`, `fullstack-developer`, `orchestrator`, `qa`.
They are committed, so both laptops share them. Improve one, commit it, and the other person gets
the improvement.
