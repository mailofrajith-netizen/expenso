<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => 'admin@expenso.com'],
            [
                'name'      => 'Admin',
                'password'  => Hash::make('Admin@123'),
                'role'      => 'admin',
                'is_active' => 1,
            ]
        );
    }
}
