<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Mail\EmailVerificationMail;
use App\Models\Family;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;

class FamilyRegistrationController extends Controller
{
    use ApiResponse;

    public function register(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'family_name' => 'required|string|max:150|unique:families,name',
            'name'        => 'required|string|max:100',
            'email'       => 'required|email|unique:users,email',
            'password'    => ['required', 'min:8', 'confirmed', 'regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/'],
        ], [
            'password.regex' => 'Password must contain uppercase, lowercase, and a number.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first() ?: 'Validation failed.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $isLocal = app()->environment('local');

        DB::beginTransaction();
        try {
            $family = Family::create([
                'name'   => $request->family_name,
                'status' => 'pending',
            ]);

            $user = User::create([
                'name'              => $request->name,
                'email'             => strtolower($request->email),
                'password'          => $request->password,
                'role'              => 'admin',
                'family_id'         => $family->id,
                'is_active'         => true,
                'email_verified_at' => $isLocal ? now() : null,
            ]);

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            Log::error('Family registration DB error: ' . $e->getMessage());
            return $this->error('Registration failed. Please try again.', 500);
        }

        if (!$isLocal) {
            try {
                $user->load('family');
                Mail::to($user->email)->send(new EmailVerificationMail($user));
            } catch (\Throwable $e) {
                Log::error('Verification email failed: ' . $e->getMessage());
            }
        }

        $message = $isLocal
            ? 'Registration submitted. Your email is auto-verified (local mode). Awaiting super admin approval.'
            : 'Registration submitted. Please check your email to verify your address.';

        return $this->success(
            ['email_verified' => $isLocal],
            $message,
            201
        );
    }

    public function verifyEmail(Request $request, User $user): RedirectResponse
    {
        $frontendUrl = env('FRONTEND_URL', 'https://clodexit.com');

        if (!$request->hasValidSignature()) {
            return redirect("{$frontendUrl}/check-email?error=invalid_link");
        }

        if ($request->query('hash') !== sha1($user->email)) {
            return redirect("{$frontendUrl}/check-email?error=invalid_hash");
        }

        if ($user->email_verified_at) {
            return redirect("{$frontendUrl}/registration-pending?already_verified=1");
        }

        $user->update(['email_verified_at' => now()]);

        return redirect("{$frontendUrl}/registration-pending?verified=1");
    }

    public function resendVerification(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first() ?: 'Validation failed.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $user = User::whereRaw('LOWER(email) = ?', [strtolower($request->email)])->first();

        // Same answer either way, so this cannot be used to look up who has an account.
        $done = 'If that email is waiting to be verified, a new link is on its way.';
        if (!$user || $user->email_verified_at) {
            return $this->success(null, $done);
        }

        try {
            $user->load('family');
            Mail::to($user->email)->send(new EmailVerificationMail($user));
        } catch (\Throwable $e) {
            Log::error('Resend verification email failed: ' . $e->getMessage());
        }

        return $this->success(null, $done);
    }
}
