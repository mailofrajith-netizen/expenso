<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Saving\StoreSavingRequest;
use App\Http\Requests\Saving\UpdateSavingRequest;
use App\Http\Resources\SavingResource;
use App\Models\Saving;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SavingController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $query = Saving::forUser($request->user()->id);

        if ($request->filled('date_from')) {
            $query->where('date', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $query->where('date', '<=', $request->date_to);
        }
        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }
        if ($request->filled('search')) {
            $query->where('description', 'like', '%' . $request->search . '%');
        }
        if ($request->has('is_lumpsum')) {
            $query->where('is_lumpsum', filter_var($request->is_lumpsum, FILTER_VALIDATE_BOOLEAN));
        }

        $query->orderBy('date', 'desc');

        $perPage   = min((int) $request->get('per_page', 15), 100);
        $paginator = $query->paginate($perPage);

        return $this->success(
            SavingResource::collection($paginator)->resolve(),
            'Savings retrieved successfully.',
            200,
            ['pagination' => [
                'current_page' => $paginator->currentPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
                'last_page'    => $paginator->lastPage(),
                'from'         => $paginator->firstItem(),
                'to'           => $paginator->lastItem(),
            ]]
        );
    }

    public function store(StoreSavingRequest $request): JsonResponse
    {
        $isLumpsum = $request->boolean('is_lumpsum', false);
        $saving = Saving::create([
            'user_id'            => $request->user()->id,
            'family_id'          => $request->user()->family_id,
            'saving_category_id' => $isLumpsum ? null : $request->saving_category_id,
            'type'               => $request->type ?? 'other',
            'amount'             => $request->amount,
            'date'               => (!$isLumpsum && $request->boolean('is_recurring')) ? now()->toDateString() : ($request->date ?? now()->toDateString()),
            'description'        => $request->description,
            'notes'              => $request->notes,
            'is_recurring'       => $isLumpsum ? false : $request->boolean('is_recurring', false),
            'is_lumpsum'         => $isLumpsum,
        ]);

        return $this->success(new SavingResource($saving), 'Saving created successfully.', 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $saving = Saving::forUser($request->user()->id)->find($id);

        if (! $saving) {
            return $this->error('Saving not found.', 404);
        }

        return $this->success(new SavingResource($saving), 'Saving retrieved successfully.');
    }

    public function update(UpdateSavingRequest $request, int $id): JsonResponse
    {
        $saving = Saving::forUser($request->user()->id)->find($id);

        if (! $saving) {
            return $this->error('Saving not found.', 404);
        }

        $saving->fill($request->only(['amount', 'type', 'description', 'date', 'notes', 'saving_category_id']));
        $saving->save();

        return $this->success(new SavingResource($saving), 'Saving updated successfully.');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $saving = Saving::forUser($request->user()->id)->find($id);

        if (! $saving) {
            return $this->error('Saving not found.', 404);
        }

        $saving->delete();

        return $this->success(null, 'Saving deleted successfully.');
    }
}
