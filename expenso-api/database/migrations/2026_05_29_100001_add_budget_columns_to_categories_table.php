<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->decimal('budget_limit', 10, 2)->nullable()->after('is_active');
            $table->decimal('budget_warning', 10, 2)->nullable()->after('budget_limit');
            $table->string('budget_period', 20)->nullable()->default('monthly')->after('budget_warning');
        });
    }

    public function down(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->dropColumn(['budget_limit', 'budget_warning', 'budget_period']);
        });
    }
};
