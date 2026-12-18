export const BANNER_THEMES = [
  {
    key: 'emerald',
    label: 'Esmeralda',
    gradient: 'linear-gradient(135deg, #022c22 0%, #059669 55%, #10b981 100%)',
    swatch: '#059669',
  },
  {
    key: 'obsidian',
    label: 'Obsidiana',
    gradient: 'linear-gradient(135deg, #050507 0%, #064e3b 65%, #10b981 100%)',
    swatch: '#064e3b',
  },
  {
    key: 'teal',
    label: 'Océano Teal',
    gradient: 'linear-gradient(135deg, #042f2e 0%, #0f766e 58%, #2dd4bf 100%)',
    swatch: '#0d9488',
  },
  {
    key: 'sapphire',
    label: 'Zafiro',
    gradient: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 60%, #38bdf8 100%)',
    swatch: '#2563eb',
  },
  {
    key: 'graphite',
    label: 'Grafito',
    gradient: 'linear-gradient(135deg, #09090b 0%, #27272a 58%, #52525b 100%)',
    swatch: '#3f3f46',
  },
  {
    key: 'amethyst',
    label: 'Amatista',
    gradient: 'linear-gradient(135deg, #1e1b4b 0%, #6d28d9 60%, #a78bfa 100%)',
    swatch: '#7c3aed',
  },
];

export function getBannerTheme(key) {
  return BANNER_THEMES.find((t) => t.key === key) || BANNER_THEMES[0];
}

export const FINANCIAL_GOALS = [
  'Fondo de emergencia',
  'Salir de deudas',
  'Ahorrar para una meta',
  'Invertir y hacer crecer capital',
  'Control diario de gastos',
  'Independencia financiera',
];

export const LOCK_TIMEOUT_OPTIONS = [
  { value: 0, label: 'Inmediato', description: 'Cada vez que salgas de la app' },
  { value: 60, label: '1 minuto', description: 'Tras 1 min en segundo plano' },
  { value: 300, label: '5 minutos', description: 'Tras 5 min en segundo plano' },
  { value: 900, label: '15 minutos', description: 'Tras 15 min en segundo plano' },
];

export const COUNTRY_OPTIONS = [
  'Colombia',
  'México',
  'España',
  'Argentina',
  'Chile',
  'Perú',
  'Ecuador',
  'Estados Unidos',
  'Panamá',
  'Costa Rica',
  'Uruguay',
  'Otro',
];

export const TIMEZONE_OPTIONS = [
  { value: 'America/Bogota', label: 'Bogotá / Lima / Quito (GMT-5)' },
  { value: 'America/Mexico_City', label: 'Ciudad de México (GMT-6)' },
  { value: 'America/New_York', label: 'Nueva York / Miami (GMT-5/-4)' },
  { value: 'America/Panama', label: 'Panamá (GMT-5)' },
  { value: 'America/Santiago', label: 'Santiago (GMT-4/-3)' },
  { value: 'America/Argentina/Buenos_Aires', label: 'Buenos Aires (GMT-3)' },
  { value: 'America/Montevideo', label: 'Montevideo (GMT-3)' },
  { value: 'Europe/Madrid', label: 'Madrid (GMT+1/+2)' },
  { value: 'UTC', label: 'UTC' },
];

export function detectBrowserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Bogota';
  } catch {
    return 'America/Bogota';
  }
}

export function detectDeviceInfo() {
  if (typeof navigator === 'undefined') {
    return { deviceType: 'desktop', label: 'Navegador Web', browser: 'Desconocido', os: 'Web' };
  }
  const ua = navigator.userAgent || '';
  const isTablet = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua));
  const isMobile = !isTablet && /Mobi|Android|iPhone|iPod/i.test(ua);
  const deviceType = isTablet ? 'tablet' : isMobile ? 'mobile' : 'desktop';

  let os = 'Dispositivo';
  if (/Windows/i.test(ua)) os = 'Windows';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'Navegador';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = 'Opera';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';

  return {
    deviceType,
    os,
    browser,
    label: `${browser} en ${os}`,
  };
}

export function formatAuthDate(value) {
  if (!value) return 'No disponible';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No disponible';
  return date.toLocaleString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function computeProfileCompletion({
  name,
  hasPhoto,
  phone,
  country,
  occupation,
  financialGoal,
  bio,
}) {
  const checks = [
    { key: 'name', label: 'Nombre completo', done: Boolean((name || '').trim()) },
    { key: 'photo', label: 'Foto o avatar', done: Boolean(hasPhoto) },
    { key: 'phone', label: 'Teléfono', done: Boolean((phone || '').trim()) },
    { key: 'country', label: 'País', done: Boolean((country || '').trim()) },
    { key: 'occupation', label: 'Ocupación', done: Boolean((occupation || '').trim()) },
    { key: 'financialGoal', label: 'Objetivo financiero', done: Boolean((financialGoal || '').trim()) },
    { key: 'bio', label: 'Descripción breve', done: Boolean((bio || '').trim()) },
  ];
  const doneCount = checks.filter((c) => c.done).length;
  const pct = Math.round((doneCount / checks.length) * 100);
  return {
    pct,
    completed: doneCount,
    total: checks.length,
    missing: checks.filter((c) => !c.done).map((c) => c.label),
  };
}

export function compressImageToDataURL(file, maxSize = 256, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Selecciona un archivo de imagen válido (JPG, PNG o WebP).'));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('La imagen supera el máximo permitido de 8 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo no es una imagen compatible.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Tu navegador no permite procesar la imagen.'));
          return;
        }

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.clearRect(0, 0, maxSize, maxSize);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, maxSize, maxSize);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

