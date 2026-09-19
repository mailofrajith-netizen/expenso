<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Calendar events: a date and a description, nothing more.
     *
     * Named calendar_events rather than events so the model can be
     * App\Models\CalendarEvent — `Event` would sit confusingly close to
     * Laravel's own Event facade in a file that imports both.
     */
    public function up(): void
    {
        Schema::create('calendar_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('family_id')->nullable()->constrained()->nullOnDelete();

            $table->date('event_date');
            $table->string('description', 500);

            $table->timestamps();

            // Every read is "this user's events, for this month" or "…due now".
            $table->index(['user_id', 'event_date'], 'idx_calendar_user_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('calendar_events');
    }
};
