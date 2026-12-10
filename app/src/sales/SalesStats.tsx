import { StyleSheet, Text, View } from 'react-native';

import type { MonthSales } from '@/api/sales';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

type Stat = { label: string; value: string; highlight?: boolean };

/** Fila de tarjetas con las cifras del resumen; la primera es la más ancha. */
export function StatCards({ stats, muted = false }: { stats: Stat[]; muted?: boolean }) {
  return (
    <View style={styles.cards} accessibilityRole="summary">
      {stats.map((stat, index) => (
        <View key={stat.label} style={[styles.card, index === 0 && styles.cardWide]} accessible accessibilityLabel={`${stat.label}: ${stat.value}`}>
          <Text style={styles.cardLabel}>{stat.label}</Text>
          <Text
            style={[styles.cardValue, stat.highlight && styles.cardValueHighlight, muted && styles.cardValueMuted]}
            numberOfLines={1}
            adjustsFontSizeToFit>
            {stat.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

const CHART_HEIGHT = sizes.chart;

/** Barras de ventas por mes; el mejor mes va en naranja. */
export function MonthlyChart({ months }: { months: MonthSales[] }) {
  const totals = months.map((month) => Number(month.total));
  const max = Math.max(...totals, 0);
  const best = months[totals.indexOf(max)];
  const description = months.map((month) => `${month.label} S/ ${month.total}`).join(', ');

  return (
    <View style={styles.chart} accessible accessibilityLabel={`Ventas por mes: ${description}`}>
      <View style={styles.chartHead}>
        <Text style={styles.chartTitle}>Ventas por mes</Text>
        {max > 0 && best ? <Text style={styles.chartBest}>{`Mejor mes: ${best.label} · S/ ${best.total}`}</Text> : null}
      </View>
      <View style={styles.bars}>
        {months.map((month, index) => {
          const value = totals[index];
          const height = max > 0 ? Math.max((value / max) * CHART_HEIGHT, value > 0 ? 3 : 0) : 0;
          return (
            <View key={month.month} style={styles.barSlot}>
              <View style={[styles.bar, { height, backgroundColor: value === max && max > 0 ? colors.orange : colors.cyan }]} />
            </View>
          );
        })}
      </View>
      <View style={styles.axis}>
        {months.map((month) => (
          <Text key={month.month} style={styles.axisLabel} numberOfLines={1}>
            {months.length > 6 ? month.label.charAt(0) : month.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cards: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  card: {
    flex: 1,
    gap: 2,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.control + 2,
    backgroundColor: colors.surface,
  },
  cardWide: {
    flex: 1.35,
  },
  cardLabel: {
    fontFamily: fonts.body,
    fontSize: fontSizes.label,
    color: colors.textMuted,
  },
  cardValue: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.card,
    color: colors.snow,
  },
  cardValueHighlight: {
    color: colors.green,
  },
  cardValueMuted: {
    color: colors.textMuted,
  },
  chart: {
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.control + 2,
    backgroundColor: colors.surface,
  },
  chartHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  chartTitle: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.chip,
    color: colors.snow,
  },
  chartBest: {
    flexShrink: 1,
    fontFamily: fonts.body,
    fontSize: fontSizes.label,
    color: colors.textMuted,
  },
  bars: {
    height: CHART_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs + 2,
  },
  barSlot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  bar: {
    borderTopLeftRadius: spacing.xs,
    borderTopRightRadius: spacing.xs,
  },
  axis: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
  },
  axisLabel: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: fontSizes.tiny,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
