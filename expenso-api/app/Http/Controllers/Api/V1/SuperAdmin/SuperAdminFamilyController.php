<?php

namespace App\Http\Controllers\Api\V1\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Mail\FamilyStatusMail;
use App\Models\Family;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;

class SuperAdminFamilyController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $query = Family::withCount('members')
            ->with('admin:id,name,email,family_id');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        $families = $query->orderBy('created_at', 'desc')->paginate(20);

        $data = $families->map(fn ($f) => [
            'id'               => $f->id,
            'name'             => $f->name,
            'status'           => $f->status->value,
            'rejection_reason' => $f->rejection_reason,
            'member_count'     => $f->members_count,
            'admin'            => $f->admin ? ['name' => $f->admin->name, 'email' => $f->admin->email] : null,
            'created_at'       => $f->created_at?->toISOString(),
        ]);

        return $this->success($data, 'Families retrieved successfully.', 200, [
            'pagination' => [
                'current_page' => $families->currentPage(),
                'last_page'    => $families->lastPage(),
                'per_page'     => $families->perPage(),
                'total'        => $families->total(),
            ],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $family = Family::withCount('members')
            ->with('members:id,name,email,role,is_active,family_id,created_at')
            ->findOrFail($id);

        return $this->success([
            'id'               => $family->id,
            'name'             => $family->name,
            'status'           => $family->status->value,
            'rejection_reason' => $family->rejection_reason,
            'member_count'     => $family->members_count,
            'members'          => $family->members->map(fn ($u) => [
                'id'        => $u->id,
                'name'      => $u->name,
                'email'     => $u->email,
                'role'      => $u->role->value,
                'is_active' => $u->is_active,
                'created_at'=> $u->created_at?->toISOString(),
            ]),
            'created_at' => $family->created_at?->toISOString(),
        ], 'Family retrieved successfully.');
    }

    public function approve(int $id): JsonResponse
    {
        $family = Family::findOrFail($id);
        $family->update(['status' => 'approved', 'rejection_reason' => null]);

        $admin = $family->admin;
        if ($admin) {
            Mail::to($admin->email)->send(new FamilyStatusMail($admin, $family, 'approved'));
        }

        return $this->success(null, 'Family approved successfully.');
    }

    public function reject(Request $request, int $id): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'reason' => 'required|string|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first() ?: 'Validation failed.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $family = Family::findOrFail($id);
        $family->update(['status' => 'rejected', 'rejection_reason' => $request->reason]);

        $admin = $family->admin;
        if ($admin) {
            Mail::to($admin->email)->send(new FamilyStatusMail($admin, $family, 'rejected', $request->reason));
        }

        return $this->success(null, 'Family rejected.');
    }
}
