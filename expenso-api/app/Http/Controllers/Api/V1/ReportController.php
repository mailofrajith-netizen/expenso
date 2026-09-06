<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Report\ReportFilterRequest;
use App\Services\ExportService;
use App\Services\ReportService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class ReportController extends Controller
{
    use ApiResponse;

    public function __construct(
        private ReportService $reportService,
        private ExportService $exportService
    ) {}

    public function index(ReportFilterRequest $request): JsonResponse
    {
        [$dateFrom, $dateTo] = $this->reportService->resolveDateRange($request->validated());

        $perPage = min((int) $request->get('per_page', 15), 100);
        $result  = $this->reportService->getReport(
            $request->user()->id,
            $dateFrom,
            $dateTo,
            $request->only(['category_id', 'payment_method']),
            $perPage
        );

        return $this->success($result['data'], 'Report generated successfully.');
    }

    public function export(ReportFilterRequest $request)
    {
        if (!$request->filled('format')) {
            return $this->error('Validation failed.', 422, ['format' => ['The format field is required.']]);
        }

        [$dateFrom, $dateTo] = $this->reportService->resolveDateRange($request->validated());

        $result = $this->reportService->getReport(
            $request->user()->id,
            $dateFrom,
            $dateTo,
            $request->only(['category_id', 'payment_method']),
            10000
        );

        $userName = $request->user()->name;

        try {
            if ($request->format === 'pdf') {
                return $this->exportService->generatePdf($result['data'], $userName, $dateFrom, $dateTo);
            }

            return $this->exportService->generateExcel($result['data'], $userName, $dateFrom, $dateTo);
        } catch (\Throwable $e) {
            return $this->error('Export failed. Please try again.', 500);
        }
    }
}
