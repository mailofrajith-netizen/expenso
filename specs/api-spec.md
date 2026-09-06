# Expenso — API Contract Specification
Version: 1.0.0  
Base URL: `https://api.expenso.com/api/v1`  
Date: 2026-05-22

---

## Global Conventions

### Request Headers

| Header        | Value                    | Required                          |
|---------------|--------------------------|-----------------------------------|
| Content-Type  | application/json         | Yes (for POST/PUT/PATCH)          |
| Accept        | application/json         | Yes (all requests)                |
| Authorization | Bearer {token}           | Yes (authenticated endpoints)     |

### Response Envelope

**Success:**
```json
{
  "success": true,
  "message": "Human-readable status message.",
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

**Validation Error (422):**
```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": {
    "email": ["The email field is required."],
    "amount": ["The amount must be at least 0.01."]
  }
}
```

**General Error (401 / 403 / 404 / 429 / 500):**
```json
{
  "success": false,
  "message": "Unauthenticated.",
  "data": null
}
```

### Enum Values

| Field            | Allowed Values                         |
|------------------|----------------------------------------|
| `role`           | `admin`, `user`                        |
| `payment_method` | `cash`, `upi`, `card`, `bank_transfer` |
| `report.period`  | `daily`, `weekly`, `monthly`, `custom` |
| `export.format`  | `pdf`, `excel`                         |

---

## AUTH ENDPOINTS

---

### POST /api/v1/auth/register

**Description:** Register a new user account. Default role is `user`.  
**Auth Required:** No

**Request Body:**
```json
{
  "name":                  "string|required|max:100",
  "email":                 "string|required|email|unique:users",
  "password":              "string|required|min:8",
  "password_confirmation": "string|required|same:password",
  "device_name":           "string|required|max:100"
}
```

**Example Request:**
```json
{
  "name": "Rajith Kumar",
  "email": "rajith@example.com",
  "password": "SecurePass123",
  "password_confirmation": "SecurePass123",
  "device_name": "Pixel 8 Pro"
}
```

**Success Response — 201 Created:**
```json
{
  "success": true,
  "message": "Registration successful.",
  "data": {
    "token": "1|abcdefghij1234567890plaintoken",
    "user": {
      "id": 5,
      "name": "Rajith Kumar",
      "email": "rajith@example.com",
      "role": "user",
      "is_active": true,
      "created_at": "2026-05-22T10:00:00Z"
    }
  }
}
```

**Error Responses:**

| Status | Condition              | Message                                                 |
|--------|------------------------|---------------------------------------------------------|
| 422    | Validation failed      | "Validation failed."                                    |
| 422    | Email already taken    | errors.email: "The email has already been taken."       |

---

### POST /api/v1/auth/login

**Description:** Authenticate a user and receive an access token.  
**Auth Required:** No  
**Rate Limit:** 10 requests/minute per IP

**Request Body:**
```json
{
  "email":       "string|required|email",
  "password":    "string|required",
  "device_name": "string|required|max:100"
}
```

**Example Request:**
```json
{
  "email": "rajith@example.com",
  "password": "SecurePass123",
  "device_name": "Pixel 8 Pro"
}
```

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Login successful.",
  "data": {
    "token": "2|xyz9876543210plaintoken",
    "user": {
      "id": 5,
      "name": "Rajith Kumar",
      "email": "rajith@example.com",
      "role": "user",
      "is_active": true,
      "created_at": "2026-05-22T10:00:00Z"
    }
  }
}
```

**Error Responses:**

| Status | Condition                | Message                                                       |
|--------|--------------------------|---------------------------------------------------------------|
| 422    | Validation failed        | "Validation failed."                                          |
| 401    | Invalid credentials      | "Invalid email or password."                                  |
| 403    | Account deactivated      | "Your account has been deactivated. Contact admin."           |
| 429    | Too many login attempts  | "Too many login attempts. Try again later."                   |

---

### POST /api/v1/auth/logout

**Description:** Revoke the current access token (the token used in the request).  
**Auth Required:** Yes (any role)

