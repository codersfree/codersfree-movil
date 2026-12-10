<?php

namespace Database\Seeders;

use App\Enums\CourseStatus;
use App\Enums\OrderStatus;
use App\Models\Course;
use App\Models\Order;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

/**
 * Ventas de ejemplo de los últimos 12 meses, para que el reporte del instructor no salga vacío.
 */
class SalesSeeder extends Seeder
{
    private const STUDENTS = 40;

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $faker = fake('es_PE');
        $faker->seed(2026);

        $courses = Course::where('status', CourseStatus::Published)->get();
        $students = User::factory(self::STUDENTS)
            ->sequence(fn () => ['name' => $faker->firstName().' '.$faker->lastName()])
            ->create();
        $sold = [];

        for ($monthsAgo = 11; $monthsAgo >= 0; $monthsAgo--) {
            $month = now()->subMonthsNoOverflow($monthsAgo)->startOfMonth();
            $lastDay = $monthsAgo === 0 ? now() : $month->copy()->endOfMonth();

            foreach (range(1, $faker->numberBetween(6, 12) + (11 - $monthsAgo)) as $ignored) {
                $student = $students->random();
                $course = $courses->random();
                $date = Carbon::createFromTimestamp($faker->numberBetween($month->timestamp, $lastDay->timestamp));
                $status = $faker->randomElement([...array_fill(0, 8, OrderStatus::Paid), OrderStatus::Pending, OrderStatus::Rejected]);

                if ($status === OrderStatus::Paid && isset($sold[$student->id.'-'.$course->id])) {
                    continue;
                }

                $order = Order::factory()->for($student, 'user')->for($course)->create([
                    'amount' => $course->price,
                    'status' => $status,
                    'paid_at' => $status === OrderStatus::Paid ? $date : null,
                    'failure_reason' => $status === OrderStatus::Rejected ? 'Tarjeta rechazada por el banco.' : null,
                    'created_at' => $date,
                    'updated_at' => $date,
                ]);

                if ($status === OrderStatus::Paid) {
                    $sold[$student->id.'-'.$course->id] = true;
                    $student->enrolledCourses()->attach($course->id, [
                        'order_id' => $order->id,
                        'created_at' => $date,
                        'updated_at' => $date,
                    ]);
                }
            }
        }
    }
}
