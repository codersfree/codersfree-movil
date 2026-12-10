# Sprint 2

- **Fecha:** 2026-12-10 (Lima). Avance de Proyecto Final 3 (semana 15).
- **Capacidad:** una persona (Product Owner, Scrum Master y Developer).

## Sprint Goal
Agregar el módulo de reportes que pide el Avance 3: el instructor ve sus ventas con estadísticas, filtros, búsquedas y listados desde el panel.

## Historias
H16 (ver product-backlog.md).

## Cómo es el producto
- El reporte vive en la pestaña **Ventas** del panel instructor, que hasta ahora estaba vacía.
- Una venta es una compra (`orders`) de un curso del instructor. Solo las pagadas cuentan en los totales; las pendientes y rechazadas se ven en el listado de cada curso.
- Los meses y períodos se calculan en hora de Lima.
- Un seeder carga unas 150 ventas de ejemplo en los últimos 12 meses para que el reporte no salga vacío.

## Tareas

### Grupo 5 · Reportes (H16)
| ID | Tarea | Horas | Hecho |
|---|---|---|---|
| T17 | Diseño: reporte de ventas, ventas de un curso y sin ventas en el período | 0.2 | [x] |
| T18 | Construcción: API del reporte (totales, ventas por mes, por curso) y de las ventas de un curso (paginadas, con filtros), permisos y seeder de ventas; app con la pestaña Ventas y la pantalla de ventas de un curso (FlatList, gráfico de barras con Views, búsqueda con retardo) | 0.8 | [x] |
| T20 | Diseño: botón PDF en el reporte, generando, error y el documento PDF | 0.1 | [x] |
| T21 | Construcción: app arma el PDF del reporte del período con expo-print y lo comparte con expo-sharing (sin cambios en la API) | 0.3 | [x] |
| T19 | Revisión de H16 y PR | 0.2 | [x] |