**Request Body:** None

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Logged out successfully.",
  "data": null
}
```

**Error Responses:**

| Status | Condition        | Message             |
|--------|------------------|---------------------|
| 401    | No/invalid token | "Unauthenticated."  |

---

## USER PROFILE ENDPOINTS

---

### GET /api/v1/user/profile

**Description:** Retrieve the authenticated user's profile.  
**Auth Required:** Yes (any role)

**Request Body:** None

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Profile retrieved successfully.",
  "data": {
    "id": 5,
    "name": "Rajith Kumar",
    "email": "rajith@example.com",
    "role": "user",
    "is_active": true,
    "created_at": "2026-05-22T10:00:00Z",
    "updated_at": "2026-05-22T10:00:00Z"
  }
}
```

**Error Responses:**

| Status | Condition        | Message             |
|--------|------------------|---------------------|
| 401    | No/invalid token | "Unauthenticated."  |

---

### PUT /api/v1/user/profile

**Description:** Update the authenticated user's name and/or password.  
**Auth Required:** Yes (any role)

**Request Body:**
```json
{
  "name":                  "string|sometimes|required|max:100",
  "current_password":      "string|required_with:password",
  "password":              "string|sometimes|required|min:8",
  "password_confirmation": "string|required_with:password|same:password"
}
```

**Example Request:**
```json
{
  "name": "Rajith R K",
  "current_password": "SecurePass123",
  "password": "NewSecurePass456",
  "password_confirmation": "NewSecurePass456"
}
```

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Profile updated successfully.",
  "data": {
    "id": 5,
    "name": "Rajith R K",
    "email": "rajith@example.com",
    "role": "user",
    "is_active": true,
    "updated_at": "2026-05-22T11:00:00Z"
  }
}
```

**Error Responses:**

| Status | Condition               | Message                                                          |
|--------|-------------------------|------------------------------------------------------------------|
| 401    | No/invalid token        | "Unauthenticated."                                               |
| 422    | Validation failed       | "Validation failed."                                             |
| 422    | Wrong current password  | errors.current_password: "The current password is incorrect."    |

---

## CATEGORY ENDPOINTS

---

### GET /api/v1/categories

**Description:** List all categories. Active categories are returned for regular users; all categories (including inactive) for admin.  
**Auth Required:** Yes (any role)

**Query Parameters:**

| Param     | Type    | Required | Description                             |
|-----------|---------|----------|-----------------------------------------|
| is_active | boolean | No       | Filter by active status (admin only)    |

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Categories retrieved successfully.",
  "data": [
    {
      "id": 1,
      "name": "Food",
      "icon": "restaurant",
      "color": "#FF5733",
      "is_active": true,
      "created_by": 1,
      "created_at": "2026-05-22T10:00:00Z"
    },
    {
      "id": 2,
      "name": "Transport",
      "icon": "directions_car",
      "color": "#33A1FF",
      "is_active": true,
      "created_by": 1,
      "created_at": "2026-05-22T10:00:00Z"
    }
  ]
}
```

Note: Categories list is not paginated (typically < 100 records). `meta` is omitted.

---

### POST /api/v1/categories

**Description:** Create a new category.  
**Auth Required:** Yes — Admin only

**Request Body:**
```json
{
  "name":  "string|required|max:100|unique:categories,name",
  "icon":  "string|required|max:100",
  "color": "string|required|regex:/^#[0-9A-Fa-f]{6}$/"
}
```

**Example Request:**
```json
{
  "name": "Healthcare",
  "icon": "local_hospital",
  "color": "#E91E63"
}
```

**Success Response — 201 Created:**
```json
{
  "success": true,
  "message": "Category created successfully.",
  "data": {
    "id": 8,
    "name": "Healthcare",
    "icon": "local_hospital",
    "color": "#E91E63",
    "is_active": true,
    "created_by": 1,
    "created_at": "2026-05-22T12:00:00Z"
  }
}
```

**Error Responses:**

