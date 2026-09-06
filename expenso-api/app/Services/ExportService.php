<?php

namespace App\Services;

use App\Exports\ExpenseReportExport;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Response;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ExportService
{
    public function generatePdf(array $reportData, string $userName, string $dateFrom, string $dateTo): Response
    {
        $pdf = Pdf::loadView('exports.report_pdf', [
            'summary'    => $reportData['summary'],
            'categories' => $reportData['breakdown_by_category'],
            'expenses'   => $reportData['expenses'],
            'userName'   => $userName,
            'dateFrom'   => $dateFrom,
            'dateTo'     => $dateTo,
            'generatedAt' => now('Asia/Kolkata')->format('d M Y H:i'),
        ]);

        $filename = 'expenso-report-' . now('Asia/Kolkata')->format('Y-m-d') . '.pdf';

        return $pdf->download($filename);
    }

    public function generateExcel(array $reportData, string $userName, string $dateFrom, string $dateTo): BinaryFileResponse
    {
        $filename = 'expenso-report-' . now('Asia/Kolkata')->format('Y-m-d') . '.xlsx';

        return Excel::download(
            new ExpenseReportExport($reportData, $userName, $dateFrom, $dateTo),
            $filename
        );
    }
}
