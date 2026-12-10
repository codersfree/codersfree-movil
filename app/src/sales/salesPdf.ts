import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';
import { isAvailableAsync, shareAsync } from 'expo-sharing';

import { fetchSalesReport, type SalesPeriod, type SalesReport } from '@/api/sales';
import { printColors as c } from '@/theme';
import { periodLabel } from './labels';

const MONTH_NAMES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'];

/** Lima está en UTC-5 todo el año (sin horario de verano). */
const LIMA_OFFSET_MS = -5 * 60 * 60 * 1000;

/** Tamaño A4 a 72 ppp, en puntos. */
const A4 = { width: 595, height: 842 };

/**
 * H16 · Arma el PDF del reporte del período (sin la búsqueda) con los datos que ya da la API
 * y abre la hoja de compartir de Android para guardarlo o enviarlo.
 */
export async function shareSalesReportPdf({ period, instructor }: { period: SalesPeriod; instructor: string }) {
  if (!(await isAvailableAsync())) {
    throw new Error('Compartir archivos no está disponible en este dispositivo.');
  }

  const [report, logo] = await Promise.all([fetchSalesReport({ period, search: '' }), robotLogo()]);
  const now = limaNow();
  const { uri } = await printToFileAsync({ html: reportHtml({ report, period, instructor, now, logo }), ...A4 });

  const pdf = new File(uri);
  const target = new File(Paths.cache, `reporte-ventas-${slugify(periodLabel(period))}-${isoDate(now)}.pdf`);
  if (target.exists) {
    target.delete();
  }
  await pdf.move(target);

  await shareAsync(target.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Reporte de ventas' });
}

/** Robot de la marca como data URI: el WebView que imprime no carga archivos locales en todos los equipos. */
async function robotLogo() {
  const asset = Asset.fromModule(require('@/assets/images/logo-robot.png'));
  await asset.downloadAsync();
  const base64 = await new File(asset.localUri ?? asset.uri).base64();
  return `data:image/png;base64,${base64}`;
}

type ReportHtmlInput = { report: SalesReport; period: SalesPeriod; instructor: string; now: Date; logo: string };

function reportHtml({ report, period, instructor, now, logo }: ReportHtmlInput) {
  const { summary, by_month: months, courses } = report;
  const max = Math.max(0, ...months.map((month) => Number(month.total)));
  const best = months.find((month) => max > 0 && Number(month.total) === max);
  const monthsTitle = period === 'all' && months.length === 12 ? 'Ventas por mes (últimos 12 meses)' : 'Ventas por mes';

  const monthRows = months
    .map((month) => {
      const value = Number(month.total);
      const width = max > 0 ? Math.round((value / max) * 100) : 0;
      const color = month === best ? c.label : c.link;
      return `<tr><td>${monthName(month.month)}</td><td class="bar-cell"><div class="bar" style="width:${width}%;background:${color}"></div></td><td class="num">${soles(month.total)}</td></tr>`;
    })
    .join('');

  const courseRows = courses.length
    ? courses
        .map(
          (course) =>
            `<tr><td>${escapeHtml(course.title)}</td><td class="num">${course.sales}</td><td class="num">${course.students}</td><td class="num">${escapeHtml(course.total_label)}</td></tr>`,
        )
        .join('')
    : '<tr><td colspan="4" class="muted">No hay ventas pagadas en este período.</td></tr>';

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<style>
@page { margin: 36px 40px; }
* { box-sizing: border-box; }
body { margin: 0; color: ${c.ink}; background: ${c.paper}; font: 11px/1.45 'Helvetica Neue', Helvetica, Arial, sans-serif; }
header { display: flex; align-items: center; gap: 10px; padding-bottom: 14px; border-bottom: 2px solid ${c.ink}; }
header img { width: 34px; height: 34px; }
.brand { font-size: 16px; font-weight: 800; }
.tag { margin-left: auto; font: 700 9px/1 'Courier New', monospace; letter-spacing: 0.14em; color: ${c.label}; border: 1px solid ${c.label}; border-radius: 4px; padding: 4px 8px; }
.intro { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin: 18px 0; }
h1 { margin: 0 0 4px; font-size: 24px; line-height: 1.1; font-weight: 800; text-transform: uppercase; }
h2 { margin: 0 0 6px; font-size: 12px; }
.muted { color: ${c.inkMuted}; }
.stamp { font-size: 10px; text-align: right; white-space: nowrap; }
.stats { display: flex; gap: 10px; margin-bottom: 20px; }
.stat { flex: 1; padding: 10px 12px; border: 1px solid ${c.border}; border-radius: 8px; }
.stat span { display: block; font-size: 10px; color: ${c.inkMuted}; }
.stat strong { font-size: 18px; white-space: nowrap; }
.tables { display: flex; gap: 20px; align-items: flex-start; }
.tables section:first-child { flex: 1; }
.tables section:last-child { flex: 1.25; }
table { width: 100%; border-collapse: collapse; font-size: 10px; }
th { text-align: left; font-weight: 600; color: ${c.inkMuted}; padding: 4px 0; border-bottom: 1px solid ${c.border}; }
td { padding: 4px 6px 4px 0; border-bottom: 1px solid ${c.rule}; vertical-align: middle; }
tr { page-break-inside: avoid; }
.num { text-align: right; white-space: nowrap; padding-right: 0; padding-left: 6px; }
.bar-cell { width: 46%; }
.bar { height: 8px; border-radius: 2px; }
.total td { font-weight: 700; border-bottom: 0; }
footer { margin-top: 24px; padding-top: 10px; border-top: 1px solid ${c.border}; font-size: 9px; color: ${c.inkMuted}; }
</style>
</head>
<body>
<header>
<img src="${logo}" alt="">
<span class="brand">CodersFree</span>
<span class="tag">REPORTE DE VENTAS</span>
</header>
<div class="intro">
<div>
<h1>Ventas · ${escapeHtml(periodLabel(period))}</h1>
<span class="muted">Instructor: ${escapeHtml(instructor)}</span>
</div>
<span class="stamp muted">Generado el ${formatStamp(now)}<br>Hora de Lima</span>
</div>
<div class="stats">
<div class="stat"><span>Total vendido</span><strong>${escapeHtml(summary.total_label)}</strong></div>
<div class="stat"><span>Ventas pagadas</span><strong>${summary.sales}</strong></div>
<div class="stat"><span>Alumnos</span><strong>${summary.students}</strong></div>
</div>
<div class="tables">
<section>
<h2>${monthsTitle}</h2>
<table>
<thead><tr><th>Mes</th><th></th><th class="num">Monto</th></tr></thead>
<tbody>${monthRows}</tbody>
</table>
</section>
<section>
<h2>Por curso</h2>
<table>
<thead><tr><th>Curso</th><th class="num">Ventas</th><th class="num">Alumnos</th><th class="num">Monto</th></tr></thead>
<tbody>
${courseRows}
<tr class="total"><td>Total</td><td class="num">${summary.sales}</td><td class="num">${summary.students}</td><td class="num">${escapeHtml(summary.total_label)}</td></tr>
</tbody>
</table>
</section>
</div>
<footer>Los totales cuentan solo ventas pagadas. Alumnos: personas distintas que compraron en el período.</footer>
</body>
</html>`;
}

/** "2026-11" → "Noviembre 2026". */
function monthName(month: string) {
  const [year, number] = month.split('-');
  return `${MONTH_NAMES[Number(number) - 1] ?? month} ${year}`;
}

/** "1234.5" → "S/ 1,234.50", con el mismo formato que usa la API. */
function soles(total: string) {
  const [whole, decimals = '00'] = Number(total).toFixed(2).split('.');
  return `S/ ${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${decimals}`;
}

/** La hora actual de Lima, leída con los métodos getUTC*. */
function limaNow() {
  return new Date(Date.now() + LIMA_OFFSET_MS);
}

const pad = (value: number) => String(value).padStart(2, '0');

function isoDate(date: Date) {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

function formatStamp(date: Date) {
  return `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}, ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}

function slugify(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}