| Status | Condition          | Message                                               |
|--------|--------------------|-------------------------------------------------------|
| 401    | No/invalid token   | "Unauthenticated."                                    |
| 403    | Not an admin       | "Forbidden."                                          |
| 422    | Validation failed  | "Validation failed."                                  |
| 422    | Duplicate name     | errors.name: "The name has already been taken."       |

---

### PUT /api/v1/categories/{id}

**Description:** Update an existing category.  
**Auth Required:** Yes — Admin only

**Path Parameter:** `id` — integer, the category ID.

**Request Body:**
```json
{
  "name":  "string|sometimes|required|max:100|unique:categories,name,{id}",
  "icon":  "string|sometimes|required|max:100",
  "color": "string|sometimes|required|regex:/^#[0-9A-Fa-f]{6}$/"
}
```

**Example Request:**
```json
{
  "name": "Health & Wellness",
  "color": "#9C27B0"
}
```

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Category updated successfully.",
  "data": {
    "id": 8,
    "name": "Health & Wellness",
    "icon": "local_hospital",
    "color": "#9C27B0",
    "is_active": true,
    "created_by": 1,
    "updated_at": "2026-05-22T13:00:00Z"
  }
}
```

**Error Responses:**

| Status | Condition           | Message               |
|--------|---------------------|-----------------------|
| 401    | No/invalid token    | "Unauthenticated."    |
| 403    | Not an admin        | "Forbidden."          |
| 404    | Category not found  | "Category not found." |
| 422    | Validation failed   | "Validation failed."  |

---

### DELETE /api/v1/categories/{id}

**Description:** Delete a category. Deletion is blocked if any expenses (including soft-deleted) reference this category.  
**Auth Required:** Yes — Admin only

**Path Parameter:** `id` — integer.

**Request Body:** None

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Category deleted successfully.",
  "data": null
}
```

**Error Responses:**

| Status | Condition                     | Message                                          |
|--------|-------------------------------|--------------------------------------------------|
| 401    | No/invalid token              | "Unauthenticated."                               |
| 403    | Not an admin                  | "Forbidden."                                     |
| 404    | Category not found            | "Category not found."                            |
| 409    | Category has linked expenses  | "Cannot delete category with existing expenses." |

---

### PATCH /api/v1/categories/{id}/toggle

**Description:** Toggle the `is_active` status of a category (enable/disable).  
**Auth Required:** Yes — Admin only

**Path Parameter:** `id` — integer.

**Request Body:** None

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Category disabled successfully.",
  "data": {
    "id": 8,
    "name": "Health & Wellness",
    "is_active": false,
    "updated_at": "2026-05-22T14:00:00Z"
  }
}
```

Message is `"Category enabled successfully."` or `"Category disabled successfully."` depending on resulting state.

**Error Responses:**

| Status | Condition          | Message               |
|--------|--------------------|-----------------------|
| 401    | No/invalid token   | "Unauthenticated."    |
| 403    | Not an admin       | "Forbidden."          |
| 404    | Category not found | "Category not found." |

---

## EXPENSE ENDPOINTS

---

### GET /api/v1/expenses

**Description:** List expenses for the authenticated user with optional filters and pagination.  
**Auth Required:** Yes (any role — users see own expenses only)

**Query Parameters:**

| Param          | Type    | Required | Description                                          |
|----------------|---------|----------|------------------------------------------------------|
| date_from      | date    | No       | Filter expenses on or after this date (YYYY-MM-DD)   |
| date_to        | date    | No       | Filter expenses on or before this date (YYYY-MM-DD)  |
| category_id    | integer | No       | Filter by category ID                                |
| payment_method | string  | No       | One of: cash, upi, card, bank_transfer               |
| search         | string  | No       | Searches within `notes` field (LIKE)                 |
| page           | integer | No       | Page number (default: 1)                             |
| per_page       | integer | No       | Items per page (default: 15, max: 100)               |
| sort_by        | string  | No       | Field to sort: expense_date, amount (default: expense_date) |
| sort_dir       | string  | No       | asc or desc (default: desc)                          |

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Expenses retrieved successfully.",
  "data": [
    {
      "id": 42,
      "user_id": 5,
      "category": {
        "id": 1,
        "name": "Food",
        "icon": "restaurant",
        "color": "#FF5733"
      },
      "amount": "250.00",
      "notes": "Lunch at cafe",
      "payment_method": "upi",
      "expense_date": "2026-05-22",
      "created_at": "2026-05-22T10:30:00Z",
      "updated_at": "2026-05-22T10:30:00Z"
    }
  ],
  "meta": {
    "pagination": {
      "current_page": 1,
      "per_page": 15,
      "total": 87,
      "last_page": 6,
      "from": 1,
      "to": 15
    }
  }
}
```

