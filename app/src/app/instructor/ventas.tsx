import { router, useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { fetchSalesReport, type CourseSales, type SalesPeriod, type SalesReport } from '@/api/sales';
import { useAuth } from '@/auth/AuthContext';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { Notice } from '@/components/Notice';
import { ErrorState, SkeletonCard } from '@/components/States';
import { Eyebrow, Title } from '@/components/Typography';
import { PERIODS, periodLabel, plural } from '@/sales/labels';
import { FilterChips, SearchField } from '@/sales/SalesFilters';
import { MonthlyChart, StatCards } from '@/sales/SalesStats';
import { shareSalesReportPdf } from '@/sales/salesPdf';
import { useDebouncedValue } from '@/sales/useDebouncedValue';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

type Status = 'loading' | 'ready' | 'error';

const NOTICE_MS = 4000;

/** H16 · Reporte de ventas: estadísticas, filtro por período, búsqueda y listado por curso. */
export default function VentasScreen() {
  const [period, setPeriod] = useState<SalesPeriod>('year');
  const [searchText, setSearchText] = useState('');
  const search = useDebouncedValue(searchText.trim());
  const [report, setReport] = useState<SalesReport | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [fetching, setFetching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const lastRequest = useRef(0);
  const instructor = useAuth().user?.name ?? '';
  const [exporting, setExporting] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);

  // El aviso de error del PDF se oculta solo.
  useEffect(() => {
    if (!exportFailed) {
      return;
    }
    const timer = setTimeout(() => setExportFailed(false), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [exportFailed]);

  /** Arma el PDF del período elegido y abre la hoja de compartir. */
  const exportPdf = useCallback(async () => {
    setExporting(true);
    setExportFailed(false);
    try {
      await shareSalesReportPdf({ period, instructor });
    } catch {
      setExportFailed(true);
    } finally {
      setExporting(false);
    }
  }, [period, instructor]);

  /** Pide el reporte; si llega una respuesta de filtros anteriores, se descarta. */
  const load = useCallback(async () => {
    const request = ++lastRequest.current;
    setFetching(true);
    try {
      const data = await fetchSalesReport({ period, search });
      if (request === lastRequest.current) {
        setReport(data);
        setStatus('ready');
      }
    } catch {
      if (request === lastRequest.current) {
        setStatus((current) => (current === 'ready' ? current : 'error'));
      }
    } finally {
      if (request === lastRequest.current) {
        setFetching(false);
        setRefreshing(false);
      }
    }
  }, [period, search]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const openCourse = useCallback(
    (course: CourseSales) => {
      router.push({ pathname: '/panel/ventas/[slug]', params: { slug: course.slug, title: course.title, period } });
    },
    [period],
  );

  const summary = report?.summary;
  const hasSales = (summary?.sales ?? 0) > 0;
  const topTotal = Number(report?.courses[0]?.total ?? 0);

  const header = (
    <View style={styles.header}>
      <View style={styles.heading}>
        <View style={styles.headingText}>
          <Eyebrow>Instructor</Eyebrow>
          <Title>Ventas</Title>
        </View>
        <View style={styles.headingActions}>
          {fetching && status === 'ready' ? <ActivityIndicator color={colors.cyan} accessibilityLabel="Actualizando" /> : null}
          {status === 'ready' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={exporting ? 'Generando el PDF' : 'Descargar el reporte en PDF'}
              accessibilityState={{ disabled: exporting, busy: exporting }}
              disabled={exporting}
              onPress={exportPdf}
              style={({ pressed }) => [styles.pdfButton, exporting && styles.pdfButtonBusy, pressed && styles.pdfButtonPressed]}>
              {exporting ? (
                <ActivityIndicator size="small" color={colors.cyan} />
              ) : (
                <Icon name="download" color={colors.cyan} size={20} />
              )}
              <Text style={[styles.pdfLabel, exporting && styles.pdfLabelBusy]}>{exporting ? 'Generando…' : 'PDF'}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      <FilterChips label="Período" options={PERIODS} value={period} onChange={setPeriod} />
      {status === 'ready' && summary ? (
        <>
          <StatCards
            muted={!hasSales}
            stats={[
              { label: 'Total vendido', value: summary.total_label, highlight: hasSales },
              { label: 'Ventas', value: String(summary.sales) },
              { label: 'Alumnos', value: String(summary.students) },
            ]}
          />
          {hasSales && report.by_month.length > 1 ? <MonthlyChart months={report.by_month} /> : null}
          {hasSales ? (
            <>
              <SearchField value={searchText} onChange={setSearchText} placeholder="Buscar curso" />
              <Text style={styles.sectionTitle}>Por curso</Text>
            </>
          ) : null}
        </>
      ) : null}
    </View>
  );

  const empty =
    status === 'loading' ? (
      <View style={styles.states}>
        {[0, 1, 2].map((key) => (
          <SkeletonCard key={key} />
        ))}
      </View>
    ) : status === 'error' ? (
      <ErrorState
        title="No pudimos cargar tus ventas"
        message="Revisa tu conexión e inténtalo otra vez."
        onRetry={() => {
          setStatus('loading');
          load();
        }}
      />
    ) : !hasSales ? (
      <View style={styles.states}>
        <EmptyState
          title="Aún no hay ventas en este período"
          message={`No hay ventas pagadas en “${periodLabel(period)}”. Cuando un alumno compre uno de tus cursos, aparecerá aquí.`}
        />
        {period !== 'all' ? <Button title="Ver todo" onPress={() => setPeriod('all')} /> : null}
      </View>
    ) : (
      <EmptyState title="Sin resultados" message={`Ningún curso con ventas coincide con “${search}”. Prueba con otra palabra.`} />
    );

  return (
    <View style={styles.root}>
      <FlatList
        style={styles.root}
        data={status === 'ready' ? (report?.courses ?? []) : []}
        keyExtractor={(course) => course.slug}
        renderItem={({ item }) => <CourseSalesRow course={item} topTotal={topTotal} onPress={openCourse} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ItemSeparatorComponent={Separator}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          load();
        }}
      />
      {exportFailed ? (
        <View style={styles.notice}>
          <Notice type="error" message="No pudimos generar el PDF. Revisa tu conexión e inténtalo otra vez." />
        </View>
      ) : null}
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const CourseSalesRow = memo(function CourseSalesRow({
  course,
  topTotal,
  onPress,
}: {
  course: CourseSales;
  topTotal: number;
  onPress: (course: CourseSales) => void;
}) {
  const share = topTotal > 0 ? (Number(course.total) / topTotal) * 100 : 0;
  const detail = `${plural(course.sales, 'venta', 'ventas')} · ${plural(course.students, 'alumno', 'alumnos')}`;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${course.title}, ${course.total_label}, ${detail}`}
      onPress={() => onPress(course)}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <View style={styles.rowInfo}>
        <View style={styles.rowTop}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {course.title}
          </Text>
          <Text style={styles.rowAmount}>{course.total_label}</Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${share}%` }]} />
        </View>
        <Text style={styles.rowMeta}>{detail}</Text>
      </View>
      <Icon name="forward" color={colors.textMuted} size={18} />
    </Pressable>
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
  heading: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  headingText: {
    gap: spacing.xs,
  },
  headingActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pdfButton: {
    minHeight: sizes.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.control,
  },
  pdfButtonBusy: {
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pdfButtonPressed: {
    borderColor: colors.cyan,
  },
  pdfLabel: {
    fontFamily: fonts.bodySemiBold,
    fontSize: fontSizes.body,
    color: colors.snow,
  },
  pdfLabelBusy: {
    color: colors.textMuted,
  },
  notice: {
    position: 'absolute',
    left: spacing.screen,
    right: spacing.screen,
    bottom: spacing.lg,
  },
  sectionTitle: {
    marginTop: spacing.xs,
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.chip,
    color: colors.snow,
  },
  states: {
    gap: spacing.md,
  },
  separator: {
    height: spacing.sm + 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.control + 2,
    backgroundColor: colors.surface,
  },
  rowPressed: {
    borderColor: colors.cyan,
  },
  rowInfo: {
    flex: 1,
    gap: spacing.xs + 2,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowTitle: {
    flex: 1,
    fontFamily: fonts.bodySemiBold,
    fontSize: fontSizes.body,
    color: colors.snow,
  },
  rowAmount: {
    fontFamily: fonts.bodySemiBold,
    fontSize: fontSizes.body,
    color: colors.snow,
  },
  track: {
    height: sizes.barTrack,
    borderRadius: radii.round,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.round,
    backgroundColor: colors.green,
  },
  rowMeta: {
    fontFamily: fonts.body,
    fontSize: fontSizes.label,
    color: colors.textMuted,
  },
});
