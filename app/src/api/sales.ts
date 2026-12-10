import type { Paginated } from './catalog';
import { apiRequest } from './client';

export type SalesPeriod = 'month' | 'quarter' | 'year' | 'all';

export type SaleStatus = 'paid' | 'pending' | 'rejected';

export type SalesTotals = {
  total: string;
  total_label: string;
  sales: number;
  students: number;
};

export type MonthSales = { month: string; label: string; total: string };

export type CourseSales = SalesTotals & { slug: string; title: string };

export type SalesReport = {
  period: SalesPeriod;
  summary: SalesTotals;
  by_month: MonthSales[];
  courses: CourseSales[];
};

export type Sale = {
  id: number;
  student: string;
  status: SaleStatus;
  status_label: string;
  amount: string;
  amount_label: string;
  date: string;
};

export type CourseSalesPage = Paginated<Sale> & {
  course: { slug: string; title: string; price_label: string };
  summary: SalesTotals;
};

/** Reporte de ventas del instructor: totales, ventas por mes y una fila por curso. */
export async function fetchSalesReport({ period, search }: { period: SalesPeriod; search: string }) {
  const params = new URLSearchParams({ period });
  if (search) {
    params.set('search', search);
  }
  const { data } = await apiRequest<{ data: SalesReport }>(`/instructor/sales?${params.toString()}`);
  return data;
}

/** Ventas de un curso, una por una (paginadas), con filtro por estado y búsqueda por alumno. */
export function fetchCourseSales(
  slug: string,
  { period, status, search, page }: { period: SalesPeriod; status: SaleStatus | null; search: string; page: number },
) {
  const params = new URLSearchParams({ period, page: String(page) });
  if (status) {
    params.set('status', status);
  }
  if (search) {
    params.set('search', search);
  }
  return apiRequest<CourseSalesPage>(`/instructor/courses/${slug}/sales?${params.toString()}`);
}
