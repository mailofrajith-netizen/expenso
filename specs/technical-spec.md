# Expenso — Technical Architecture Specification
Version: 1.0.0  
Date: 2026-05-22  
Author: Technical Architect

---

## 1. System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                                 │
│                                                                     │
│   ┌──────────────────────────────────────────────────────────────┐  │
│   │              Flutter Android App (3.x)                       │  │
│   │                                                              │  │
│   │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │  │
│   │  │   Auth   │  │ Expenses │  │Dashboard │  │ Reports  │    │  │
│   │  │  Screen  │  │  Screen  │  │  Screen  │  │  Screen  │    │  │
│   │  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │  │
│   │                                                              │  │
│   │  ┌─────────────────────────────────────────────────────┐    │  │
│   │  │           State Management (Riverpod / BLoC)        │    │  │
│   │  └─────────────────────────────────────────────────────┘    │  │
│   │                                                              │  │
│   │  ┌─────────────────────────────────────────────────────┐    │  │
│   │  │         API Client (Dio + Interceptors)              │    │  │
│   │  │   - Auth Token Injection                             │    │  │
│   │  │   - 401 Token Refresh Interceptor                    │    │  │
│   │  │   - Error Normalization                              │    │  │
│   │  └─────────────────────────────────────────────────────┘    │  │
│   └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                              │
                              │ HTTPS (TLS 1.2+)
                              │ Bearer Token (Sanctum)
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        API GATEWAY LAYER                            │
│                                                                     │
│   Hostinger (Apache/Nginx) — SSL Termination — Rate Limiting        │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      APPLICATION LAYER                              │
│                                                                     │
│   ┌──────────────────────────────────────────────────────────────┐  │
│   │              Laravel 11 (PHP 8.2)                            │  │
│   │                                                              │  │
│   │  routes/api.php                                              │  │
│   │       │                                                      │  │
│   │       ▼                                                      │  │
│   │  ┌─────────────┐    ┌──────────────┐    ┌────────────────┐  │  │
│   │  │  Middleware  │───▶│  Controllers │───▶│    Services    │  │  │
│   │  │  - Sanctum   │    │  - Auth      │    │  - ExpenseSvc  │  │  │
│   │  │  - RoleCheck │    │  - Expenses  │    │  - ReportSvc   │  │  │
│   │  │  - ThrottleReq│   │  - Dashboard │    │  - ExportSvc   │  │  │
│   │  └─────────────┘    │  - Reports   │    └────────────────┘  │  │
│   │                     │  - Admin     │                         │  │
│   │                     └──────────────┘                         │  │
│   │                                                              │  │
│   │  ┌─────────────────────────────────────────────────────┐    │  │
│   │  │              Eloquent ORM / Query Builder            │    │  │
│   │  └─────────────────────────────────────────────────────┘    │  │
│   └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        DATA LAYER                                   │
│                                                                     │
│   ┌──────────────────────────────────────────────────────────────┐  │
│   │                    MySQL 8.x                                 │  │
│   │                                                              │  │
│   │   users │ categories │ expenses │ personal_access_tokens     │  │
│   └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 2. Technology Stack

### Backend

| Component        | Technology              | Version    | Rationale                                                         |
|------------------|-------------------------|------------|-------------------------------------------------------------------|
| Framework        | Laravel                 | 11.x       | LTS-aligned, modern PHP, first-class Sanctum support              |
| Language         | PHP                     | 8.2+       | Typed properties, fibers, enum support; required by L11           |
| Database         | MySQL                   | 8.0+       | Window functions, JSON columns, CTE support; Hostinger default    |
| Authentication   | Laravel Sanctum         | 3.x        | Lightweight SPA/mobile token auth, no OAuth complexity            |
| HTTP Server      | Apache (Hostinger)      | 2.4        | Default on shared/VPS Hostinger plans                             |
| Export: PDF      | barryvdh/laravel-dompdf | ^2.0       | Pure PHP, no binary dependency, works on shared hosting           |
| Export: Excel    | maatwebsite/excel       | ^3.1       | PhpSpreadsheet wrapper, XLSX generation                           |
| Validation       | Laravel FormRequest     | built-in   | Declarative, auto-rejects with 422 before controller              |

### Frontend