**Error Responses:**

| Status | Condition             | Message              |
|--------|-----------------------|----------------------|
| 401    | No/invalid token      | "Unauthenticated."   |
| 422    | Invalid filter params | "Validation failed." |

---

### POST /api/v1/expenses

**Description:** Create a new expense for the authenticated user.  
**Auth Required:** Yes (any role)

**Request Body:**
```json
{
  "category_id":    "integer|required|exists:categories,id,is_active,1",
  "amount":         "numeric|required|min:0.01|max:9999999.99",
  "notes":          "string|nullable|max:500",
  "payment_method": "string|required|in:cash,upi,card,bank_transfer",
  "expense_date":   "date|required|before_or_equal:today"
}
```

**Example Request:**
```json
{
  "category_id": 1,
  "amount": 250.00,
  "notes": "Lunch at cafe",
  "payment_method": "upi",
  "expense_date": "2026-05-22"
}
```

**Success Response — 201 Created:**
```json
{
  "success": true,
  "message": "Expense created successfully.",
  "data": {
    "id": 43,
    "user_id": 5,
    "category": {
      "id": 1,
      "name": "Food",
      "icon": "restaurant",
      "color": "#FF5733"
    },
    "amount": "250.00",
    "notes": "Lunch at cafe",
    "payment_method": "upi",
    "expense_date": "2026-05-22",
    "created_at": "2026-05-22T11:00:00Z",
    "updated_at": "2026-05-22T11:00:00Z"
  }
}
```

**Error Responses:**

| Status | Condition                    | Message                                                       |
|--------|------------------------------|---------------------------------------------------------------|
| 401    | No/invalid token             | "Unauthenticated."                                            |
| 422    | Validation failed            | "Validation failed."                                          |
| 422    | Category inactive/not found  | errors.category_id: "The selected category is invalid."       |

---

### GET /api/v1/expenses/{id}

**Description:** Retrieve a single expense by ID. Users can only access their own expenses.  
**Auth Required:** Yes (any role)

**Path Parameter:** `id` — integer.

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Expense retrieved successfully.",
  "data": {
    "id": 43,
    "user_id": 5,
    "category": {
      "id": 1,
      "name": "Food",
      "icon": "restaurant",
      "color": "#FF5733"
    },
    "amount": "250.00",
    "notes": "Lunch at cafe",
    "payment_method": "upi",
    "expense_date": "2026-05-22",
    "created_at": "2026-05-22T11:00:00Z",
    "updated_at": "2026-05-22T11:00:00Z"
  }
}
```

**Error Responses:**

| Status | Condition                       | Message              |
|--------|---------------------------------|----------------------|
| 401    | No/invalid token                | "Unauthenticated."   |
| 404    | Expense not found or not owned  | "Expense not found." |

---

### PUT /api/v1/expenses/{id}

**Description:** Update an existing expense. Only the owner can update their expense.  
**Auth Required:** Yes (any role)

**Path Parameter:** `id` — integer.

**Request Body:** All fields optional with `sometimes` validation:
```json
{
  "category_id":    "integer|sometimes|required|exists:categories,id,is_active,1",
  "amount":         "numeric|sometimes|required|min:0.01|max:9999999.99",
  "notes":          "string|nullable|max:500",
  "payment_method": "string|sometimes|required|in:cash,upi,card,bank_transfer",
  "expense_date":   "date|sometimes|required|before_or_equal:today"
}
```

**Example Request:**
```json
{
  "amount": 275.50,
  "notes": "Lunch at cafe + dessert"
}
```

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Expense updated successfully.",
  "data": {
    "id": 43,
    "user_id": 5,
    "category": {
      "id": 1,
      "name": "Food",
      "icon": "restaurant",
      "color": "#FF5733"
    },
    "amount": "275.50",
    "notes": "Lunch at cafe + dessert",
    "payment_method": "upi",
    "expense_date": "2026-05-22",
    "updated_at": "2026-05-22T12:00:00Z"
  }
}
```

