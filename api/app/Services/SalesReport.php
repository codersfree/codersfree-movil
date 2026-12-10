<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Enums\SalesPeriod;
use App\Models\Course;
use App\Models\Order;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * Sales figures of an instructor's courses. Only paid orders count as sales;
 * months and periods follow Lima time.
 */
class SalesReport
{
    public const TIMEZONE = 'America/Lima';

    private const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];

    private const MAX_CHART_MONTHS = 12;

    /**
     * @return array{
     *     period: string,
     *     summary: array{total: string, total_label: string, sales: int, students: int},
     *     by_month: list<array{month: string, label: string, total: string}>,
     *     courses: list<array{slug: string, title: string, sales: int, students: int, total: string, total_label: string}>
     * }
     */
    public function forInstructor(User $instructor, SalesPeriod $period, ?string $search = null): array
    {
        $now = CarbonImmutable::now(self::TIMEZONE);
        $start = $period->start($now);

        $sales = Order::query()
            ->where('status', OrderStatus::Paid)
            ->whereHas('course', fn (Builder $query) => $query->where('user_id', $instructor->id))
            ->when($start, fn (Builder $query) => $query->where('paid_at', '>=', $start->utc()))
            ->with('course:id,slug,title')
            ->get(['id', 'user_id', 'course_id', 'amount', 'paid_at']);

        $courses = $sales->groupBy('course_id')
            ->map(fn (Collection $orders) => [
                'slug' => $orders->first()->course->slug,
                'title' => $orders->first()->course->title,
                ...$this->totals($orders),
            ])
            ->when($search, fn (Collection $rows) => $rows->filter(
                fn (array $row) => str_contains(mb_strtolower($row['title']), mb_strtolower($search))
            ))
            ->sortByDesc(fn (array $row) => (float) $row['total'])
            ->values()
            ->all();

        $totals = $this->totals($sales);

        return [
            'period' => $period->value,
            'summary' => [
                'total' => $totals['total'],
                'total_label' => $totals['total_label'],
                'sales' => $totals['sales'],
                'students' => $totals['students'],
            ],
            'by_month' => $this->byMonth($sales, $start, $now),
            'courses' => $courses,
        ];
    }

    /**
     * The orders of one course (any status), newest first, to list them one by one.
     *
     * @return Builder<Order>
     */
    public function ordersOf(Course $course, SalesPeriod $period, ?OrderStatus $status = null, ?string $search = null): Builder
    {
        $start = $period->start(CarbonImmutable::now(self::TIMEZONE))?->utc();

        return $course->orders()
            ->getQuery()
            ->with('user:id,name')
            ->when($status, fn (Builder $query) => $query->where('status', $status))
            ->when($start, fn (Builder $query) => $query->where(
                fn (Builder $query) => $query->where('paid_at', '>=', $start)
                    ->orWhere(fn (Builder $query) => $query->whereNull('paid_at')->where('created_at', '>=', $start))
            ))
            ->when($search, fn (Builder $query) => $query->whereHas(
                'user',
                fn (Builder $query) => $query->where('name', 'like', '%'.$search.'%')
            ))
            ->orderByRaw('coalesce(paid_at, created_at) desc')
            ->orderByDesc('id');
    }

    /**
     * Paid totals of one course in the period, for the header of its sales list.
     *
     * @return array{total: string, total_label: string, sales: int, students: int}
     */
    public function totalsOf(Course $course, SalesPeriod $period): array
    {
        return $this->totals($this->ordersOf($course, $period, OrderStatus::Paid)->get(['id', 'user_id', 'amount']));
    }

    public static function money(int $cents): string
    {
        return 'S/ '.number_format($cents / 100, 2);
    }

    /**
     * @param  Collection<int, Order>  $orders
     * @return array{total: string, total_label: string, sales: int, students: int}
     */
    private function totals(Collection $orders): array
    {
        $cents = $orders->sum(fn (Order $order) => $order->amountInCents());

        return [
            'total' => number_format($cents / 100, 2, '.', ''),
            'total_label' => self::money($cents),
            'sales' => $orders->count(),
            'students' => $orders->pluck('user_id')->unique()->count(),
        ];
    }

    /**
     * One bar per month of the period (the last 12 at most), months without sales at 0.
     *
     * @param  Collection<int, Order>  $sales
     * @return list<array{month: string, label: string, total: string}>
     */
    private function byMonth(Collection $sales, ?CarbonImmutable $start, CarbonImmutable $now): array
    {
        $centsByMonth = $sales
            ->groupBy(fn (Order $order) => $order->paid_at->timezone(self::TIMEZONE)->format('Y-m'))
            ->map(fn (Collection $orders) => $orders->sum(fn (Order $order) => $order->amountInCents()));

        $first = $start ?? ($sales->isEmpty()
            ? $now->startOfMonth()
            : CarbonImmutable::parse($centsByMonth->keys()->sort()->first().'-01', self::TIMEZONE));
        $first = $first->max($now->startOfMonth()->subMonthsNoOverflow(self::MAX_CHART_MONTHS - 1));

        $months = [];
        for ($month = $first->startOfMonth(); $month <= $now; $month = $month->addMonthNoOverflow()) {
            $months[] = [
                'month' => $month->format('Y-m'),
                'label' => self::MONTHS[$month->month - 1],
                'total' => number_format(($centsByMonth[$month->format('Y-m')] ?? 0) / 100, 2, '.', ''),
            ];
        }

        return $months;
    }
}