| Component        | Technology              | Version    | Rationale                                                         |
|------------------|-------------------------|------------|-------------------------------------------------------------------|
| Framework        | Flutter                 | 3.x stable | Single codebase, Material 3, strong Android performance           |
| Language         | Dart                    | 3.x        | Sound null-safety, pattern matching                               |
| HTTP Client      | dio                     | ^5.x       | Interceptors, FormData, cancel tokens                             |
| State Management | flutter_riverpod        | ^2.x       | Compile-time safe, async/auto-dispose, testable                   |
| Local Storage    | flutter_secure_storage  | ^9.x       | Keystore-backed token persistence on Android                      |
| Navigation       | go_router               | ^14.x      | Declarative, deep-link ready, guarded routes                      |
| Charts           | fl_chart                | ^0.68      | Lightweight, customizable pie/bar/line charts                     |
| Date Picker      | table_calendar          | ^3.x       | Full calendar range-picker for expense filtering                  |
| File Opener      | open_filex              | ^3.x       | Opens downloaded PDF/Excel with native Android handler            |

---

## 3. Project Structure

### Laravel Backend (`expenso-api/`)

```
expenso-api/
├── app/
│   ├── Console/
│   │   └── Commands/
│   ├── Enums/
│   │   ├── PaymentMethod.php        # Cash, UPI, Card, BankTransfer
│   │   └── UserRole.php             # Admin, User
│   ├── Exceptions/
│   │   └── Handler.php              # JSON error responses
│   ├── Http/
│   │   ├── Controllers/
│   │   │   └── Api/V1/
│   │   │       ├── AuthController.php
│   │   │       ├── UserController.php
│   │   │       ├── CategoryController.php
│   │   │       ├── ExpenseController.php
│   │   │       ├── DashboardController.php
│   │   │       ├── ReportController.php
│   │   │       └── Admin/
│   │   │           ├── AdminExpenseController.php
│   │   │           ├── AdminUserController.php
│   │   │           └── AdminAnalyticsController.php
│   │   ├── Middleware/
│   │   │   ├── EnsureIsAdmin.php
│   │   │   └── ForceJsonResponse.php
│   │   ├── Requests/
│   │   │   ├── Auth/
│   │   │   │   ├── RegisterRequest.php
│   │   │   │   └── LoginRequest.php
│   │   │   ├── Category/
│   │   │   │   ├── StoreCategoryRequest.php
│   │   │   │   └── UpdateCategoryRequest.php
│   │   │   ├── Expense/
│   │   │   │   ├── StoreExpenseRequest.php
│   │   │   │   ├── UpdateExpenseRequest.php
│   │   │   │   └── ExpenseFilterRequest.php
│   │   │   └── Report/
│   │   │       └── ReportFilterRequest.php
│   │   └── Resources/
│   │       ├── UserResource.php
│   │       ├── CategoryResource.php
│   │       ├── ExpenseResource.php
│   │       └── ExpenseCollection.php
│   ├── Models/
│   │   ├── User.php
│   │   ├── Category.php
│   │   └── Expense.php
│   ├── Services/
│   │   ├── ExpenseService.php
│   │   ├── DashboardService.php
│   │   ├── ReportService.php
│   │   └── ExportService.php
│   └── Traits/
│       └── ApiResponse.php          # success()/error() helpers
├── bootstrap/
├── config/
│   ├── cors.php
│   └── sanctum.php
├── database/
│   ├── factories/
│   │   ├── UserFactory.php
│   │   ├── CategoryFactory.php
│   │   └── ExpenseFactory.php
│   ├── migrations/
│   │   ├── 2024_01_01_000000_create_users_table.php
│   │   ├── 2024_01_01_000001_create_categories_table.php
│   │   └── 2024_01_01_000002_create_expenses_table.php
│   └── seeders/
│       ├── DatabaseSeeder.php
│       ├── UserSeeder.php
│       └── CategorySeeder.php
├── routes/
│   ├── api.php
│   └── web.php
├── storage/
├── tests/
│   ├── Feature/
│   │   ├── AuthTest.php
│   │   ├── ExpenseTest.php
│   │   └── CategoryTest.php
│   └── Unit/
│       └── ExpenseServiceTest.php
├── .env.example
├── artisan
└── composer.json
```

### Flutter App (`expenso_app/`)

