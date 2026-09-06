<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RoleCheck
{
    public function handle(Request $request, Closure $next, string $role): Response
    {
        if ($request->user()?->role->value !== $role) {
            return response()->json([
                'success' => false,
                'message' => 'Forbidden.',
                'data'    => null,
            ], 403);
        }

        return $next($request);
    }
}
