<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class AppSettingsSeeder extends Seeder
{
    public function run(): void
    {
        $defaults = [
            'sidebar_color'       => '#0F7A99',
            'header_color'        => '#156F8A',
            'card_networth_color' => '#40B5AD',
            'card_income_color'   => '#138A7E',
            'card_expenses_color' => '#1565C0',
            'card_balance_color'  => '#374151',
            'card_savings_color'  => '#008000',
            'card_emi_color'      => '#4B5563',
            'card_budget_color'   => '#4F46E5',
        ];

        foreach ($defaults as $key => $value) {
            \App\Models\AppSetting::updateOrCreate(['key' => $key], ['value' => $value]);
        }
    }
}