```
expenso_app/
├── android/
├── lib/
│   ├── main.dart
│   ├── app/
│   │   ├── app.dart                 # MaterialApp + GoRouter init
│   │   └── router.dart              # Route definitions + guards
│   ├── core/
│   │   ├── constants/
│   │   │   ├── api_constants.dart   # Base URL, endpoint paths
│   │   │   ├── app_colors.dart
│   │   │   └── app_strings.dart
│   │   ├── errors/
│   │   │   ├── failures.dart        # Typed failure classes
│   │   │   └── exceptions.dart
│   │   ├── network/
│   │   │   ├── dio_client.dart      # Dio instance + interceptors
│   │   │   ├── auth_interceptor.dart
│   │   │   └── api_response.dart    # Envelope parser
│   │   ├── storage/
│   │   │   └── secure_storage.dart  # Token read/write
│   │   └── utils/
│   │       ├── currency_formatter.dart
│   │       ├── date_formatter.dart
│   │       └── validators.dart
│   ├── features/
│   │   ├── auth/
│   │   │   ├── data/
│   │   │   │   ├── models/
│   │   │   │   │   └── auth_model.dart
│   │   │   │   └── repositories/
│   │   │   │       └── auth_repository.dart
│   │   │   ├── domain/
│   │   │   │   └── auth_provider.dart
│   │   │   └── presentation/
│   │   │       ├── login_screen.dart
│   │   │       └── register_screen.dart
│   │   ├── expenses/
│   │   │   ├── data/
│   │   │   │   ├── models/
│   │   │   │   │   └── expense_model.dart
│   │   │   │   └── repositories/
│   │   │   │       └── expense_repository.dart
│   │   │   ├── domain/
│   │   │   │   └── expense_provider.dart
│   │   │   └── presentation/
│   │   │       ├── expense_list_screen.dart
│   │   │       ├── expense_form_screen.dart
│   │   │       └── widgets/
│   │   │           ├── expense_card.dart
│   │   │           └── filter_bottom_sheet.dart
│   │   ├── categories/
│   │   │   ├── data/
│   │   │   ├── domain/
│   │   │   └── presentation/
│   │   ├── dashboard/
│   │   │   ├── data/
│   │   │   ├── domain/
│   │   │   └── presentation/
│   │   │       ├── dashboard_screen.dart
│   │   │       └── widgets/
│   │   │           ├── stats_card.dart
│   │   │           ├── category_chart.dart
│   │   │           └── recent_expenses_list.dart
│   │   ├── reports/
│   │   │   ├── data/
│   │   │   ├── domain/
│   │   │   └── presentation/
│   │   │       ├── reports_screen.dart
│   │   │       └── widgets/
│   │   │           └── report_filter_bar.dart
│   │   └── profile/
│   │       ├── data/
│   │       ├── domain/
│   │       └── presentation/
│   │           └── profile_screen.dart
│   └── shared/
│       ├── widgets/
│       │   ├── custom_button.dart
│       │   ├── custom_text_field.dart
│       │   ├── loading_overlay.dart
│       │   ├── error_snackbar.dart
│       │   └── empty_state_widget.dart
│       └── models/
│           └── pagination_meta.dart
├── test/
│   ├── unit/
│   └── widget/
├── pubspec.yaml
└── analysis_options.yaml
```

---

## 4. Authentication Design

### Sanctum Token Flow

```
Flutter App                          Laravel API
    │                                     │
    │  POST /api/v1/auth/login            │
    │  { email, password, device_name }   │
    ├────────────────────────────────────▶│
    │                                     │  Validate credentials
    │                                     │  Create PersonalAccessToken
    │                                     │  (abilities: [*])
    │  200 { token, user }                │
    │◀────────────────────────────────────┤
    │                                     │
    │  Store token in SecureStorage       │
    │                                     │
    │  GET /api/v1/expenses               │
    │  Authorization: Bearer <token>      │
    ├────────────────────────────────────▶│
    │                                     │  auth:sanctum middleware
    │                                     │  Validates token in
    │                                     │  personal_access_tokens table
    │  200 { data: [...] }                │
    │◀────────────────────────────────────┤
    │                                     │
    │  POST /api/v1/auth/logout           │
    │  Authorization: Bearer <token>      │
    ├────────────────────────────────────▶│
    │                                     │  $request->user()
    │                                     │    ->currentAccessToken()->delete()
    │  200 { message: "Logged out" }      │
    │◀────────────────────────────────────┤
```

### Token Lifecycle

