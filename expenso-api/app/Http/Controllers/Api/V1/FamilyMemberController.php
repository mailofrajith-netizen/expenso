<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

class FamilyMemberController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $members = User::forFamily($request->user()->family_id)
            ->orderBy('created_at')
            ->get()
            ->map(fn ($u) => [
                'id'         => $u->id,
                'name'       => $u->name,
                'email'      => $u->email,
                'role'       => $u->role->value,
                'is_active'  => $u->is_active,
                'created_at' => $u->created_at?->toISOString(),
            ]);

        return $this->success($members, 'Family members retrieved successfully.');
    }

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name'     => 'required|string|max:100',
            'email'    => 'required|email|unique:users,email',
            'password' => ['required', 'string', 'confirmed', Password::defaults()],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first() ?: 'Validation failed.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $user = User::create([
            'name'              => $request->name,
            'email'             => strtolower($request->email),
            'password'          => $request->password,
            'role'              => 'user',
            'family_id'         => $request->user()->family_id,
            'is_active'         => true,
            'email_verified_at' => now(),
        ]);

        return $this->success([
            'id'        => $user->id,
            'name'      => $user->name,
            'email'     => $user->email,
            'role'      => $user->role->value,
            'is_active' => $user->is_active,
        ], 'Family member added successfully.', 201);
    }

    public function destroy(int $id, Request $request): JsonResponse
    {
        $user   = $request->user();
        $target = User::forFamily($user->family_id)->find($id);

        if (!$target) {
            return $this->error('Member not found in your family.', 404);
        }

        if ($target->id === $user->id) {
            return $this->error('You cannot remove yourself.', 403);
        }

        $target->tokens()->delete();
        $target->delete();

        return $this->success(null, 'Family member removed successfully.');
    }

    public function toggleActive(int $id, Request $request): JsonResponse
    {
        $user   = $request->user();
        $target = User::forFamily($user->family_id)->find($id);

        if (!$target) {
            return $this->error('Member not found in your family.', 404);
        }

        if ($target->id === $user->id) {
            return $this->error('You cannot deactivate yourself.', 403);
        }

        $target->is_active = !$target->is_active;
        $target->save();

        if (!$target->is_active) {
            $target->tokens()->delete();
        }

        return $this->success([
            'id'        => $target->id,
            'is_active' => $target->is_active,
        ], $target->is_active ? 'Member activated.' : 'Member deactivated.');
    }
}
