<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('debts', function (Blueprint $table) {
            $table->tinyInteger('emi_debit_day')->unsigned()->nullable()->after('start_date');
            // day of month 1-28 when bank auto-debits the EMI
            $table->foreignId('expense_category_id')->nullable()->constrained('categories')->nullOnDelete()->after('emi_debit_day');
            // optional expense category to use when recording EMI payment
            $table->date('last_emi_recorded_date')->nullable()->after('expense_category_id');
            // tracks when EMI was last auto-recorded to avoid double-counting
        });
    }

    public function down(): void
    {
        Schema::table('debts', function (Blueprint $table) {
            $table->dropForeign(['expense_category_id']);
            $table->dropColumn(['emi_debit_day', 'expense_category_id', 'last_emi_recorded_date']);
        });
    }
};
