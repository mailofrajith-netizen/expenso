<?php

use App\Models\SavingCategory;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        // The dashboard Savings card slides through SIPs, RDs, FDs and
        // Insurances. Recurring Deposit and Fixed Deposit already existed as
        // global categories; these two did not, so there was no way to record an
        // insurance premium or label a SIP as such. Seeders do not run on deploy,
        // hence a migration.
        $categories = [
            ['name' => 'SIP',       'icon' => '📊', 'color' => '#00695C'],
            ['name' => 'Insurance', 'icon' => '🛡️', 'color' => '#4527A0'],
        ];

        foreach ($categories as $cat) {
            SavingCategory::firstOrCreate(
                ['name' => $cat['name'], 'family_id' => null],
                ['icon' => $cat['icon'], 'color' => $cat['color'], 'is_active' => true]
            );
        }
    }

    public function down(): void
    {
        // Only removes them if nothing has been filed under them, so a rollback
        // can never orphan a user's savings entries.
        SavingCategory::whereNull('family_id')
            ->whereIn('name', ['SIP', 'Insurance'])
            ->whereDoesntHave('savings')
            ->delete();
    }
};
