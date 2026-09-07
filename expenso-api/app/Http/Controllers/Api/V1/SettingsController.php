<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AppSetting;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingsController extends Controller
{
    use ApiResponse;

    private const KEYS = [
        'sidebar_color', 'header_color',
        'card_networth_color', 'card_income_color', 'card_expenses_color',
        'card_balance_color', 'card_savings_color', 'card_emi_color', 'card_budget_color',
    ];

    /** GET /settings — user's personal settings merged over global defaults */
    public function index(Request $request): JsonResponse
    {
        $userId  = $request->user()?->id;
        $global  = AppSetting::whereNull('user_id')->pluck('value', 'key')->toArray();
        $personal = $userId
            ? AppSetting::where('user_id', $userId)->pluck('value', 'key')->toArray()
            : [];

        return $this->success(array_merge($global, $personal), 'Settings retrieved.');
    }

    /** PUT /settings — any authenticated user saves their personal theme */
    public function updateUserSettings(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        foreach (self::KEYS as $key) {
            if ($request->has($key)) {
                AppSetting::updateOrCreate(['key' => $key, 'user_id' => $userId], ['value' => $request->$key]);
            }
        }
        $global   = AppSetting::whereNull('user_id')->pluck('value', 'key')->toArray();
        $personal = AppSetting::where('user_id', $userId)->pluck('value', 'key')->toArray();
        return $this->success(array_merge($global, $personal), 'Settings updated.');
    }

    /** DELETE /settings/reset — user resets to global defaults */
    public function resetToDefault(Request $request): JsonResponse
    {
        AppSetting::where('user_id', $request->user()->id)->delete();
        $global = AppSetting::whereNull('user_id')->pluck('value', 'key')->toArray();
        return $this->success($global, 'Settings reset to defaults.');
    }

    /** PUT /admin/settings — admin updates global/family-wide defaults */
    public function update(Request $request): JsonResponse
    {
        foreach (self::KEYS as $key) {
            if ($request->has($key)) {
                AppSetting::updateOrCreate(['key' => $key, 'user_id' => null], ['value' => $request->$key]);
            }
        }
        $settings = AppSetting::whereNull('user_id')->pluck('value', 'key');
        return $this->success($settings, 'Settings updated.');
    }
}