**Error Responses:**

| Status | Condition                     | Message              |
|--------|-------------------------------|----------------------|
| 401    | No/invalid token              | "Unauthenticated."   |
| 403    | Expense owned by another user | "Forbidden."         |
| 404    | Expense not found             | "Expense not found." |
| 422    | Validation failed             | "Validation failed." |

---

### DELETE /api/v1/expenses/{id}

**Description:** Soft-delete an expense. Only the owner can delete their expense.  
**Auth Required:** Yes (any role)

**Path Parameter:** `id` — integer.

**Request Body:** None

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Expense deleted successfully.",
  "data": null
}
```

**Error Responses:**

| Status | Condition                      | Message              |
|--------|--------------------------------|----------------------|
| 401    | No/invalid token               | "Unauthenticated."   |
| 404    | Expense not found or not owned | "Expense not found." |

---

## DASHBOARD ENDPOINT

---

### GET /api/v1/dashboard

**Description:** Retrieve aggregated expense statistics for the authenticated user.  
**Auth Required:** Yes (any role — users see own data; admin sees global data if `scope=global` passed)

**Query Parameters:**

| Param | Type   | Required | Description                                           |
|-------|--------|----------|-------------------------------------------------------|
| scope | string | No       | `personal` (default) or `global` (admin only)         |

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Dashboard data retrieved successfully.",
  "data": {
    "today_total": "450.00",
    "this_week_total": "2150.75",
    "this_month_total": "8320.50",
    "category_totals": [
      {
        "category_id": 1,
        "category_name": "Food",
        "category_color": "#FF5733",
        "category_icon": "restaurant",
        "total": "3200.00",
        "percentage": 38.46
      },
      {
        "category_id": 2,
        "category_name": "Transport",
        "category_color": "#33A1FF",
        "category_icon": "directions_car",
        "total": "1500.00",
        "percentage": 18.03
      }
    ],
    "payment_method_totals": {
      "cash": "1200.00",
      "upi": "4500.00",
      "card": "2000.00",
      "bank_transfer": "620.50"
    },
    "recent_expenses": [
      {
        "id": 43,
        "category": {
          "id": 1,
          "name": "Food",
          "icon": "restaurant",
          "color": "#FF5733"
        },
        "amount": "275.50",
        "notes": "Lunch at cafe + dessert",
        "payment_method": "upi",
        "expense_date": "2026-05-22"
      }
    ],
    "period": {
      "month": 5,
      "year": 2026,
      "label": "May 2026"
    }
  }
}
```

Notes:
- `category_totals` covers the current calendar month, sorted by `total` descending.
- `recent_expenses` returns the last 5 expenses.
- `percentage` is calculated as `(category_total / this_month_total) * 100`.

**Error Responses:**

| Status | Condition                   | Message            |
|--------|-----------------------------|--------------------|
| 401    | No/invalid token            | "Unauthenticated." |
| 403    | Non-admin uses scope=global | "Forbidden."       |

---

## REPORT ENDPOINTS

---

### GET /api/v1/reports

**Description:** Get a filtered report of expenses with aggregated summary.  
**Auth Required:** Yes (any role — users see own data)

**Query Parameters:**

