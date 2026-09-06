<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\AutoEmiService;
use App\Services\DashboardService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    use ApiResponse;

    public function __construct(
        private DashboardService $dashboardService,
        private AutoEmiService   $autoEmiService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        // Auto-record any overdue EMIs before computing dashboard totals
        if ($user->family_id) {
            $this->autoEmiService->processAutoDebits($user->family_id);
        }

        $data = $this->dashboardService->getDashboardData($user->id, $user->family_id);

        return $this->success($data, 'Dashboard data retrieved successfully.');
    }
}
