export const CURRENCY_OPTIONS = [
  { value: 'COP', label: 'COP (Peso Colombiano)', locale: 'es-CO' },
  { value: 'USD', label: 'USD (Dólar Americano)', locale: 'en-US' },
  { value: 'EUR', label: 'EUR (Euro)', locale: 'es-ES' },
  { value: 'MXN', label: 'MXN (Peso Mexicano)', locale: 'es-MX' },
];

export const LANGUAGE_OPTIONS = [
  { value: 'es', label: 'Español' },
  { value: 'en', label: 'English' },
  { value: 'pt', label: 'Português' },
];

export const EXPENSE_CATEGORIES = [
  { value: 'mercado', label: 'Mercado', icon: 'fa-cart-shopping', color: '#f97316', bg: 'rgba(249,115,22,0.14)' },
  { value: 'restaurantes', label: 'Restaurantes', icon: 'fa-utensils', color: '#ea580c', bg: 'rgba(234,88,12,0.14)' },
  { value: 'arriendo', label: 'Arriendo', icon: 'fa-house', color: '#6366f1', bg: 'rgba(99,102,241,0.14)' },
  { value: 'utilities', label: 'Servicios', icon: 'fa-bolt', color: '#eab308', bg: 'rgba(234,179,8,0.14)' },
  { value: 'suscripciones', label: 'Suscripciones', icon: 'fa-repeat', color: '#7c3aed', bg: 'rgba(124,58,237,0.14)' },
  { value: 'ropa', label: 'Ropa', icon: 'fa-shirt', color: '#ec4899', bg: 'rgba(236,72,153,0.14)' },
  { value: 'entertainment', label: 'Entretenimiento', icon: 'fa-gamepad', color: '#8b5cf6', bg: 'rgba(139,92,246,0.14)' },
  { value: 'healthcare', label: 'Salud', icon: 'fa-heart-pulse', color: '#ef4444', bg: 'rgba(239,68,68,0.14)' },
  { value: 'education', label: 'Educación', icon: 'fa-graduation-cap', color: '#06b6d4', bg: 'rgba(6,182,212,0.14)' },
  { value: 'cuidado_personal', label: 'Cuidado personal', icon: 'fa-spa', color: '#d946ef', bg: 'rgba(217,70,239,0.14)' },
  { value: 'transportation', label: 'Transporte', icon: 'fa-bus', color: '#0ea5e9', bg: 'rgba(14,165,233,0.14)' },
  { value: 'gasolina', label: 'Gasolina', icon: 'fa-gas-pump', color: '#0284c7', bg: 'rgba(2,132,199,0.14)' },
  { value: 'hijos', label: 'Hijos', icon: 'fa-child', color: '#f59e0b', bg: 'rgba(245,158,11,0.14)' },
  { value: 'mascotas', label: 'Mascotas', icon: 'fa-paw', color: '#a855f7', bg: 'rgba(168,85,247,0.14)' },
  { value: 'regalos', label: 'Regalos', icon: 'fa-gift', color: '#e11d48', bg: 'rgba(225,29,72,0.14)' },
  { value: 'other_expense', label: 'Otros gastos', icon: 'fa-wallet', color: '#64748b', bg: 'rgba(100,116,139,0.14)' },
];

export const INCOME_CATEGORIES = [
  { value: 'salary', label: 'Salario', icon: 'fa-sack-dollar', color: '#059669', bg: 'rgba(5,150,105,0.14)' },
  { value: 'freelance', label: 'Freelance', icon: 'fa-laptop-code', color: '#0d9488', bg: 'rgba(13,148,136,0.14)' },
  { value: 'bonos', label: 'Bonos', icon: 'fa-award', color: '#f59e0b', bg: 'rgba(245,158,11,0.14)' },
  { value: 'investment', label: 'Inversiones', icon: 'fa-chart-line', color: '#10b981', bg: 'rgba(16,185,129,0.14)' },
  { value: 'arriendo_recibido', label: 'Arriendo recibido', icon: 'fa-key', color: '#6366f1', bg: 'rgba(99,102,241,0.14)' },
  { value: 'other_income', label: 'Otros ingresos', icon: 'fa-coins', color: '#64748b', bg: 'rgba(100,116,139,0.14)' },
];

