<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        if (User::where('role', 'super_admin')->exists()) {
            $this->command->info('Super admin already exists. Skipping.');
            return;
        }

        User::create([
            'name'              => 'Super Admin',
            'email'             => env('SUPER_ADMIN_EMAIL', 'superadmin@expenso.com'),
            'password'          => bcrypt(env('SUPER_ADMIN_PASSWORD', 'SuperAdmin@123')),
            'role'              => 'super_admin',
            'family_id'         => null,
            'is_active'         => true,
            'email_verified_at' => now(),
        ]);

        $this->command->info('Super admin created: ' . env('SUPER_ADMIN_EMAIL', 'superadmin@expenso.com'));
    }
}
