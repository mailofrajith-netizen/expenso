<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SavingCategory;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SavingCategoryController extends Controller
{
    use ApiResponse;

    /** GET /saving-categories — list active categories for this family + global */
    public function index(Request $request): JsonResponse
    {
        $query = SavingCategory::forFamily($request->user()->family_id);

        if ($request->user()->role->value === 'admin') {
            if ($request->has('is_active')) {
                $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
            }
        } else {
            $query->active();
        }

        $categories = $query->orderBy('name')->get()->map(fn ($c) => [
            'id'        => $c->id,
            'name'      => $c->name,
            'icon'      => $c->icon,
            'color'     => $c->color,
            'is_active' => $c->is_active,
            'family_id' => $c->family_id,
        ]);

        return $this->success($categories, 'Saving categories retrieved successfully.');
    }

    /** POST /saving-categories — admin creates a family-specific category */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'  => 'required|string|max:100',
            'icon'  => 'nullable|string|max:10',
            'color' => 'nullable|string|max:7',
        ]);

        $category = SavingCategory::create([
            'family_id'  => $request->user()->family_id,
            'created_by' => $request->user()->id,
            'name'       => $validated['name'],
            'icon'       => $validated['icon'] ?? '💰',
            'color'      => $validated['color'] ?? '#4CAF50',
            'is_active'  => true,
        ]);

        return $this->success([
            'id'        => $category->id,
            'name'      => $category->name,
            'icon'      => $category->icon,
            'color'     => $category->color,
            'is_active' => $category->is_active,
            'family_id' => $category->family_id,
        ], 'Saving category created successfully.', 201);
    }

    /** PUT /saving-categories/{id} */
    public function update(Request $request, int $id): JsonResponse
    {
        $category = SavingCategory::where('family_id', $request->user()->family_id)
            ->findOrFail($id);

        $validated = $request->validate([
            'name'  => 'sometimes|string|max:100',
            'icon'  => 'nullable|string|max:10',
            'color' => 'nullable|string|max:7',
        ]);

        $category->fill($validated)->save();

        return $this->success([
            'id'        => $category->id,
            'name'      => $category->name,
            'icon'      => $category->icon,
            'color'     => $category->color,
            'is_active' => $category->is_active,
        ], 'Saving category updated successfully.');
    }

    /** DELETE /saving-categories/{id} */
    public function destroy(int $id, Request $request): JsonResponse
    {
        $category = SavingCategory::where('family_id', $request->user()->family_id)
            ->findOrFail($id);

        $category->delete();

        return $this->success(null, 'Saving category deleted successfully.');
    }

    /** PATCH /saving-categories/{id}/toggle */
    public function toggle(int $id, Request $request): JsonResponse
    {
        $category = SavingCategory::forFamily($request->user()->family_id)
            ->where('family_id', $request->user()->family_id) // only family-owned, not global
            ->findOrFail($id);

        $category->is_active = !$category->is_active;
        $category->save();

        return $this->success([
            'id'        => $category->id,
            'is_active' => $category->is_active,
        ], $category->is_active ? 'Category enabled.' : 'Category disabled.');
    }
}
