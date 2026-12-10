import { useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fetchCourseSales, type CourseSalesPage, type Sale, type SaleStatus } from '@/api/sales';
import { Avatar } from '@/components/Avatar';
import { EmptyState } from '@/components/EmptyState';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ErrorState, SkeletonCard } from '@/components/States';
import { formatSaleDate, isSalesPeriod, periodLabel, plural, STATUS_COLORS, STATUSES } from '@/sales/labels';
import { FilterChips, SearchField } from '@/sales/SalesFilters';
import { StatCards } from '@/sales/SalesStats';
import { useDebouncedValue } from '@/sales/useDebouncedValue';
import { colors, fonts, fontSizes, letterSpacing, radii, sizes, spacing } from '@/theme';

type StatusFilter = SaleStatus | 'all';

type ListState = {
  /** Filtros a los que corresponde la lista; si no coinciden con los actuales, se está cargando. */
  key: string | null;
  page: CourseSalesPage | null;
  sales: Sale[];
  error: boolean;
};

const EMPTY: ListState = { key: null, page: null, sales: [], error: false };

/** H16 · Ventas de un curso, una por una, con búsqueda por alumno y filtro por estado. */
export default function VentasCursoScreen() {
  const params = useLocalSearchParams<{ slug: string; title?: string; period?: string }>();
  const period = isSalesPeriod(params.period) ? params.period : 'year';
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchText, setSearchText] = useState('');
  const search = useDebouncedValue(searchText.trim());
  const [state, setState] = useState<ListState>(EMPTY);
  const [attempt, setAttempt] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  const status = statusFilter === 'all' ? null : statusFilter;
  const key = `${status ?? ''}|${search}|${attempt}`;

  useEffect(() => {
    let active = true;
    fetchCourseSales(params.slug, { period, status, search, page: 1 })
      .then((page) => {
        if (active) {
          setState({ key, page, sales: page.data, error: false });
        }
      })
      .catch(() => {
        if (active) {
          setState({ ...EMPTY, key, error: true });
        }
      });
    return () => {
      active = false;
    };
  }, [key, params.slug, period, status, search]);

  const loading = state.key !== key;
  const current = state.page;

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || !current || current.meta.current_page >= current.meta.last_page) {
      return;
    }
    setLoadingMore(true);
    try {
      const next = await fetchCourseSales(params.slug, { period, status, search, page: current.meta.current_page + 1 });
      setState((previous) =>
        previous.key === key ? { ...previous, page: next, sales: [...previous.sales, ...next.data] } : previous,
      );
    } catch {
      // Si falla la página siguiente, se queda la lista que ya hay; al volver a bajar se intenta de nuevo.
    } finally {
      setLoadingMore(false);
    }
  }, [loading, loadingMore, current, params.slug, period, status, search, key]);

  const title = current?.course.title ?? params.title ?? 'Ventas';
  const summary = current?.summary;

  const header = (
    <View style={styles.header}>
      {summary && current ? (
        <StatCards
          muted={summary.sales === 0}
          stats={[
            { label: 'Vendido', value: summary.total_label, highlight: summary.sales > 0 },
            { label: 'Ventas', value: String(summary.sales) },
            { label: 'Precio', value: current.course.price_label },
          ]}
        />
      ) : null}
      <SearchField value={searchText} onChange={setSearchText} placeholder="Buscar alumno" />
      <FilterChips label="Estado" options={STATUSES} value={statusFilter} onChange={setStatusFilter} />
      {!loading && !state.error && current ? (
        <Text style={styles.caption}>
          {`${periodLabel(period)} · ${plural(current.meta.total, 'venta', 'ventas')}, de la más reciente a la más antigua`}
        </Text>
      ) : null}
    </View>
  );

  const empty = loading ? (
    <View style={styles.states}>
      {[0, 1, 2].map((item) => (
        <SkeletonCard key={item} />
      ))}
    </View>
  ) : state.error ? (
    <ErrorState
      title="No pudimos cargar las ventas"
      message="Revisa tu conexión e inténtalo otra vez."
      onRetry={() => setAttempt((value) => value + 1)}
    />
  ) : (
    <EmptyState
      title={search || status ? 'Sin resultados' : 'Aún no hay ventas'}
      message={
        search || status
          ? 'Ninguna venta coincide con la búsqueda o el estado elegido.'
          : `Este curso no tiene ventas en “${periodLabel(period)}”.`
      }
    />
  );

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScreenHeader title={title} />
      <FlatList
        data={loading || state.error ? [] : state.sales}
        keyExtractor={(sale) => String(sale.id)}
        renderItem={({ item }) => <SaleRow sale={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={loadingMore ? <ActivityIndicator color={colors.cyan} style={styles.footer} /> : undefined}
        ItemSeparatorComponent={Separator}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      />
    </SafeAreaView>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const SaleRow = memo(function SaleRow({ sale }: { sale: Sale }) {
  const color = STATUS_COLORS[sale.status];
  const date = formatSaleDate(sale.date);

  return (
    <View style={styles.row} accessible accessibilityLabel={`${sale.student}, ${date}, ${sale.amount_label}, ${sale.status_label}`}>
      <Avatar name={sale.student} size={sizes.avatarSmall} />
      <View style={styles.rowInfo}>
        <Text style={styles.student} numberOfLines={1}>
          {sale.student}
        </Text>
        <Text style={styles.date}>{date}</Text>
      </View>
      <View style={styles.rowEnd}>
        <Text style={styles.amount}>{sale.amount_label}</Text>
        <Text style={[styles.badge, { color, borderColor: color }]}>{sale.status_label.toUpperCase()}</Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.night,
  },
  content: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.xxl,
  },
  header: {
    gap: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  caption: {
    fontFamily: fonts.body,
    fontSize: fontSizes.small,
    color: colors.textMuted,
  },
  states: {
    gap: spacing.md,
  },
  separator: {
    height: spacing.sm,
  },
  footer: {
    marginTop: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.control + 2,
    backgroundColor: colors.surface,
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  student: {
    fontFamily: fonts.bodySemiBold,
    fontSize: fontSizes.body,
    color: colors.snow,
  },
  date: {
    fontFamily: fonts.body,
    fontSize: fontSizes.label,
    color: colors.textMuted,
  },
  rowEnd: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  amount: {
    fontFamily: fonts.bodySemiBold,
    fontSize: fontSizes.chip,
    color: colors.snow,
  },
  badge: {
    fontFamily: fonts.monoBold,
    fontSize: fontSizes.tiny,
    letterSpacing: letterSpacing.tight,
    borderWidth: 1,
    borderRadius: radii.chip - 2,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
  },
});
