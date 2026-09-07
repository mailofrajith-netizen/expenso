<?php

use App\Models\AppSetting;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        // Colour for the new Monthly Budget dashboard card. Seeders do not run on
        // deploy, so the global default is inserted here. Uses updateOrCreate so
        // re-running never clobbers a colour someone has since chosen.
        AppSetting::updateOrCreate(
            ['key' => 'card_budget_color', 'user_id' => null],
            ['value' => '#4F46E5']
        );
    }

    public function down(): void
    {
        AppSetting::where('key', 'card_budget_color')->delete();
    }
};
