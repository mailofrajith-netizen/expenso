<?php

namespace App\Http\Controllers\Api\V1\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SuperAdminUserController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $query = User::with('family:id,name,status')
            ->whereNotNull('family_id');

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
        }
        if ($request->filled('family_id')) {
            $query->where('family_id', $request->family_id);
        }
        if ($request->filled('role')) {
            $query->where('role', $request->role);
        }
        if ($request->has('is_active')) {
            $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
        }

        $users = $query->orderBy('created_at', 'desc')->paginate(25);

        $data = $users->map(fn ($u) => [
            'id'          => $u->id,
            'name'        => $u->name,
            'email'       => $u->email,
            'role'        => $u->role->value,
            'is_active'   => $u->is_active,
            'family_id'   => $u->family_id,
            'family_name' => $u->family?->name,
            'created_at'  => $u->created_at?->toISOString(),
        ]);

        return $this->success($data, 'Users retrieved successfully.', 200, [
            'pagination' => [
                'current_page' => $users->currentPage(),
                'last_page'    => $users->lastPage(),
                'per_page'     => $users->perPage(),
                'total'        => $users->total(),
            ],
        ]);
    }

    public function toggleActive(int $id): JsonResponse
    {
        $user = User::whereNotNull('family_id')->findOrFail($id);
        $user->is_active = !$user->is_active;
        $user->save();

        if (!$user->is_active) {
            $user->tokens()->delete();
        }

        return $this->success([
            'id'        => $user->id,
            'is_active' => $user->is_active,
        ], $user->is_active ? 'User activated.' : 'User deactivated.');
    }
}