const LEGACY_CATEGORY_META = [
  { value: 'food', label: 'Comida y Bebida', icon: 'fa-utensils', color: '#f97316', bg: 'rgba(249,115,22,0.14)' },
  { value: 'shopping', label: 'Compras', icon: 'fa-bag-shopping', color: '#ec4899', bg: 'rgba(236,72,153,0.14)' },
  { value: 'travel', label: 'Viajes', icon: 'fa-plane', color: '#14b8a6', bg: 'rgba(20,184,166,0.14)' },
  { value: 'gift', label: 'Regalo', icon: 'fa-gift', color: '#f59e0b', bg: 'rgba(245,158,11,0.14)' },
  { value: 'other', label: 'Otro', icon: 'fa-wallet', color: '#64748b', bg: 'rgba(100,116,139,0.14)' },
];

export const ALL_CATEGORY_META = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES, ...LEGACY_CATEGORY_META].reduce(
  (acc, item) => {
    if (!acc[item.value]) acc[item.value] = item;
    return acc;
  },
  {}
);

export function getCategoryMeta(category) {
  return (
    ALL_CATEGORY_META[category] || {
      value: category || 'other',
      label: category ? category.charAt(0).toUpperCase() + category.slice(1) : 'Otro',
      icon: 'fa-wallet',
      color: '#64748b',
      bg: 'rgba(100,116,139,0.14)',
    }
  );
}

export function formatCategory(category) {
  return getCategoryMeta(category).label;
}

export function getCategorySynonyms(category) {
  const synonymsMap = {
    // Income
    salary: ['salario', 'sueldo', 'nomina', 'pago', 'ingreso', 'trabajo', 'empleo', 'mes', 'quincena'],
    freelance: ['freelance', 'proyectos', 'contrato', 'honorarios', 'trabajo', 'independiente', 'servicio'],
    bonos: ['bono', 'bonos', 'prima', 'comision', 'incentivo', 'extra', 'premio'],
    investment: ['inversion', 'inversiones', 'rendimientos', 'intereses', 'dividendos', 'bolsa', 'cripto', 'ganancia', 'cdt'],
    arriendo_recibido: ['arriendo', 'alquiler', 'renta', 'canon', 'inquilino', 'inmueble', 'propiedad'],
    other_income: ['otro', 'otros', 'otros ingresos', 'varios', 'diversos', 'entrada'],
    // Expense
    mercado: ['mercado', 'supermercado', 'viveres', 'despensa', 'comida', 'alimentos', 'frutas', 'verduras', 'd1', 'ara', 'exito'],
    restaurantes: ['restaurante', 'restaurantes', 'comida', 'almuerzo', 'cena', 'desayuno', 'domicilio', 'rappi', 'cafe', 'bebida'],
    arriendo: ['arriendo', 'alquiler', 'renta', 'vivienda', 'apartamento', 'casa', 'administracion', 'hipoteca'],
    utilities: ['servicios', 'basicos', 'luz', 'energia', 'agua', 'gas', 'internet', 'telefono', 'celular', 'factura', 'recibo', 'publicos'],
    suscripciones: ['suscripcion', 'suscripciones', 'netflix', 'spotify', 'youtube', 'disney', 'amazon', 'prime', 'hbo', 'icloud', 'chatgpt', 'app'],
    ropa: ['ropa', 'vestimenta', 'calzado', 'zapatos', 'camisa', 'pantalon', 'tienda', 'moda', 'accesorios'],
    entertainment: ['entretenimiento', 'cine', 'juegos', 'diversion', 'ocio', 'salida', 'fiesta', 'concierto', 'bar'],
    healthcare: ['salud', 'medico', 'farmacia', 'medicina', 'drogueria', 'hospital', 'doctor', 'eps', 'dientes', 'odontologia', 'consulta'],
    education: ['educacion', 'curso', 'colegio', 'universidad', 'libros', 'estudios', 'pension', 'matricula', 'clases'],
    cuidado_personal: ['cuidado personal', 'peluqueria', 'barberia', 'salon', 'cosmeticos', 'skincare', 'gym', 'gimnasio', 'spa', 'aseo', 'perfume'],
    transportation: ['transporte', 'uber', 'didi', 'indrive', 'taxi', 'bus', 'transmilenio', 'metro', 'pasaje', 'peaje', 'parqueadero', 'moto', 'carro'],
    gasolina: ['gasolina', 'combustible', 'tanqueo', 'acpm', 'corriente', 'extra', 'estacion', 'terpel', 'primax'],
    hijos: ['hijos', 'bebe', 'panales', 'juguete', 'juguetes', 'utiles', 'niños', 'ninos', 'colegio', 'lonchera'],
    mascotas: ['mascotas', 'perro', 'gato', 'veterinario', 'concentrado', 'comida mascota', 'arena', 'guarderia'],
    regalos: ['regalo', 'regalos', 'obsequio', 'detalle', 'cumpleanos', 'aniversario', 'navidad'],
    other_expense: ['otro', 'otros', 'otros gastos', 'varios', 'gastos varios', 'diversos', 'imprevisto'],
    // Legacy
    food: ['comida', 'bebida', 'alimentacion', 'supermercado', 'almuerzo', 'cena', 'desayuno', 'restaurante', 'mercado', 'viveres'],
    shopping: ['compras', 'ropa', 'tienda', 'mercado', 'articulos', 'calzado', 'tecnologia', 'zapatos'],
    travel: ['viajes', 'vuelo', 'hotel', 'hospedaje', 'vacaciones', 'turismo', 'tiquetes', 'pasaje'],
    gift: ['regalo', 'premio', 'donacion', 'bono', 'obsequio'],
    other: ['otro', 'varios', 'gastos varios', 'diversos'],
  };
  return synonymsMap[category] || [];
}

