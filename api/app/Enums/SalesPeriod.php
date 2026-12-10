<?php

namespace App\Enums;

use Carbon\CarbonImmutable;

enum SalesPeriod: string
{
    case Month = 'month';
    case Quarter = 'quarter';
    case Year = 'year';
    case All = 'all';

    /**
     * First moment of the period in Lima time, or null for "all".
     */
    public function start(CarbonImmutable $now): ?CarbonImmutable
    {
        return match ($this) {
            self::Month => $now->startOfMonth(),
            self::Quarter => $now->subMonthsNoOverflow(2)->startOfMonth(),
            self::Year => $now->startOfYear(),
            self::All => null,
        };
    }
}
