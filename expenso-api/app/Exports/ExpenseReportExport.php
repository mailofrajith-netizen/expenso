<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Concerns\WithStyles;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class ExpenseReportExport implements FromArray, WithHeadings, WithTitle, WithStyles
{
    public function __construct(
        private array $reportData,
        private string $userName,
        private string $dateFrom,
        private string $dateTo
    ) {}

    public function array(): array
    {
        $rows = [];
        foreach ($this->reportData['expenses'] as $expense) {
            $rows[] = [
                $expense['expense_date'],
                $expense['category']['name'],
                $expense['amount'],
                $expense['payment_method'],
                $expense['notes'] ?? '',
            ];
        }
        return $rows;
    }

    public function headings(): array
    {
        return ['Date', 'Category', 'Amount (₹)', 'Payment Method', 'Notes'];
    }

    public function title(): string
    {
        return 'Expenses';
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => ['font' => ['bold' => true]],
        ];
    }
}