| Param          | Type    | Required                      | Description                                             |
|----------------|---------|-------------------------------|---------------------------------------------------------|
| period         | string  | No                            | Shortcut: `daily`, `weekly`, `monthly`. Overrides dates.|
| date_from      | date    | Required if period not set    | YYYY-MM-DD start date                                   |
| date_to        | date    | Required if period not set    | YYYY-MM-DD end date                                     |
| category_id    | integer | No                            | Filter by category                                      |
| payment_method | string  | No                            | Filter by payment method                                |
| page           | integer | No                            | Page number (default: 1)                                |
| per_page       | integer | No                            | Items per page (default: 15, max: 100)                  |

Period shortcuts:
- `daily` → today's date
- `weekly` → current ISO week (Monday–Sunday)
- `monthly` → current calendar month

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Report generated successfully.",
  "data": {
    "summary": {
      "total_amount": "8320.50",
      "total_count": 87,
      "date_from": "2026-05-01",
      "date_to": "2026-05-22",
      "average_per_day": "378.20"
    },
    "breakdown_by_category": [
      {
        "category_id": 1,
        "category_name": "Food",
        "total": "3200.00",
        "count": 42,
        "percentage": 38.46
      }
    ],
    "breakdown_by_payment_method": {
      "cash":          { "total": "1200.00", "count": 12 },
      "upi":           { "total": "4500.00", "count": 55 },
      "card":          { "total": "2000.00", "count": 18 },
      "bank_transfer": { "total": "620.50",  "count": 2  }
    },
    "expenses": [
      {
        "id": 43,
        "category": {
          "id": 1,
          "name": "Food",
          "icon": "restaurant",
          "color": "#FF5733"
        },
        "amount": "275.50",
        "notes": "Lunch at cafe + dessert",
        "payment_method": "upi",
        "expense_date": "2026-05-22",
        "created_at": "2026-05-22T11:00:00Z"
      }
    ]
  },
  "meta": {
    "pagination": {
      "current_page": 1,
      "per_page": 15,
      "total": 87,
      "last_page": 6,
      "from": 1,
      "to": 15
    }
  }
}
```

**Error Responses:**

| Status | Condition                           | Message                                                     |
|--------|-------------------------------------|-------------------------------------------------------------|
| 401    | No/invalid token                    | "Unauthenticated."                                          |
| 422    | No period or date range provided    | "Validation failed."                                        |
| 422    | date_from after date_to             | errors.date_from: "The date from must be before date to."   |

---

### GET /api/v1/reports/export

**Description:** Generate and download a report file in PDF or Excel format.  
**Auth Required:** Yes (any role)

**Query Parameters:** Same filters as `GET /api/v1/reports` plus:

| Param  | Type   | Required | Description      |
|--------|--------|----------|------------------|
| format | string | Yes      | `pdf` or `excel` |

**Response (PDF):**
- HTTP Status: 200
- Content-Type: `application/pdf`
- Content-Disposition: `attachment; filename="expenso-report-2026-05-22.pdf"`
- Body: Binary PDF content

**Response (Excel):**
- HTTP Status: 200
- Content-Type: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- Content-Disposition: `attachment; filename="expenso-report-2026-05-22.xlsx"`
- Body: Binary XLSX content

Note: The Flutter app uses Dio's download functionality to save the file to the device's Downloads directory, then opens it with `open_filex`.

**Error Responses:**

| Status | Condition               | JSON Body                                                                             |
|--------|-------------------------|---------------------------------------------------------------------------------------|
| 401    | No/invalid token        | `{ "success": false, "message": "Unauthenticated." }`                                |
| 422    | Invalid format param    | `{ "success": false, "errors": { "format": ["The format must be pdf or excel."] } }` |
| 500    | Export generation failed| `{ "success": false, "message": "Export failed. Please try again." }`                |

---

## ADMIN ENDPOINTS

All admin endpoints require `role = admin`. Non-admin users receive a `403 Forbidden` response.

---

### GET /api/v1/admin/expenses

**Description:** Retrieve all expenses across all users with optional filters.  
**Auth Required:** Yes — Admin only

**Query Parameters:** Same as `GET /api/v1/expenses` plus:

| Param   | Type    | Required | Description             |
|---------|---------|----------|-------------------------|
| user_id | integer | No       | Filter by specific user |

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "All expenses retrieved successfully.",
  "data": [
    {
      "id": 43,
      "user": {
        "id": 5,
        "name": "Rajith Kumar",
        "email": "rajith@example.com"
      },
      "category": {
        "id": 1,
        "name": "Food",
        "icon": "restaurant",
        "color": "#FF5733"
      },
      "amount": "275.50",
      "notes": "Lunch at cafe + dessert",
      "payment_method": "upi",
      "expense_date": "2026-05-22",
      "created_at": "2026-05-22T11:00:00Z"
    }
  ],
  "meta": {
    "pagination": {
      "current_page": 1,
      "per_page": 15,
      "total": 345,
      "last_page": 23,
      "from": 1,
      "to": 15
    }
  }
}
```

