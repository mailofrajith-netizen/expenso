<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['expenses', 'incomes', 'savings', 'debts', 'user_category_budgets'] as $table) {
            Schema::table($table, function (Blueprint $table) {
                $table->foreignId('family_id')->nullable()->after('user_id')->constrained('families')->cascadeOnDelete();
            });
        }

        Schema::table('categories', function (Blueprint $table) {
            $table->foreignId('family_id')->nullable()->after('id')->constrained('families')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        foreach (['expenses', 'incomes', 'savings', 'debts', 'user_category_budgets', 'categories'] as $table) {
            Schema::table($table, function (Blueprint $blueprint) {
                $blueprint->dropForeign(['family_id']);
                $blueprint->dropColumn('family_id');
            });
        }
    }
};