- Tokens are stored in Laravel's `personal_access_tokens` table (created by Sanctum migration).
- Token expiration: set via `config/sanctum.php` → `expiration` (recommended: 43200 minutes = 30 days for mobile).
- The Flutter app stores the token in `flutter_secure_storage` (Android Keystore backed).
- On 401 response, the Flutter Dio interceptor clears the local token and redirects to the Login screen. There is no silent refresh (Sanctum stateless tokens do not support refresh tokens natively; re-login is required on expiry).
- Optionally extend Sanctum with a `last_used_at` check to implement a sliding expiration window.

### Middleware Stack (per route group)

```
/api/v1/auth/*          → No auth (public)
/api/v1/*               → auth:sanctum → EnsureUserIsActive
/api/v1/admin/*         → auth:sanctum → EnsureUserIsActive → EnsureIsAdmin
```

`ForceJsonResponse` middleware is applied globally to all API routes to ensure `Accept: application/json` is always treated as the expected format, preventing Laravel from returning HTML error pages.

---

## 5. Database Schema

### Entity Relationship Overview

```
users ──────────────< expenses >──────────── categories
  │                                               │
  │ (created_by FK)                               │
  └───────────────────────────────────────────────┘
```

### Table Definitions

#### `users`
```sql
CREATE TABLE users (
    id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name              VARCHAR(100)         NOT NULL,
    email             VARCHAR(191)         NOT NULL UNIQUE,
    password          VARCHAR(255)         NOT NULL,
    role              ENUM('admin','user') NOT NULL DEFAULT 'user',
    is_active         TINYINT(1)           NOT NULL DEFAULT 1,
    email_verified_at TIMESTAMP            NULL,
    remember_token    VARCHAR(100)         NULL,
    created_at        TIMESTAMP            NULL,
    updated_at        TIMESTAMP            NULL,
    INDEX idx_role (role),
    INDEX idx_is_active (is_active)
);
```

#### `categories`
```sql
CREATE TABLE categories (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100)    NOT NULL,
    icon        VARCHAR(100)    NOT NULL DEFAULT 'category',
    -- icon stores a Material icon name or Unicode codepoint string
    color       VARCHAR(7)      NOT NULL DEFAULT '#607D8B',
    -- color is a hex color string e.g. '#FF5733'
    is_active   TINYINT(1)      NOT NULL DEFAULT 1,
    created_by  BIGINT UNSIGNED NOT NULL,
    created_at  TIMESTAMP       NULL,
    updated_at  TIMESTAMP       NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    INDEX idx_is_active (is_active)
);
```

#### `expenses`
```sql
CREATE TABLE expenses (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT UNSIGNED NOT NULL,
    category_id     BIGINT UNSIGNED NOT NULL,
    amount          DECIMAL(10, 2)  NOT NULL,
    notes           TEXT            NULL,
    payment_method  ENUM('cash','upi','card','bank_transfer') NOT NULL,
    expense_date    DATE            NOT NULL,
    created_at      TIMESTAMP       NULL,
    updated_at      TIMESTAMP       NULL,
    deleted_at      TIMESTAMP       NULL,    -- soft delete
    FOREIGN KEY (user_id)     REFERENCES users(id)      ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
    INDEX idx_user_date      (user_id, expense_date),
    INDEX idx_user_category  (user_id, category_id),
    INDEX idx_payment_method (payment_method),
    INDEX idx_deleted_at     (deleted_at)
);
```

#### `personal_access_tokens` (auto-created by Sanctum)
```bash
# Run: php artisan vendor:publish --provider="Laravel\Sanctum\SanctumServiceProvider"
# Then: php artisan migrate
# Table is managed entirely by Sanctum.
```

### Seeded Data

- One default admin user (`admin@expenso.com`) seeded via `UserSeeder`.
- Default categories (Food, Transport, Shopping, Healthcare, Entertainment, Utilities, Others) seeded via `CategorySeeder`.

---

## 6. API Design Principles

### RESTful Conventions

- All endpoints are prefixed: `/api/v1/`
- Resources are plural nouns: `/expenses`, `/categories`, `/users`
- HTTP verbs map to CRUD: GET=read, POST=create, PUT=replace, PATCH=partial update, DELETE=remove
- Nested admin routes are scoped: `/api/v1/admin/{resource}`
- Soft-deleted records are excluded by default; no `restore` endpoint in MVP

### Response Envelope

All responses (success and error) use a consistent JSON envelope:

```json
{
  "success": true,
  "message": "Expenses retrieved successfully.",
  "data": { },
  "meta": {
    "pagination": {
      "current_page": 1,
      "per_page": 15,
      "total": 120,
      "last_page": 8,
      "from": 1,
      "to": 15
    }
  }
}
```

