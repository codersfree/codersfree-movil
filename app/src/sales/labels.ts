import type { SalesPeriod, SaleStatus } from '@/api/sales';
import { colors } from '@/theme';

export const PERIODS: { value: SalesPeriod; label: string }[] = [
  { value: 'month', label: 'Este mes' },
  { value: 'quarter', label: '3 meses' },
  { value: 'year', label: 'Este año' },
  { value: 'all', label: 'Todo' },
];

export const STATUSES: { value: SaleStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'paid', label: 'Pagadas' },
  { value: 'pending', label: 'Pendientes' },
  { value: 'rejected', label: 'Rechazadas' },
];

export const STATUS_COLORS: Record<SaleStatus, string> = {
  paid: colors.green,
  pending: colors.orange,
  rejected: colors.red,
};

export function periodLabel(period: SalesPeriod) {
  return PERIODS.find((option) => option.value === period)?.label ?? '';
}

export function isSalesPeriod(value: unknown): value is SalesPeriod {
  return PERIODS.some((option) => option.value === value);
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];

/** Fecha de la API (ISO, hora de Lima) como "09 dic 2026 · 18:42". */
export function formatSaleDate(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso);
  if (!match) {
    return iso;
  }
  const [, year, month, day, hours, minutes] = match;
  return `${day} ${MONTHS[Number(month) - 1]} ${year} · ${hours}:${minutes}`;
}

export function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}
