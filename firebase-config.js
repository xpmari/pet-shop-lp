(() => {
/**
 * PET VILLA — Camada Unificada de Banco de Dados & Autenticação
 * Firebase v11 (CDN ES Modules) + Fallback Automático em localStorage ("Modo Demonstração")
 *
 * COMO ATIVAR O FIREBASE REAL:
 * 1. Crie um projeto em https://console.firebase.google.com
 * 2. Ative o Cloud Firestore e publique o arquivo `firestore.rules`
 * 3. Ative Authentication -> Sign-in method -> E-mail/senha e crie seu usuário admin
 * 4. Substitua os placeholders em `FIREBASE_CONFIG` abaixo pelas chaves do seu Web App.
 *    Enquanto os placeholders estiverem mantidos, o site roda automaticamente em
 *    "Modo Demonstração" usando localStorage (sincronizado em tempo real entre abas!).
 */

const FIREBASE_CDN_VERSION = '11.6.0';
const FIREBASE_CDN_BASE = `https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}`;

const FIREBASE_CONFIG = {
  apiKey: 'COLE_SUA_API_KEY_AQUI',
  authDomain: 'seu-projeto-petvilla.firebaseapp.com',
  projectId: 'seu-projeto-petvilla',
  storageBucket: 'seu-projeto-petvilla.firebasestorage.app',
  messagingSenderId: '000000000000',
  appId: '1:000000000000:web:0000000000000000',
};

/**
 * Chave da API gratuita do Web3Forms (https://web3forms.com) para avisar o dono por e-mail
 * a cada novo agendamento. Configurada apenas aqui no código (não aparece no admin.html).
 * Se estiver vazia (""), o envio de e-mail é ignorado silenciosamente sem erro.
 */
const WEB3FORMS_ACCESS_KEY = "";

/**
 * Credenciais de teste usadas exclusivamente quando `isDemoMode === true`
 */
const DEMO_ADMIN_CREDENTIALS = {
  email: 'admin@petvilla.com',
  password: 'petvilla123',
  displayName: 'Recepção Pet Villa (Demo)',
};

function deepFreeze(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  Object.values(obj).forEach((val) => {
    if (val && typeof val === 'object') deepFreeze(val);
  });
  return Object.freeze(obj);
}

const OFFICIAL_PORTES = deepFreeze({
  P: 'Pequeno',
  M: 'Médio',
  G: 'Grande',
});

const OFFICIAL_SERVICES_CATALOG = deepFreeze({
  banho: {
    id: 'banho',
    titulo: 'Banho Completo',
    prices: { P: 65, M: 85, G: 115 },
    minutes: { P: 45, M: 60, G: 75 },
  },
  'tosa-higienica': {
    id: 'tosa-higienica',
    titulo: 'Tosa Higiênica',
    prices: { P: 30, M: 40, G: 50 },
    minutes: { P: 20, M: 25, G: 30 },
  },
  'tosa-tesoura': {
    id: 'tosa-tesoura',
    titulo: 'Tosa na Tesoura',
    prices: { P: 85, M: 110, G: 145 },
    minutes: { P: 50, M: 65, G: 80 },
  },
  hidratacao: {
    id: 'hidratacao',
    titulo: 'Hidratação de Pelagem',
    prices: { P: 35, M: 45, G: 60 },
    minutes: { P: 15, M: 20, G: 25 },
  },
  desembolo: {
    id: 'desembolo',
    titulo: 'Desembolo Cuidadoso',
    prices: { P: 35, M: 50, G: 70 },
    minutes: { P: 25, M: 35, G: 45 },
  },
  'taxi-pet': {
    id: 'taxi-pet',
    titulo: 'Táxi Pet (Busca e Entrega)',
    prices: { P: 25, M: 30, G: 35 },
    minutes: { P: 0, M: 0, G: 0 },
  },
});

const DEMO_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 horas
const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 60 * 1000; // 60 segundos
const BOOKING_COOLDOWN_MS = 3500; // intervalo mínimo anti-flood entre envios consecutivos
const BOOKING_WINDOW_LIMIT = 8; // máx. 8 pré-reservas em 15 minutos por navegador
const BOOKING_WINDOW_MS = 15 * 60 * 1000;

const DEFAULT_CONFIG_AGENDA = {
  vagasPorHorario: 2,
  vagasTaxiPorHorario: 1,
  antecedenciaTaxiMinutos: 40,
  // 0 = Dom, 1 = Seg, 2 = Ter, 3 = Qua, 4 = Qui, 5 = Sex, 6 = Sáb
  diasFuncionamento: [2, 3, 4, 5, 6],
  horariosPadrao: ['08:30', '09:30', '10:30', '11:30', '14:00', '15:00', '16:00', '17:00'],
  datasBloqueadas: [],
  motivosDatasBloqueadas: {},
  horariosBloqueados: {},
  whatsappLoja: '5561999999999',
  // Configuração do Sinal via Pix (BR Code EMV + CRC16)
  sinalAtivo: true,
  sinalPercentual: 30,
  chavePix: 'pix@petvilla.com.br',
  nomeRecebedorPix: 'PET VILLA ESTUDIO PET',
  cidadeRecebedorPix: 'BRASILIA',
};

const STORAGE_KEYS = {
  CONFIG: 'petvilla_config_agenda_v2',
  HORARIOS_OCUPADOS: 'petvilla_horarios_ocupados_v2',
  APPOINTMENTS: 'petvilla_agendamentos_v2',
  AUTH_SESSION: 'petvilla_demo_admin_session_v1',
  SEEDED: 'petvilla_demo_seeded_v2',
  LOGIN_GUARD: 'petvilla_login_guard_v1',
  BOOKING_GUARD: 'petvilla_booking_guard_v1',
};

const SYNC_CHANNEL_NAME = 'petvilla_crm_realtime_v1';
const syncChannel =
  typeof BroadcastChannel === 'function' ? new BroadcastChannel(SYNC_CHANNEL_NAME) : null;
const localSubscribers = new Set();

function notifyLocalSubscribers(topic = 'all') {
  localSubscribers.forEach((fn) => {
    try {
      fn(topic);
    } catch (_) {}
  });
  if (syncChannel) {
    try {
      syncChannel.postMessage({ topic, ts: Date.now() });
    } catch (_) {}
  }
}

if (syncChannel) {
  syncChannel.onmessage = (ev) => {
    const topic = ev?.data?.topic || 'all';
    localSubscribers.forEach((fn) => {
      try {
        fn(topic);
      } catch (_) {}
    });
  };
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (ev) => {
    if (
      !ev.key ||
      ev.key === STORAGE_KEYS.CONFIG ||
      ev.key === STORAGE_KEYS.HORARIOS_OCUPADOS ||
      ev.key === STORAGE_KEYS.APPOINTMENTS ||
      ev.key === STORAGE_KEYS.AUTH_SESSION
    ) {
      localSubscribers.forEach((fn) => {
        try {
          fn('all');
        } catch (_) {}
      });
    }
  });
}

/* ==========================================================================
   Utilitários de Data, Protocolo e Telefone
   ========================================================================== */

function toLocalIsoDate(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseLocalIsoDate(isoDate) {
  const [y, m, d] = String(isoDate || '')
    .split('-')
    .map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

function addDaysIso(baseIso, offsetDays) {
  const dt = parseLocalIsoDate(baseIso);
  dt.setDate(dt.getDate() + offsetDays);
  return toLocalIsoDate(dt);
}

function formatDateBR(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return String(isoDate || '');
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

function buildSlotKey(data, horario) {
  return `${String(data).trim()}_${String(horario).trim().replace(':', '-')}`;
}

function minutesToHHMM(totalMins) {
  const clamped = ((totalMins % 1440) + 1440) % 1440;
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Calcula o horário em que o Táxi Pet deve chegar na casa do tutor ANTES do banho
 * Ex.: Banho às 10:30 com antecedência de 40 min -> Busca às 09:50 (janela 09:40–09:55)
 */
function computeTaxiPickupTime(slotTime, leadMinutes = DEFAULT_CONFIG_AGENDA.antecedenciaTaxiMinutos) {
  const [hh, mm] = String(slotTime || '08:30').split(':').map(Number);
  const slotMins = (hh || 0) * 60 + (mm || 0);
  const lead = Math.max(15, Math.min(120, Number(leadMinutes) || 40));
  return minutesToHHMM(slotMins - lead);
}

function computeTaxiPickupWindow(slotTime, leadMinutes = DEFAULT_CONFIG_AGENDA.antecedenciaTaxiMinutos) {
  const [hh, mm] = String(slotTime || '08:30').split(':').map(Number);
  const slotMins = (hh || 0) * 60 + (mm || 0);
  const lead = Math.max(15, Math.min(120, Number(leadMinutes) || 40));
  const target = slotMins - lead;
  return `${minutesToHHMM(target - 10)} às ${minutesToHHMM(target + 5)}`;
}

/* ==========================================================================
   Cálculo do Sinal Pix (30% / 70%) & Gerador Puro BR Code EMV + CRC16-CCITT
   ========================================================================== */

function formatMoneyBR(value) {
  const num = Math.round((Number(value) || 0) * 100) / 100;
  return `R$ ${num.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function calculatePixSplit(totalValue, percent = DEFAULT_CONFIG_AGENDA.sinalPercentual) {
  const total = Math.max(0, Math.round((Number(totalValue) || 0) * 100) / 100);
  const pct = Math.max(1, Math.min(100, Math.round(Number(percent) || 30)));
  const sinal = Math.round(total * (pct / 100) * 100) / 100;
  const restante = Math.max(0, Math.round((total - sinal) * 100) / 100);
  return {
    percentual: pct,
    restantePercentual: Math.max(0, 100 - pct),
    valorTotal: total,
    valorSinal: sinal,
    valorRestante: restante,
  };
}

function stripAccentsAscii(str, maxLen) {
  const clean = String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
  return maxLen ? clean.slice(0, maxLen) : clean;
}

function normalizePixKey(rawKey) {
  const raw = String(rawKey || '').trim();
  if (!raw) return '';
  if (raw.includes('@')) return raw.toLowerCase();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw)) {
    return raw.toLowerCase();
  }
  if (raw.startsWith('+')) {
    return '+' + raw.replace(/\D/g, '');
  }
  if (/\(\d{2}\)/.test(raw)) {
    const d = raw.replace(/\D/g, '');
    return d.startsWith('55') ? `+${d}` : `+55${d}`;
  }
  const onlyDigits = raw.replace(/\D/g, '');
  if (/^[\d.\-/]+$/.test(raw) && (onlyDigits.length === 11 || onlyDigits.length === 14)) {
    return onlyDigits;
  }
  return raw.replace(/\s+/g, '');
}

function emvField(id, value) {
  const str = String(value ?? '');
  const len = String(str.length).padStart(2, '0');
  return `${id}${len}${str}`;
}

function computeCrc16Ccitt(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function generatePixBrCode({
  chavePix,
  nomeRecebedor,
  cidadeRecebedor,
  valor,
  txid = '***',
  descricao = '',
}) {
  const key = normalizePixKey(chavePix) || DEFAULT_CONFIG_AGENDA.chavePix;
  const merchantName =
    stripAccentsAscii(nomeRecebedor || DEFAULT_CONFIG_AGENDA.nomeRecebedorPix, 25) || 'PET VILLA';
  const merchantCity =
    stripAccentsAscii(cidadeRecebedor || DEFAULT_CONFIG_AGENDA.cidadeRecebedorPix, 15) || 'BRASILIA';
  const cleanTxid = String(txid || '***').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
  const cleanDesc = stripAccentsAscii(descricao, 25);

  let merchantAccountVal = emvField('00', 'br.gov.bcb.pix') + emvField('01', key);
  if (cleanDesc) {
    merchantAccountVal += emvField('02', cleanDesc);
  }

  const numAmount = Math.round((Number(valor) || 0) * 100) / 100;
  const amountField = numAmount > 0 ? emvField('54', numAmount.toFixed(2)) : '';
  const additionalData = emvField('62', emvField('05', cleanTxid));

  const basePayload =
    emvField('00', '01') +
    emvField('26', merchantAccountVal) +
    emvField('52', '0000') +
    emvField('53', '986') +
    amountField +
    emvField('58', 'BR') +
    emvField('59', merchantName) +
    emvField('60', merchantCity) +
    additionalData +
    '6304';

  return basePayload + computeCrc16Ccitt(basePayload);
}

function normalizePhoneDigits(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('55') && digits.length >= 12) return digits;
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

function formatPhoneDisplay(rawPhone) {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.startsWith('55') && digits.length >= 12) {
    digits = digits.slice(2);
  }
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return rawPhone || '';
}

function cryptoRandomIndex(maxExclusive) {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.getRandomValues === 'function' &&
    maxExclusive > 0
  ) {
    const arr = new Uint32Array(1);
    const maxUint = 0xffffffff;
    const limit = maxUint - (maxUint % maxExclusive);
    let val = 0;
    do {
      crypto.getRandomValues(arr);
      val = arr[0];
    } while (val >= limit);
    return val % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

function generateProtocol() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += chars[cryptoRandomIndex(chars.length)];
  }
  return `PV-${code}`;
}

function generateSecureLocalId(prefix = 'ag') {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let suffix = '';
  for (let i = 0; i < 8; i += 1) {
    suffix += chars[cryptoRandomIndex(chars.length)];
  }
  return `${prefix}-${Date.now()}-${suffix}`;
}

function getNextOpenDate(config = DEFAULT_CONFIG_AGENDA, fromDate = new Date()) {
  const openDays = Array.isArray(config.diasFuncionamento) && config.diasFuncionamento.length > 0
    ? config.diasFuncionamento
    : DEFAULT_CONFIG_AGENDA.diasFuncionamento;
  const blocked = new Set(config.datasBloqueadas || []);

  for (let i = 0; i < 30; i += 1) {
    const candidate = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate() + i, 12, 0, 0);
    const iso = toLocalIsoDate(candidate);
    if (openDays.includes(candidate.getDay()) && !blocked.has(iso)) {
      // Se for hoje, verifica se ainda resta algum horário futuro
      if (i === 0) {
        const nowMins = fromDate.getHours() * 60 + fromDate.getMinutes();
        const hasFutureSlot = (config.horariosPadrao || DEFAULT_CONFIG_AGENDA.horariosPadrao).some((t) => {
          const [hh, mm] = t.split(':').map(Number);
          return hh * 60 + mm > nowMins + 20;
        });
        if (!hasFutureSlot) continue;
      }
      return iso;
    }
  }
  return toLocalIsoDate(fromDate);
}

/* ==========================================================================
   Detecção Automática: Firebase Real vs Modo Demonstração (localStorage)
   ========================================================================== */

function hasRealFirebaseKeys(cfg = FIREBASE_CONFIG) {
  if (!cfg || typeof cfg !== 'object') return false;
  const apiKey = String(cfg.apiKey || '').trim();
  const projectId = String(cfg.projectId || '').trim();
  if (!apiKey || !projectId) return false;
  if (
    apiKey.includes('COLE_SUA') ||
    apiKey.includes('YOUR_API_KEY') ||
    apiKey.includes('PLACEHOLDER') ||
    projectId.includes('seu-projeto') ||
    projectId.includes('your-project')
  ) {
    return false;
  }
  return true;
}

let backendPromise = null;
let firebaseCtx = null;

/**
 * Inicializa Firebase v11 via CDN ES Modules ou ativa Modo Demonstração automaticamente
 */
async function initBackend() {
  if (backendPromise) return backendPromise;

  backendPromise = (async () => {
    if (!hasRealFirebaseKeys(FIREBASE_CONFIG)) {
      ensureDemoSeedData();
      return { mode: 'demo', isDemoMode: true };
    }

    try {
      const [appMod, firestoreMod, authMod] = await Promise.all([
        import(`${FIREBASE_CDN_BASE}/firebase-app.js`),
        import(`${FIREBASE_CDN_BASE}/firebase-firestore.js`),
        import(`${FIREBASE_CDN_BASE}/firebase-auth.js`),
      ]);

      const app = appMod.getApps().length
        ? appMod.getApp()
        : appMod.initializeApp(FIREBASE_CONFIG);
      const db = firestoreMod.getFirestore(app);
      const auth = authMod.getAuth(app);

      firebaseCtx = { app, db, auth, appMod, firestoreMod, authMod };
      return { mode: 'firebase', isDemoMode: false, app, db, auth };
    } catch (_) {
      // Segurança: quando chaves reais estão configuradas, NUNCA faz downgrade silencioso para o modo demo
      backendPromise = null;
      throw new Error(
        'Serviço de agendamento temporariamente indisponível. Verifique sua conexão e tente novamente.'
      );
    }
  })();

  return backendPromise;
}

/* ==========================================================================
   Seed Inicial Inteligente para o Modo Demonstração (localStorage)
   ========================================================================== */

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {
    // Ignora quota/storage indisponível sem vazar objetos internos no console
  }
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const FORBIDDEN_OBJ_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeReasonsMap(rawMap) {
  const clean = {};
  if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) return clean;
  const entries = Object.entries(rawMap).slice(0, 366);
  for (let i = 0; i < entries.length; i += 1) {
    const [k, v] = entries[i];
    if (FORBIDDEN_OBJ_KEYS.has(k) || !ISO_DATE_RE.test(k)) continue;
    if (typeof v === 'string' && v.trim()) {
      clean[k] = v.trim().slice(0, 80);
    }
  }
  return clean;
}

function sanitizeBlockedHoursMap(rawMap) {
  const clean = {};
  if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) return clean;
  const entries = Object.entries(rawMap).slice(0, 366);
  for (let i = 0; i < entries.length; i += 1) {
    const [k, arr] = entries[i];
    if (FORBIDDEN_OBJ_KEYS.has(k) || !ISO_DATE_RE.test(k) || !Array.isArray(arr)) continue;
    const validTimes = Array.from(
      new Set(
        arr
          .map((t) => String(t || '').trim())
          .filter((t) => VALID_TIME_RE.test(t))
      )
    )
      .slice(0, 24)
      .sort();
    if (validTimes.length > 0) {
      clean[k] = validTimes;
    }
  }
  return clean;
}

function normalizeConfigAgenda(raw = {}) {
  const safeRaw = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const validHorarios = Array.isArray(safeRaw.horariosPadrao)
    ? Array.from(
        new Set(
          safeRaw.horariosPadrao
            .map((t) => String(t || '').trim())
            .filter((t) => VALID_TIME_RE.test(t))
        )
      )
        .slice(0, 24)
        .sort()
    : [];

  const validDatasBloqueadas = Array.isArray(safeRaw.datasBloqueadas)
    ? Array.from(
        new Set(
          safeRaw.datasBloqueadas
            .map((d) => String(d || '').trim())
            .filter((d) => ISO_DATE_RE.test(d))
        )
      )
        .slice(0, 366)
        .sort()
    : [];

  const validDias = Array.isArray(safeRaw.diasFuncionamento)
    ? Array.from(
        new Set(
          safeRaw.diasFuncionamento
            .map((n) => Math.trunc(Number(n)))
            .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
        )
      ).sort()
    : [...DEFAULT_CONFIG_AGENDA.diasFuncionamento];

  return {
    vagasPorHorario: Math.max(
      1,
      Math.min(20, Math.round(Number(safeRaw.vagasPorHorario) || DEFAULT_CONFIG_AGENDA.vagasPorHorario))
    ),
    vagasTaxiPorHorario: Math.max(
      1,
      Math.min(10, Math.round(Number(safeRaw.vagasTaxiPorHorario) || DEFAULT_CONFIG_AGENDA.vagasTaxiPorHorario))
    ),
    antecedenciaTaxiMinutos: Math.max(
      15,
      Math.min(
        120,
        Math.round(Number(safeRaw.antecedenciaTaxiMinutos) || DEFAULT_CONFIG_AGENDA.antecedenciaTaxiMinutos)
      )
    ),
    diasFuncionamento: validDias,
    horariosPadrao:
      validHorarios.length > 0 ? validHorarios : [...DEFAULT_CONFIG_AGENDA.horariosPadrao],
    datasBloqueadas: validDatasBloqueadas,
    motivosDatasBloqueadas: sanitizeReasonsMap(safeRaw.motivosDatasBloqueadas),
    horariosBloqueados: sanitizeBlockedHoursMap(safeRaw.horariosBloqueados),
    whatsappLoja: String(safeRaw.whatsappLoja || DEFAULT_CONFIG_AGENDA.whatsappLoja)
      .replace(/[^\d+]/g, '')
      .slice(0, 30),
    sinalAtivo:
      typeof safeRaw.sinalAtivo === 'boolean' ? safeRaw.sinalAtivo : DEFAULT_CONFIG_AGENDA.sinalAtivo,
    sinalPercentual: Math.max(
      5,
      Math.min(
        100,
        Math.round(Number(safeRaw.sinalPercentual) || DEFAULT_CONFIG_AGENDA.sinalPercentual)
      )
    ),
    chavePix: String(safeRaw.chavePix ?? DEFAULT_CONFIG_AGENDA.chavePix).trim().slice(0, 140),
    nomeRecebedorPix: String(safeRaw.nomeRecebedorPix ?? DEFAULT_CONFIG_AGENDA.nomeRecebedorPix)
      .trim()
      .slice(0, 40),
    cidadeRecebedorPix: String(safeRaw.cidadeRecebedorPix ?? DEFAULT_CONFIG_AGENDA.cidadeRecebedorPix)
      .trim()
      .slice(0, 30),
    atualizadoEm:
      typeof safeRaw.atualizadoEm === 'string' && safeRaw.atualizadoEm.length <= 40
        ? safeRaw.atualizadoEm
        : new Date().toISOString(),
  };
}

function ensureDemoSeedData() {
  if (typeof localStorage === 'undefined') return;
  if (localStorage.getItem(STORAGE_KEYS.SEEDED) === '1') return;

  const todayIso = toLocalIsoDate(new Date());
  const baseConfig = normalizeConfigAgenda(DEFAULT_CONFIG_AGENDA);
  const targetOpenDate = getNextOpenDate(baseConfig, new Date());

  // Bloqueia 1 horário de demonstração (11:30) na próxima data aberta para evidenciar o bloqueio no simulador
  baseConfig.horariosBloqueados = {
    [targetOpenDate]: ['11:30'],
  };

  const past26Days = addDaysIso(todayIso, -26);
  const past34Days = addDaysIso(todayIso, -34);
  const nowIso = new Date().toISOString();

  const demoAppointments = [
    {
      id: 'demo-ag-0',
      protocolo: 'PV-9088',
      status: 'Aguardando Sinal',
      data: targetOpenDate,
      horario: '15:00',
      slotKey: buildSlotKey(targetOpenDate, '15:00'),
      porte: 'P',
      porteLabel: 'Pequeno',
      servicos: [
        { id: 'banho', titulo: 'Banho Completo', preco: 65 },
        { id: 'tosa-higienica', titulo: 'Tosa Higiênica', preco: 30 },
      ],
      servicosResumo: 'Banho Completo + Tosa Higiênica',
      valorTotal: 95,
      duracaoMinutos: 65,
      petNome: 'Theo',
      petObs: 'Lulu da Pomerânia · primeira vez',
      tutorNome: 'Patrícia Gomes',
      tutorWhatsapp: '5561998334455',
      temTaxiPet: false,
      horarioBusca: '',
      enderecoTaxi: '',
      referenciaTaxi: '',
      requerSinal: true,
      sinalPercentual: 30,
      valorSinal: 28.5,
      valorRestante: 66.5,
      pixCopiaECola: generatePixBrCode({
        chavePix: baseConfig.chavePix,
        nomeRecebedor: baseConfig.nomeRecebedorPix,
        cidadeRecebedor: baseConfig.cidadeRecebedorPix,
        valor: 28.5,
        txid: 'PV9088',
        descricao: 'Sinal PV9088',
      }),
      criadoEm: nowIso,
      atualizadoEm: nowIso,
    },
    {
      id: 'demo-ag-1',
      protocolo: 'PV-9041',
      status: 'Agendado',
      data: targetOpenDate,
      horario: '09:30',
      slotKey: buildSlotKey(targetOpenDate, '09:30'),
      porte: 'P',
      porteLabel: 'Pequeno',
      servicos: [
        { id: 'banho', titulo: 'Banho Completo', preco: 65 },
        { id: 'tosa-higienica', titulo: 'Tosa Higiênica', preco: 30 },
      ],
      servicosResumo: 'Banho Completo + Tosa Higiênica',
      valorTotal: 95,
      duracaoMinutos: 65,
      petNome: 'Amora',
      petObs: 'Spitz Alemão · pele sensível',
      tutorNome: 'Rafael Nogueira',
      tutorWhatsapp: '5561998112233',
      temTaxiPet: false,
      horarioBusca: '',
      enderecoTaxi: '',
      referenciaTaxi: '',
      criadoEm: nowIso,
      atualizadoEm: nowIso,
    },
    {
      id: 'demo-ag-2',
      protocolo: 'PV-9042',
      status: 'Em Atendimento',
      data: targetOpenDate,
      horario: '09:30',
      slotKey: buildSlotKey(targetOpenDate, '09:30'),
      porte: 'M',
      porteLabel: 'Médio',
      servicos: [
        { id: 'banho', titulo: 'Banho Completo', preco: 85 },
        { id: 'hidratacao', titulo: 'Hidratação de Pelagem', preco: 45 },
      ],
      servicosResumo: 'Banho Completo + Hidratação de Pelagem',
      valorTotal: 130,
      duracaoMinutos: 80,
      petNome: 'Paçoca',
      petObs: 'Cocker · gosta de água morna',
      tutorNome: 'Fernanda Costa',
      tutorWhatsapp: '5561997445566',
      temTaxiPet: false,
      horarioBusca: '',
      enderecoTaxi: '',
      referenciaTaxi: '',
      criadoEm: nowIso,
      atualizadoEm: nowIso,
    },
    {
      id: 'demo-ag-3',
      protocolo: 'PV-9043',
      status: 'Agendado',
      data: targetOpenDate,
      horario: '10:30',
      slotKey: buildSlotKey(targetOpenDate, '10:30'),
      porte: 'P',
      porteLabel: 'Pequeno',
      servicos: [
        { id: 'banho', titulo: 'Banho Completo', preco: 65 },
        { id: 'tosa-tesoura', titulo: 'Tosa na Tesoura', preco: 85 },
        { id: 'taxi-pet', titulo: 'Táxi Pet (Busca e Entrega)', preco: 25 },
      ],
      servicosResumo: 'Banho Completo + Tosa na Tesoura + Táxi Pet (Busca e Entrega)',
      valorTotal: 175,
      duracaoMinutos: 95,
      petNome: 'Bento',
      petObs: 'Shih Tzu 9 anos · secador silencioso',
      tutorNome: 'Mariana Alves',
      tutorWhatsapp: '5561999223344',
      temTaxiPet: true,
      horarioBusca: '09:50',
      enderecoTaxi: 'SQS 308 Bloco D, Apt 302 · Asa Sul',
      referenciaTaxi: 'Portaria 24h, interfone 302',
      criadoEm: nowIso,
      atualizadoEm: nowIso,
    },
    {
      id: 'demo-ag-4',
      protocolo: 'PV-8819',
      status: 'Concluído',
      data: targetOpenDate,
      horario: '08:30',
      slotKey: buildSlotKey(targetOpenDate, '08:30'),
      porte: 'P',
      porteLabel: 'Pequeno',
      servicos: [{ id: 'banho', titulo: 'Banho Completo', preco: 65 }],
      servicosResumo: 'Banho Completo',
      valorTotal: 65,
      duracaoMinutos: 45,
      petNome: 'Pipoca',
      petObs: 'Maltês · pronto na recepção',
      tutorNome: 'Juliana Ribeiro',
      tutorWhatsapp: '5561996554433',
      temTaxiPet: false,
      horarioBusca: '',
      enderecoTaxi: '',
      referenciaTaxi: '',
      criadoEm: nowIso,
      atualizadoEm: nowIso,
    },
    {
      id: 'demo-ag-5',
      protocolo: 'PV-7410',
      status: 'Concluído',
      data: past26Days,
      horario: '14:00',
      slotKey: buildSlotKey(past26Days, '14:00'),
      porte: 'G',
      porteLabel: 'Grande',
      servicos: [
        { id: 'banho', titulo: 'Banho Completo', preco: 115 },
        { id: 'tosa-higienica', titulo: 'Tosa Higiênica', preco: 50 },
        { id: 'taxi-pet', titulo: 'Táxi Pet (Busca e Entrega)', preco: 35 },
      ],
      servicosResumo: 'Banho Completo + Tosa Higiênica + Táxi Pet',
      valorTotal: 200,
      duracaoMinutos: 105,
      petNome: 'Thor',
      petObs: 'Golden Retriever · Lago Sul',
      tutorNome: 'Camila Duarte',
      tutorWhatsapp: '5561998887766',
      temTaxiPet: true,
      horarioBusca: '13:20',
      enderecoTaxi: 'SHIS QI 11 Conjunto 4, Casa 12 · Lago Sul',
      referenciaTaxi: 'Portão cinza próximo à guarita',
      criadoEm: new Date(Date.now() - 26 * 86400000).toISOString(),
      atualizadoEm: new Date(Date.now() - 26 * 86400000).toISOString(),
    },
    {
      id: 'demo-ag-6',
      protocolo: 'PV-7102',
      status: 'Concluído',
      data: past34Days,
      horario: '15:00',
      slotKey: buildSlotKey(past34Days, '15:00'),
      porte: 'P',
      porteLabel: 'Pequeno',
      servicos: [
        { id: 'banho', titulo: 'Banho Completo', preco: 65 },
        { id: 'tosa-tesoura', titulo: 'Tosa na Tesoura', preco: 85 },
      ],
      servicosResumo: 'Banho Completo + Tosa na Tesoura',
      valorTotal: 150,
      duracaoMinutos: 95,
      petNome: 'Mel',
      petObs: 'Spitz Alemão · corte arredondado',
      tutorNome: 'Lucas Tavares',
      tutorWhatsapp: '5561991112299',
      temTaxiPet: false,
      horarioBusca: '',
      enderecoTaxi: '',
      referenciaTaxi: '',
      criadoEm: new Date(Date.now() - 34 * 86400000).toISOString(),
      atualizadoEm: new Date(Date.now() - 34 * 86400000).toISOString(),
    },
  ];

  // Preenche campos padrão de sinal nos itens demo existentes
  demoAppointments.forEach((ag) => {
    if (typeof ag.requerSinal !== 'boolean') {
      ag.requerSinal = false;
      ag.sinalPercentual = 0;
      ag.valorSinal = 0;
      ag.valorRestante = ag.valorTotal;
      ag.pixCopiaECola = '';
    }
  });

  writeJsonStorage(STORAGE_KEYS.CONFIG, baseConfig);
  writeJsonStorage(STORAGE_KEYS.APPOINTMENTS, demoAppointments);
  writeJsonStorage(STORAGE_KEYS.HORARIOS_OCUPADOS, buildDemoHorariosOcupadosFromList(demoAppointments, nowIso));
  localStorage.setItem(STORAGE_KEYS.SEEDED, '1');
}

function buildDemoHorariosOcupadosFromList(appointments = [], timestampIso = new Date().toISOString()) {
  const slotsObj = {};
  appointments.forEach((ag) => {
    if (!ag || !ag.data || !ag.horario || ag.status === 'Cancelado') return;
    const sKey = ag.slotKey || buildSlotKey(ag.data, ag.horario);
    if (!slotsObj[sKey]) {
      slotsObj[sKey] = {
        data: ag.data,
        horario: ag.horario,
        ocupadas: 0,
        taxisOcupados: 0,
        ultimoAgendamentoId: String(ag.id || 'seed-agendamento'),
        atualizadoEm: timestampIso,
      };
    }
    slotsObj[sKey].ocupadas += 1;
    slotsObj[sKey].ultimoAgendamentoId = String(ag.id || 'seed-agendamento');
    const usesTaxi =
      Boolean(ag.temTaxiPet) ||
      (Array.isArray(ag.servicos) && ag.servicos.some((s) => s.id === 'taxi-pet'));
    if (usesTaxi) {
      slotsObj[sKey].taxisOcupados += 1;
    }
  });
  return slotsObj;
}

function getOrMigrateDemoHorariosOcupados() {
  const existing = readJsonStorage(STORAGE_KEYS.HORARIOS_OCUPADOS, null);
  if (existing && typeof existing === 'object' && !Array.isArray(existing)) {
    const firstVal = Object.values(existing)[0];
    if (!firstVal || typeof firstVal.taxisOcupados === 'number') {
      return existing;
    }
  }
  const migrated = buildDemoHorariosOcupadosFromList(readJsonStorage(STORAGE_KEYS.APPOINTMENTS, []));
  writeJsonStorage(STORAGE_KEYS.HORARIOS_OCUPADOS, migrated);
  return migrated;
}

/* ==========================================================================
   Configuração da Agenda (`config_agenda/geral`)
   ========================================================================== */

async function getConfigAgenda() {
  const ctx = await initBackend();
  if (ctx.isDemoMode) {
    const stored = readJsonStorage(STORAGE_KEYS.CONFIG, DEFAULT_CONFIG_AGENDA);
    return normalizeConfigAgenda(stored);
  }

  const { db, firestoreMod } = firebaseCtx;
  const ref = firestoreMod.doc(db, 'config_agenda', 'geral');
  const snap = await firestoreMod.getDoc(ref);
  if (!snap.exists()) {
    return normalizeConfigAgenda(DEFAULT_CONFIG_AGENDA);
  }
  return normalizeConfigAgenda(snap.data());
}

function subscribeConfigAgenda(callback) {
  let unsubFirestore = null;
  let cancelled = false;

  const emitDemo = async () => {
    if (cancelled) return;
    const cfg = await getConfigAgenda();
    if (!cancelled) callback(cfg);
  };

  initBackend().then((ctx) => {
    if (cancelled) return;
    if (ctx.isDemoMode) {
      emitDemo();
      const listener = (topic) => {
        if (topic === 'all' || topic === 'config') emitDemo();
      };
      localSubscribers.add(listener);
      unsubFirestore = () => localSubscribers.delete(listener);
      return;
    }

    const { db, firestoreMod } = firebaseCtx;
    const ref = firestoreMod.doc(db, 'config_agenda', 'geral');
    unsubFirestore = firestoreMod.onSnapshot(
      ref,
      (snap) => {
        const data = snap.exists() ? snap.data() : DEFAULT_CONFIG_AGENDA;
        callback(normalizeConfigAgenda(data));
      },
      (_) => {
        callback(normalizeConfigAgenda(DEFAULT_CONFIG_AGENDA));
      }
    );
  });

  return () => {
    cancelled = true;
    if (unsubFirestore) unsubFirestore();
  };
}

async function saveConfigAgenda(partialConfig) {
  const ctx = await initBackend();
  const current = await getConfigAgenda();
  const merged = normalizeConfigAgenda({
    ...current,
    ...partialConfig,
    atualizadoEm: new Date().toISOString(),
  });

  if (ctx.isDemoMode) {
    writeJsonStorage(STORAGE_KEYS.CONFIG, merged);
    notifyLocalSubscribers('config');
    return merged;
  }

  const { db, firestoreMod } = firebaseCtx;
  const ref = firestoreMod.doc(db, 'config_agenda', 'geral');
  await firestoreMod.setDoc(ref, merged);
  return merged;
}

/* ==========================================================================
   Disponibilidade de Horários por Data (`config_agenda` + `horarios_ocupados`)
   Coleção pública `horarios_ocupados` contém ZERO dados pessoais de tutores/pets.
   ========================================================================== */

function buildSlotsReport(dateStr, config, occupiedMap) {
  const dateObj = parseLocalIsoDate(dateStr);
  const weekday = dateObj.getDay();
  const isOpenWeekday = config.diasFuncionamento.includes(weekday);
  const isDateBlocked = config.datasBloqueadas.includes(dateStr);
  const blockedReason = config.motivosDatasBloqueadas?.[dateStr] || '';
  const blockedTimesForDate = new Set(config.horariosBloqueados?.[dateStr] || []);

  const now = new Date();
  const isToday = toLocalIsoDate(now) === dateStr;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const capacity = config.vagasPorHorario;
  const taxiCapacity = config.vagasTaxiPorHorario || 1;
  const leadMinutes = config.antecedenciaTaxiMinutos || 40;

  const slots = config.horariosPadrao.map((time) => {
    const entry = occupiedMap.get(time) || { ocupadas: 0, taxisOcupados: 0 };
    const occupied = typeof entry === 'number' ? entry : Number(entry.ocupadas) || 0;
    const taxiOccupied = typeof entry === 'number' ? 0 : Number(entry.taxisOcupados) || 0;

    const remaining = Math.max(0, capacity - occupied);
    const taxiRemaining = Math.max(0, taxiCapacity - taxiOccupied);
    const isSlotBlocked = isDateBlocked || !isOpenWeekday || blockedTimesForDate.has(time);

    const [hh, mm] = time.split(':').map(Number);
    const slotMins = (hh || 0) * 60 + (mm || 0);
    const pickupMins = slotMins - leadMinutes;

    const isPast = isToday && slotMins <= nowMinutes + 15;
    // Para o Táxi Pet sair da loja, chegar na casa do tutor (pickupMins) e voltar até slotMins,
    // o horário de busca precisa estar a pelo menos 20 minutos no futuro em relação a agora:
    const isPastForTaxi = isToday && pickupMins <= nowMinutes + 20;
    const isTaxiFull = taxiRemaining <= 0;

    const isFull = remaining <= 0;
    const available = !isSlotBlocked && !isFull && !isPast;
    const availableWithTaxi = available && !isPastForTaxi && !isTaxiFull;

    const pickupTime = computeTaxiPickupTime(time, leadMinutes);
    const pickupWindow = computeTaxiPickupWindow(time, leadMinutes);

    let reasonLabel = `${remaining} ${remaining === 1 ? 'vaga' : 'vagas'}`;
    if (!isOpenWeekday) reasonLabel = 'Fechado';
    else if (isDateBlocked || blockedTimesForDate.has(time)) reasonLabel = 'Bloqueado';
    else if (isPast) reasonLabel = 'Encerrado';
    else if (isFull) reasonLabel = 'Lotado';

    let taxiReasonLabel = `🚐 Busca ~${pickupTime}`;
    if (!isOpenWeekday) taxiReasonLabel = 'Fechado';
    else if (isDateBlocked || blockedTimesForDate.has(time)) taxiReasonLabel = 'Bloqueado';
    else if (isPast) taxiReasonLabel = 'Encerrado';
    else if (isFull) taxiReasonLabel = 'Lotado';
    else if (isPastForTaxi) taxiReasonLabel = 'Sem tempo p/ busca';
    else if (isTaxiFull) taxiReasonLabel = 'Táxi esgotado';

    return {
      time,
      capacity,
      taxiCapacity,
      occupied,
      taxiOccupied,
      remaining,
      taxiRemaining,
      pickupTime,
      pickupWindow,
      leadMinutes,
      isBlocked: isSlotBlocked,
      isFull,
      isTaxiFull,
      isPast,
      isPastForTaxi,
      available,
      availableWithTaxi,
      reasonLabel,
      taxiReasonLabel,
    };
  });

  return {
    date: dateStr,
    weekday,
    isOpenWeekday,
    isDateBlocked,
    blockedReason,
    capacity,
    taxiCapacity,
    leadMinutes,
    slots,
  };
}

async function getDateAvailability(dateStr) {
  const ctx = await initBackend();
  const config = await getConfigAgenda();
  const occupiedMap = new Map();

  if (ctx.isDemoMode) {
    const slotsLedger = getOrMigrateDemoHorariosOcupados();
    Object.values(slotsLedger).forEach((slotDoc) => {
      if (slotDoc && slotDoc.data === dateStr && slotDoc.horario) {
        occupiedMap.set(slotDoc.horario, {
          ocupadas: Math.max(0, Number(slotDoc.ocupadas) || 0),
          taxisOcupados: Math.max(0, Number(slotDoc.taxisOcupados) || 0),
        });
      }
    });
    return buildSlotsReport(dateStr, config, occupiedMap);
  }

  const { db, firestoreMod } = firebaseCtx;
  const q = firestoreMod.query(
    firestoreMod.collection(db, 'horarios_ocupados'),
    firestoreMod.where('data', '==', dateStr)
  );
  const snap = await firestoreMod.getDocs(q);
  snap.forEach((docSnap) => {
    const d = docSnap.data();
    if (d && d.horario) {
      occupiedMap.set(d.horario, {
        ocupadas: Math.max(0, Number(d.ocupadas) || 0),
        taxisOcupados: Math.max(0, Number(d.taxisOcupados) || 0),
      });
    }
  });

  return buildSlotsReport(dateStr, config, occupiedMap);
}

function subscribeDateAvailability(dateStr, callback) {
  let cancelled = false;
  let unsubs = [];

  initBackend().then((ctx) => {
    if (cancelled) return;

    if (ctx.isDemoMode) {
      const emit = async () => {
        if (cancelled) return;
        const report = await getDateAvailability(dateStr);
        if (!cancelled) callback(report);
      };
      emit();
      const listener = () => emit();
      localSubscribers.add(listener);
      unsubs.push(() => localSubscribers.delete(listener));
      return;
    }

    const { db, firestoreMod } = firebaseCtx;
    let latestConfig = normalizeConfigAgenda(DEFAULT_CONFIG_AGENDA);
    let latestOccupied = new Map();

    const recompute = () => {
      if (!cancelled) {
        callback(buildSlotsReport(dateStr, latestConfig, latestOccupied));
      }
    };

    const unsubCfg = firestoreMod.onSnapshot(
      firestoreMod.doc(db, 'config_agenda', 'geral'),
      (snap) => {
        latestConfig = normalizeConfigAgenda(snap.exists() ? snap.data() : DEFAULT_CONFIG_AGENDA);
        recompute();
      }
    );

    const q = firestoreMod.query(
      firestoreMod.collection(db, 'horarios_ocupados'),
      firestoreMod.where('data', '==', dateStr)
    );
    const unsubOcc = firestoreMod.onSnapshot(q, (snap) => {
      const map = new Map();
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (d && d.horario) {
          map.set(d.horario, {
            ocupadas: Math.max(0, Number(d.ocupadas) || 0),
            taxisOcupados: Math.max(0, Number(d.taxisOcupados) || 0),
          });
        }
      });
      latestOccupied = map;
      recompute();
    });

    unsubs.push(unsubCfg, unsubOcc);
  });

  return () => {
    cancelled = true;
    unsubs.forEach((u) => {
      try {
        u();
      } catch (_) {}
    });
  };
}

/* ==========================================================================
   Criação Atômica de Agendamento Público (`agendamentos` + `horarios_ocupados`)
   ========================================================================== */

function checkAndRecordPublicBookingRateLimit() {
  if (typeof localStorage === 'undefined') return;
  const now = Date.now();
  const guard = readJsonStorage(STORAGE_KEYS.BOOKING_GUARD, { timestamps: [] });
  const recent = Array.isArray(guard?.timestamps)
    ? guard.timestamps.map(Number).filter((ts) => Number.isFinite(ts) && now - ts < BOOKING_WINDOW_MS)
    : [];

  const lastTs = recent.length > 0 ? recent[recent.length - 1] : 0;
  if (lastTs && now - lastTs < BOOKING_COOLDOWN_MS) {
    throw new Error('Aguarde alguns segundos antes de enviar outro agendamento.');
  }
  if (recent.length >= BOOKING_WINDOW_LIMIT) {
    throw new Error(
      'Limite temporário de pré-reservas atingido neste dispositivo. Se precisar agendar mais pets, chame nossa equipe no WhatsApp.'
    );
  }
}

function recordSuccessfulPublicBookingTimestamp() {
  if (typeof localStorage === 'undefined') return;
  const now = Date.now();
  const guard = readJsonStorage(STORAGE_KEYS.BOOKING_GUARD, { timestamps: [] });
  const recent = Array.isArray(guard?.timestamps)
    ? guard.timestamps.map(Number).filter((ts) => Number.isFinite(ts) && now - ts < BOOKING_WINDOW_MS)
    : [];
  recent.push(now);
  writeJsonStorage(STORAGE_KEYS.BOOKING_GUARD, { timestamps: recent });
}

function canonicalizePublicServices(rawServices, rawPorte) {
  const porte = Object.prototype.hasOwnProperty.call(OFFICIAL_PORTES, rawPorte) ? rawPorte : null;
  if (!porte) {
    throw new Error('Porte selecionado inválido.');
  }
  if (!Array.isArray(rawServices) || rawServices.length === 0) {
    throw new Error('Selecione pelo menos um serviço no simulador.');
  }

  const seenIds = new Set();
  const canonicalList = [];

  for (let i = 0; i < rawServices.length; i += 1) {
    const rawId = String(rawServices[i]?.id || '').trim();
    if (!rawId || seenIds.has(rawId)) continue;
    if (!Object.prototype.hasOwnProperty.call(OFFICIAL_SERVICES_CATALOG, rawId)) {
      throw new Error('Um dos serviços selecionados não é reconhecido pelo catálogo oficial.');
    }
    seenIds.add(rawId);
    const catalogEntry = OFFICIAL_SERVICES_CATALOG[rawId];
    canonicalList.push({
      id: catalogEntry.id,
      titulo: catalogEntry.titulo,
      preco: catalogEntry.prices[porte],
      minutes: catalogEntry.minutes[porte],
    });
  }

  if (canonicalList.length === 0 || canonicalList.length > 6) {
    throw new Error('Seleção de serviços inválida.');
  }

  const hasCoreGrooming = canonicalList.some((s) => s.id !== 'taxi-pet');
  if (!hasCoreGrooming) {
    throw new Error(
      'Selecione também o banho ou a tosa que seu pet vai realizar junto com o Táxi Pet.'
    );
  }

  const valorTotal = canonicalList.reduce((sum, item) => sum + item.preco, 0);
  const duracaoMinutos = canonicalList.reduce((sum, item) => sum + item.minutes, 0);
  const temTaxiPet = seenIds.has('taxi-pet');

  return {
    porte,
    porteLabel: OFFICIAL_PORTES[porte],
    servicos: canonicalList.map(({ id, titulo, preco }) => ({ id, titulo, preco })),
    servicosResumo: canonicalList
      .map((s) => s.titulo)
      .join(' + ')
      .slice(0, 280),
    valorTotal: Math.round(valorTotal * 100) / 100,
    duracaoMinutos,
    temTaxiPet,
  };
}

async function createPublicAppointment(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Dados do agendamento inválidos.');
  }

  // Honeypot anti-bot invisível: rejeita submissões automatizadas de robôs
  if (payload.botcheck && String(payload.botcheck).trim().length > 0) {
    throw new Error('Não foi possível processar a solicitação.');
  }

  checkAndRecordPublicBookingRateLimit();

  const ctx = await initBackend();

  const data = String(payload.data || '').trim();
  const horario = String(payload.horario || '').trim();
  const slotKey = buildSlotKey(data, horario);
  const petNome = String(payload.petNome || '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim();
  const petObs = String(payload.petObs || '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 240);
  const tutorNome = String(payload.tutorNome || '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim();
  const tutorWhatsapp = normalizePhoneDigits(payload.tutorWhatsapp);

  if (!ISO_DATE_RE.test(data) || !VALID_TIME_RE.test(horario)) {
    throw new Error('Selecione uma data e um horário válidos.');
  }
  if (petNome.length < 1 || petNome.length > 60) {
    throw new Error('Informe o nome do pet.');
  }
  if (tutorNome.length < 2 || tutorNome.length > 80) {
    throw new Error('Informe o seu nome completo.');
  }
  if (tutorWhatsapp.length < 12 || tutorWhatsapp.length > 15) {
    throw new Error('Informe um WhatsApp válido com DDD.');
  }

  // Recalcula preços, títulos e duração exclusivamente a partir do catálogo oficial (anti-tampering)
  const canonicalPkg = canonicalizePublicServices(payload.servicos, String(payload.porte || 'P'));
  const { temTaxiPet } = canonicalPkg;

  const enderecoTaxi = temTaxiPet
    ? String(payload.enderecoTaxi || '')
        .replace(/[\u0000-\u001f\u007f]/g, '')
        .trim()
        .slice(0, 240)
    : '';
  const referenciaTaxi = temTaxiPet
    ? String(payload.referenciaTaxi || '')
        .replace(/[\u0000-\u001f\u007f]/g, '')
        .trim()
        .slice(0, 160)
    : '';

  if (temTaxiPet && enderecoTaxi.length < 6) {
    throw new Error(
      'Informe o endereço completo (quadra/rua e número) para o Táxi Pet buscar seu pet.'
    );
  }

  const cfgNow = await getConfigAgenda();
  const horarioBusca = temTaxiPet
    ? computeTaxiPickupTime(horario, cfgNow.antecedenciaTaxiMinutos)
    : '';

  const nowIso = new Date().toISOString();
  const protocolo = generateProtocol();

  const buildPixFieldsForConfig = (cfg) => {
    const totalNum = canonicalPkg.valorTotal;
    const requerSinal = Boolean(cfg.sinalAtivo);
    if (!requerSinal) {
      return {
        status: 'Agendado',
        requerSinal: false,
        sinalPercentual: 0,
        valorSinal: 0,
        valorRestante: totalNum,
        pixCopiaECola: '',
      };
    }
    const split = calculatePixSplit(totalNum, cfg.sinalPercentual);
    const brCode = generatePixBrCode({
      chavePix: cfg.chavePix,
      nomeRecebedor: cfg.nomeRecebedorPix,
      cidadeRecebedor: cfg.cidadeRecebedorPix,
      valor: split.valorSinal,
      txid: protocolo,
      descricao: `Sinal ${protocolo}`,
    });
    return {
      status: 'Aguardando Sinal',
      requerSinal: true,
      sinalPercentual: split.percentual,
      valorSinal: split.valorSinal,
      valorRestante: split.valorRestante,
      pixCopiaECola: brCode,
    };
  };

  const initialPixFields = buildPixFieldsForConfig(cfgNow);

  const appointmentData = {
    protocolo,
    status: initialPixFields.status,
    data,
    horario,
    slotKey,
    porte: canonicalPkg.porte,
    porteLabel: canonicalPkg.porteLabel,
    servicos: canonicalPkg.servicos,
    servicosResumo: canonicalPkg.servicosResumo,
    valorTotal: canonicalPkg.valorTotal,
    duracaoMinutos: canonicalPkg.duracaoMinutos,
    petNome: petNome.slice(0, 60),
    petObs,
    tutorNome: tutorNome.slice(0, 80),
    tutorWhatsapp: tutorWhatsapp.slice(0, 20),
    temTaxiPet,
    horarioBusca,
    enderecoTaxi,
    referenciaTaxi,
    requerSinal: initialPixFields.requerSinal,
    sinalPercentual: initialPixFields.sinalPercentual,
    valorSinal: initialPixFields.valorSinal,
    valorRestante: initialPixFields.valorRestante,
    pixCopiaECola: initialPixFields.pixCopiaECola,
    criadoEm: nowIso,
    atualizadoEm: nowIso,
  };

  if (ctx.isDemoMode) {
    const availability = await getDateAvailability(data);
    const targetSlot = availability.slots.find((s) => s.time === horario);
    if (!targetSlot || !targetSlot.available) {
      throw new Error(
        'Ops! Essa vaga acabou de ser preenchida ou bloqueada. Por favor, escolha outro horário.'
      );
    }
    if (temTaxiPet && !targetSlot.availableWithTaxi) {
      throw new Error(
        targetSlot.isPastForTaxi
          ? 'Não há tempo hábil para o Táxi Pet buscar seu pet neste horário de hoje. Escolha um horário mais tarde.'
          : 'O carro do Táxi Pet já está em rota para este horário. Escolha outro horário livre.'
      );
    }

    const createdId = generateSecureLocalId('ag');
    const slotsLedger = getOrMigrateDemoHorariosOcupados();
    const prevOcc = Number(slotsLedger[slotKey]?.ocupadas) || 0;
    const prevTaxiOcc = Number(slotsLedger[slotKey]?.taxisOcupados) || 0;
    slotsLedger[slotKey] = {
      data,
      horario,
      ocupadas: prevOcc + 1,
      taxisOcupados: prevTaxiOcc + (temTaxiPet ? 1 : 0),
      ultimoAgendamentoId: createdId,
      atualizadoEm: nowIso,
    };
    writeJsonStorage(STORAGE_KEYS.HORARIOS_OCUPADOS, slotsLedger);

    const list = readJsonStorage(STORAGE_KEYS.APPOINTMENTS, []);
    const created = {
      id: createdId,
      ...appointmentData,
    };
    list.unshift(created);
    writeJsonStorage(STORAGE_KEYS.APPOINTMENTS, list);
    recordSuccessfulPublicBookingTimestamp();
    notifyLocalSubscribers('appointments');
    return created;
  }

  // Transação atômica bidirecional no Cloud Firestore (`agendamentos` <-> `horarios_ocupados`)
  const { db, firestoreMod } = firebaseCtx;
  const configRef = firestoreMod.doc(db, 'config_agenda', 'geral');
  const slotRef = firestoreMod.doc(db, 'horarios_ocupados', slotKey);
  const newApptRef = firestoreMod.doc(firestoreMod.collection(db, 'agendamentos'));

  await firestoreMod.runTransaction(db, async (tx) => {
    const [cfgSnap, slotSnap] = await Promise.all([tx.get(configRef), tx.get(slotRef)]);
    const cfg = normalizeConfigAgenda(cfgSnap.exists() ? cfgSnap.data() : DEFAULT_CONFIG_AGENDA);

    const weekday = parseLocalIsoDate(data).getDay();
    const blockedTimes = cfg.horariosBloqueados?.[data] || [];
    if (
      !cfg.diasFuncionamento.includes(weekday) ||
      cfg.datasBloqueadas.includes(data) ||
      blockedTimes.includes(horario) ||
      !cfg.horariosPadrao.includes(horario)
    ) {
      throw new Error('Este horário foi bloqueado pelo estúdio. Escolha outro horário.');
    }

    const currentOccupied = slotSnap.exists() ? Number(slotSnap.data().ocupadas) || 0 : 0;
    const currentTaxiOcc = slotSnap.exists() ? Number(slotSnap.data().taxisOcupados) || 0 : 0;

    if (currentOccupied >= cfg.vagasPorHorario) {
      throw new Error(
        'Ops! A última vaga deste horário acabou de ser reservada. Escolha outro horário.'
      );
    }

    if (temTaxiPet && currentTaxiOcc >= cfg.vagasTaxiPorHorario) {
      throw new Error(
        'O carro do Táxi Pet já está reservado para este horário. Escolha outro horário livre.'
      );
    }

    const computedPickup = temTaxiPet
      ? computeTaxiPickupTime(horario, cfg.antecedenciaTaxiMinutos)
      : '';
    appointmentData.horarioBusca = computedPickup;

    const txPixFields = buildPixFieldsForConfig(cfg);
    Object.assign(appointmentData, txPixFields);

    tx.set(slotRef, {
      data,
      horario,
      ocupadas: currentOccupied + 1,
      taxisOcupados: currentTaxiOcc + (temTaxiPet ? 1 : 0),
      ultimoAgendamentoId: newApptRef.id,
      atualizadoEm: nowIso,
    });

    tx.set(newApptRef, appointmentData);
  });

  recordSuccessfulPublicBookingTimestamp();
  return { id: newApptRef.id, ...appointmentData };
}

/* ==========================================================================
   Operações do Painel Admin (`admin.html` — Agendamentos, Status & Clientes)
   ========================================================================== */

function subscribeAllAppointments(callback, onError) {
  let cancelled = false;
  let unsub = null;

  initBackend().then((ctx) => {
    if (cancelled) return;

    if (ctx.isDemoMode) {
      const emit = () => {
        if (cancelled) return;
        const list = readJsonStorage(STORAGE_KEYS.APPOINTMENTS, []);
        const sorted = [...list].sort((a, b) => {
          const ka = `${a.data || ''} ${a.horario || ''}`;
          const kb = `${b.data || ''} ${b.horario || ''}`;
          return kb.localeCompare(ka);
        });
        callback(sorted);
      };
      emit();
      const listener = () => emit();
      localSubscribers.add(listener);
      unsub = () => localSubscribers.delete(listener);
      return;
    }

    const { db, firestoreMod } = firebaseCtx;
    const q = firestoreMod.query(firestoreMod.collection(db, 'agendamentos'));
    unsub = firestoreMod.onSnapshot(
      q,
      (snap) => {
        const items = [];
        snap.forEach((docSnap) => {
          items.push({ id: docSnap.id, ...docSnap.data() });
        });
        items.sort((a, b) => {
          const ka = `${a.data || ''} ${a.horario || ''}`;
          const kb = `${b.data || ''} ${b.horario || ''}`;
          return kb.localeCompare(ka);
        });
        callback(items);
      },
      (err) => {
        if (onError) onError(new Error('Permissão insuficiente ou falha de conexão com a agenda.'));
      }
    );
  });

  return () => {
    cancelled = true;
    if (unsub) unsub();
  };
}

async function updateAppointmentStatus(appointmentId, nextStatus) {
  const validStatuses = [
    'Aguardando Sinal',
    'Agendado',
    'Em Atendimento',
    'Concluído',
    'Cancelado',
  ];
  if (!validStatuses.includes(nextStatus)) {
    throw new Error('Status inválido.');
  }

  const ctx = await initBackend();
  const nowIso = new Date().toISOString();

  if (ctx.isDemoMode) {
    const list = readJsonStorage(STORAGE_KEYS.APPOINTMENTS, []);
    const idx = list.findIndex((item) => item.id === appointmentId);
    if (idx === -1) throw new Error('Agendamento não encontrado.');

    const current = list[idx];
    const sKey = current.slotKey || buildSlotKey(current.data, current.horario);
    const slotsLedger = getOrMigrateDemoHorariosOcupados();
    const currentOcc = Number(slotsLedger[sKey]?.ocupadas) || 0;
    const currentTaxiOcc = Number(slotsLedger[sKey]?.taxisOcupados) || 0;
    const usesTaxi =
      Boolean(current.temTaxiPet) ||
      (Array.isArray(current.servicos) && current.servicos.some((s) => s.id === 'taxi-pet'));

    if (current.status === 'Cancelado' && nextStatus !== 'Cancelado') {
      const cfg = await getConfigAgenda();
      if (currentOcc >= cfg.vagasPorHorario) {
        throw new Error('Horário já atingiu o limite máximo de vagas para reativar.');
      }
      if (usesTaxi && currentTaxiOcc >= cfg.vagasTaxiPorHorario) {
        throw new Error('O Táxi Pet deste horário já está ocupado por outro agendamento.');
      }
      slotsLedger[sKey] = {
        data: current.data,
        horario: current.horario,
        ocupadas: currentOcc + 1,
        taxisOcupados: currentTaxiOcc + (usesTaxi ? 1 : 0),
        ultimoAgendamentoId: String(appointmentId),
        atualizadoEm: nowIso,
      };
      writeJsonStorage(STORAGE_KEYS.HORARIOS_OCUPADOS, slotsLedger);
    } else if (current.status !== 'Cancelado' && nextStatus === 'Cancelado') {
      slotsLedger[sKey] = {
        data: current.data,
        horario: current.horario,
        ocupadas: Math.max(0, currentOcc - 1),
        taxisOcupados: Math.max(0, currentTaxiOcc - (usesTaxi ? 1 : 0)),
        ultimoAgendamentoId: String(appointmentId),
        atualizadoEm: nowIso,
      };
      writeJsonStorage(STORAGE_KEYS.HORARIOS_OCUPADOS, slotsLedger);
    }

    list[idx] = { ...current, status: nextStatus, atualizadoEm: nowIso };
    writeJsonStorage(STORAGE_KEYS.APPOINTMENTS, list);
    notifyLocalSubscribers('appointments');
    return list[idx];
  }

  const { db, firestoreMod } = firebaseCtx;
  const apptRef = firestoreMod.doc(db, 'agendamentos', appointmentId);

  await firestoreMod.runTransaction(db, async (tx) => {
    const apptSnap = await tx.get(apptRef);
    if (!apptSnap.exists()) throw new Error('Agendamento não encontrado.');

    const appt = apptSnap.data();
    const prevStatus = appt.status;
    if (prevStatus === nextStatus) return;

    const usesTaxi =
      Boolean(appt.temTaxiPet) ||
      (Array.isArray(appt.servicos) && appt.servicos.some((s) => s.id === 'taxi-pet'));
    const sKey = appt.slotKey || buildSlotKey(appt.data, appt.horario);
    const slotRef = firestoreMod.doc(db, 'horarios_ocupados', sKey);
    const slotSnap = await tx.get(slotRef);
    const currentOcc = slotSnap.exists() ? Number(slotSnap.data().ocupadas) || 0 : 0;
    const currentTaxiOcc = slotSnap.exists() ? Number(slotSnap.data().taxisOcupados) || 0 : 0;

    if (prevStatus !== 'Cancelado' && nextStatus === 'Cancelado') {
      tx.set(slotRef, {
        data: appt.data,
        horario: appt.horario,
        ocupadas: Math.max(0, currentOcc - 1),
        taxisOcupados: Math.max(0, currentTaxiOcc - (usesTaxi ? 1 : 0)),
        ultimoAgendamentoId: String(appointmentId),
        atualizadoEm: nowIso,
      });
    } else if (prevStatus === 'Cancelado' && nextStatus !== 'Cancelado') {
      const cfgSnap = await tx.get(firestoreMod.doc(db, 'config_agenda', 'geral'));
      const cfg = normalizeConfigAgenda(cfgSnap.exists() ? cfgSnap.data() : DEFAULT_CONFIG_AGENDA);
      if (currentOcc >= cfg.vagasPorHorario) {
        throw new Error('Horário já atingiu o limite de vagas para reativar este agendamento.');
      }
      if (usesTaxi && currentTaxiOcc >= cfg.vagasTaxiPorHorario) {
        throw new Error('O Táxi Pet deste horário já está ocupado por outro agendamento.');
      }
      tx.set(slotRef, {
        data: appt.data,
        horario: appt.horario,
        ocupadas: currentOcc + 1,
        taxisOcupados: currentTaxiOcc + (usesTaxi ? 1 : 0),
        ultimoAgendamentoId: String(appointmentId),
        atualizadoEm: nowIso,
      });
    }

    tx.update(apptRef, {
      status: nextStatus,
      atualizadoEm: nowIso,
    });
  });
}

/**
 * Consolida a carteira de clientes a partir do histórico de agendamentos
 * Destaca tutores cujo último agendamento (não cancelado) foi há mais de 20 dias
 */
function computeClientsSummary(appointments = []) {
  const byPhone = new Map();
  const todayNoon = parseLocalIsoDate(toLocalIsoDate(new Date())).getTime();

  appointments.forEach((appt) => {
    const phoneKey = normalizePhoneDigits(appt.tutorWhatsapp) || `sem-tel-${appt.id}`;
    if (!byPhone.has(phoneKey)) {
      byPhone.set(phoneKey, {
        phoneKey,
        tutorNome: appt.tutorNome || 'Tutor',
        tutorWhatsapp: phoneKey,
        tutorWhatsappDisplay: formatPhoneDisplay(phoneKey),
        petsMap: new Map(),
        totalVisitas: 0,
        totalInvestido: 0,
        ultimaData: null,
        ultimoPet: appt.petNome || 'pet',
        historico: [],
      });
    }

    const client = byPhone.get(phoneKey);
    if (appt.tutorNome) client.tutorNome = appt.tutorNome;
    if (appt.petNome) {
      client.petsMap.set(appt.petNome.toLowerCase(), {
        nome: appt.petNome,
        porte: appt.porteLabel || appt.porte || 'P',
        obs: appt.petObs || '',
      });
    }

    client.historico.push(appt);

    if (appt.status !== 'Cancelado') {
      client.totalVisitas += 1;
      client.totalInvestido += Number(appt.valorTotal) || 0;
      if (!client.ultimaData || appt.data > client.ultimaData) {
        client.ultimaData = appt.data;
        client.ultimoPet = appt.petNome || client.ultimoPet;
      }
    }
  });

  const result = [];
  byPhone.forEach((c) => {
    c.historico.sort((a, b) => `${b.data} ${b.horario}`.localeCompare(`${a.data} ${a.horario}`));
    const pets = Array.from(c.petsMap.values());
    let diasSemAgendar = null;
    if (c.ultimaData) {
      const lastTime = parseLocalIsoDate(c.ultimaData).getTime();
      diasSemAgendar = Math.floor((todayNoon - lastTime) / 86400000);
    }

    result.push({
      phoneKey: c.phoneKey,
      tutorNome: c.tutorNome,
      tutorWhatsapp: c.tutorWhatsapp,
      tutorWhatsappDisplay: c.tutorWhatsappDisplay,
      pets,
      ultimoPet: c.ultimoPet,
      totalVisitas: c.totalVisitas,
      totalInvestido: c.totalInvestido,
      ultimaData: c.ultimaData,
      diasSemAgendar,
      inativoMaisDe20Dias: diasSemAgendar !== null && diasSemAgendar > 20,
      historico: c.historico,
    });
  });

  // Ordena priorizando clientes inativos (+20 dias) no topo, depois por maior número de dias
  result.sort((a, b) => {
    if (a.inativoMaisDe20Dias !== b.inativoMaisDe20Dias) {
      return a.inativoMaisDe20Dias ? -1 : 1;
    }
    return (b.diasSemAgendar ?? -999) - (a.diasSemAgendar ?? -999);
  });

  return result;
}

/* ==========================================================================
   Autenticação do Painel Admin (Firebase Auth + Rate Limit + TOFU Allowlist)
   ========================================================================== */

function readLoginGuard() {
  return readJsonStorage(STORAGE_KEYS.LOGIN_GUARD, { attempts: 0, lockedUntil: 0 });
}

function assertLoginNotRateLimited() {
  const guard = readLoginGuard();
  const now = Date.now();
  if (guard.lockedUntil && guard.lockedUntil > now) {
    const secs = Math.max(1, Math.ceil((guard.lockedUntil - now) / 1000));
    throw new Error(
      `Muitas tentativas de login. Aguarde ${secs}s antes de tentar novamente.`
    );
  }
}

function recordFailedLoginAttempt() {
  const guard = readLoginGuard();
  const now = Date.now();
  const baseAttempts = guard.lockedUntil && guard.lockedUntil <= now ? 0 : Number(guard.attempts) || 0;
  const nextAttempts = baseAttempts + 1;
  const lockedUntil = nextAttempts >= LOGIN_MAX_ATTEMPTS ? now + LOGIN_LOCKOUT_MS : 0;
  writeJsonStorage(STORAGE_KEYS.LOGIN_GUARD, {
    attempts: nextAttempts >= LOGIN_MAX_ATTEMPTS ? 0 : nextAttempts,
    lockedUntil,
  });
}

function clearLoginAttempts() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEYS.LOGIN_GUARD);
  } catch (_) {}
}

/**
 * No primeiro login real no Firebase, vincula atomicamente o UID do proprietário em
 * `/admins/{uid}` + `/config_agenda/security` para bloquear qualquer escalonamento futuro.
 */
async function ensureFirstAdminSecurityLock(user) {
  if (!firebaseCtx || !user || !user.uid || user.isDemo) return;
  try {
    const { db, firestoreMod } = firebaseCtx;
    const secRef = firestoreMod.doc(db, 'config_agenda', 'security');
    const secSnap = await firestoreMod.getDoc(secRef);
    if (secSnap.exists()) return;

    const adminRef = firestoreMod.doc(db, 'admins', user.uid);
    const nowIso = new Date().toISOString();
    const batch = firestoreMod.writeBatch(db);
    batch.set(adminRef, {
      uid: user.uid,
      email: String(user.email || '').slice(0, 120),
      criadoEm: nowIso,
    });
    batch.set(secRef, {
      enforceAllowlist: true,
      ownerUid: user.uid,
      atualizadoEm: nowIso,
    });
    await batch.commit();
  } catch (_) {
    // Caso já esteja travado para outro admin, as Security Rules negarão a leitura/escrita subsequente normalmente
  }
}

function readValidDemoSession() {
  const session = readJsonStorage(STORAGE_KEYS.AUTH_SESSION, null);
  if (!session || typeof session !== 'object') return null;
  if (session.expiresAt && Number(session.expiresAt) <= Date.now()) {
    try {
      localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
    } catch (_) {}
    return null;
  }
  return session;
}

async function signInAdmin(email, password) {
  assertLoginNotRateLimited();

  const ctx = await initBackend();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPass = String(password || '');

  if (!cleanEmail || !cleanEmail.includes('@') || cleanPass.length < 6) {
    recordFailedLoginAttempt();
    throw new Error('E-mail ou senha inválidos.');
  }

  if (ctx.isDemoMode) {
    if (
      cleanEmail === DEMO_ADMIN_CREDENTIALS.email.toLowerCase() &&
      cleanPass === DEMO_ADMIN_CREDENTIALS.password
    ) {
      clearLoginAttempts();
      const demoUser = {
        uid: 'demo-admin-uid',
        email: DEMO_ADMIN_CREDENTIALS.email,
        displayName: DEMO_ADMIN_CREDENTIALS.displayName,
        isDemo: true,
        expiresAt: Date.now() + DEMO_SESSION_TTL_MS,
      };
      writeJsonStorage(STORAGE_KEYS.AUTH_SESSION, demoUser);
      notifyLocalSubscribers('auth');
      return demoUser;
    }
    recordFailedLoginAttempt();
    throw new Error('E-mail ou senha inválidos.');
  }

  const { auth, authMod } = firebaseCtx;
  try {
    const cred = await authMod.signInWithEmailAndPassword(auth, cleanEmail, cleanPass);
    clearLoginAttempts();
    const authUser = {
      uid: cred.user.uid,
      email: cred.user.email,
      displayName: cred.user.displayName || cred.user.email,
      isDemo: false,
    };
    await ensureFirstAdminSecurityLock(authUser);
    return authUser;
  } catch (err) {
    recordFailedLoginAttempt();
    const code = String(err?.code || '');
    if (code === 'auth/too-many-requests') {
      throw new Error(
        'Acesso temporariamente bloqueado por excesso de tentativas. Aguarde alguns minutos.'
      );
    }
    if (code === 'auth/network-request-failed') {
      throw new Error('Falha de conexão de rede ao autenticar. Tente novamente.');
    }
    // Mensagem genérica unificada (impede enumeração de e-mails cadastrados)
    throw new Error('E-mail ou senha inválidos.');
  }
}

async function signOutAdmin() {
  const ctx = await initBackend();
  if (ctx.isDemoMode) {
    try {
      localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
    } catch (_) {}
    notifyLocalSubscribers('auth');
    return;
  }

  const { auth, authMod } = firebaseCtx;
  await authMod.signOut(auth);
}

function subscribeAdminAuth(callback) {
  let cancelled = false;
  let unsub = null;

  initBackend().then((ctx) => {
    if (cancelled) return;

    if (ctx.isDemoMode) {
      const emit = () => {
        if (cancelled) return;
        const user = readValidDemoSession();
        callback(user, { isDemoMode: true });
      };
      emit();
      const listener = (topic) => {
        if (topic === 'all' || topic === 'auth') emit();
      };
      localSubscribers.add(listener);
      unsub = () => localSubscribers.delete(listener);
      return;
    }

    const { auth, authMod } = firebaseCtx;
    unsub = authMod.onAuthStateChanged(auth, (user) => {
      if (cancelled) return;
      if (!user) {
        callback(null, { isDemoMode: false });
      } else {
        const authUser = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || user.email,
          isDemo: false,
        };
        void ensureFirstAdminSecurityLock(authUser);
        callback(authUser, { isDemoMode: false });
      }
    });
  });

  return () => {
    cancelled = true;
    if (unsub) unsub();
  };
}

function resetDemoData() {
  if (hasRealFirebaseKeys(FIREBASE_CONFIG)) return;
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(STORAGE_KEYS.SEEDED);
  localStorage.removeItem(STORAGE_KEYS.CONFIG);
  localStorage.removeItem(STORAGE_KEYS.HORARIOS_OCUPADOS);
  localStorage.removeItem(STORAGE_KEYS.APPOINTMENTS);
  localStorage.removeItem(STORAGE_KEYS.BOOKING_GUARD);
  localStorage.removeItem(STORAGE_KEYS.LOGIN_GUARD);
  ensureDemoSeedData();
  notifyLocalSubscribers('all');
}

const isProductionFirebaseConfigured = hasRealFirebaseKeys(FIREBASE_CONFIG);

window.PetVillaDB = {
  FIREBASE_CDN_VERSION,
  FIREBASE_CONFIG,
  WEB3FORMS_ACCESS_KEY,
  DEMO_ADMIN_CREDENTIALS: isProductionFirebaseConfigured ? null : DEMO_ADMIN_CREDENTIALS,
  OFFICIAL_SERVICES_CATALOG,
  DEFAULT_CONFIG_AGENDA,
  toLocalIsoDate,
  parseLocalIsoDate,
  addDaysIso,
  formatDateBR,
  buildSlotKey,
  computeTaxiPickupTime,
  computeTaxiPickupWindow,
  formatMoneyBR,
  calculatePixSplit,
  generatePixBrCode,
  normalizePhoneDigits,
  formatPhoneDisplay,
  generateProtocol,
  getNextOpenDate,
  hasRealFirebaseKeys,
  initBackend,
  getConfigAgenda,
  subscribeConfigAgenda,
  saveConfigAgenda,
  getDateAvailability,
  subscribeDateAvailability,
  createPublicAppointment,
  subscribeAllAppointments,
  updateAppointmentStatus,
  computeClientsSummary,
  signInAdmin,
  signOutAdmin,
  subscribeAdminAuth,
  resetDemoData,
};
})();