- `data` is `null` for 204-equivalent responses (logout, delete).
- `meta` is omitted when not paginated.
- Error responses use `success: false` and include `errors` object for validation failures.

### HTTP Status Codes

| Scenario                    | Status Code |
|-----------------------------|-------------|
| Success with data           | 200         |
| Resource created            | 201         |
| Validation error            | 422         |
| Unauthenticated             | 401         |
| Forbidden (wrong role)      | 403         |
| Resource not found          | 404         |
| Conflict (business rule)    | 409         |
| Too many requests           | 429         |
| Server error                | 500         |

### Versioning Strategy

- Current version: `v1` (in URL path)
- Future versions add `/api/v2/` prefix; `v1` remains active until deprecated
- Version deprecation communicated via `Deprecation` response header

### Pagination

- Default: 15 records per page
- Controlled via `?per_page=N&page=N` query params
- Maximum `per_page`: 100

---

## 7. Security Considerations

### CORS

Configure `config/cors.php`:
```php
'paths'               => ['api/*'],
'allowed_origins'     => ['*'],   // Restrict to known domains in production
'allowed_methods'     => ['*'],
'allowed_headers'     => ['*'],
'supports_credentials'=> false,
```

For mobile apps, wildcard origin is acceptable since there is no browser same-origin policy for native apps. Lock down to specific domains if a web dashboard is added later.

### Rate Limiting

```php
RateLimiter::for('api', function (Request $request) {
    return Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
});

RateLimiter::for('auth', function (Request $request) {
    return Limit::perMinute(10)->by($request->ip());  // stricter for login
});
```

### Input Validation

- All input validated via `FormRequest` classes before reaching controllers.
- `amount` validated as `numeric|min:0.01|max:9999999.99`.
- `expense_date` validated as `date|before_or_equal:today`.
- `payment_method` validated against enum: `in:cash,upi,card,bank_transfer`.
- `category_id` validated as `exists:categories,id,is_active,1` to prevent assignment to disabled categories.

### SQL Injection Prevention

- All queries use Eloquent ORM or parameterized Query Builder bindings.
- No raw SQL with user input. If raw queries are needed, use `DB::select(DB::raw(...), [$param])` with bindings.

### Password Security

- Passwords hashed with `bcrypt` (Laravel default, cost factor 10+).
- Minimum password length: 8 characters, enforced in `RegisterRequest`.

### Token Security

- Tokens are hashed in the database (Sanctum stores SHA-256 hash of the plain token).
- Plain token is returned only once at login; never stored in plaintext server-side.
- `device_name` field recorded per token for token management UX.

### Additional Hardening

- `ForceJsonResponse` middleware ensures no HTML is leaked on errors.
- `APP_DEBUG=false` in production `.env`.
- File uploads not permitted in MVP (icons are string identifiers, not uploaded files).

---

## 8. Hosting Plan — Hostinger Deployment Checklist

### Prerequisites

