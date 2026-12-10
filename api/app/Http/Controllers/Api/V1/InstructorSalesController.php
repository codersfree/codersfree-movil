<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\SalesReportRequest;
use App\Http\Resources\InstructorSaleResource;
use App\Models\Course;
use App\Services\SalesReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class InstructorSalesController extends Controller
{
    public function __construct(private SalesReport $report) {}

    /**
     * Sales report of the instructor's courses: totals, sales per month and one row per course.
     */
    public function index(SalesReportRequest $request): JsonResponse
    {
        return response()->json([
            'data' => $this->report->forInstructor($request->user(), $request->period(), $request->search()),
        ]);
    }

    /**
     * The orders of one course, paginated, with its paid totals.
     */
    public function course(SalesReportRequest $request, Course $course): AnonymousResourceCollection
    {
        Gate::authorize('manage', $course);

        $orders = $this->report
            ->ordersOf($course, $request->period(), $request->status(), $request->search())
            ->paginate(20)
            ->withQueryString();

        return InstructorSaleResource::collection($orders)->additional([
            'course' => [
                'slug' => $course->slug,
                'title' => $course->title,
                'price_label' => 'S/ '.$course->price,
            ],
            'summary' => $this->report->totalsOf($course, $request->period()),
        ]);
    }
}
