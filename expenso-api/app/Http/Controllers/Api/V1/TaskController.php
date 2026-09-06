<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Task\StoreTaskRequest;
use App\Http\Requests\Task\UpdateTaskRequest;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TaskController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $query = Task::forUser($request->user()->id);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('priority')) {
            $query->where('priority', $request->priority);
        }
        if ($request->filled('due_date_from')) {
            $query->where('due_date', '>=', $request->due_date_from);
        }
        if ($request->filled('due_date_to')) {
            $query->where('due_date', '<=', $request->due_date_to);
        }
        if ($request->filled('search')) {
            $query->where('title', 'like', '%' . $request->search . '%');
        }

        $query->orderByRaw('due_date IS NULL ASC')->orderBy('due_date')->orderBy('created_at', 'desc');

        $perPage   = min((int) $request->get('per_page', 20), 100);
        $paginator = $query->paginate($perPage);

        return $this->success(
            TaskResource::collection($paginator)->resolve(),
            'Tasks retrieved successfully.',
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

    public function store(StoreTaskRequest $request): JsonResponse
    {
        $task = Task::create([
            'user_id'   => $request->user()->id,
            'family_id' => $request->user()->family_id,
            'title'     => $request->title,
            'priority'  => $request->input('priority', 'medium'),
            'status'    => $request->input('status', 'pending'),
            'due_date'  => $request->due_date,
            'notes'     => $request->notes,
        ]);

        return $this->success(new TaskResource($task), 'Task created successfully.', 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $task = Task::forUser($request->user()->id)->find($id);

        if (! $task) {
            return $this->error('Task not found.', 404);
        }

        return $this->success(new TaskResource($task), 'Task retrieved successfully.');
    }

    public function update(UpdateTaskRequest $request, int $id): JsonResponse
    {
        $task = Task::forUser($request->user()->id)->find($id);

        if (! $task) {
            return $this->error('Task not found.', 404);
        }

        $task->fill($request->only(['title', 'priority', 'status', 'due_date', 'notes']));
        $task->save();

        return $this->success(new TaskResource($task), 'Task updated successfully.');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $task = Task::forUser($request->user()->id)->find($id);

        if (! $task) {
            return $this->error('Task not found.', 404);
        }

        $task->delete();

        return $this->success(null, 'Task deleted successfully.');
    }
}
