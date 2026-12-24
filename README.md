# Finova — Gestión Financiera Inteligente

**Finova** es una aplicación web progresiva (**PWA**) de gestión de finanzas personales construida con **React 19**, **Vite 8**, **Tailwind CSS v4**, **Chart.js** y sincronización en tiempo real mediante **Firebase Authentication & Realtime Database**.

Ofrece un sistema visual ejecutivo en paleta **negro, blanco, gris y esmeralda**, experiencia adaptable para móvil y escritorio, fondos estilo tarjeta de débito, modales rediseñados con selector horizontal de categorías, notificaciones descartables, splash loader animado 1:1, soporte offline instalable y bloqueo de acceso independiente por dispositivo (**Código PIN** o **Huella Digital WebAuthn**).

---

## Tabla de Contenidos

- [Arquitectura y Organización del Sistema](#arquitectura-y-organización-del-sistema)
- [Módulos y Vistas](#módulos-y-vistas)
- [Categorías de Gastos e Ingresos](#categorías-de-gastos-e-ingresos)
- [Funcionalidades Destacadas](#funcionalidades-destacadas)
- [Seguridad, Autenticación y Bloqueo por Dispositivo](#seguridad-autenticación-y-bloqueo-por-dispositivo)
- [Modelo de Datos y Reglas de Firebase](#modelo-de-datos-y-reglas-de-firebase)
- [PWA y Soporte Offline](#pwa-y-soporte-offline)
- [Stack Tecnológico](#stack-tecnológico)
- [Estructura Completa del Proyecto](#estructura-completa-del-proyecto)
- [Scripts y Despliegue](#scripts-y-despliegue)

---

## Arquitectura y Organización del Sistema

La aplicación sigue una arquitectura modular por **dominios funcionales**, con estado centralizado mediante **React Context API**, persistencia en tiempo real en **Firebase Realtime Database** y caché local en `localStorage` para operaciones inmediatas y seguridad por dispositivo.

```mermaid
flowchart TD
    Main["main.jsx (Bootstrap + BrowserRouter)"] --> Theme["ThemeProvider (Tema + Privacidad)"]
    Theme --> PWA["PWAProvider (SW + Install + Red + Updates)"]
    PWA --> Confirm["ConfirmProvider (Alertas y Confirmaciones)"]
    Confirm --> Toast["ToastProvider (Notificaciones Toast)"]
    Toast --> Auth["AuthProvider (Firebase Auth + Perfil + Historial)"]
    Auth --> Finova["FinovaProvider (Datos RTDB + Alertas + Bloqueo Local)"]
    Finova --> App["App.jsx (Rutas)"]
    App --> Login["/login (LoginPage)"]
    App --> Guard["ProtectedRoute"]
    Guard --> Layout["AppLayout (Sidebar + Topbar + Bottom Nav)"]
    Layout --> Views["Vistas: Dashboard, Gastos, Ingresos, Fondos, Presupuesto, Ahorros, Deudas, Préstamos, Reportes, Perfil, Configuración"]
    Layout --> Host["GlobalModalsHost + PinLockScreen"]
```

### Capa de Contextos (`src/context/`)

| Contexto | Responsabilidad | Persistencia |
| :--- | :--- | :--- |
| `ThemeContext.jsx` | Alterna modo claro/oscuro (`dark-theme`) y modo privacidad (`privacy-active`, desenfoque de `.fn-money`). | `localStorage` + `users/{uid}/settings` |
| `PWAContext.jsx` | Registra `service-worker.js`, detecta `beforeinstallprompt`, modo `standalone`, iOS/Safari, estado de red (`isOnline`) y actualizaciones (`SKIP_WAITING`). | APIs del navegador / Service Worker |
| `ConfirmContext.jsx` | Proveedor global de diálogos de confirmación y alerta accesibles. | Memoria |
| `ToastContext.jsx` | Cola de avisos efímeros (`success`, `info`, `error`) renderizados vía portal en `document.body`. | Memoria |
| `AuthContext.jsx` | Sesión Firebase (correo/contraseña y Google), verificación de correo, metadatos reales, subida de foto comprimida, perfil extendido, historial de accesos, cambio de contraseña y eliminación definitiva de cuenta. | Firebase Auth + `users/{uid}` |
| `FinovaContext.jsx` | Suscripciones en tiempo real (`onValue`) para transacciones, presupuestos, ahorros, fondos, deudas, préstamos y ajustes; cálculo de saldos y métricas; acumulación mensual automática de intereses; alertas descartables (`readAlerts`); bloqueo excluyente independiente por dispositivo; exportación y reinicio de datos. | Firebase RTDB + `localStorage` |

### Capa de Utilidades (`src/utils/`)

| Archivo | Propósito |
| :--- | :--- |
| `finance.js` | Catálogo de categorías (16 gastos, 6 ingresos y compatibilidad legacy), sinónimos de búsqueda, tipos/colores de fondos, íconos de ahorro, avatares, formateo de moneda, fechas y cálculos de préstamos. |
| `biometric.js` | Utilidades **WebAuthn** (`checkBiometricAvailability`, `registerBiometricCredential`, `verifyBiometricCredential`) y conversión Base64URL. |
| `profile.js` | Compresión y recorte cuadrado de imágenes (`256×256` JPEG), temas de portada, objetivos financieros, países, zonas horarias, detección de dispositivo/navegador y porcentaje de perfil completado. |
| `exportData.js` | Exportación a **JSON**, **Excel (`.xls` XML multi-hoja)** y **CSV** (UTF-8 BOM). |

---

## Módulos y Vistas

| Ruta | Módulo | Descripción |
| :--- | :--- | :--- |
| `/login` | **Autenticación** | Inicio de sesión y registro con correo/contraseña, acceso con **Google**, recuperación de contraseña y botón de instalación PWA (nativo o guía para Safari iOS). |
| `/dashboard` | **Panel de Control** | Resumen de saldo total, gastos, ingresos y tasa de ahorro con tipografía `tabular-nums` optimizada por resolución; accesos rápidos (metas, préstamos, deudas y fondos); reloj en vivo; carrusel móvil / cuadrícula de fondos estilo tarjeta de débito compacta; gráficos interactivos (**Chart.js**) de saldo acumulado y distribución de gastos; movimientos recientes con detalle y acceso al historial completo. |
| `/expenses` | **Gastos** | Registro, edición y eliminación de gastos vinculados a fondos; búsqueda inteligente por descripción, monto, fecha o sinónimos de categoría; filtros por categoría y mes; total listado en tiempo real. |
| `/income` | **Ingresos** | Gestión de entradas de dinero con filtros por categoría y mes, búsqueda inteligente, total listado y vinculación a fondos. |
| `/accounts` | **Fondos y Cuentas** | Administración de fondos representados como **tarjetas de débito/billetera** según tipo (`digital`, `bank`, `cash`, `card`, `other`), saldo calculado en vivo, transferencias entre cuentas con botón de intercambio e historial editable. |
| `/budget` | **Presupuesto** | Límites mensuales por categoría con barra de progreso dinámica, alertas visuales de consumo, modal de detalle con disponible/ejecución y edición rápida. |
| `/savings` | **Metas de Ahorro** | Metas personalizadas con íconos temáticos, depósitos/abonos y retiros con selector segmentado, validación de saldo e historial por meta. |
| `/debts` | **Deudas y Compromisos** | Control de deudas **por pagar** y **por cobrar**, alertas de vencimiento, pagos/cobros vinculados a fondos e historial de abonos. |
| `/loans` | **Préstamos Personales** | Gestión separada de capital prestado e intereses mensuales (`$/millón`, `% mensual` o `valor fijo`), acumulación mensual automática, recálculo opcional sobre saldo pendiente, abonos mixtos (**Intereses**, **Capital**, **Liquidar**) e historial editable/reversible. |
| `/reports` | **Estadísticas y Reportes** | Filtros por periodo (`semana`, `mes`, `trimestre`, `año`) y enfoque; métricas de ahorro neto y tasa de ahorro; gráficos comparativos (barras y dona); desglose por categoría y fondo; exportación a **Excel (`.xls`)** e impresión limpia (`@media print`). |
| `/profile` | **Perfil de Usuario** | Subida y recorte automático de foto desde dispositivo/cámara (o URL/avatares), 6 portadas degradadas, indicador de perfil completado, datos personales (teléfono, ocupación, país, zona horaria, objetivo financiero y bio), verificación de correo y metadatos reales de Firebase Auth, cambio de contraseña en la app, estado PWA, bloqueo excluyente independiente por dispositivo (**PIN o Huella**) con auto-bloqueo configurable, actividad reciente, respaldo JSON y eliminación definitiva de cuenta. |
| `/settings` | **Configuración** | Selector de moneda (`COP`, `USD`, `EUR`, `MXN`), idioma (`es`, `en`, `pt`), modo oscuro, modo privacidad, preferencias de notificaciones, panel de estado/actualización PWA, exportación de respaldo **JSON** y **Excel**, y reinicio seguro de datos. |

---

## Categorías de Gastos e Ingresos

### Gastos (`EXPENSE_CATEGORIES` — 16 categorías)
`Mercado` · `Restaurantes` · `Arriendo` · `Servicios` · `Suscripciones` · `Ropa` · `Entretenimiento` · `Salud` · `Educación` · `Cuidado personal` · `Transporte` · `Gasolina` · `Hijos` · `Mascotas` · `Regalos` · `Otros gastos` (`other_expense`)

### Ingresos (`INCOME_CATEGORIES` — 6 categorías)
`Salario` · `Freelance` · `Bonos` · `Inversiones` · `Arriendo recibido` · `Otros ingresos` (`other_income`)

### Compatibilidad con Registros Anteriores
- `LEGACY_CATEGORY_META` conserva dentro de `ALL_CATEGORY_META` las claves previas (`food`, `shopping`, `travel`, `gift`, `other`) para que movimientos o presupuestos existentes en Firebase continúen renderizándose con nombre, ícono y color correctos.
- Al editar un registro con categoría anterior en `TransactionModal` o `BudgetModal`, se muestra una insignia `Actual: ...`.
- `getCategorySynonyms` incluye sinónimos para todas las categorías nuevas y anteriores (p. ej. *supermercado, D1, Rappi, Netflix, Uber, gasolina, arriendo, nómina, CDT*).

---

## Funcionalidades Destacadas

### Fondos Estilo Tarjeta de Débito (`AccountDebitCard`)
- Diseño diferenciado según tipo: **billetera digital**, **cuenta bancaria**, **efectivo**, **tarjeta** y **otro fondo/inversión**.
- Degradados por color, chip EMV, indicador NFC, numeración enmascarada (`•••• XXXX`) y etiqueta de tipo/red.
- Modos **completo** (Fondos), **compacto** (Panel de Control) y **vista previa en vivo** (`isPreview` en `AccountModal`).

### Sistema de Modales y Experiencia Móvil
- Contenedor accesible (`AccessibleModal` + `ModalHeader`) con fondo difuminado, estilo *bottom-sheet* en móvil con barra de agarre, íconos degradados y subtítulos contextuales.
- **Carrusel horizontal de categorías en `TransactionModal.jsx`**: desplazamiento izquierda ↔ derecha con `snap-x snap-mandatory`, pista visual `Desliza` en móvil y botones `‹` / `›` en escritorio, evitando que el modal crezca hacia abajo en pantallas pequeñas.
- Cajas destacadas para montos con vista previa formateada en tiempo real y controles segmentados en ahorros, deudas y préstamos.
- **Navegación móvil optimizada** (`AppLayout.jsx` + `index.css`): barra inferior fija `grid-cols-5` con botón flotante central (`-mt-7`), `overflow-x: clip` en `html`, `body` y `<main>`, y `truncate` controlado en móvil para impedir desbordamiento horizontal y recortes del navbar en la pantalla de inicio.
- **Escala tipográfica en escritorio**: valores monetarios en tarjetas KPI y préstamos ajustados con `lg:` / `xl:` / `2xl:` y `tabular-nums` para mostrarse completos sin puntos suspensivos en PC.

### Centro de Alertas y Notificaciones Descartables
- Detecta automáticamente **deudas vencidas**, **intereses pendientes de préstamos** y **presupuestos al ≥80% o excedidos**.
- Cada alerta incluye un botón de check (`Marcar como leída`) que la oculta de inmediato sin cerrar el panel y descuenta el contador de la campana; también ofrece **Marcar todas** en el encabezado.
- El estado leído se guarda en `localStorage` (`finova_read_alerts`, por `uid`) para respuesta inmediata offline y se sincroniza en `users/{uid}/settings/readAlerts`.

### Diseño Adaptable, Tema Oscuro, Privacidad y Splash Loader
- Tema claro/oscuro unificado mediante variables CSS sincronizadas con Firebase.
- **Modo Privacidad**: desenfoca valores monetarios (`.fn-money`) y los revela al pasar el cursor.
- **Splash Loader Ejecutivo (`index.html` + `FinovaLoader.jsx`)**: preloader HTML instantáneo idéntico 1:1 al loader React con matriz de puntos, aura esmeralda, doble órbita SVG, pulso expansivo, emblema flotante, barra luminosa y ecualizador de 4 barras.
- Soporte para `prefers-reduced-motion`, prevención de zoom automático en campos de iOS y enlace accesible `.skip-link`.

### Exportación y Respaldo
- Respaldo completo **JSON** desde Configuración y la Zona de Peligro de Perfil.
- Libro **Excel (`.xls` XML multi-hoja)** para fondos/transacciones y reportes filtrados.
- **Impresión limpia** de Reportes ocultando navegación y barras laterales (`@media print`).
- Utilidad `downloadCSV` (UTF-8 BOM) disponible en `src/utils/exportData.js`.

---

## Seguridad, Autenticación y Bloqueo por Dispositivo

- **Firebase Authentication**: inicio con correo/contraseña y Google, protección de rutas (`ProtectedRoute`), verificación de correo (`sendEmailVerification` + recarga con `user.reload()`), metadatos reales (`creationTime`, `lastSignInTime`, proveedor) y cambio de contraseña dentro de la app con reautenticación previa.
- **Bloqueo de Acceso Excluyente e Independiente por Dispositivo**:
  - En cada dispositivo se elige **un único método**: **Código PIN (4 dígitos)** o **Huella Digital (WebAuthn)** (requiere **HTTPS** o `localhost` y sensor compatible como huella Android, Touch ID o Windows Hello).
  - La elección y credenciales se almacenan de forma independiente en el navegador local (`finova_device_id`, `finova_lock_method`, `finova_pin_code`, `finova_biometric_cred_id`), por lo que el usuario puede tener **solo Huella en el teléfono** y **solo PIN en el PC** sin que se reemplacen entre sí.
  - Los metadatos del método activo por dispositivo se registran en `users/{uid}/settings/deviceLocks/{deviceId}`, y `updateSettings` utiliza `update()` para no sobrescribir bloqueos de otros dispositivos.
  - **Auto-bloqueo configurable**: `Inmediato`, `1 min`, `5 min` o `15 min` al volver de segundo plano (`visibilitychange`), respetando la configuración local.
  - **Actividad reciente**: últimos 10 inicios de sesión registrados en `users/{uid}/loginHistory` (dispositivo, navegador/SO, método y fecha).
  - **Zona de peligro**: descarga de respaldo JSON previo, cierre de sesión y **eliminación definitiva de cuenta** (confirmación `ELIMINAR` + reautenticación por contraseña o Google y borrado completo de todos los nodos del usuario en Realtime Database).

---

## Modelo de Datos y Reglas de Firebase

```text
users/{uid}/
  ├── name, email, photoURL, avatarIcon, createdAt, updatedAt, lastLogin
  ├── profile/            # phone, country, timezone, occupation, bio, financialGoal, bannerTheme, customPhoto
  ├── loginHistory/       # Últimos 10 accesos (id, at, method, deviceType, label)
  └── settings/           # currency, language, theme, privacyMode, notifications, dailySummary, budgetAlerts
        ├── lockTimeoutSec
        ├── readAlerts/   # Mapa { [alertId]: true } de alertas marcadas como leídas
        └── deviceLocks/{deviceId}  # method ('none' | 'pin' | 'biometric'), label, deviceType, updatedAt

accounts/{uid}/{accountId}
transactions/{uid}/{txId}
budgets/{uid}/{budgetId}
savings/{uid}/{goalId}
savings_history/{uid}/{goalId}/{entryId}
debts/{uid}/{debtId}
debts_history/{uid}/{debtId}/{entryId}
loans/{uid}/{loanId}
loans_history/{uid}/{loanId}/{entryId}
reminders/{uid}/{reminderId}        # Reservado en reglas de seguridad
```

### Reglas Recomendadas de Realtime Database

```json
{
  "rules": {
    "users": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid",
        "profile": {
          "customPhoto": {
            ".validate": "newData.isString() && newData.val().length <= 150000"
          },
          "bio": {
            ".validate": "newData.isString() && newData.val().length <= 200"
          },
          "bannerTheme": {
            ".validate": "newData.isString() && newData.val().matches(/^(emerald|obsidian|teal|sapphire|graphite|amethyst)$/)"
          }
        },
        "settings": {
          "lockTimeoutSec": {
            ".validate": "newData.isNumber() && newData.val() >= 0 && newData.val() <= 3600"
          },
          "deviceLocks": {
            "$deviceId": {
              "method": {
                ".validate": "newData.isString() && newData.val().matches(/^(none|pin|biometric)$/)"
              }
            }
          },
          "readAlerts": {
            "$alertId": {
              ".validate": "newData.isBoolean()"
            }
          }
        }
      }
    },
    "accounts": { "$uid": { ".read": "auth != null && auth.uid === $uid", ".write": "auth != null && auth.uid === $uid" } },
    "transactions": { "$uid": { ".read": "auth != null && auth.uid === $uid", ".write": "auth != null && auth.uid === $uid" } },
    "budgets": { "$uid": { ".read": "auth != null && auth.uid === $uid", ".write": "auth != null && auth.uid === $uid" } },
    "savings": { "$uid": { ".read": "auth != null && auth.uid === $uid", ".write": "auth != null && auth.uid === $uid" } },
    "savings_history": { "$uid": { ".read": "auth != null && auth.uid === $uid", ".write": "auth != null && auth.uid === $uid" } },
    "debts": { "$uid": { ".read": "auth != null && auth.uid === $uid", ".write": "auth != null && auth.uid === $uid" } },
    "debts_history": { "$uid": { ".read": "auth != null && auth.uid === $uid", ".write": "auth != null && auth.uid === $uid" } },
    "loans": { "$uid": { ".read": "auth != null && auth.uid === $uid", ".write": "auth != null && auth.uid === $uid" } },
    "loans_history": { "$uid": { ".read": "auth != null && auth.uid === $uid", ".write": "auth != null && auth.uid === $uid" } },
    "reminders": { "$uid": { ".read": "auth != null && auth.uid === $uid", ".write": "auth != null && auth.uid === $uid" } }
  }
}
```

> **Nota**: las reglas `.validate` en Realtime Database solo se evalúan al escribir valores no nulos, por lo que no bloquean `remove()` durante el reinicio o eliminación de cuenta.

---

## PWA y Soporte Offline

- **Manifiesto (`public/manifest.json`)**: `id: "/"`, `lang: "es"`, `display: "standalone"`, `display_override`, `background_color: "#050709"`, `theme_color: "#059669"`, íconos `any` y `maskable` (`72×72` a `512×512` + `Finova.png` de `1254×1254`) y `apple-touch-icon` (`180×180`).
- **Accesos directos (Shortcuts)**: acciones desde el ícono instalado hacia **Nuevo Ingreso** (`/dashboard?action=income`), **Nuevo Gasto** (`/dashboard?action=expense`), **Transferir Fondos** (`/dashboard?action=transfer`) y **Mis Fondos** (`/accounts`).
- **Precaché automático (`vite.config.js`)**: `finovaPwaPrecachePlugin` genera un caché versionado e inyecta automáticamente en `dist/service-worker.js` todos los archivos compilados de `dist/assets/`, íconos, manifiesto y favicon.
- **Estrategias del Service Worker (`public/service-worker.js`)**:
  - *Cache-First* para bundles JS/CSS con hash de Vite.
  - *Network-First* con fallback a `/index.html` cacheado para navegaciones SPA sin conexión.
  - *Stale-While-Revalidate* para recursos estáticos del mismo origen, Google Fonts y FontAwesome.
  - *Bypass* para peticiones de Firebase y HMR de Vite en desarrollo.
- **Experiencia de red y actualizaciones (`PWAContext.jsx` + `AppLayout.jsx`)**: banners discretos cuando el usuario está sin conexión o cuando hay una nueva versión lista para aplicar (`SKIP_WAITING`), más controles e insignias en **Perfil** y **Configuración**.

---

## Stack Tecnológico

- **Frontend**: React `19.3.1`, React Router DOM `7.18.7`, Framer Motion `15.0.2`, Lucide React `1.91.0`
- **Estilos e Íconos**: Tailwind CSS `4.3.5` (`@tailwindcss/vite`), FontAwesome `6.5.1`, Google Fonts (`Plus Jakarta Sans`, `Inter`)
- **Gráficos**: Chart.js `4.6.3`
- **Backend / Datos**: Firebase `13.5.0` (Authentication & Realtime Database)
- **Tooling**: Vite `8.4.2`, ESLint `10.17.0` (`eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`), `gh-pages` `6.3.0`

---

## Estructura Completa del Proyecto

```text
├── public/
│   ├── assets/
│   │   ├── icons/                      # icon-72x72.png a icon-512x512.png
│   │   └── images/                     # Finova.png, apple-touch-icon.png
│   ├── favicon.ico
│   ├── favicon.png
│   ├── manifest.json                   # Manifiesto PWA y shortcuts
│   ├── robots.txt
│   └── service-worker.js               # Plantilla SW con precaché inyectado en build
├── src/
│   ├── components/
│   │   ├── accounts/
│   │   │   ├── AccountDebitCard.jsx    # Tarjeta visual según tipo (completa, compacta, preview)
│   │   │   └── AccountsView.jsx        # Vista de fondos y transferencias
│   │   ├── auth/
│   │   │   └── ProtectedRoute.jsx      # Guarda de rutas autenticadas
│   │   ├── budget/
│   │   │   └── BudgetView.jsx          # Presupuestos mensuales y detalle
│   │   ├── common/
│   │   │   ├── AccessibleModal.jsx     # Shell base + ModalHeader reutilizable
│   │   │   ├── FilterSelect.jsx        # Select estilizado para filtros
│   │   │   ├── FinovaLoader.jsx        # Splash loader animado 1:1 con index.html
│   │   │   ├── FinovaLogo.jsx          # Insignia del logotipo
│   │   │   ├── PinLockScreen.jsx       # Overlay excluyente de PIN o Huella
│   │   │   ├── PinSetupModal.jsx       # Modal de creación/cambio de PIN
│   │   │   └── UserAvatar.jsx          # Foto subida, URL, logo, ícono o iniciales
│   │   ├── dashboard/
│   │   │   └── DashboardView.jsx       # Panel principal, tarjetas, gráficos y recientes
│   │   ├── debts/
│   │   │   └── DebtsView.jsx           # Deudas por pagar/cobrar e historial
│   │   ├── layout/
│   │   │   ├── AppLayout.jsx           # Shell principal, avisos PWA y navbar móvil
│   │   │   ├── MobileMenuModal.jsx     # Menú modal de navegación móvil
│   │   │   ├── MobileQuickActionModal.jsx # Acciones rápidas desde FAB central
│   │   │   ├── ProfileDropdown.jsx     # Menú desplegable de cuenta y bloqueo rápido
│   │   │   ├── Sidebar.jsx             # Barra lateral con badges de deudas/préstamos
│   │   │   └── Topbar.jsx              # Cabecera, acciones rápidas y centro de alertas
│   │   ├── loans/
│   │   │   └── LoansView.jsx           # Préstamos, intereses, abonos e historial editable
│   │   ├── modals/
│   │   │   ├── AccountModal.jsx        # Crear/editar fondos con vista previa de tarjeta
│   │   │   ├── AllTransactionsModal.jsx # Historial global con búsqueda y filtros
│   │   │   ├── BudgetModal.jsx         # Crear/editar presupuesto por categoría
│   │   │   ├── DebtModal.jsx           # Crear/editar deuda
│   │   │   ├── GlobalModalsHost.jsx    # Orquestador central de modales globales
│   │   │   ├── LoanModal.jsx           # Crear/editar préstamo
│   │   │   ├── SavingsGoalModal.jsx    # Crear/editar meta de ahorro
│   │   │   ├── TransactionDetailsModal.jsx # Detalle de ingreso, gasto o transferencia
│   │   │   ├── TransactionModal.jsx    # Alta/edición con carrusel horizontal de categorías
│   │   │   └── TransferModal.jsx       # Transferencias entre fondos con intercambio
│   │   ├── profile/
│   │   │   └── ProfileView.jsx         # Perfil extendido, Auth, bloqueo local y zona de peligro
│   │   ├── reports/
│   │   │   └── ReportsView.jsx         # Reportes, gráficos, Excel e impresión
│   │   ├── savings/
│   │   │   └── SavingsView.jsx         # Metas de ahorro, abonos/retiros e historial
│   │   ├── settings/
│   │   │   └── SettingsView.jsx        # Moneda, idioma, tema, privacidad, PWA y respaldos
│   │   └── transactions/
│   │       └── TransactionListView.jsx # Vista reutilizable de Gastos e Ingresos
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   ├── ConfirmContext.jsx
│   │   ├── FinovaContext.jsx
│   │   ├── PWAContext.jsx
│   │   ├── ThemeContext.jsx
│   │   └── ToastContext.jsx
│   ├── firebase/
│   │   └── config.js                   # Inicialización de Firebase Auth y RTDB
│   ├── pages/
│   │   └── LoginPage.jsx               # Login, registro, recuperación y CTA de instalación
│   ├── utils/
│   │   ├── biometric.js
│   │   ├── exportData.js
│   │   ├── finance.js
│   │   └── profile.js
│   ├── App.jsx                         # Definición de rutas
│   ├── index.css                       # Tokens CSS, temas, animaciones y @media print
│   └── main.jsx                        # Bootstrap y jerarquía de proveedores
├── copy-404.js                         # Copia dist/index.html a dist/404.html (fallback SPA)
├── index.html                          # Metadatos PWA y preloader HTML 1:1
├── package.json
└── vite.config.js                      # Vite + Tailwind + chunks + finovaPwaPrecachePlugin
```

---

## Scripts y Despliegue

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev

# Ejecutar análisis estático (ESLint)
npm run lint

# Compilar para producción (incluye precaché del SW y generación de dist/404.html)
npm run build

# Previsualizar el build de producción localmente (ideal para probar la PWA)
npm run preview

# Desplegar dist en GitHub Pages
npm run deploy
```

> **Nota sobre biometría y PWA**: para probar el Service Worker en producción, la instalación PWA y la autenticación WebAuthn, ejecuta `npm run build` seguido de `npm run preview` (sobre `localhost`) o despliega bajo **HTTPS**.
