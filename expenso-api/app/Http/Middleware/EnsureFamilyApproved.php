<?php

namespace App\Http\Middleware;

use App\Enums\FamilyStatus;
use App\Enums\UserRole;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureFamilyApproved
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        // Super admin has no family — always allow
        if ($user->role === UserRole::SuperAdmin) {
            return $next($request);
        }

        if (!$user->family_id || !$user->family) {
            return response()->json([
                'success' => false,
                'message' => 'No family associated with this account.',
                'code'    => 'NO_FAMILY',
                'data'    => null,
            ], 403);
        }

        if ($user->family->status !== FamilyStatus::Approved) {
            $message = $user->family->status === FamilyStatus::Pending
                ? 'Your family registration is awaiting super admin approval.'
                : 'Your family registration was rejected: ' . ($user->family->rejection_reason ?? 'No reason provided.');

            return response()->json([
                'success' => false,
                'message' => $message,
                'code'    => $user->family->status === FamilyStatus::Pending ? 'FAMILY_PENDING' : 'FAMILY_REJECTED',
                'data'    => null,
            ], 403);
        }

        return $next($request);
    }
}
