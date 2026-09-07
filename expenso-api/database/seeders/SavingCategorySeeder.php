<?php

namespace Database\Seeders;

use App\Models\SavingCategory;
use Illuminate\Database\Seeder;

class SavingCategorySeeder extends Seeder
{
    public function run(): void
    {
        $defaults = [
            ['name' => 'Fixed Deposit',    'icon' => '🏦', 'color' => '#1565C0'],
            ['name' => 'Recurring Deposit','icon' => '🔄', 'color' => '#2E7D32'],
            ['name' => 'Savings Account',  'icon' => '💳', 'color' => '#00838F'],
            ['name' => 'PPF',              'icon' => '📋', 'color' => '#6A1B9A'],
            ['name' => 'Mutual Fund',      'icon' => '📈', 'color' => '#E65100'],
            ['name' => 'SIP',              'icon' => '📊', 'color' => '#00695C'],
            ['name' => 'Insurance',        'icon' => '🛡️', 'color' => '#4527A0'],
            ['name' => 'Gold',             'icon' => '🥇', 'color' => '#F9A825'],
            ['name' => 'Emergency Fund',   'icon' => '🛡️', 'color' => '#C62828'],
            ['name' => 'Other',            'icon' => '💰', 'color' => '#546E7A'],
        ];

        foreach ($defaults as $cat) {
            SavingCategory::firstOrCreate(
                ['name' => $cat['name'], 'family_id' => null],
                ['icon' => $cat['icon'], 'color' => $cat['color'], 'is_active' => true]
            );
        }

        $this->command->info('Default saving categories seeded.');
    }
}
