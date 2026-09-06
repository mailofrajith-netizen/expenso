<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('saving_categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('family_id')->nullable()->constrained('families')->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('name', 100);
            $table->string('icon', 10)->default('💰');
            $table->string('color', 7)->default('#4CAF50');
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['family_id', 'is_active']);
        });

        // Add saving_category_id to savings table
        Schema::table('savings', function (Blueprint $table) {
            $table->foreignId('saving_category_id')->nullable()->after('family_id')->constrained('saving_categories')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('savings', function (Blueprint $table) {
            $table->dropForeign(['saving_category_id']);
            $table->dropColumn('saving_category_id');
        });
        Schema::dropIfExists('saving_categories');
    }
};