- Hostinger VPS or Business Shared Hosting plan (PHP 8.2 available)
- MySQL database created via Hostinger hPanel
- Domain/subdomain configured (e.g., `api.expenso.com`)
- SSL certificate activated (Let's Encrypt via hPanel)

### Deployment Steps

1. **Upload code** via Git pull on VPS, or FTP/File Manager on shared hosting.
   - Place Laravel project in `/public_html/expenso-api/` or a subdomain document root.
   - Point the subdomain document root to `expenso-api/public/`.

2. **PHP version**: Set PHP 8.2 in hPanel → PHP Configuration.

3. **Environment file**:
   ```bash
   cp .env.example .env
   # APP_ENV=production, APP_DEBUG=false, APP_URL=https://api.expenso.com
   # APP_TIMEZONE=Asia/Kolkata   ← IST; governs "today" calculations and export timestamps
   # DB_HOST, DB_DATABASE, DB_USERNAME, DB_PASSWORD (from hPanel MySQL)
   # SANCTUM_STATEFUL_DOMAINS= (leave empty for pure API/mobile)
   ```

4. **Install dependencies** (on VPS via SSH):
   ```bash
   composer install --no-dev --optimize-autoloader
   ```

5. **Generate app key**:
   ```bash
   php artisan key:generate
   ```

6. **Run migrations and seeders**:
   ```bash
   php artisan migrate --force
   php artisan db:seed --force
   ```

7. **Storage symlink**:
   ```bash
   php artisan storage:link
   ```

8. **Optimize for production**:
   ```bash
   php artisan config:cache
   php artisan route:cache
   php artisan view:cache
   ```

9. **File permissions**:
   ```bash
   chmod -R 775 storage bootstrap/cache
   chown -R www-data:www-data storage bootstrap/cache
   ```

10. **Queue Worker** (for async PDF/Excel generation in Phase 2):
    - On VPS: set up a `supervisor` process for `php artisan queue:work`.
    - On shared hosting: use Hostinger Cron Jobs with `php artisan schedule:run` every minute as a fallback (synchronous generation only).

11. **Cron Job** (Hostinger hPanel → Cron Jobs):
    ```
    * * * * * /usr/bin/php /home/username/public_html/expenso-api/artisan schedule:run >> /dev/null 2>&1
    ```

12. **Apache `.htaccess`** (already included in `public/.htaccess` by Laravel):
    - Ensure `mod_rewrite` is enabled on Hostinger (it is by default on Apache plans).

---

## 9. Development Phases

### Phase 1 — MVP (Weeks 1–6)

**Backend:**
- [ ] Laravel project scaffold + Sanctum setup
- [ ] Database migrations + seeders
- [ ] Auth endpoints (register, login, logout)
- [ ] Category CRUD (admin only) + toggle
- [ ] Expense CRUD (per user) + soft delete
- [ ] Dashboard aggregation endpoint
- [ ] Basic report endpoint (filtered list)
- [ ] `ForceJsonResponse` + `EnsureIsAdmin` middleware
- [ ] Rate limiting on auth routes
- [ ] Deploy to Hostinger

**Flutter:**
- [ ] Project scaffold + Riverpod + GoRouter
- [ ] Dio client + Auth interceptor + SecureStorage
- [ ] Login + Register screens
- [ ] Expense list + form screens
- [ ] Dashboard screen with summary cards
- [ ] Category picker in expense form
- [ ] Profile screen (view + edit name/password)
- [ ] Logout flow

### Phase 2 — Reports & Export (Weeks 7–10)

**Backend:**
- [ ] `ReportService` with date-range aggregations
- [ ] PDF export via DomPDF
- [ ] Excel export via Maatwebsite Excel
- [ ] Admin panel endpoints (all expenses, all users, analytics)
- [ ] File download endpoints with `Content-Disposition` headers

**Flutter:**
- [ ] Reports screen with filter bar (period, category, payment method)
- [ ] Line/bar chart for spending trends (`fl_chart`)
- [ ] Export button → download PDF/Excel → open with `open_filex`
- [ ] Admin screens (conditionally shown based on `role`)

### Phase 3 — Future Scope (Post-launch)

- [ ] Budget/limit alerts per category per month
- [ ] Recurring expenses (scheduled auto-add)
- [ ] Multi-currency support
- [ ] Push notifications (Firebase FCM)
- [ ] iOS build + App Store release
- [ ] Web dashboard (React or Filament PHP admin panel)
- [ ] OAuth2 social login (Google)
- [ ] Expense receipt photo attachment (S3/Cloudflare R2)
- [ ] Data backup/export to user email (monthly digest)

---

## Key Implementation Notes

### Laravel
- Register `ForceJsonResponse` as global API middleware in `bootstrap/app.php` to prevent HTML error pages reaching the Flutter app.
- Use PHP enums (backed by string) for `PaymentMethod` and `UserRole` — cast them on the Eloquent model.
- Use `SoftDeletes` trait on the `Expense` model; ensure `deleted_at` is excluded from all aggregation queries via default Eloquent scope.
- The `amount` field should use `DECIMAL(10,2)` in MySQL and be cast as `'decimal:2'` in the Eloquent model to avoid floating-point issues.
- For Dashboard and Analytics endpoints, use a single Eloquent query with `selectRaw` aggregates rather than N+1 queries per category.

### Flutter
- The Dio interceptor should queue failed requests while refreshing auth rather than immediately redirecting to login — avoid flashing the login screen on brief token hiccups.
- Use `Riverpod AsyncNotifier` for expense state to handle loading/error/data states cleanly.
- The `expense_date` field is `DATE` (not datetime), so always serialize as `YYYY-MM-DD` from Dart's `DateFormat('yyyy-MM-dd').format(date)`.
- Store the user's `role` alongside the token in `SecureStorage` to gate admin UI locally without an extra API call.