**Error Responses:**

| Status | Condition        | Message            |
|--------|------------------|--------------------|
| 401    | No/invalid token | "Unauthenticated." |
| 403    | Not an admin     | "Forbidden."       |

---

### GET /api/v1/admin/users

**Description:** Retrieve all registered users.  
**Auth Required:** Yes — Admin only

**Query Parameters:**

| Param     | Type    | Required | Description                              |
|-----------|---------|----------|------------------------------------------|
| search    | string  | No       | Search by name or email                  |
| role      | string  | No       | Filter by role: `admin` or `user`        |
| is_active | boolean | No       | Filter by active status                  |
| page      | integer | No       | Page number                              |
| per_page  | integer | No       | Items per page (default: 15, max: 100)   |

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Users retrieved successfully.",
  "data": [
    {
      "id": 5,
      "name": "Rajith Kumar",
      "email": "rajith@example.com",
      "role": "user",
      "is_active": true,
      "expense_count": 87,
      "total_spent": "8320.50",
      "created_at": "2026-01-15T08:00:00Z"
    }
  ],
  "meta": {
    "pagination": {
      "current_page": 1,
      "per_page": 15,
      "total": 32,
      "last_page": 3,
      "from": 1,
      "to": 15
    }
  }
}
```

`expense_count` and `total_spent` are computed via subqueries on the `expenses` table (lifetime totals).

**Error Responses:**

| Status | Condition        | Message            |
|--------|------------------|--------------------|
| 401    | No/invalid token | "Unauthenticated." |
| 403    | Not an admin     | "Forbidden."       |

---

### GET /api/v1/admin/analytics

**Description:** Retrieve platform-wide analytics for admin dashboard.  
**Auth Required:** Yes — Admin only

**Query Parameters:**

| Param | Type    | Required | Description                                  |
|-------|---------|----------|----------------------------------------------|
| month | integer | No       | Month number 1–12 (default: current month)   |
| year  | integer | No       | 4-digit year (default: current year)         |

**Success Response — 200 OK:**
```json
{
  "success": true,
  "message": "Analytics retrieved successfully.",
  "data": {
    "period": {
      "month": 5,
      "year": 2026,
      "label": "May 2026"
    },
    "totals": {
      "total_expenses_amount": "54200.75",
      "total_expenses_count": 892,
      "total_users": 32,
      "active_users_this_month": 27
    },
    "top_categories": [
      {
        "category_id": 1,
        "category_name": "Food",
        "total": "18500.00",
        "count": 320,
        "percentage": 34.13
      }
    ],
    "top_spenders": [
      {
        "user_id": 5,
        "name": "Rajith Kumar",
        "total": "8320.50",
        "count": 87
      }
    ],
    "daily_trend": [
      { "date": "2026-05-01", "total": "1200.00", "count": 18 },
      { "date": "2026-05-02", "total": "980.50",  "count": 14 }
    ],
    "payment_method_breakdown": {
      "cash":          { "total": "8200.00",  "count": 120 },
      "upi":           { "total": "28000.75", "count": 510 },
      "card":          { "total": "13500.00", "count": 220 },
      "bank_transfer": { "total": "4500.00",  "count": 42  }
    }
  }
}
```

Notes:
- `top_categories` and `top_spenders` are limited to top 5 records each.
- `daily_trend` covers every day of the requested month.

**Error Responses:**

| Status | Condition        | Message            |
|--------|------------------|--------------------|
| 401    | No/invalid token | "Unauthenticated." |
| 403    | Not an admin     | "Forbidden."       |

---

## APPENDIX A — Laravel Route Definitions

```php
// routes/api.php

