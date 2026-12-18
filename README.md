# Finova — Gestión Financiera Inteligente

**Finova** es una aplicación web progresiva (**PWA**) construida con **React 19**, **Vite 8**, **Tailwind CSS v4**, **Chart.js** y sincronización en tiempo real mediante **Firebase Authentication & Realtime Database**.

## Módulos y Funcionalidades

- **Panel de Control (`/dashboard`)**: Resumen de saldo total, ingresos, gastos, tasa de ahorro, fondos activos, gráficos interactivos (tendencia de saldo acumulado y distribución de gastos) y transacciones recientes con modal completo.
- **Gastos (`/expenses`) & Ingresos (`/income`)**: Registro, edición, eliminación, búsqueda inteligente con sinónimos de categorías, filtro por categoría y mes, y vinculación a fondos.
- **Fondos y Cuentas (`/accounts`)**: Administración de billeteras digitales, cuentas bancarias, efectivo y tarjetas, con saldo calculado en vivo y transferencias entre fondos con historial editable.
- **Presupuesto (`/budget`)**: Límites mensuales por categoría, indicadores de salud financiera, progreso acumulado y vista detallada.
- **Metas de Ahorro (`/savings`)**: Metas personalizadas con íconos temáticos, abonos, retiros con validación de saldo e historial completo.
- **Deudas y Compromisos (`/debts`)**: Deudas por pagar y por cobrar, alertas de vencimiento y pagos vinculados directamente a fondos.
- **Préstamos Personales (`/loans`)**: Capital prestado e intereses mensuales separados (`$/millón`, `% mensual` o `valor fijo`), recálculo opcional sobre saldo pendiente, acumulación automática mensual, préstamos previos sin digitalizar, abonos mixtos e historial editable/reversible.
- **Reportes (`/reports`)**: Filtros por periodo y enfoque, métricas de ahorro neto, gráficas comparativas, desglose de categorías y distribución por fondo con exportación e impresión.
- **Perfil (`/profile`) & Configuración (`/settings`)**: Edición de perfil y avatares, bloqueo por PIN de 4 dígitos (PWA), modo privacidad (ocultar saldos), tema claro/oscuro, instalación PWA, respaldo JSON/Excel y reinicio seguro de datos.

## Scripts

```bash
npm install
npm run dev
npm run lint
npm run build
```
