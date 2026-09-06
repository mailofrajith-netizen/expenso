# Functional Specification Document

| Field       | Value                        |
|-------------|------------------------------|
| Project     | Expenso — Expense Manager    |
| Version     | 1.0                          |
| Date        | 2026-05-22                   |
| Author      | Business Analyst Agent       |
| Status      | Approved (v1.0)              |

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Actors and Roles](#2-actors-and-roles)
3. [User Stories by Module](#3-user-stories-by-module)
4. [Acceptance Criteria](#4-acceptance-criteria)
5. [Functional Requirements](#5-functional-requirements)
6. [Non-Functional Requirements](#6-non-functional-requirements)
7. [Data Entities](#7-data-entities)
8. [Business Rules](#8-business-rules)
9. [Out of Scope (v1.0)](#9-out-of-scope-v10)
10. [Open Questions](#10-open-questions)

---

## 1. Executive Summary

Expenso is a personal expense management mobile application built for Android using Flutter, backed by a Laravel REST API and a MySQL database hosted on Hostinger. The application enables individual users to record, categorize, and analyze their daily spending with minimal friction. A dedicated Admin role provides platform governance through category management and cross-user analytics. Expenso solves the problem of fragmented, manual expense tracking by offering a structured, category-driven workflow alongside visual reporting tools such as pie charts and spending trend graphs. The v1.0 release establishes the core tracking and reporting foundation, with a clearly defined future roadmap for AI insights, OCR bill scanning, budget planning, and push notifications.

---

## 2. Actors and Roles

| Actor        | Description                                              | Access Scope                                                                                     |
|--------------|----------------------------------------------------------|--------------------------------------------------------------------------------------------------|
| Guest        | An unauthenticated visitor to the app                    | Registration screen, Login screen only                                                           |
| Normal User  | A registered, authenticated user managing own expenses   | Own expense CRUD, personal dashboard, personal reports, profile management                       |
| Admin        | A privileged user with platform-level governance rights  | All Normal User rights + Category management, view all users' expenses, view platform analytics  |
| System       | Automated background processes                           | Token validation, session expiry enforcement, soft-delete enforcement                            |

### Role Permission Matrix

| Feature                          | Guest | Normal User | Admin |
|----------------------------------|-------|-------------|-------|
| Register / Login                 | Yes   | N/A         | N/A   |
| Logout                           | No    | Yes         | Yes   |
| Add / Edit / Delete own expense  | No    | Yes         | Yes   |
| View own dashboard               | No    | Yes         | Yes   |
| View own reports                 | No    | Yes         | Yes   |
| Export own reports (PDF/Excel)   | No    | Yes         | Yes   |
| Add / Edit / Delete category     | No    | No          | Yes   |
| Enable / Disable category        | No    | No          | Yes   |
| View all users' expenses         | No    | No          | Yes   |
| View platform-wide analytics     | No    | No          | Yes   |
| Manage users (future)            | No    | No          | No    |

---

## 3. User Stories by Module

### 3.1 Authentication Module

**US-AUTH-001**
As a Guest, I want to register with my name, email address, and password, so that I can create a personal Expenso account.

**US-AUTH-002**
As a Guest, I want to log in using my registered email and password, so that I can access my expense data securely.

**US-AUTH-003**
As a Normal User or Admin, I want to log out of the application, so that my session is terminated and my data remains private on shared devices.

**US-AUTH-004**
As a Normal User or Admin, I want my session to be maintained via a secure token, so that I do not have to log in again on every app launch within a valid session window.

**US-AUTH-005**
As a Normal User or Admin, I want to receive clear error messages when login fails, so that I understand whether the issue is my email, password, or account status.

---

### 3.2 Category Management Module

**US-CAT-001**
As an Admin, I want to add a new expense category with a name and icon, so that users can classify their expenses accurately.

**US-CAT-002**
As an Admin, I want to edit an existing category's name or icon, so that I can correct or update category details without deleting it.

**US-CAT-003**
As an Admin, I want to delete a category that has no associated expenses, so that I can remove unused categories and keep the list clean.

**US-CAT-004**
As an Admin, I want to disable a category without deleting it, so that it no longer appears to users for new expenses while historical data referencing it remains intact.

**US-CAT-005**
As an Admin, I want to re-enable a previously disabled category, so that users can resume using it for new expenses.

**US-CAT-006**
As a Normal User, I want to see only active (enabled) categories when adding or editing an expense, so that I am not presented with irrelevant or retired categories.

---

### 3.3 Expense Management Module

**US-EXP-001**
As a Normal User, I want to add a new expense by specifying a category, amount, notes, payment method, and date, so that I have a complete and accurate record of my spending.

**US-EXP-002**
As a Normal User, I want to edit an existing expense I have previously added, so that I can correct mistakes or update details.

**US-EXP-003**
As a Normal User, I want to delete an expense I have previously added, so that I can remove erroneous or duplicate records.

**US-EXP-004**
As a Normal User, I want to select a payment method (Cash, UPI, Card, Bank Transfer) when recording an expense, so that I can track how I am spending across payment types.

**US-EXP-005**
As a Normal User, I want to select a date for an expense (defaulting to today), so that I can log past expenses retroactively as well as current ones.

**US-EXP-006**
As a Normal User, I want to add optional free-text notes to an expense, so that I can record context or details that a category alone does not capture.

---

### 3.4 Dashboard Module

**US-DASH-001**
As a Normal User, I want to see today's total expenses at a glance on the dashboard, so that I am immediately aware of how much I have spent today.

**US-DASH-002**
As a Normal User, I want to see the current month's total expenses on the dashboard, so that I can monitor my monthly spending trend.

**US-DASH-003**
As a Normal User, I want to see a category-wise breakdown of my expenses on the dashboard, so that I understand which categories are consuming the most of my budget.

**US-DASH-004**
As a Normal User, I want to see a list of my most recent expenses on the dashboard, so that I can quickly verify recent entries without navigating to the full list.

**US-DASH-005**
As a Normal User, I want to view a pie chart showing the percentage breakdown of my expenses by category for the current month, so that I can visually understand my spending distribution.

**US-DASH-006**
As a Normal User, I want to view a bar or line graph showing my spending per month over recent months, so that I can identify trends in my overall spending behavior.

---

### 3.5 Reports Module

**US-REP-001**
As a Normal User, I want to filter my expense report by a custom date range, so that I can analyze spending for any specific period.

**US-REP-002**
As a Normal User, I want to filter my expense report by category, so that I can review spending for a specific category only.

**US-REP-003**
As a Normal User, I want to filter my expense report by payment method, so that I can see how much I have spent via each payment type.

**US-REP-004**
As a Normal User, I want to view my expenses grouped by day, so that I can see a day-by-day breakdown.

**US-REP-005**
As a Normal User, I want to view my expenses grouped by week, so that I can analyze weekly spending patterns.

**US-REP-006**
As a Normal User, I want to view my expenses grouped by month, so that I can compare my monthly spending over time.

**US-REP-007**
As a Normal User, I want to view my expenses grouped by category, so that I can understand total spending per category within a selected period.

**US-REP-008**
As a Normal User, I want to export my filtered expense report as a PDF, so that I can save or share a printable record.

**US-REP-009**
As a Normal User, I want to export my filtered expense report as an Excel file, so that I can perform further analysis in a spreadsheet application.

---

### 3.6 Admin Panel Module

**US-ADM-001**
As an Admin, I want to view a list of all categories with their current status (active/inactive), so that I can manage the platform's category taxonomy.

**US-ADM-002**
As an Admin, I want to view a consolidated list of all users' expenses with filters, so that I can audit and oversee platform-wide spending activity.

**US-ADM-003**
As an Admin, I want to view platform-wide analytics (total expenses, per-user totals, category distribution), so that I can understand aggregate usage and platform health.

**US-ADM-004**
As an Admin, I want to filter the all-users expense view by user, date range, category, and payment method, so that I can narrow down specific data during audits.

---

## 4. Acceptance Criteria

### AC-AUTH-001 — User Registration

**Given** a Guest is on the Registration screen,
**When** they submit the form with a valid unique email, a name (1–100 characters), and a password meeting complexity rules,
**Then** a new user account is created, the user receives a success confirmation, and they are redirected to the Login screen.

**Given** a Guest submits the registration form with an email already in use,
**When** the form is submitted,
**Then** the system returns an error message stating "This email address is already registered" and does not create a duplicate account.

**Given** a Guest submits the registration form with an invalid email format,
**When** the form is submitted,
**Then** the system returns a field-level validation error "Please enter a valid email address".

**Given** a Guest submits the registration form with a password that does not meet complexity requirements,
**When** the form is submitted,
**Then** the system returns a field-level error describing the password requirements.

**Given** any required field (name, email, password) is left empty,
**When** the form is submitted,
**Then** the system returns a field-level error "This field is required" for each empty field.

---

### AC-AUTH-002 — User Login

**Given** a registered user enters their correct email and password,
**When** they tap Login,
**Then** the system returns a valid API token, the session is established, and the user is navigated to the Dashboard.

**Given** a registered user enters an incorrect password,
**When** they tap Login,
**Then** the system returns an error message "Invalid email or password" without specifying which field is wrong (to prevent enumeration).

**Given** a user enters an email that does not exist in the system,
**When** they tap Login,
**Then** the system returns the same generic error "Invalid email or password".

**Given** any required field (email, password) is blank on the Login form,
**When** they tap Login,
**Then** the system returns a field-level validation error before making any API call.

---

### AC-AUTH-003 — Logout

**Given** an authenticated user taps Logout,
**When** the action is confirmed,
**Then** the session token is revoked on the server, local token storage is cleared, and the user is redirected to the Login screen.

**Given** a user's token is revoked (e.g., logged out on another device),
**When** they attempt to access any authenticated screen,
**Then** the system returns an unauthenticated error and redirects the user to the Login screen.

---

### AC-CAT-001 — Add Category

**Given** an Admin is on the Category Management screen,
**When** they submit a new category with a unique name and a selected icon,
**Then** the category is saved with status Active and appears in the category list immediately.

**Given** an Admin attempts to create a category with a name that already exists (case-insensitive),
**When** the form is submitted,
**Then** the system returns an error "A category with this name already exists".

**Given** an Admin submits the category form with the name field empty,
**When** the form is submitted,
**Then** the system returns a validation error "Category name is required".

---

### AC-CAT-003 — Delete Category

**Given** an Admin attempts to delete a category that has no expenses associated with it,
**When** they confirm the deletion,
**Then** the category is permanently removed from the system and no longer appears in the list.

**Given** an Admin attempts to delete a category that has one or more expenses associated with it,
**When** they initiate deletion,
**Then** the system blocks the action and displays "This category cannot be deleted because it has existing expenses. Disable it instead."

---

### AC-CAT-004 — Disable Category

**Given** an Admin disables an active category,
**When** the action is confirmed,
**Then** the category status changes to Inactive, it no longer appears in the expense add/edit category dropdown for Normal Users, but all historical expenses referencing it remain intact and visible.

---

### AC-EXP-001 — Add Expense

**Given** a Normal User is on the Add Expense screen,
**When** they submit a valid expense with category, amount, payment method, and date,
**Then** the expense is saved and appears in the user's expense list and dashboard.

**Given** a Normal User submits an expense with amount equal to zero or a negative value,
**When** the form is submitted,
**Then** the system returns a validation error "Amount must be greater than zero".

**Given** a Normal User submits an expense with no category selected,
**When** the form is submitted,
**Then** the system returns a validation error "Please select a category".

**Given** a Normal User submits an expense with no payment method selected,
**When** the form is submitted,
**Then** the system returns a validation error "Please select a payment method".

**Given** a Normal User submits an expense with a date in the future,
**When** the form is submitted,
**Then** the system returns a validation error "Expense date cannot be in the future".

**Given** a Normal User submits an expense with a notes field exceeding the maximum character limit,
**When** the form is submitted,
**Then** the system returns a validation error indicating the maximum allowed length.

---

### AC-EXP-003 — Delete Expense

**Given** a Normal User initiates deletion of their own expense,
**When** they confirm the action,
**Then** the expense is soft-deleted and no longer appears in the active expense list, dashboard totals, or reports.

**Given** a Normal User attempts to delete another user's expense via a direct API call,
**When** the request is processed,
**Then** the system returns a 403 Forbidden error and does not delete the expense.

---

### AC-DASH-001 — Dashboard Totals

**Given** an authenticated Normal User opens the Dashboard,
**When** the screen loads,
**Then** the system displays today's total expense and the current month's total expense, both calculated from the user's non-deleted expenses only.

**Given** a user has no expenses recorded for today,
**When** the Dashboard loads,
**Then** today's total is displayed as zero (not blank or an error).

---

### AC-REP-001 — Report Filtering

**Given** a Normal User applies a date range filter on the Reports screen,
**When** the filter is applied,
**Then** only expenses within the inclusive start and end dates are displayed.

**Given** a Normal User sets a start date that is after the end date,
**When** the filter is applied,
**Then** the system returns a validation error "Start date must be before or equal to end date".

---

### AC-REP-008 — PDF Export

**Given** a Normal User applies filters and taps Export as PDF,
**When** the export is processed,
**Then** a PDF file is generated reflecting the currently filtered data, including applied filter labels, and is made available for download or sharing.

**Given** a Normal User attempts to export a report with no expense data in the selected filter,
**When** the export is processed,
**Then** the system either generates an empty-state PDF or displays a message "No data available for the selected filters" without crashing.

---

### AC-ADM-002 — Admin Views All Expenses

**Given** an Admin accesses the All Expenses view,
**When** the screen loads without filters,
**Then** all non-deleted expenses from all users are displayed, paginated, with user identity visible.

**Given** a Normal User attempts to access the Admin All Expenses endpoint via direct API call,
**When** the request is processed,
**Then** the system returns a 403 Forbidden error.

---

## 5. Functional Requirements

### 5.1 Authentication (FR-AUTH)

| ID           | Requirement                                                                                                                          |
|--------------|--------------------------------------------------------------------------------------------------------------------------------------|
| FR-AUTH-001  | The system shall provide a registration form accepting name, email, and password.                                                    |
| FR-AUTH-002  | The system shall validate that the email is unique (case-insensitive) at registration.                                               |
| FR-AUTH-003  | The system shall enforce password minimum length of 8 characters, with at least one uppercase letter, one lowercase letter, and one number. |
| FR-AUTH-004  | The system shall hash passwords before storage using a secure algorithm (bcrypt).                                                    |
| FR-AUTH-005  | The system shall issue a Laravel Sanctum API token upon successful login.                                                            |
| FR-AUTH-006  | The system shall revoke the Sanctum token upon logout.                                                                               |
| FR-AUTH-007  | The system shall reject all authenticated API requests that carry an invalid or expired token with HTTP 401.                         |
| FR-AUTH-008  | The system shall not disclose whether an unrecognized identifier is an email or password error in login failure responses.            |
| FR-AUTH-009  | The system shall assign a default role of "Normal User" to all new registrations.                                                    |
| FR-AUTH-010  | The system shall persist the session token securely in local device storage across app restarts.                                     |

---

### 5.2 Category Management (FR-CAT)

| ID          | Requirement                                                                                                                         |
|-------------|-------------------------------------------------------------------------------------------------------------------------------------|
| FR-CAT-001  | The system shall allow only Admin-role users to create, update, or delete categories.                                               |
| FR-CAT-002  | Each category shall have a unique name (case-insensitive), an icon identifier, and a status (Active / Inactive).                    |
| FR-CAT-003  | The system shall prevent deletion of any category that has one or more associated expense records.                                  |
| FR-CAT-004  | The system shall support soft-disabling of categories while preserving all historical expense associations.                         |
| FR-CAT-005  | Only Active categories shall be returned when the expense add/edit form requests the category list.                                 |
| FR-CAT-006  | Deleted categories (where permissible) shall be hard-deleted from the database.                                                     |
| FR-CAT-007  | The category icon shall be selected from a predefined icon set provided by the Admin UI.                                            |
| FR-CAT-008  | The system shall provide default seed categories: Food, Fuel, Shopping, Travel, EMI, Medical, Bills, Entertainment.                 |

---

### 5.3 Expense Management (FR-EXP)

| ID          | Requirement                                                                                                                         |
|-------------|-------------------------------------------------------------------------------------------------------------------------------------|
| FR-EXP-001  | The system shall allow authenticated Normal Users to create an expense record containing: category, amount, notes, payment method, date. |
| FR-EXP-002  | The amount field shall accept only positive decimal values greater than zero, with a maximum of 2 decimal places.                   |
| FR-EXP-003  | The payment method field shall be a controlled enumeration: Cash, UPI, Card, Bank Transfer.                                        |
| FR-EXP-004  | The date field shall default to the current date and shall not allow future dates.                                                  |
| FR-EXP-005  | The notes field shall be optional and shall have a maximum length of 500 characters.                                                |
| FR-EXP-006  | A Normal User may only edit or delete expense records they own.                                                                     |
| FR-EXP-007  | The system shall perform soft deletion on expense records (set deleted_at timestamp).                                               |
| FR-EXP-008  | Soft-deleted expenses shall be excluded from all dashboard calculations, report queries, and list views.                            |
| FR-EXP-009  | The system shall return HTTP 403 if a user attempts to modify or delete another user's expense.                                     |
| FR-EXP-010  | The category assigned to an expense must be an Active category at the time of creation.                                             |

---

### 5.4 Dashboard (FR-DASH)

| ID           | Requirement                                                                                                                         |
|--------------|-------------------------------------------------------------------------------------------------------------------------------------|
| FR-DASH-001  | The dashboard shall display the authenticated user's total expense amount for the current calendar day.                             |
| FR-DASH-002  | The dashboard shall display the authenticated user's total expense amount for the current calendar month.                           |
| FR-DASH-003  | The dashboard shall display a per-category breakdown (category name, total amount) for the current calendar month.                  |
| FR-DASH-004  | The dashboard shall display a chronologically ordered list of the user's most recent expenses (default: last 5 entries).            |
| FR-DASH-005  | The dashboard shall render a pie chart representing the percentage of total monthly spend per category.                             |
| FR-DASH-006  | The dashboard shall render a bar or line chart representing total spending per month for the most recent 6 months.                  |
| FR-DASH-007  | All dashboard figures shall reflect only the authenticated user's non-deleted expenses.                                             |
| FR-DASH-008  | Dashboard data shall be refreshed each time the user navigates to or refreshes the Dashboard screen.                                |

---

### 5.5 Reports (FR-REP)

| ID          | Requirement                                                                                                                          |
|-------------|--------------------------------------------------------------------------------------------------------------------------------------|
| FR-REP-001  | The system shall allow filtering of expenses by a date range (start date, end date, both inclusive).                                 |
| FR-REP-002  | The system shall allow filtering of expenses by one or more categories.                                                              |
| FR-REP-003  | The system shall allow filtering of expenses by one or more payment methods.                                                         |
| FR-REP-004  | Filters shall be combinable (e.g., date range AND category AND payment method simultaneously).                                       |
| FR-REP-005  | The system shall support grouping the report view by: Daily, Weekly, Monthly, Category-wise.                                         |
| FR-REP-006  | Each grouped view shall show a subtotal for the group alongside individual expense rows.                                              |
| FR-REP-007  | The system shall generate a PDF export of the currently filtered and grouped report data.                                            |
| FR-REP-008  | The system shall generate an Excel (.xlsx) export of the currently filtered and grouped report data.                                 |
| FR-REP-009  | Exported files shall include: applied filter summary, report generation date and time, user name, and all visible columns.           |
| FR-REP-010  | Report data shall be scoped to the authenticated user's own expenses only (for Normal User role).                                    |
| FR-REP-011  | The system shall validate that start date is not after end date before executing a filter query.                                     |

---

### 5.6 Admin Panel (FR-ADM)

| ID          | Requirement                                                                                                                          |
|-------------|--------------------------------------------------------------------------------------------------------------------------------------|
| FR-ADM-001  | All Admin Panel endpoints shall require Admin role authorization; Normal Users shall receive HTTP 403.                               |
| FR-ADM-002  | The Admin Panel shall provide a category management interface covering create, read, update, soft-disable, and hard-delete actions.  |
| FR-ADM-003  | The Admin Panel shall provide a paginated view of all users' expense records across the platform.                                    |
| FR-ADM-004  | The Admin all-expenses view shall support filtering by user, date range, category, and payment method.                               |
| FR-ADM-005  | The Admin Panel shall display platform-wide aggregate analytics: total expenses (all users), per-user totals, category distribution. |
| FR-ADM-006  | Admin analytics shall reflect only non-deleted expense records.                                                                      |

---

## 6. Non-Functional Requirements

### 6.1 Performance

| ID       | Requirement                                                                                                           |
|----------|-----------------------------------------------------------------------------------------------------------------------|
| NFR-P-01 | The Dashboard API response shall complete within 2 seconds under normal load for a user with up to 1,000 expenses.   |
| NFR-P-02 | Report queries with date range filters shall complete within 3 seconds for a dataset of up to 5,000 expense records. |
| NFR-P-03 | PDF and Excel exports shall complete generation within 10 seconds for up to 1,000 expense records.                   |
| NFR-P-04 | All list-based API endpoints shall implement server-side pagination (default page size: 20 records).                  |

### 6.2 Security

| ID       | Requirement                                                                                                                          |
|----------|--------------------------------------------------------------------------------------------------------------------------------------|
| NFR-S-01 | All API communication shall occur over HTTPS/TLS.                                                                                   |
| NFR-S-02 | Passwords shall be stored using bcrypt hashing with a minimum cost factor of 10.                                                    |
| NFR-S-03 | API tokens shall be managed via Laravel Sanctum and shall be invalidated on logout.                                                 |
| NFR-S-04 | Every API endpoint shall enforce authentication; unauthenticated requests shall receive HTTP 401.                                   |
| NFR-S-05 | Every API endpoint that is role-restricted shall enforce role-based authorization; unauthorized requests shall receive HTTP 403.    |
| NFR-S-06 | All user-supplied input shall be sanitized and validated server-side to prevent SQL injection and XSS.                              |
| NFR-S-07 | Sensitive tokens shall be stored in Flutter's secure storage (not shared preferences).                                              |
| NFR-S-08 | The API shall implement rate limiting on the login endpoint to mitigate brute-force attacks.                                        |

### 6.3 Usability

| ID       | Requirement                                                                                                       |
|----------|-------------------------------------------------------------------------------------------------------------------|
| NFR-U-01 | The application shall function on Android devices running API level 26 (Android 8.0) and above.                  |
| NFR-U-02 | All primary user actions (add expense, view dashboard) shall be reachable within 2 taps from the home screen.    |
| NFR-U-03 | The application shall display user-friendly error messages for all API error states rather than raw error codes.  |
| NFR-U-04 | Form validation errors shall be displayed inline at the field level, not only as global alerts.                   |
| NFR-U-05 | The application shall support both light and dark mode display.                                                   |

### 6.4 Reliability

| ID       | Requirement                                                                                                       |
|----------|-------------------------------------------------------------------------------------------------------------------|
| NFR-R-01 | The application shall handle network unavailability gracefully and display a user-facing offline notice.          |
| NFR-R-02 | The API shall return structured JSON error responses for all failure states (4xx, 5xx).                           |
| NFR-R-03 | Database operations that modify data shall use transactions to ensure atomicity.                                   |
| NFR-R-04 | The system shall maintain data integrity through foreign key constraints at the database level.                    |

### 6.5 Maintainability

| ID       | Requirement                                                                                                        |
|----------|--------------------------------------------------------------------------------------------------------------------|
| NFR-M-01 | The Laravel API shall follow RESTful conventions for all endpoint design.                                           |
| NFR-M-02 | The Flutter application shall separate UI, business logic, and data layers (e.g., using a state management pattern).|
| NFR-M-03 | API responses shall follow a consistent envelope format: `{ status, message, data, errors }`.                      |

---

## 7. Data Entities

### 7.1 User

Represents a registered account in the system.

| Attribute      | Type         | Constraints                                          |
|----------------|--------------|------------------------------------------------------|
| id             | Integer (PK) | Auto-increment, not null                             |
| name           | String       | Required, max 100 characters                         |
| email          | String       | Required, unique (case-insensitive), valid email format |
| password       | String       | Required, bcrypt-hashed, stored value not returned   |
| role           | Enum         | Values: `admin`, `user`; default `user`              |
| email_verified_at | Timestamp | Nullable; reserved for future email verification     |
| created_at     | Timestamp    | Auto-set on creation                                 |
| updated_at     | Timestamp    | Auto-set on update                                   |

---

### 7.2 Category

Represents a classification label for expenses, managed by Admin.

| Attribute   | Type         | Constraints                                              |
|-------------|--------------|----------------------------------------------------------|
| id          | Integer (PK) | Auto-increment, not null                                 |
| name        | String       | Required, unique (case-insensitive), max 100 characters  |
| icon        | String       | Required, identifier from predefined icon set            |
| is_active   | Boolean      | Default `true`; `false` means disabled                   |
| created_at  | Timestamp    | Auto-set on creation                                     |
| updated_at  | Timestamp    | Auto-set on update                                       |

---

### 7.3 Expense

Represents a single spending record created by a user.

| Attribute      | Type           | Constraints                                                             |
|----------------|----------------|-------------------------------------------------------------------------|
| id             | Integer (PK)   | Auto-increment, not null                                                |
| user_id        | Integer (FK)   | References `users.id`, required, not null                               |
| category_id    | Integer (FK)   | References `categories.id`, required, not null                          |
| amount         | Decimal(10, 2) | Required, must be > 0                                                   |
| payment_method | Enum           | Values: `cash`, `upi`, `card`, `bank_transfer`; required                |
| notes          | Text           | Nullable, max 500 characters                                            |
| expense_date   | Date           | Required, must not be a future date                                     |
| deleted_at     | Timestamp      | Nullable; soft-delete timestamp, managed by SoftDeletes                 |
| created_at     | Timestamp      | Auto-set on creation                                                    |
| updated_at     | Timestamp      | Auto-set on update                                                      |

---

### 7.4 Role

Role is managed as an enum column on the User entity in v1.0. It is not a separate relational table in the initial design.

| Value  | Description                                         |
|--------|-----------------------------------------------------|
| user   | Default role. Access limited to own data.           |
| admin  | Elevated role. Access to category management and all-user data views. |

Note: If role requirements expand in future versions (e.g., manager, accountant), a dedicated `roles` and `user_roles` table structure should be introduced.

---

## 8. Business Rules

### 8.1 Category Rules

| Rule ID  | Rule Description                                                                                                                                 |
|----------|-------------------------------------------------------------------------------------------------------------------------------------------------|
| BR-CAT-01 | A category name must be unique across all categories regardless of case (e.g., "food" and "Food" are the same).                               |
| BR-CAT-02 | A category with one or more associated expense records (including soft-deleted expenses) cannot be hard-deleted.                                |
| BR-CAT-03 | Disabling a category does not alter or remove any existing expense records that reference it.                                                   |
| BR-CAT-04 | A disabled category must not appear in the category selection list when a user is creating or editing an expense.                               |
| BR-CAT-05 | If a category is disabled after a user begins editing an expense that uses it, the existing value is retained for that expense but the user cannot select the disabled category for new expenses. |
| BR-CAT-06 | Icon assignment is mandatory for every category.                                                                                                |

---

### 8.2 Expense Rules

| Rule ID  | Rule Description                                                                                                                                 |
|----------|-------------------------------------------------------------------------------------------------------------------------------------------------|
| BR-EXP-01 | Expense amount must be a positive decimal value greater than zero. Zero and negative values are not allowed.                                   |
| BR-EXP-02 | Expense amount is stored and displayed with exactly 2 decimal places.                                                                          |
| BR-EXP-03 | The expense date must not be a future date (future = after the current calendar date in IST, Asia/Kolkata, UTC+5:30).                           |
| BR-EXP-04 | Payment method must be one of the four defined values: Cash, UPI, Card, Bank Transfer. No free-text entry is permitted.                        |
| BR-EXP-05 | A user can only view, edit, or delete expenses they personally created. Cross-user access is prohibited for Normal Users.                       |
| BR-EXP-06 | Deleting an expense performs a soft delete. The record is not permanently removed from the database.                                            |
| BR-EXP-07 | Soft-deleted expenses are excluded from all aggregate totals, reports, and list views.                                                          |
| BR-EXP-08 | An expense may only be created using an Active (enabled) category. Assigning a disabled category at creation time must be blocked.              |
| BR-EXP-09 | There is no defined maximum number of expenses a user may create (no per-user cap in v1.0).                                                     |

---

### 8.3 Authentication and Session Rules

| Rule ID   | Rule Description                                                                                                                                |
|-----------|-------------------------------------------------------------------------------------------------------------------------------------------------|
| BR-AUTH-01 | A user session token must be invalidated upon explicit logout.                                                                                 |
| BR-AUTH-02 | Login failure messages must not distinguish between an unrecognized email and an incorrect password.                                           |
| BR-AUTH-03 | Password requirements: minimum 8 characters, at least 1 uppercase, 1 lowercase, 1 numeric digit.                                              |
| BR-AUTH-04 | Email addresses are treated case-insensitively during both registration uniqueness checks and login lookup.                                     |
| BR-AUTH-05 | A newly registered user is always assigned the `user` role. The `admin` role must be assigned manually at the database level or by a separate privileged process (not via the registration form). |

---

### 8.4 Dashboard and Report Rules

| Rule ID   | Rule Description                                                                                                                                |
|-----------|-------------------------------------------------------------------------------------------------------------------------------------------------|
| BR-DASH-01 | Dashboard totals are calculated using IST (Asia/Kolkata, UTC+5:30) as the authoritative timezone. The client timezone is not used.             |
| BR-DASH-02 | The monthly spending chart covers the most recent 6 complete calendar months plus the current partial month.                                   |
| BR-REP-01  | A report filter with a start date after the end date must be rejected with a validation error before any database query is executed.           |
| BR-REP-02  | An export (PDF or Excel) must reflect exactly the data visible under the currently applied filters, with no deviation.                         |
| BR-REP-03  | Report data scope for a Normal User is restricted to their own expenses. There is no exception to this rule.                                   |

---

### 8.5 Admin Panel Rules

| Rule ID   | Rule Description                                                                                                                                |
|-----------|-------------------------------------------------------------------------------------------------------------------------------------------------|
| BR-ADM-01 | Admin-only API endpoints must verify the `admin` role server-side on every request. Client-side role claims are not trusted.                   |
| BR-ADM-02 | Admins may view but not modify another user's expense records in v1.0. Edit/delete of others' expenses is out of scope.                        |
| BR-ADM-03 | Admin panel analytics include all users' non-deleted expenses.                                                                                  |

---

## 9. Out of Scope (v1.0)

The following features are acknowledged as future roadmap items. They must not be implemented in v1.0 but should be considered during architecture and database design to avoid breaking changes.

| Feature                    | Description                                                                                                        |
|----------------------------|--------------------------------------------------------------------------------------------------------------------|
| Push Notifications         | Expense reminders (e.g., daily prompt), monthly summary alerts, budget threshold alerts.                           |
| OCR Bill Scanning          | Camera-based scanning of physical receipts to auto-populate expense fields.                                        |
| AI Spending Insights       | Machine learning-driven analysis of spending patterns with personalized recommendations.                           |
| Budget Planning            | Per-category or overall monthly budget limits with progress tracking and alerts.                                    |
| Recurring Expenses         | Ability to define expenses that repeat on a schedule (daily, weekly, monthly) and auto-generate records.           |
| Cloud Sync / Multi-device  | Synchronization of expense data across multiple devices under the same account.                                    |
| User Management (Admin)    | Admin ability to create, deactivate, or role-assign users through the in-app Admin Panel.                          |
| Email Verification         | Verification of user email addresses at registration via a confirmation link.                                      |
| Password Reset             | Self-service password reset via email (forgot password flow).                                                      |
| iOS Support                | Flutter build and release targeting Apple iOS devices.                                                             |
| Multi-currency Support     | Recording expenses in currencies other than the default, with conversion.                                          |
| Expense Attachments        | Ability to attach photos or documents (e.g., receipts) to an expense record.                                       |

---

## 10. Open Questions

Items marked **Resolved** are closed. Remaining items require stakeholder input before the relevant module begins development.

| ID    | Priority | Module         | Question                                                                                                                                          | Status   | Resolution                                                                      |
|-------|----------|----------------|---------------------------------------------------------------------------------------------------------------------------------------------------|----------|---------------------------------------------------------------------------------|
| OQ-01 | High     | Authentication | Is email verification required at registration in v1.0?                                                                                           | Resolved | **Not required.** Account activates immediately upon registration.              |
| OQ-02 | High     | Authentication | Is a "Forgot Password / Password Reset" flow required in v1.0?                                                                                    | Resolved | **Not required.** Out of scope for v1.0.                                        |
| OQ-03 | High     | Expense        | What is the server's authoritative timezone for date calculations?                                                                                | Resolved | **IST (Asia/Kolkata, UTC+5:30).** Set as `APP_TIMEZONE=Asia/Kolkata` in `.env`. |
| OQ-04 | Medium   | Expense        | Is there a maximum allowed amount per single expense entry?                                                                                       | Open     | —                                                                               |
| OQ-05 | Medium   | Reports        | Should exported PDF/Excel files be generated server-side or client-side?                                                                          | Open     | —                                                                               |
| OQ-06 | Medium   | Reports        | Should exported reports include the user's full name, email, or only a display name in the file header?                                           | Open     | —                                                                               |
| OQ-07 | Medium   | Dashboard      | Is the "recent expenses" list on the dashboard fixed at 5 entries, or configurable?                                                               | Open     | —                                                                               |
| OQ-08 | Medium   | Admin Panel    | Should the Admin Panel be a section within the mobile app, or a separate web-based interface?                                                     | Open     | —                                                                               |
| OQ-09 | Low      | Category       | What icon set is used for categories — Material Icons, FontAwesome, or custom SVGs?                                                               | Open     | —                                                                               |
| OQ-10 | Low      | Expense        | Are soft-deleted expenses ever permanently purged? If so, what is the retention policy?                                                           | Open     | —                                                                               |
| OQ-11 | Low      | Admin Panel    | Should the Admin's expense view also support PDF/Excel export?                                                                                    | Open     | —                                                                               |
| OQ-12 | Low      | General        | Is offline (read-only cached) mode required, or is a live internet connection always assumed?                                                     | Open     | —                                                                               |

---

*End of Document — Expenso Functional Specification v1.0*
