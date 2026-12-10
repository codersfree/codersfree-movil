<?php

use App\Enums\OrderStatus;
use App\Models\Course;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Carbon::setTestNow(Carbon::parse('2026-12-10 15:00', 'America/Lima'));
});

afterEach(function () {
    Carbon::setTestNow();
});

function paidOrder(Course $course, string $paidAt, ?User $student = null, string $amount = '49.90'): Order
{
    return Order::factory()->for($course)->for($student ?? User::factory(), 'user')->create([
        'amount' => $amount,
        'status' => OrderStatus::Paid,
        'paid_at' => Carbon::parse($paidAt, 'America/Lima'),
    ]);
}

it('summarizes paid sales of the instructor courses in the period', function () {
    $instructor = User::factory()->instructor()->create();
    $laravel = Course::factory()->published()->for($instructor, 'instructor')->create(['title' => 'Laravel desde cero']);
    $git = Course::factory()->published()->for($instructor, 'instructor')->create(['title' => 'Git y GitHub']);
    $student = User::factory()->create();

    paidOrder($laravel, '2026-12-01 10:00', $student);
    paidOrder($laravel, '2026-11-15 10:00');
    paidOrder($git, '2026-03-02 10:00', $student, '39.90');
    paidOrder($git, '2025-12-20 10:00', null, '39.90'); // año pasado
    Order::factory()->for($laravel)->create(['status' => OrderStatus::Pending]);
    paidOrder(Course::factory()->published()->create(), '2026-12-01 10:00'); // de otro instructor

    Sanctum::actingAs($instructor);

    $response = $this->getJson('/api/v1/instructor/sales?period=year')
        ->assertOk()
        ->assertJsonPath('data.period', 'year')
        ->assertJsonPath('data.summary.total', '139.70')
        ->assertJsonPath('data.summary.total_label', 'S/ 139.70')
        ->assertJsonPath('data.summary.sales', 3)
        ->assertJsonPath('data.summary.students', 2)
        ->assertJsonCount(12, 'data.by_month')
        ->assertJsonPath('data.by_month.2.label', 'Mar')
        ->assertJsonPath('data.by_month.2.total', '39.90')
        ->assertJsonPath('data.by_month.11.total', '49.90')
        ->assertJsonPath('data.courses.0.title', 'Laravel desde cero')
        ->assertJsonPath('data.courses.0.sales', 2)
        ->assertJsonPath('data.courses.1.title', 'Git y GitHub');

    expect($response->json('data.courses'))->toHaveCount(2);
});

it('filters by period and searches courses by title', function () {
    $instructor = User::factory()->instructor()->create();
    $laravel = Course::factory()->published()->for($instructor, 'instructor')->create(['title' => 'Laravel desde cero']);
    $git = Course::factory()->published()->for($instructor, 'instructor')->create(['title' => 'Git y GitHub']);
    paidOrder($laravel, '2026-12-05 10:00');
    paidOrder($git, '2026-10-05 10:00');
    paidOrder($git, '2024-01-05 10:00');
    Sanctum::actingAs($instructor);

    $this->getJson('/api/v1/instructor/sales?period=month')
        ->assertOk()
        ->assertJsonPath('data.summary.sales', 1)
        ->assertJsonCount(1, 'data.by_month')
        ->assertJsonCount(1, 'data.courses');

    $this->getJson('/api/v1/instructor/sales?period=quarter')
        ->assertJsonPath('data.summary.sales', 2)
        ->assertJsonCount(3, 'data.by_month');

    $this->getJson('/api/v1/instructor/sales?period=all')
        ->assertJsonPath('data.summary.sales', 3)
        ->assertJsonCount(12, 'data.by_month');

    $this->getJson('/api/v1/instructor/sales?period=all&search=git')
        ->assertJsonPath('data.summary.sales', 3)
        ->assertJsonCount(1, 'data.courses')
        ->assertJsonPath('data.courses.0.sales', 2);
});

it('returns an empty report when there are no sales', function () {
    Sanctum::actingAs(User::factory()->instructor()->create());

    $this->getJson('/api/v1/instructor/sales?period=month')
        ->assertOk()
        ->assertJsonPath('data.summary.total_label', 'S/ 0.00')
        ->assertJsonPath('data.summary.sales', 0)
        ->assertJsonPath('data.courses', []);
});

it('validates the filters with spanish messages', function () {
    Sanctum::actingAs(User::factory()->instructor()->create());

    $this->getJson('/api/v1/instructor/sales?period=semana')
        ->assertUnprocessable()
        ->assertJsonPath('errors.period.0', 'El período debe ser este mes, 3 meses, este año o todo.');
});

it('lists the orders of a course with filters by status and student', function () {
    $instructor = User::factory()->instructor()->create();
    $course = Course::factory()->published()->for($instructor, 'instructor')->create(['price' => '49.90']);
    paidOrder($course, '2026-12-01 10:00', User::factory()->create(['name' => 'Lucía Quispe']));
    paidOrder($course, '2026-12-08 10:00', User::factory()->create(['name' => 'Diego Ramírez']));
    Order::factory()->for($course)->for(User::factory()->create(['name' => 'Andrea Torres']), 'user')
        ->create(['status' => OrderStatus::Rejected]);
    Sanctum::actingAs($instructor);

    $this->getJson("/api/v1/instructor/courses/{$course->slug}/sales?period=year")
        ->assertOk()
        ->assertJsonCount(3, 'data')
        ->assertJsonPath('data.0.student', 'Andrea Torres')
        ->assertJsonPath('data.0.status_label', 'Rechazada')
        ->assertJsonPath('data.1.student', 'Diego Ramírez')
        ->assertJsonPath('data.1.amount_label', 'S/ 49.90')
        ->assertJsonPath('course.price_label', 'S/ 49.90')
        ->assertJsonPath('summary.sales', 2)
        ->assertJsonPath('summary.total_label', 'S/ 99.80');

    $this->getJson("/api/v1/instructor/courses/{$course->slug}/sales?status=paid&search=lucía")
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.student', 'Lucía Quispe');
});

it('forbids the sales of another instructor course and users without the permission', function () {
    $course = Course::factory()->published()->create();

    Sanctum::actingAs(User::factory()->instructor()->create());
    $this->getJson("/api/v1/instructor/courses/{$course->slug}/sales")->assertForbidden();

    Sanctum::actingAs(User::factory()->create());
    $this->getJson('/api/v1/instructor/sales')->assertForbidden();
});