export const ACCOUNT_TYPES = [
  { value: 'digital', label: 'Billetera Digital (Nequi, Daviplata, MercadoPago)', shortLabel: 'Billetera Digital', icon: 'fa-mobile-screen-button' },
  { value: 'bank', label: 'Cuenta Bancaria (Bancolombia, Davivienda, etc.)', shortLabel: 'Cuenta Bancaria', icon: 'fa-building-columns' },
  { value: 'cash', label: 'Efectivo / Bolsillo', shortLabel: 'Efectivo', icon: 'fa-money-bill-wave' },
  { value: 'card', label: 'Tarjeta de Crédito / Débito', shortLabel: 'Tarjeta', icon: 'fa-credit-card' },
  { value: 'other', label: 'Otro Fondo / Inversión', shortLabel: 'Otro Fondo', icon: 'fa-wallet' },
];

export const ACCOUNT_COLORS = [
  { value: '#059669', label: 'Esmeralda (Principal / Ahorro)' },
  { value: '#0d9488', label: 'Verde Azulado (Efectivo / Cash)' },
  { value: '#3b82f6', label: 'Azul (Bancolombia / Tradicional)' },
  { value: '#ec4899', label: 'Magenta / Rosado (Nequi)' },
  { value: '#8b5cf6', label: 'Morado (Daviplata / Nu)' },
  { value: '#f59e0b', label: 'Naranja (Tarjeta / Inversión)' },
  { value: '#64748b', label: 'Gris (Otro)' },
];

export function getAccountTypeMeta(type) {
  return ACCOUNT_TYPES.find((t) => t.value === type) || ACCOUNT_TYPES[4];
}

export const SAVINGS_ICONS = [
  { value: 'piggy-bank', label: 'Alcancía / Ahorro General', icon: 'fa-piggy-bank', color: '#ec4899', bg: 'rgba(236,72,153,0.14)' },
  { value: 'motorcycle', label: 'Moto', icon: 'fa-motorcycle', color: '#f97316', bg: 'rgba(249,115,22,0.14)' },
  { value: 'car', label: 'Carro / Vehículo', icon: 'fa-car', color: '#0ea5e9', bg: 'rgba(14,165,233,0.14)' },
  { value: 'ring', label: 'Casamiento / Matrimonio', icon: 'fa-ring', color: '#a855f7', bg: 'rgba(168,85,247,0.14)' },
  { value: 'house', label: 'Casa / Propiedad', icon: 'fa-house', color: '#059669', bg: 'rgba(5,150,105,0.14)' },
  { value: 'plane', label: 'Viaje / Vacaciones', icon: 'fa-plane', color: '#0d9488', bg: 'rgba(13,148,136,0.14)' },
  { value: 'graduation-cap', label: 'Educación / Estudio', icon: 'fa-graduation-cap', color: '#3b82f6', bg: 'rgba(59,130,246,0.14)' },
  { value: 'laptop', label: 'Tecnología / Computador', icon: 'fa-laptop', color: '#6366f1', bg: 'rgba(99,102,241,0.14)' },
  { value: 'heart', label: 'Salud / Personal', icon: 'fa-heart', color: '#ef4444', bg: 'rgba(239,68,68,0.14)' },
];

