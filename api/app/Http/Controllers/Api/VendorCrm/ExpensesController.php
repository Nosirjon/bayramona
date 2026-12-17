<?php

namespace App\Http\Controllers\Api\VendorCrm;

use App\Http\Controllers\Api\Concerns\ResolvesVendor;
use App\Http\Controllers\Controller;
use App\Models\VendorExpense;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ExpensesController extends Controller
{
    use ResolvesVendor;

    public function index(Request $request): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $data = $request->validate([
            'month' => ['nullable', 'date_format:Y-m'],
        ]);

        $month = $data['month'] ?? now()->format('Y-m');
        $from = $month.'-01';
        $to = date('Y-m-t', strtotime($from));

        $expenses = VendorExpense::query()
            ->where('vendor_id', $vendor->id)
            ->whereBetween('date', [$from, $to])
            ->orderByDesc('date')
            ->get()
            ->map->toApi()
            ->values()
            ->all();

        return ApiResponse::ok([
            'month' => $month,
            'expenses' => $expenses,
            'total' => (int) collect($expenses)->sum('amount'),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        $data = $request->validate([
            'date' => ['required', 'date_format:Y-m-d'],
            'category' => ['required', Rule::in(VendorExpense::CATEGORIES)],
            'title' => ['required', 'string', 'max:160'],
            'amount' => ['required', 'integer', 'min:1', 'max:500000000'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $row = VendorExpense::query()->create([
            'vendor_id' => $vendor->id,
            'date' => $data['date'],
            'category' => $data['category'],
            'title' => trim($data['title']),
            'amount' => (int) $data['amount'],
            'note' => trim((string) ($data['note'] ?? '')) ?: null,
        ]);

        return ApiResponse::ok(['expense' => $row->toApi()], 201);
    }

    public function destroy(Request $request, VendorExpense $expense): JsonResponse
    {
        $vendor = $this->vendorFor($request->user());
        if ($vendor instanceof JsonResponse) {
            return $vendor;
        }

        if ((int) $expense->vendor_id !== (int) $vendor->id) {
            return ApiResponse::fail('forbidden', __('api.forbidden'), 403);
        }

        $expense->delete();

        return ApiResponse::ok(['deleted' => true]);
    }
}
