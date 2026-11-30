<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * A family's financial months.
     *
     * Each row is the day the family admin pressed "Start month". A cycle runs
     * from its start_date until the day before the next row's start_date; the
     * latest one is the current month. A family with no rows uses the calendar
     * month, exactly as before this table existed.
     */
    public function up(): void
    {
        Schema::create('month_cycles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('family_id')->constrained()->cascadeOnDelete();
            $table->date('start_date');
            $table->foreignId('started_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['family_id', 'start_date'], 'uniq_month_cycle_family_start');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('month_cycles');
    }
};