export function getSavingsIconMeta(key) {
  return SAVINGS_ICONS.find((item) => item.value === key) || SAVINGS_ICONS[0];
}

export const AVATAR_PRESETS = [
  { key: 'user', label: 'Usuario', icon: 'fa-user' },
  { key: 'finova-logo', label: 'Logo Finova', isLogo: true },
  { key: 'user-astronaut', label: 'Astronauta', icon: 'fa-user-astronaut' },
  { key: 'user-ninja', label: 'Ninja', icon: 'fa-user-ninja' },
  { key: 'user-tie', label: 'Ejecutivo', icon: 'fa-user-tie' },
  { key: 'crown', label: 'Corona', icon: 'fa-crown' },
  { key: 'rocket', label: 'Cohete', icon: 'fa-rocket' },
  { key: 'gem', label: 'Gema', icon: 'fa-gem' },
  { key: 'shield-cat', label: 'Guardián', icon: 'fa-shield-cat' },
];

export function formatMoney(amount, currency = 'COP') {
  const num = Number(amount) || 0;
  try {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: currency || 'COP',
      maximumFractionDigits: currency === 'COP' ? 0 : 2,
      minimumFractionDigits: currency === 'COP' ? 0 : 2,
    }).format(num);
  } catch {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(num);
  }
}

