<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\MonthCycleService;
use App\Traits\ApiResponse;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * The family's financial month: read by every member, started or undone by
 * the family admin. See MonthCycleService for how a cycle is defined.
 */
class MonthCycleController extends Controller
{
    use ApiResponse;

    public function __construct(private MonthCycleService $cycles) {}

    /** The current month and every month started so far. */
    public function index(Request $request): JsonResponse
    {
        return $this->success($this->payload($request->user()->family_id), 'Month cycles retrieved.');
    }

    /** Start a new month on the given date (defaults to today). */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'start_date' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $familyId = $request->user()->family_id;
        $date     = $request->filled('start_date')
            ? Carbon::parse($request->start_date)
            : Carbon::parse($this->cycles->now()->toDateString());

        $this->cycles->start($familyId, $date, $request->user()->id);

        return $this->success($this->payload($familyId), 'New month started.', 201);
    }

    /** Undo the most recent start — the previous month becomes current again. */
    public function destroyLatest(Request $request): JsonResponse
    {
        $familyId = $request->user()->family_id;

        if (! $this->cycles->undoLatest($familyId)) {
            return $this->error('No started month to undo.', 404);
        }

        return $this->success($this->payload($familyId), 'Last month start undone.');
    }

    private function payload(int $familyId): array
    {
        $c = $this->cycles->current($familyId);

        return [
            'current' => [
                'start_date' => $c['start']->toDateString(),
                'end_date'   => $c['end']->toDateString(),
                'label'      => $c['label'],
                'is_custom'  => $c['is_custom'],
            ],
            'cycles'  => $this->cycles->history($familyId),
        ];
    }
}
