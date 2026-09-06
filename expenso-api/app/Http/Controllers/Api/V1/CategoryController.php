<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Category\StoreCategoryRequest;
use App\Http\Requests\Category\UpdateCategoryRequest;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $familyId = $request->user()->family_id;

        $query = Category::where(function ($q) use ($familyId) {
            $q->where('family_id', $familyId)->orWhereNull('family_id');
        });

        if ($request->user()->role->value === 'admin') {
            if ($request->has('is_active')) {
                $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
            }
        } else {
            $query->active();
        }

        $categories = $query->orderBy('name')->get();

        return $this->success(CategoryResource::collection($categories), 'Categories retrieved successfully.');
    }

    public function store(StoreCategoryRequest $request): JsonResponse
    {
        $category = Category::create([
            'name'       => $request->name,
            'icon'       => $request->icon,
            'color'      => $request->color,
            'created_by' => $request->user()->id,
            'family_id'  => $request->user()->family_id,
        ]);

        return $this->success(new CategoryResource($category), 'Category created successfully.', 201);
    }

    public function update(UpdateCategoryRequest $request, int $id): JsonResponse
    {
        $category = Category::findOrFail($id);

        $category->fill($request->only(['name', 'icon', 'color']));
        $category->save();

        return $this->success(new CategoryResource($category), 'Category updated successfully.');
    }

    public function destroy(int $id): JsonResponse
    {
        $category = Category::findOrFail($id);

        $hasExpenses = $category->expenses()->withTrashed()->exists();
        if ($hasExpenses) {
            return $this->error('Cannot delete category with existing expenses.', 409);
        }

        $category->delete();

        return $this->success(null, 'Category deleted successfully.');
    }

    public function toggle(int $id): JsonResponse
    {
        $category = Category::findOrFail($id);

        $category->is_active = !$category->is_active;
        $category->save();

        $message = $category->is_active ? 'Category enabled successfully.' : 'Category disabled successfully.';

        return $this->success(new CategoryResource($category), $message);
    }
}