Route::prefix('v1')->group(function () {

    // Public auth routes
    Route::prefix('auth')->middleware('throttle:auth')->group(function () {
        Route::post('register', [AuthController::class, 'register']);
        Route::post('login',    [AuthController::class, 'login']);
    });

    // Authenticated routes
    Route::middleware(['auth:sanctum', 'ensure.active'])->group(function () {

        Route::post('auth/logout', [AuthController::class, 'logout']);

        Route::prefix('user')->controller(UserController::class)->group(function () {
            Route::get('profile', 'profile');
            Route::put('profile', 'update');
        });

        Route::get('categories', [CategoryController::class, 'index']);

        // Admin-only category management
        Route::middleware('role:admin')->prefix('categories')->controller(CategoryController::class)->group(function () {
            Route::post('/',             'store');
            Route::put('/{id}',          'update');
            Route::delete('/{id}',       'destroy');
            Route::patch('/{id}/toggle', 'toggle');
        });

        Route::apiResource('expenses', ExpenseController::class);

        Route::get('dashboard', [DashboardController::class, 'index']);

        Route::prefix('reports')->controller(ReportController::class)->group(function () {
            Route::get('/',       'index');
            Route::get('/export', 'export');
        });

        // Admin-only routes
        Route::middleware('role:admin')->prefix('admin')->group(function () {
            Route::get('expenses',  [AdminExpenseController::class,   'index']);
            Route::get('users',     [AdminUserController::class,      'index']);
            Route::get('analytics', [AdminAnalyticsController::class, 'index']);
        });
    });
});
```

---

## APPENDIX B — Flutter API Constants

```dart
// lib/core/constants/api_constants.dart

class ApiConstants {
  static const String baseUrl = 'https://api.expenso.com/api/v1';

  // Auth
  static const String register = '/auth/register';
  static const String login    = '/auth/login';
  static const String logout   = '/auth/logout';

  // User
  static const String profile = '/user/profile';

  // Categories
  static const String categories = '/categories';
  static String categoryById(int id)   => '/categories/$id';
  static String categoryToggle(int id) => '/categories/$id/toggle';

  // Expenses
  static const String expenses = '/expenses';
  static String expenseById(int id)    => '/expenses/$id';

  // Dashboard
  static const String dashboard = '/dashboard';

  // Reports
  static const String reports       = '/reports';
  static const String reportsExport = '/reports/export';

  // Admin
  static const String adminExpenses  = '/admin/expenses';
  static const String adminUsers     = '/admin/users';
  static const String adminAnalytics = '/admin/analytics';
}
```

---

## APPENDIX C — Error Code Reference

| HTTP Status | Laravel Exception              | Scenario                                              |
|-------------|--------------------------------|-------------------------------------------------------|
| 400         | Manual `response()->json()`    | Bad request (malformed JSON body)                     |
| 401         | `AuthenticationException`      | Token missing, invalid, or expired                    |
| 403         | `AuthorizationException`       | Valid token but insufficient role/ownership           |
| 404         | `ModelNotFoundException`       | Resource not found (auto-handled by findOrFail)       |
| 409         | Manual `response()->json(..., 409)` | Conflict — e.g. category has expenses            |
| 422         | `ValidationException`          | FormRequest validation failed                         |
| 429         | `ThrottleRequestsException`    | Rate limit exceeded                                   |
| 500         | `\Exception` / `\Throwable`    | Unexpected server error                               |

All exceptions are caught in `app/Exceptions/Handler.php` and formatted to the standard JSON envelope.
