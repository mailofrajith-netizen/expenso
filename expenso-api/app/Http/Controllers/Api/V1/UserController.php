<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\User\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    use ApiResponse;

    public function profile(Request $request): JsonResponse
    {
        return $this->success(new UserResource($request->user()), 'Profile retrieved successfully.');
    }

    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $user = $request->user();

        if ($request->filled('name')) {
            $user->name = $request->name;
        }

        if ($request->filled('password')) {
            if (!Hash::check($request->current_password, $user->password)) {
                return $this->error('The current password is incorrect.', 422, [
                    'current_password' => ['The current password is incorrect.'],
                ]);
            }
            $user->password = Hash::make($request->password);
        }

        $user->save();

        // A changed password signs out every other device.
        if ($request->filled('password')) {
            $user->tokens()->whereKeyNot($user->currentAccessToken()->getKey())->delete();
        }

        return $this->success(new UserResource($user), 'Profile updated successfully.');
    }
}
