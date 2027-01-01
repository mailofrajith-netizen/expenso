<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Budget history, per family and category.
     *
     * A row applies from the month starting on `effective_from` until a later
     * row replaces it, so changing a budget never rewrites earlier months. A
     * null limit means the budget was removed from that month on.
     *
     * Replaces categories.budget_* (kept, but no longer read or written).
     */
    public function up(): void
    {
        Schema::create('category_budgets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('family_id')->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->constrained()->cascadeOnDelete();
            $table->date('effective_from');
            $table->decimal('budget_limit', 10, 2)->nullable();
            $table->decimal('budget_warning', 10, 2)->nullable();
            $table->string('budget_period', 20)->default('monthly');
            $table->timestamps();

            $table->unique(['family_id', 'category_id', 'effective_from'], 'uniq_category_budget_month');
        });

        // Carry today's budgets over as the starting point for every month so
        // far. A shared category (no family) showed its budget to every family.
        $families = DB::table('families')->pluck('id');
        $rows     = [];
        foreach (DB::table('categories')->whereNotNull('budget_limit')->get() as $c) {
            foreach ($c->family_id ? [$c->family_id] : $families as $familyId) {
                $rows[] = [
                    'family_id'      => $familyId,
                    'category_id'    => $c->id,
                    'effective_from' => '2000-01-01',
                    'budget_limit'   => $c->budget_limit,
                    'budget_warning' => $c->budget_warning,
                    'budget_period'  => $c->budget_period ?? 'monthly',
                    'created_at'     => now(),
                    'updated_at'     => now(),
                ];
            }
        }
        foreach (array_chunk($rows, 200) as $chunk) {
            DB::table('category_budgets')->insert($chunk);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('category_budgets');
    }
};
