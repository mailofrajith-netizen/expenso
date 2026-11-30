<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Console\Command;

/**
 * Change one user's role within their family.
 *
 * Run on the live server only through the "SET USER ROLE" GitHub Actions
 * workflow — the repo is the single source of truth, never a hand-run SSH fix.
 * Super-admin is deliberately not settable here.
 */
class SetUserRole extends Command
{
    protected $signature = 'expenso:set-role {email} {role : admin or user}';

    protected $description = "Set a family member's role to admin or user";

    public function handle(): int
    {
        $email = trim((string) $this->argument('email'));
        $role  = (string) $this->argument('role');

        if (! in_array($role, [UserRole::Admin->value, UserRole::User->value], true)) {
            $this->error("Role must be 'admin' or 'user'.");
            return self::FAILURE;
        }

        $user = User::where('email', $email)->first();
        if (! $user) {
            $this->error('No user with that email.');
            return self::FAILURE;
        }
        if ($user->role === UserRole::SuperAdmin) {
            $this->error('Refusing to change a super admin.');
            return self::FAILURE;
        }
        if (! $user->family_id) {
            $this->error('User is not in a family.');
            return self::FAILURE;
        }

        $before = $user->role->value;
        if ($before === $role) {
            $this->info("No change: user #{$user->id} is already '{$role}'.");
            return self::SUCCESS;
        }

        $user->role = $role;
        $user->save();

        $this->info("User #{$user->id} (family #{$user->family_id}): {$before} -> {$role}.");
        $this->line('Family admins now: ' . User::where('family_id', $user->family_id)
            ->where('role', UserRole::Admin->value)->count());

        return self::SUCCESS;
    }
}
