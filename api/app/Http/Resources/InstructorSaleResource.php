<?php

namespace App\Http\Resources;

use App\Models\Order;
use App\Services\SalesReport;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One order of a course, as the instructor sees it in the sales report.
 *
 * @mixin Order
 */
class InstructorSaleResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'student' => $this->user->name,
            'status' => $this->status->value,
            'status_label' => $this->status->label(),
            'amount' => $this->amount,
            'amount_label' => SalesReport::money($this->amountInCents()),
            'date' => ($this->paid_at ?? $this->created_at)->timezone(SalesReport::TIMEZONE)->toIso8601String(),
        ];
    }
}
