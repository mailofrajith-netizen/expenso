<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('debts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name', 255);              // e.g. "Home Loan", "Car Loan"
            $table->string('lender', 255)->nullable(); // bank/institution name
            $table->decimal('total_amount', 12, 2);   // original loan amount
            $table->decimal('monthly_emi', 10, 2);
            $table->unsignedSmallInteger('total_emis');
            $table->unsignedSmallInteger('paid_emis')->default(0);
            $table->date('start_date');
            $table->decimal('interest_rate', 5, 2)->nullable(); // annual %
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
            $table->index(['user_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('debts');
    }
};
