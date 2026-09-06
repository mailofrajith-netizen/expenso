<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('expenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->constrained()->restrictOnDelete();
            $table->decimal('amount', 10, 2);
            $table->text('notes')->nullable();
            $table->enum('payment_method', ['cash', 'upi', 'card', 'bank_transfer']);
            $table->date('expense_date');
            $table->softDeletes();
            $table->timestamps();
            $table->index(['user_id', 'expense_date'], 'idx_user_date');
            $table->index(['user_id', 'category_id'], 'idx_user_category');
            $table->index('payment_method', 'idx_payment_method');
            $table->index('deleted_at', 'idx_deleted_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('expenses');
    }
};