export function normalizeText(text) {
  if (text === null || text === undefined) return '';
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function getLocalTodayStr() {
  const now = new Date();
  return formatYMD(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function getCurrentMonthStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function parseYMD(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return { year: parts[0], month: parts[1], day: parts[2] };
}

export function formatYMD(year, month, day) {
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

export function addOneMonthYMD(dateStr, preferredBillingDay) {
  const parsed = parseYMD(dateStr);
  if (!parsed) return getLocalTodayStr();
  let nextMonth = parsed.month + 1;
  let nextYear = parsed.year;
  if (nextMonth > 12) {
    nextMonth = 1;
    nextYear += 1;
  }
  const targetDay = preferredBillingDay || parsed.day;
  const clampedDay = Math.min(targetDay, daysInMonth(nextYear, nextMonth));
  return formatYMD(nextYear, nextMonth, clampedDay);
}

export function computeDefaultNextBillingDate(startDateStr, billingDay, isLegacy, unpaidMonths) {
  const todayStr = getLocalTodayStr();
  const day = Math.max(1, Math.min(31, parseInt(billingDay, 10) || 1));

  if (isLegacy && unpaidMonths > 0) {
    const nowParsed = parseYMD(todayStr);
    const clampedCurrent = Math.min(day, daysInMonth(nowParsed.year, nowParsed.month));
    const candidateThisMonth = formatYMD(nowParsed.year, nowParsed.month, clampedCurrent);
    if (candidateThisMonth > todayStr) {
      return candidateThisMonth;
    }
    return addOneMonthYMD(candidateThisMonth, day);
  }

  const baseStr = startDateStr || todayStr;
  return addOneMonthYMD(baseStr, day);
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return 'Sin fecha';
  const normalized = dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMonthLabel(monthStr) {
  if (!monthStr) return '';
  const d = new Date(`${monthStr}-02T00:00:00`);
  if (Number.isNaN(d.getTime())) return monthStr;
  const str = d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function sortNewestFirst(list) {
  if (!list || !Array.isArray(list)) return [];
  return [...list].sort((a, b) => {
    const dateA = a.date || (a.timestamp ? a.timestamp.split('T')[0] : '') || (a.createdAt ? a.createdAt.split('T')[0] : '');
    const dateB = b.date || (b.timestamp ? b.timestamp.split('T')[0] : '') || (b.createdAt ? b.createdAt.split('T')[0] : '');
    if (dateA !== dateB) {
      return dateB.localeCompare(dateA);
    }

    const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
    const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
    if (timeA !== timeB && !Number.isNaN(timeA) && !Number.isNaN(timeB) && timeA > 0 && timeB > 0) {
      return timeB - timeA;
    }

    if (a.id && b.id) {
      return String(b.id).localeCompare(String(a.id));
    }
    return 0;
  });
}

export function computeLoanMonthlyInterest(principal, mode, rate, fixedVal, perMillionVal) {
  const p = Math.max(0, parseFloat(principal) || 0);
  if (mode === 'per_million') {
    const perM = Math.max(0, parseFloat(perMillionVal) || 0);
    return Math.round(((p / 1000000) * perM) * 100) / 100;
  }
  if (mode === 'fixed') {
    return Math.max(0, parseFloat(fixedVal) || 0);
  }
  const r = Math.max(0, parseFloat(rate) || 0);
  return Math.round(((p * r) / 100) * 100) / 100;
}

export function computeLoanMetrics(loan) {
  const principal = Math.max(0, parseFloat(loan.principalAmount) || 0);
  const principalPaid = Math.max(0, parseFloat(loan.principalPaid) || 0);
  const principalRemaining = Math.max(0, Math.round((principal - principalPaid) * 100) / 100);

  const baseMonthlyInterest = Math.max(0, parseFloat(loan.monthlyInterestAmount) || 0);
  let monthlyInterest = baseMonthlyInterest;
  if (loan.recalcOnRemaining && principalRemaining > 0 && loan.interestMode !== 'fixed') {
    monthlyInterest = computeLoanMonthlyInterest(
      principalRemaining,
      loan.interestMode,
      loan.interestRate,
      baseMonthlyInterest,
      loan.perMillionRate
    );
  }

  const accruedInterest = Math.max(0, parseFloat(loan.accruedInterest) || 0);
  const interestPaid = Math.max(0, parseFloat(loan.interestPaid) || 0);
  const interestRemaining = Math.max(0, Math.round((accruedInterest - interestPaid) * 100) / 100);

  const totalRemaining = Math.round((principalRemaining + interestRemaining) * 100) / 100;
  const accruedMonths = parseInt(loan.accruedMonths, 10) || 0;
  const unpaidMonthsApprox =
    monthlyInterest > 0 ? Math.round((interestRemaining / monthlyInterest) * 10) / 10 : 0;
  const isCompleted = loan.status === 'completed' || (principalRemaining <= 0 && interestRemaining <= 0);

  return {
    principal,
    principalPaid,
    principalRemaining,
    monthlyInterest,
    accruedInterest,
    interestPaid,
    interestRemaining,
    totalRemaining,
    accruedMonths,
    unpaidMonthsApprox,
    isCompleted,
  };
}

export function getLoanPaymentParts(item) {
  const amt = parseFloat(item.amount) || 0;
  const hasSplit = item.interestPart !== undefined || item.principalPart !== undefined;
  if (hasSplit) {
    return {
      interestPart: parseFloat(item.interestPart) || 0,
      principalPart: parseFloat(item.principalPart) || 0,
    };
  }
  if (item.type === 'interest_payment') return { interestPart: amt, principalPart: 0 };
  if (item.type === 'principal_payment') return { interestPart: 0, principalPart: amt };
  return { interestPart: 0, principalPart: amt };
}

export function getLoanHistoryTypeMeta(type) {
  if (type === 'interest_payment') {
    return { typeText: 'Pago de Intereses', icon: 'fa-percent', tone: 'income', prefix: '+' };
  }
  if (type === 'principal_payment') {
    return { typeText: 'Abono a Capital', icon: 'fa-coins', tone: 'income', prefix: '+' };
  }
  if (type === 'full_payment') {
    return { typeText: 'Liquidación / Pago Mixto', icon: 'fa-check-double', tone: 'income', prefix: '+' };
  }
  if (type === 'interest_accrued') {
    return { typeText: 'Interés Mensual Acumulado', icon: 'fa-calendar-plus', tone: 'expense', prefix: '' };
  }
  if (type === 'loan_created' || type === 'legacy_import') {
    return {
      typeText: type === 'legacy_import' ? 'Préstamo Previo Digitalizado' : 'Préstamo Entregado',
      icon: 'fa-file-invoice-dollar',
      tone: 'neutral',
      prefix: '',
    };
  }
  return { typeText: 'Movimiento', icon: 'fa-receipt', tone: 'income', prefix: '+' };
}

