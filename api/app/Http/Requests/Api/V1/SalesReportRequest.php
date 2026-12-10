<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\OrderStatus;
use App\Enums\SalesPeriod;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SalesReportRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'period' => ['nullable', Rule::enum(SalesPeriod::class)],
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::enum(OrderStatus::class)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'period.enum' => 'El período debe ser este mes, 3 meses, este año o todo.',
            'search.max' => 'La búsqueda no puede tener más de 100 caracteres.',
            'status.enum' => 'El estado debe ser pagada, pendiente o rechazada.',
        ];
    }

    public function period(): SalesPeriod
    {
        return SalesPeriod::tryFrom((string) $this->validated('period')) ?? SalesPeriod::Year;
    }

    public function search(): ?string
    {
        $search = trim((string) $this->validated('search'));

        return $search === '' ? null : $search;
    }

    public function status(): ?OrderStatus
    {
        return OrderStatus::tryFrom((string) $this->validated('status'));
    }
}
