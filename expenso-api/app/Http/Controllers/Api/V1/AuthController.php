<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\FamilyStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;

class AuthController extends Controller
{
    use ApiResponse;

    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::with('family')
            ->whereRaw('LOWER(email) = ?', [strtolower($request->email)])->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return $this->error('Invalid email or password.', 401);
        }

        if (!$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Your account has been deactivated. Contact admin.',
                'code'    => 'ACCOUNT_DEACTIVATED',
                'data'    => null,
            ], 403);
        }

        if ($user->role !== UserRole::SuperAdmin) {
            if (is_null($user->email_verified_at)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Please verify your email address before logging in.',
                    'code'    => 'EMAIL_NOT_VERIFIED',
                    'data'    => null,
                ], 403);
            }

            if (!$user->family_id || !$user->family) {
                return response()->json([
                    'success' => false,
                    'message' => 'No family associated with this account.',
                    'code'    => 'NO_FAMILY',
                    'data'    => null,
                ], 403);
            }

            if ($user->family->status === FamilyStatus::Pending) {
                return response()->json([
                    'success' => false,
                    'message' => 'Your family registration is awaiting super admin approval.',
                    'code'    => 'FAMILY_PENDING',
                    'data'    => null,
                ], 403);
            }

            if ($user->family->status === FamilyStatus::Rejected) {
                return response()->json([
                    'success' => false,
                    'message' => 'Your family registration was rejected: ' . ($user->family->rejection_reason ?? 'No reason provided.'),
                    'code'    => 'FAMILY_REJECTED',
                    'data'    => null,
                ], 403);
            }
        }

        $token = $user->createToken($request->device_name ?? 'web')->plainTextToken;

        return $this->success([
            'token' => $token,
            'user'  => new UserResource($user),
        ], 'Login successful.');
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate(['email' => 'required|email']);

        Password::sendResetLink($request->only('email'));

        return $this->success(null, 'If that email is registered, you will receive a password reset link shortly.');
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $request->validate([
            'token'                 => 'required|string',
            'email'                 => 'required|email',
            'password'              => 'required|string|min:8|confirmed',
        ]);

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function ($user, $password) {
                $user->forceFill(['password' => Hash::make($password)])->save();
                $user->tokens()->delete();
            }
        );

        if ($status === Password::PASSWORD_RESET) {
            return $this->success(null, 'Password reset successfully. You can now log in.');
        }

        return $this->error('This password reset link is invalid or has expired.', 422);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return $this->success(null, 'Logged out successfully.');
    }
}
