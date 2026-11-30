<?php

use App\Http\Controllers\Api\V1\Admin\AdminAnalyticsController;
use App\Http\Controllers\Api\V1\Admin\AdminBudgetController;
use App\Http\Controllers\Api\V1\Admin\AdminExpenseController;
use App\Http\Controllers\Api\V1\Admin\AdminIncomeController;
use App\Http\Controllers\Api\V1\Admin\AdminUserController;
use App\Http\Controllers\Api\V1\AdminTransferController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BankImportController;
use App\Http\Controllers\Api\V1\BudgetController;
use App\Http\Controllers\Api\V1\CalendarEventController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\ExpenseController;
use App\Http\Controllers\Api\V1\FamilyMemberController;
use App\Http\Controllers\Api\V1\FamilyRegistrationController;
use App\Http\Controllers\Api\V1\IncomeController;
use App\Http\Controllers\Api\V1\MonthCycleController;
use App\Http\Controllers\Api\V1\PushSubscriptionController;
use App\Http\Controllers\Api\V1\SavingCategoryController;
use App\Http\Controllers\Api\V1\SavingController;
use App\Http\Controllers\Api\V1\SettingsController;
use App\Http\Controllers\Api\V1\SuperAdmin\SuperAdminAnalyticsController;
use App\Http\Controllers\Api\V1\SuperAdmin\SuperAdminFamilyController;
use App\Http\Controllers\Api\V1\SuperAdmin\SuperAdminUserController;
use App\Http\Controllers\Api\V1\UserController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {

    // ── Public auth routes ──────────────────────────────────────────────────
    Route::prefix('auth')->middleware('throttle:auth')->group(function () {
        Route::post('login',                [AuthController::class,              'login']);
        Route::post('forgot-password',      [AuthController::class,              'forgotPassword']);
        Route::post('reset-password',       [AuthController::class,              'resetPassword']);
        Route::post('register-family',      [FamilyRegistrationController::class,'register']);
        Route::post('resend-verification',  [FamilyRegistrationController::class,'resendVerification']);
    });

    // ── Authenticated routes ────────────────────────────────────────────────
    Route::middleware(['auth:sanctum', 'ensure.active'])->group(function () {

        Route::post('auth/logout', [AuthController::class, 'logout']);
        Route::get('auth/me',     [UserController::class,  'profile']);

        Route::prefix('user')->controller(UserController::class)->group(function () {
            Route::get('profile', 'profile');
            Route::put('profile', 'update');
        });

        // Expense reminders (Web Push) — one subscription per logged-in device
        Route::prefix('push')->controller(PushSubscriptionController::class)->group(function () {
            Route::get('config',           'config');
            Route::post('subscriptions',   'store');
            Route::delete('subscriptions', 'destroy');
            Route::post('test',            'test')->middleware('throttle:5,1');
        });

        // Settings — read for all; personal write for all approved users
        Route::get('settings',          [SettingsController::class, 'index']);
        Route::put('settings',          [SettingsController::class, 'updateUserSettings']);
        Route::delete('settings/reset', [SettingsController::class, 'resetToDefault']);

        // ── Routes requiring approved family ─────────────────────────────
        Route::middleware('family.approved')->group(function () {

            Route::get('categories', [CategoryController::class, 'index']);
            Route::get('saving-categories', [SavingCategoryController::class, 'index']);

            Route::middleware('role:admin')->prefix('categories')->controller(CategoryController::class)->group(function () {
                Route::post('/',             'store');
                Route::put('/{id}',          'update');
                Route::delete('/{id}',       'destroy');
                Route::patch('/{id}/toggle', 'toggle');
            });

            Route::apiResource('expenses', ExpenseController::class);
            Route::apiResource('income', IncomeController::class);
            Route::apiResource('savings', SavingController::class);

            Route::get('dashboard', [DashboardController::class, 'index']);

            // Financial month — readable by everyone in the family
            Route::get('month-cycles', [MonthCycleController::class, 'index']);

            // Calendar. `alerts` is declared before the resource so it is not
            // swallowed by events/{id}.
            Route::get('calendar-events/alerts', [CalendarEventController::class, 'alerts']);
            Route::apiResource('calendar-events', CalendarEventController::class)
                ->only(['index', 'store', 'update', 'destroy']);

            // Bank statement import — the PDF is parsed in the browser; these
            // endpoints only track which statement lines were already handled.
            Route::prefix('bank-import')->controller(BankImportController::class)->group(function () {
                Route::post('check',  'check');
                Route::post('ignore', 'ignore');
                Route::post('import', 'import');
            });

            // Budget routes — read-only for all users (family-wide spending vs admin limits)
            Route::get('budgets/summary', [BudgetController::class, 'summary']);
            Route::get('budgets',         [BudgetController::class, 'index']);

            // ── Family admin routes ───────────────────────────────────────
            Route::middleware('role:admin')->group(function () {

                // Family member management
                Route::prefix('family')->group(function () {
                    Route::get('members',              [FamilyMemberController::class, 'index']);
                    Route::post('members',             [FamilyMemberController::class, 'store']);
                    Route::delete('members/{id}',      [FamilyMemberController::class, 'destroy']);
                    Route::patch('members/{id}/toggle',[FamilyMemberController::class, 'toggleActive']);
                    Route::post('transfer-admin',      [AdminTransferController::class,'transfer']);
                });

                // Saving categories (admin manages)
                Route::prefix('saving-categories')->controller(SavingCategoryController::class)->group(function () {
                    Route::post('/',             'store');
                    Route::put('/{id}',          'update');
                    Route::delete('/{id}',       'destroy');
                    Route::patch('/{id}/toggle', 'toggle');
                });

                // Admin panel
                Route::prefix('admin')->group(function () {
                    Route::post('month-cycles',          [MonthCycleController::class,     'store']);
                    Route::delete('month-cycles/latest', [MonthCycleController::class,     'destroyLatest']);
                    Route::get('expenses',                [AdminExpenseController::class,   'index']);
                    Route::get('income',                  [AdminIncomeController::class,    'index']);
                    Route::get('users/monthly-summary',   [AdminUserController::class,      'monthlySummary']);
                    Route::get('users',                   [AdminUserController::class,      'index']);
                    Route::patch('users/{id}/toggle',     [AdminUserController::class,      'toggle']);
                    Route::delete('users/{id}',           [AdminUserController::class,      'destroy']);
                    Route::get('analytics',               [AdminAnalyticsController::class, 'index']);
                    Route::get('budgets',                  [AdminBudgetController::class,    'index']);
                    Route::post('budgets',                 [AdminBudgetController::class,    'store']);
                    Route::get('budgets/breakdown',        [AdminBudgetController::class,    'userBreakdown']);
                    Route::delete('budgets/{category_id}', [AdminBudgetController::class,    'destroy']);
                    Route::put('settings',                [SettingsController::class,       'update']);
                });
            });

            // ── Super admin routes ────────────────────────────────────────
            Route::middleware('role:super_admin')->prefix('super-admin')->group(function () {
                Route::get('families',                   [SuperAdminFamilyController::class,   'index']);
                Route::get('families/{id}',              [SuperAdminFamilyController::class,   'show']);
                Route::post('families/{id}/approve',     [SuperAdminFamilyController::class,   'approve']);
                Route::post('families/{id}/reject',      [SuperAdminFamilyController::class,   'reject']);
                Route::get('users',                      [SuperAdminUserController::class,     'index']);
                Route::patch('users/{id}/toggle',        [SuperAdminUserController::class,     'toggleActive']);
                Route::get('analytics',                  [SuperAdminAnalyticsController::class,'index']);
            });
        });
    });
});
