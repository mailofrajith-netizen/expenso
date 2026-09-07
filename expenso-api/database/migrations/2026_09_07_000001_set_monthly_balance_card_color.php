<?php

use App\Models\AppSetting;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        // The Monthly Balance card now reports a different figure — income minus
        // expenses, EMIs debited so far, and savings — and is specified as dark
        // grey. Seeders do not run on deploy, so the stored value is changed here.
        AppSetting::updateOrCreate(
            ['key' => 'card_balance_color', 'user_id' => null],
            ['value' => '#374151']
        );

        // Per-user colour overrides were picked for the OLD card. The card has
        // been replaced, so drop them and let everyone pick up the new default;
        // anyone who wants a different colour can set it again in Settings.
        AppSetting::where('key', 'card_balance_color')
            ->whereNotNull('user_id')
            ->delete();
    }

    public function down(): void
    {
        AppSetting::updateOrCreate(
            ['key' => 'card_balance_color', 'user_id' => null],
            ['value' => '#2AAA8A']
        );
    }
};
