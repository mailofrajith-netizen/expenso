<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Remembers every bank-statement line the user has already dealt with, so a
     * re-uploaded statement does not offer the same transaction twice.
     *
     * A row is written when the user acts on a transaction — either "Add to
     * Expense" (status=imported, linked to the expense it became) or "Ignore"
     * (status=ignored). Untouched transactions are NOT stored: nothing is kept
     * from a statement the user merely opened and closed.
     */
    public function up(): void
    {
        Schema::create('bank_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('family_id')->nullable()->constrained()->nullOnDelete();

            $table->string('bank', 20)->default('hdfc');

            // The dedupe key. Usually the statement's Chq./Ref.No, but that
            // column is blank or a run of zeros on plenty of HDFC rows, so the
            // parser falls back to a hash of date+amount+narration and says
            // which kind this is. See `reference_kind`.
            $table->string('reference', 120);
            $table->enum('reference_kind', ['ref', 'fingerprint'])->default('ref');

            $table->date('txn_date');
            $table->string('description', 500);
            $table->decimal('amount', 12, 2);
            $table->enum('direction', ['debit', 'credit'])->default('debit');

            $table->enum('status', ['imported', 'ignored']);
            // Kept if the expense is later deleted: the statement line stays
            // "dealt with" so it does not reappear on the next upload.
            $table->foreignId('expense_id')->nullable()->constrained()->nullOnDelete();

            $table->timestamps();

            // Dedupe is per user, not per family: two members importing the same
            // joint account each keep their own history, exactly as their
            // expenses are their own.
            $table->unique(['user_id', 'bank', 'reference'], 'uq_bank_txn_user_ref');
            $table->index(['user_id', 'status'], 'idx_bank_txn_user_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bank_transactions');
    }
};
