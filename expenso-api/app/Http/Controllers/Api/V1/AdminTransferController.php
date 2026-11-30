<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class AdminTransferController extends Controller
{
    use ApiResponse;

    public function transfer(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'user_id' => 'required|integer|exists:users,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first() ?: 'Validation failed.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $currentAdmin = $request->user();
        $target       = User::forFamily($currentAdmin->family_id)->find($request->user_id);

        if (!$target) {
            return $this->error('User not found in your family.', 404);
        }

        if ($target->id === $currentAdmin->id) {
            return $this->error('You are already the admin.', 422);
        }

        if ($target->role->value === 'admin') {
            return $this->error('This user is already the admin.', 422);
        }

        DB::transaction(function () use ($currentAdmin, $target) {
            $currentAdmin->role = 'user';
            $currentAdmin->save();

            $target->role = 'admin';
            $target->save();
        });

        // Revoke current admin's tokens so they must re-login as user
        $currentAdmin->tokens()->delete();

        return $this->success(null, 'Admin role transferred successfully. Please log in again.');
    }
}
