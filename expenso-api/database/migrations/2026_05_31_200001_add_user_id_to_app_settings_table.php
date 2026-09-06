<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('app_settings', function (Blueprint $table) {
            // Drop the single-column unique key first
            $table->dropUnique(['key']);

            // Add user_id — NULL means global/family default
            $table->foreignId('user_id')->nullable()->after('id')->constrained('users')->cascadeOnDelete();

            // Composite unique: one value per (key, user) — global keys have user_id = NULL
            // Application handles null uniqueness via updateOrCreate
            $table->index(['key', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::table('app_settings', function (Blueprint $table) {
            $table->dropForeign(['user_id']);
            $table->dropIndex(['key', 'user_id']);
            $table->dropColumn('user_id');
            $table->unique('key');
        });
    }
};
