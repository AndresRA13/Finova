# Finova — Gestión Financiera Inteligente

**Finova** es una aplicación web progresiva (**PWA**) de gestión de finanzas personales construida con **React 19**, **Vite 8**, **Tailwind CSS v4**, **Chart.js** y sincronización en tiempo real mediante **Firebase Authentication & Realtime Database**.

Incluye diseño ejecutivo en paleta **negro, blanco, gris y esmeralda**, adaptación completa para dispositivos móviles y escritorio, fondos estilo tarjeta de débito, modales rediseñados, splash loader animado, soporte offline instalable y bloqueo de acceso excluyente por **Código PIN** o **Huella Digital (WebAuthn)**.

---

## Tabla de Contenidos

- [Módulos y Vistas](#-módulos-y-vistas)
- [Funcionalidades Destacadas](#-funcionalidades-destacadas)
- [Seguridad y Autenticación](#-seguridad-y-autenticación)
- [PWA y Soporte Offline](#-pwa-y-soporte-offline)
- [Stack Tecnológico](#-stack-tecnológico)
- [Estructura del Proyecto](#-estructura-del-proyecto)
- [Scripts y Despliegue](#-scripts-y-despliegue)

---

## Módulos y Vistas

| Ruta | Módulo | Descripción |
| :--- | :--- | :--- |
| `/login` | **Autenticación** | Inicio de sesión y registro con correo/contraseña, inicio con **Google**, recuperación de contraseña y botón de instalación PWA (Android/escritorio e instrucciones para Safari iOS). |
| `/dashboard` | **Panel de Control** | Resumen de saldos, ingresos, gastos y tasa de ahorro; reloj en vivo; carrusel móvil / cuadrícula de fondos estilo tarjeta de débito compacta; gráficos interactivos (**Chart.js**) de tendencia de saldo acumulado y distribución de gastos; movimientos recientes con vista detallada y acceso al historial completo. |
| `/expenses` | **Gastos** | Registro, edición y eliminación de gastos vinculados a fondos; búsqueda inteligente con sinónimos de categorías; filtros por categoría y mes; total listado en tiempo real. |
| `/income` | **Ingresos** | Gestión completa de entradas de dinero (salario, freelance, inversión, regalo, otros) con filtros, búsqueda inteligente y vinculación a fondos. |
| `/accounts` | **Fondos y Cuentas** | Administración de fondos representados como **tarjetas de débito/billetera** según tipo (`digital`, `bank`, `cash`, `card`, `other`), saldo calculado en vivo, transferencias entre cuentas con botón de intercambio y edición de movimientos. |
| `/budget` | **Presupuesto** | Límites mensuales por categoría con barra de progreso dinámica, alertas visuales de consumo, modal de detalle con resumen de disponible/ejecución y edición rápida. |
| `/savings` | **Metas de Ahorro** | Metas personalizadas con íconos temáticos, depósitos/abonos y retiros con selector segmentado, validación de saldo y modal de historial por meta. |
| `/debts` | **Deudas y Compromisos** | Control de deudas **por pagar** y **por cobrar**, alertas de vencimiento, registro de pagos/cobros vinculados directamente a fondos e historial de abonos. |
| `/loans` | **Préstamos Personales** | Gestión separada de capital prestado e intereses mensuales (`$/millón`, `% mensual` o `valor fijo`), acumulación mensual automática, recálculo opcional sobre saldo pendiente, abonos mixtos (**Intereses**, **Capital**, **Liquidar**) e historial editable/reversible. |
| `/reports` | **Estadísticas y Reportes** | Filtros por periodo (`semana`, `mes`, `trimestre`, `año`) y enfoque; métricas de ahorro neto y tasa de ahorro; gráficos comparativos de barras y torta; desglose por categoría y fondo; exportación a **Excel (`.xls`)** e impresión optimizada (`@media print`). |
| `/profile` | **Perfil de Usuario** | Subida y recorte automático de foto desde dispositivo/cámara (o URL/avatares), portada personalizable, indicador de perfil completado, datos personales (teléfono, ocupación, país, zona horaria, objetivo financiero y bio), verificación de correo y metadatos reales de Firebase Auth, cambio de contraseña en la app, estado PWA, bloqueo excluyente (**PIN o Huella**) con auto-bloqueo configurable, historial de accesos recientes, respaldo JSON y eliminación definitiva de cuenta. |
| `/settings` | **Configuración** | Selector de moneda (`COP`, `USD`, `EUR`, `MXN`), idioma (`es`, `en`, `pt`), modo oscuro, modo privacidad, preferencias de notificaciones, panel de estado/actualización PWA, exportación de respaldo **JSON** y **Excel**, y reinicio seguro de todos los datos de la cuenta. |

---

## Funcionalidades Destacadas

### Fondos Estilo Tarjeta de Débito (`AccountDebitCard`)
- Tarjetas diferenciadas visualmente para **billeteras digitales**, **cuentas bancarias**, **efectivo**, **tarjetas** y **otros fondos**.
- Detalles gráficos con degradados personalizables, chip EMV, indicador NFC, numeración enmascarada (`•••• XXXX`) y etiqueta de tipo/red.
- Tres modos integrados: tarjeta completa en **Fondos**, tarjeta compacta en **Panel de Control** y vista previa en vivo (`isPreview`) al crear o editar en `AccountModal`.

### Sistema de Modales y Experiencia Móvil
- Contenedor accesible (`AccessibleModal` + `ModalHeader`) con fondo difuminado, barra de agarre tipo *bottom-sheet* en móvil, íconos degradados y subtítulos contextuales.
- Cajas destacadas para montos con vista previa de moneda formateada en tiempo real, selectores visuales de categorías/íconos/tipos en cuadrícula y controles segmentados en operaciones de ahorros, deudas y préstamos.
- Diálogos de alerta y confirmación personalizados (`ConfirmContext`) y notificaciones tipo *toast* (`ToastContext`).
- Navegación móvil con barra inferior fija, botón flotante central de acción rápida (`MobileQuickActionModal`), menú modal (`MobileMenuModal`) y barra lateral deslizable.

### Diseño Adaptable, Tema Oscuro y Modo Privacidad
- Variables CSS unificadas para **tema claro y oscuro** sincronizadas con `localStorage` y Firebase (`users/{uid}/settings`).
- **Modo Privacidad** activable desde la barra superior, el menú de perfil o Configuración: desenfoca todos los valores monetarios (`.fn-money`) y los revela temporalmente al pasar el cursor.
- **Centro de Alertas** en la barra superior con insignia numérica para deudas, préstamos y presupuestos.
- Soporte para `prefers-reduced-motion`, prevención de zoom automático en campos de iOS y enlace accesible de salto al contenido principal (`.skip-link`).

### Splash Loader Ejecutivo
- Preloader HTML instantáneo en `index.html` idéntico 1:1 a `FinovaLoader.jsx` para evitar saltos visuales mientras inicia React.
- Incluye matriz sutil de puntos, aura esmeralda, doble anillo orbital SVG giratorio, pulso expansivo, emblema flotante en vidrio oscuro, barra de progreso luminosa y píldora de estado con ecualizador animado.

### Exportación y Respaldo
- **Respaldo completo JSON** de la cuenta desde Configuración.
- **Libro Excel (`.xls` XML multi-hoja)** para fondos y transacciones en Configuración y reportes filtrados en Reportes.
- Soporte de **impresión limpia** en Reportes ocultando navegación y barras laterales.
- Utilidad `downloadCSV` con codificación UTF-8 BOM disponible en `src/utils/exportData.js`.

---

## Seguridad y Autenticación

- **Firebase Authentication**: acceso por correo/contraseña y proveedor Google, con protección de rutas mediante `ProtectedRoute`, verificación de correo (`sendEmailVerification` + recarga de estado), metadatos reales (`creationTime`, `lastSignInTime` y proveedor), cambio de contraseña dentro de la app con reautenticación previa y sincronización aislada por `uid` en Realtime Database.
- **Bloqueo de Acceso Excluyente (Código PIN o Huella Digital)**:
  - Desde **Perfil → Bloqueo de Acceso**, el usuario elige **un único método**:
    1. **Código PIN (4 dígitos)**: teclado numérico con soporte de teclado físico y validación animada.
    2. **Huella Digital (WebAuthn)**: registro y verificación biométrica mediante el autenticador de plataforma del dispositivo (requiere **HTTPS** o `localhost` y sensor compatible, p. ej. huella Android, Touch ID o Windows Hello).
  - Los métodos son **mutuamente excluyentes**: activar huella desactiva y elimina el PIN (solo tras completar el registro biométrico), y guardar un PIN desactiva y borra la credencial biométrica anterior.
  - La credencial WebAuthn (`finova_biometric_cred_id`) se almacena únicamente en el dispositivo local; el método elegido se sincroniza en `users/{uid}/settings/pinConfig`.
  - Si el usuario abre la PWA desde otro navegador/dispositivo donde la huella no está vinculada, se muestra un aviso para vincularla localmente o cambiar a PIN.
  - **Auto-bloqueo configurable**: selector de tiempo (`Inmediato`, `1 min`, `5 min`, `15 min`) sincronizado en `localStorage` y `users/{uid}/settings/lockTimeoutSec`, aplicado al volver desde segundo plano (`visibilitychange`).
  - **Actividad reciente**: registro de los últimos 10 inicios de sesión en `users/{uid}/loginHistory` con tipo de dispositivo, navegador/SO, método y fecha.
  - **Zona de peligro**: exportación de respaldo JSON previo, cierre de sesión y **eliminación definitiva de cuenta** (confirmación `ELIMINAR` + reautenticación por contraseña o Google y borrado de todos los nodos RTDB del usuario).
  - Botón de bloqueo rápido en la barra superior y el menú de perfil, y recuperación segura cerrando sesión con Firebase.

### Reglas Recomendadas de Firebase Realtime Database

Nodos protegidos por `auth != null && auth.uid === $uid`: `users`, `accounts`, `transactions`, `budgets`, `savings`, `savings_history`, `debts`, `debts_history`, `loans`, `loans_history` y `reminders`.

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
          "pinConfig": {
            "method": {
              ".validate": "newData.isString() && newData.val().matches(/^(none|pin|biometric)$/)"
            },
            "pin": {
              ".validate": "newData.isString() && newData.val().matches(/^[0-9]{4}$/)"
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

---

## PWA y Soporte Offline

- **Manifiesto Web (`public/manifest.json`)**: `id: "/"`, `lang: "es"`, `display: "standalone"`, `display_override`, `background_color: "#050709"`, `theme_color: "#059669"`, íconos separados por propósito (`any` y `maskable` de `72px` a `512px` más `Finova.png` de `1254×1254`) y `apple-touch-icon` (`180×180`).
- **Accesos directos (Shortcuts)**: acciones directas desde el ícono instalado hacia **Nuevo Ingreso** (`/dashboard?action=income`), **Nuevo Gasto** (`/dashboard?action=expense`), **Transferir Fondos** (`/dashboard?action=transfer`) y **Mis Fondos** (`/accounts`).
- **Precaché automático en build**: el plugin `finovaPwaPrecachePlugin` en `vite.config.js` genera un nombre de caché versionado e inyecta automáticamente en `dist/service-worker.js` todos los archivos compilados de `dist/assets/`, íconos, manifiesto y favicon.
- **Estrategias del Service Worker (`public/service-worker.js`)**:
  - *Cache-First* para bundles JS/CSS con hash de Vite.
  - *Network-First* con respaldo a `/index.html` cacheado para navegaciones SPA sin conexión.
  - *Stale-While-Revalidate* para recursos estáticos del mismo origen, fuentes de Google y FontAwesome.
  - *Bypass* para peticiones de Firebase y rutas de desarrollo HMR de Vite.
- **Gestión de estado PWA (`PWAContext.jsx`)**:
  - Captura de `beforeinstallprompt` y detección de modo `standalone`, iOS/Safari y conectividad (`isOnline`).
  - Detección de nuevas versiones en segundo plano con actualización controlada mediante `SKIP_WAITING`.
  - Avisos en `AppLayout.jsx` cuando no hay conexión o cuando existe una nueva versión lista para aplicar.
  - Controles e insignias de estado (`Instalada` / `Modo Navegador`, `Motor Offline Activo`, `En línea` / `Sin conexión`) en **Perfil** y **Configuración**.

---

## Stack Tecnológico

- **Frontend**: React `19.3.1`, React Router DOM `7.18.7`, Framer Motion `15.0.2`, Lucide React `1.91.0`
- **Estilos e Iconos**: Tailwind CSS `4.3.5` (`@tailwindcss/vite`), FontAwesome `6.5.1`, Google Fonts (`Plus Jakarta Sans`, `Inter`)
- **Gráficos**: Chart.js `4.6.3`
- **Backend / Datos**: Firebase `13.5.0` (Authentication & Realtime Database)
- **Tooling**: Vite `8.4.2`, ESLint `10.17.0` (`eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`), `gh-pages` `6.3.0`

---

## Estructura del Proyecto

```text
├── public/
│   ├── assets/
│   │   ├── icons/          # Íconos PWA (72x72 a 512x512)
│   │   └── images/         # Finova.png y apple-touch-icon.png
│   ├── favicon.ico / .png
│   ├── manifest.json       # Manifiesto PWA y shortcuts
│   └── service-worker.js   # Plantilla SW con precaché inyectado en build
├── src/
│   ├── components/
│   │   ├── accounts/       # AccountsView, AccountDebitCard
│   │   ├── auth/           # ProtectedRoute
│   │   ├── budget/         # BudgetView
│   │   ├── common/         # AccessibleModal, ModalHeader, FinovaLoader, PinLockScreen, PinSetupModal, UserAvatar, etc.
│   │   ├── dashboard/      # DashboardView
│   │   ├── debts/          # DebtsView
│   │   ├── layout/         # AppLayout, Sidebar, Topbar, ProfileDropdown, MobileQuickActionModal, MobileMenuModal
│   │   ├── loans/          # LoansView
│   │   ├── modals/         # Modales CRUD, transferencias, historial y GlobalModalsHost
│   │   ├── profile/        # ProfileView
│   │   ├── reports/        # ReportsView
│   │   ├── savings/        # SavingsView
│   │   ├── settings/       # SettingsView
│   │   └── transactions/   # TransactionListView
│   ├── context/            # AuthContext, FinovaContext, ThemeContext, PWAContext, ConfirmContext, ToastContext
│   ├── firebase/           # config.js (inicialización de Firebase Auth y RTDB)
│   ├── pages/              # LoginPage
│   ├── utils/              # finance.js, exportData.js, biometric.js, profile.js
│   ├── App.jsx             # Definición de rutas
│   ├── index.css           # Sistema de diseño, variables de tema, animaciones y estilos @media print
│   └── main.jsx            # Bootstrap de React y proveedores
├── copy-404.js             # Copia dist/index.html a dist/404.html para fallback SPA
├── index.html              # Metadatos PWA y preloader HTML 1:1
├── package.json
└── vite.config.js          # Vite + Tailwind + chunking + finovaPwaPrecachePlugin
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

# Compilar para producción (incluye precaché SW y generación de dist/404.html)
npm run build

# Previsualizar el build de producción localmente (ideal para probar la PWA)
npm run preview

# Desplegar la carpeta dist en GitHub Pages
npm run deploy
```

> **Nota sobre biometría y PWA**: para probar la instalación PWA, el Service Worker en producción y el desbloqueo por huella digital WebAuthn, ejecuta `npm run build` seguido de `npm run preview` (sobre `localhost`) o despliega la app bajo **HTTPS**.
