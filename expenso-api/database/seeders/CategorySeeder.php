<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\User;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::where('email', 'admin@expenso.com')->first();

        $categories = [
            ['name' => 'Food',          'icon' => 'restaurant',     'color' => '#FF5733'],
            ['name' => 'Transport',     'icon' => 'directions_car', 'color' => '#33A1FF'],
            ['name' => 'Shopping',      'icon' => 'shopping_bag',   'color' => '#9C27B0'],
            ['name' => 'Healthcare',    'icon' => 'local_hospital',  'color' => '#E91E63'],
            ['name' => 'Entertainment', 'icon' => 'movie',           'color' => '#FF9800'],
            ['name' => 'Utilities',     'icon' => 'electric_bolt',   'color' => '#607D8B'],
            ['name' => 'Others',        'icon' => 'more_horiz',      'color' => '#795548'],
        ];

        foreach ($categories as $cat) {
            Category::firstOrCreate(
                ['name' => $cat['name']],
                array_merge($cat, ['created_by' => $admin->id])
            );
        }
    }
}
