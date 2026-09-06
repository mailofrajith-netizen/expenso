<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { font-family: DejaVu Sans, sans-serif; font-size: 12px; color: #333; }
  h1 { color: #00897B; margin-bottom: 4px; font-size: 20px; }
  .meta { color: #666; font-size: 11px; margin-bottom: 20px; }
  .summary { background: #f5f5f5; padding: 10px; border-radius: 4px; margin-bottom: 20px; }
  .summary table { width: 100%; border-collapse: collapse; }
  .summary td { padding: 4px 8px; }
  .summary td:first-child { font-weight: bold; width: 40%; }
  table.expenses { width: 100%; border-collapse: collapse; }
  table.expenses th { background: #00897B; color: #fff; padding: 8px; text-align: left; }
  table.expenses td { padding: 7px 8px; border-bottom: 1px solid #eee; }
  table.expenses tr:nth-child(even) { background: #f9f9f9; }
</style>
</head>
<body>
  <h1>Expenso — Expense Report</h1>
  <div class="meta">
    <strong>Name:</strong> {{ $userName }} &nbsp;|&nbsp;
    <strong>Period:</strong> {{ $dateFrom }} to {{ $dateTo }} &nbsp;|&nbsp;
    <strong>Generated:</strong> {{ $generatedAt }}
  </div>

  <div class="summary">
    <table>
      <tr><td>Total Amount</td><td>₹{{ $summary['total_amount'] }}</td></tr>
      <tr><td>Total Transactions</td><td>{{ $summary['total_count'] }}</td></tr>
      <tr><td>Average Per Day</td><td>₹{{ $summary['average_per_day'] }}</td></tr>
    </table>
  </div>

  <table class="expenses">
    <thead>
      <tr>
        <th>Date</th>
        <th>Category</th>
        <th>Amount (₹)</th>
        <th>Payment Method</th>
        <th>Notes</th>
      </tr>
    </thead>
    <tbody>
      @forelse($expenses as $expense)
      <tr>
        <td>{{ $expense['expense_date'] }}</td>
        <td>{{ $expense['category']['name'] }}</td>
        <td>{{ $expense['amount'] }}</td>
        <td>{{ strtoupper(str_replace('_', ' ', $expense['payment_method'])) }}</td>
        <td>{{ $expense['notes'] ?? '—' }}</td>
      </tr>
      @empty
      <tr><td colspan="5" style="text-align:center;color:#999;">No expenses found for the selected filters.</td></tr>
      @endforelse
    </tbody>
  </table>
</body>
</html>
