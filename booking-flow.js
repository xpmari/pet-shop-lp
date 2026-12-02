/**
 * PET VILLA — Fluxo de Agendamento Online em Tempo Real (Firebase v11 / Modo Demonstração)
 * Conecta o simulador existente ao Firestore (ou localStorage) sem alterar o layout do simulador.
 */

(() => {
const {
  WEB3FORMS_ACCESS_KEY,
  initBackend,
  getConfigAgenda,
  subscribeConfigAgenda,
  subscribeDateAvailability,
  createPublicAppointment,
  getNextOpenDate,
  computeTaxiPickupTime,
  computeTaxiPickupWindow,
  toLocalIsoDate,
  parseLocalIsoDate,
  formatDateBR,
  formatPhoneDisplay,
  formatMoneyBR,
  calculatePixSplit,
} = window.PetVillaDB;

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

let currentConfig = null;
let isDemoModeActive = true;
let selectedDate = '';
let selectedTime = '';
let latestSlotsReport = null;
let unsubDateAvailability = null;
let isSubmitting = false;
let latestPixCode = '';
let copyFeedbackTimer = null;

function escapeHtml(raw) {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBRL(val) {
  return `R$ ${Number(val) || 0}`;
}

function formatExactMoney(val) {
  if (typeof formatMoneyBR === 'function') return formatMoneyBR(val);
  const num = Math.round((Number(val) + Number.EPSILON) * 100) / 100;
  return `R$ ${(Number.isFinite(num) ? num : 0).toFixed(2).replace('.', ',')}`;
}

/**
 * Monta e envia silenciosamente (em segundo plano, sem travar a tela do tutor)
 * o aviso de novo agendamento por e-mail via Web3Forms.
 * Se `WEB3FORMS_ACCESS_KEY` estiver vazia, retorna imediatamente sem erro.
 */
function buildOwnerNotificationPayload(savedAppt, snap, accessKey) {
  const studioName = snap?.studioName || 'Pet Villa';
  const dataBR = formatDateBR(savedAppt.data);
  const adminPanelUrl =
    typeof window !== 'undefined' &&
    window.location?.origin &&
    window.location.origin !== 'null'
      ? `${window.location.origin}/admin.html`
      : 'admin.html';

  const petInfo = `${savedAppt.petNome} · Porte ${savedAppt.porteLabel}${
    savedAppt.petObs ? ` · ${savedAppt.petObs}` : ' · Sem observações'
  }`;
  const tutorInfo = `${savedAppt.tutorNome} · WhatsApp: ${formatPhoneDisplay(
    savedAppt.tutorWhatsapp
  )}`;
  const dateTimeInfo = `${dataBR} às ${savedAppt.horario} (Protocolo #${savedAppt.protocolo})`;

  const taxiLines = savedAppt.temTaxiPet
    ? [
        `🚐 Táxi Pet: buscar às ~${savedAppt.horarioBusca} em ${savedAppt.enderecoTaxi}${
          savedAppt.referenciaTaxi ? ` (${savedAppt.referenciaTaxi})` : ''
        }`,
      ]
    : [];

  const svcList = (savedAppt.servicos || [])
    .map((s) => `  - ${s.titulo} (${formatExactMoney(s.preco)})`)
    .join('\n');

  const pct = Number(savedAppt.sinalPercentual) || 30;
  const restPct = Math.max(0, 100 - pct);
  const pricingSummary = savedAppt.requerSinal
    ? [
        `  Valor total: ${formatExactMoney(savedAppt.valorTotal)}`,
        `  Sinal de ${pct}% via Pix: ${formatExactMoney(savedAppt.valorSinal)}`,
        `  Restante na retirada (${restPct}%): ${formatExactMoney(savedAppt.valorRestante)}`,
      ].join('\n')
    : `  Valor total: ${formatExactMoney(savedAppt.valorTotal)}`;

  const emailBody = [
    `Novo agendamento recebido no simulador da ${studioName}!`,
    '',
    `• Pet: ${petInfo}`,
    `• Tutor: ${tutorInfo}`,
    `• Data e Horário: ${dateTimeInfo}`,
    ...taxiLines.map((line) => `• ${line}`),
    `• Serviços:`,
    svcList,
    pricingSummary,
    `• Status: ${savedAppt.status}`,
    '',
    `Gerenciar pedido no painel:`,
    adminPanelUrl,
  ].join('\n');

  return {
    access_key: accessKey,
    subject: `🐾 Novo Agendamento: ${savedAppt.petNome} - ${dataBR} às ${savedAppt.horario}`,
    from_name: studioName,
    botcheck: '',
    message: emailBody,
  };
}

function sendOwnerEmailNotificationSilently(savedAppt, snap) {
  try {
    const rawKey = window.PetVillaDB?.WEB3FORMS_ACCESS_KEY ?? WEB3FORMS_ACCESS_KEY ?? '';
    const accessKey = String(rawKey).trim();
    if (!accessKey || typeof fetch !== 'function') return;

    const payload = buildOwnerNotificationPayload(savedAppt, snap, accessKey);

    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // Falha silenciosa em segundo plano para nunca impactar a experiência do tutor
    });
  } catch (_) {
    // Ignora erros inesperados silenciosamente
  }
}

function applyPhoneMask(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : '';
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function buildOptionalWhatsAppReceiptUrl(savedAppt, whatsappLoja) {
  const cleanStorePhone = String(whatsappLoja || '5561999999999').replace(/\D/g, '');
  const svcLines = (savedAppt.servicos || [])
    .map((s) => `  • ${s.titulo} (${formatBRL(s.preco)})`)
    .join('\n');

  const taxiLines = savedAppt.temTaxiPet
    ? [
        `*🚐 Táxi Pet (Busca prevista):* ~${savedAppt.horarioBusca} (chegar pronto ~10 min antes)`,
        `*📍 Endereço:* ${savedAppt.enderecoTaxi}${
          savedAppt.referenciaTaxi ? ` (${savedAppt.referenciaTaxi})` : ''
        }`,
      ]
    : [];

  if (savedAppt.requerSinal) {
    const pct = Number(savedAppt.sinalPercentual) || 30;
    const restPct = Math.max(0, 100 - pct);
    const msg = [
      `Olá! Fiz minha pré-reserva no site da Pet Villa e estou enviando o comprovante do sinal Pix 🐾`,
      '',
      `*Protocolo:* #${savedAppt.protocolo}`,
      `*Pet:* ${savedAppt.petNome} (Porte ${savedAppt.porteLabel})`,
      `*Horário na loja:* ${formatDateBR(savedAppt.data)} às ${savedAppt.horario}`,
      ...taxiLines,
      savedAppt.petObs ? `*Obs:* ${savedAppt.petObs}` : null,
      `*Tutor(a):* ${savedAppt.tutorNome}`,
      `*Serviços:*`,
      svcLines,
      `*Valor total:* ${formatExactMoney(savedAppt.valorTotal)}`,
      `*💠 Sinal de ${pct}% via Pix:* ${formatExactMoney(savedAppt.valorSinal)}`,
      `*Restante na retirada (${restPct}%):* ${formatExactMoney(savedAppt.valorRestante)}`,
      '',
      `Segue o comprovante do sinal Pix para confirmar meu horário!`,
    ]
      .filter(Boolean)
      .join('\n');

    return `https://wa.me/${cleanStorePhone}?text=${encodeURIComponent(msg)}`;
  }

  const msg = [
    `Olá! Acabei de agendar pelo site da Pet Villa 🐾`,
    '',
    `*Protocolo:* #${savedAppt.protocolo}`,
    `*Banho na loja:* ${formatDateBR(savedAppt.data)} às ${savedAppt.horario}`,
    ...taxiLines,
    `*Pet:* ${savedAppt.petNome} (Porte ${savedAppt.porteLabel})`,
    savedAppt.petObs ? `*Obs:* ${savedAppt.petObs}` : null,
    `*Tutor(a):* ${savedAppt.tutorNome}`,
    `*Serviços:*`,
    svcLines,
    `*Total estimado:* ${formatExactMoney(savedAppt.valorTotal)}`,
  ]
    .filter(Boolean)
    .join('\n');

  return `https://wa.me/${cleanStorePhone}?text=${encodeURIComponent(msg)}`;
}

function syncModalPixBanner(snap) {
  const bannerEl = document.getElementById('booking-pkg-pix-banner');
  const textEl = document.getElementById('booking-pkg-pix-text');
  if (!bannerEl) return;

  const isPixActive = currentConfig?.sinalAtivo !== false;
  if (!isPixActive || !snap || !snap.totalValue) {
    bannerEl.hidden = true;
    return;
  }

  const pct = Number(currentConfig?.sinalPercentual) || 30;
  const split =
    typeof calculatePixSplit === 'function'
      ? calculatePixSplit(snap.totalValue, pct)
      : {
          percentual: pct,
          restantePercentual: Math.max(0, 100 - pct),
          valorSinal: Math.round((snap.totalValue * (pct / 100) + Number.EPSILON) * 100) / 100,
          valorRestante:
            Math.round((snap.totalValue * (1 - pct / 100) + Number.EPSILON) * 100) / 100,
        };

  bannerEl.hidden = false;
  if (textEl) {
    textEl.innerHTML = `💠 <strong>Sinal de ${escapeHtml(
      split.percentual
    )}% agora via Pix:</strong> ${escapeHtml(
      formatExactMoney(split.valorSinal)
    )} · <strong>Restante na retirada (${escapeHtml(
      split.restantePercentual
    )}%):</strong> ${escapeHtml(formatExactMoney(split.valorRestante))}`;
  }
}

function renderQuickDates() {
  const wrap = document.getElementById('booking-quick-dates');
  if (!wrap || !currentConfig) return;

  const openDays = currentConfig.diasFuncionamento || [2, 3, 4, 5, 6];
  const blockedSet = new Set(currentConfig.datasBloqueadas || []);
  const today = new Date();
  const todayIso = toLocalIsoDate(today);
  const tomorrowIso = toLocalIsoDate(
    new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, 12, 0, 0)
  );

  const pills = [];
  for (let offset = 0; offset < 21 && pills.length < 5; offset += 1) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset, 12, 0, 0);
    const iso = toLocalIsoDate(dt);
    if (!openDays.includes(dt.getDay()) || blockedSet.has(iso)) continue;

    let prefix = WEEKDAY_SHORT[dt.getDay()];
    if (iso === todayIso) prefix = 'Hoje';
    else if (iso === tomorrowIso) prefix = 'Amanhã';

    const dayMonth = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
    pills.push({ iso, label: `${prefix} · ${dayMonth}` });
  }

  wrap.innerHTML = pills
    .map(
      (p) => `
      <button
        type="button"
        class="booking-day-chip ${p.iso === selectedDate ? 'is-active' : ''}"
        data-date-chip="${escapeHtml(p.iso)}"
      >
        ${escapeHtml(p.label)}
      </button>
    `
    )
    .join('');
}

function renderSlotsGrid(report) {
  latestSlotsReport = report;
  const grid = document.getElementById('booking-slots-grid');
  const closedBanner = document.getElementById('booking-closed-banner');
  const captionEl = document.getElementById('booking-slots-caption');
  const pickupPreviewEl = document.getElementById('booking-pickup-preview');
  if (!grid) return;

  const snap = window.__petVillaSimulator?.getSelectionSnapshot?.();
  const wantsTaxi = Boolean(snap?.temTaxiPet);

  const isSlotUsable = (s) => (wantsTaxi ? s.availableWithTaxi : s.available);
  const openSlotsCount = report.slots.filter(isSlotUsable).length;

  if (!report.isOpenWeekday || report.isDateBlocked) {
    if (closedBanner) {
      closedBanner.hidden = false;
      closedBanner.textContent = report.isDateBlocked
        ? `Data bloqueada pelo estúdio${report.blockedReason ? ` (${report.blockedReason})` : ''}. Escolha outro dia acima.`
        : 'O estúdio não abre neste dia da semana. Escolha um dos dias disponíveis acima.';
    }
    if (captionEl) captionEl.textContent = 'Indisponível nesta data';
  } else {
    if (closedBanner) closedBanner.hidden = true;
    if (captionEl) {
      captionEl.textContent =
        openSlotsCount > 0
          ? `${openSlotsCount} ${openSlotsCount === 1 ? 'horário livre' : 'horários livres'}${
              wantsTaxi ? ' c/ Táxi Pet' : ''
            }`
          : wantsTaxi
            ? 'Sem rotas livres de Táxi Pet neste dia'
            : 'Todos os horários preenchidos neste dia';
    }
  }

  // Se o horário selecionado ficou lotado, bloqueado ou sem Táxi Pet disponível, limpa a seleção
  if (selectedTime) {
    const chosen = report.slots.find((s) => s.time === selectedTime);
    if (!chosen || !isSlotUsable(chosen)) {
      selectedTime = '';
    }
  }

  // Se nenhum horário estiver selecionado ainda, pré-seleciona o primeiro livre compatível
  if (!selectedTime) {
    const firstAvailable = report.slots.find(isSlotUsable);
    if (firstAvailable) {
      selectedTime = firstAvailable.time;
    }
  }

  grid.innerHTML = report.slots
    .map((slot) => {
      const usable = isSlotUsable(slot);
      const isSelected = usable && slot.time === selectedTime;
      let stateClass = '';
      if (!usable) {
        stateClass = slot.isFull || (wantsTaxi && slot.isTaxiFull) ? 'is-full' : 'is-blocked';
      } else if (isSelected) {
        stateClass = 'is-selected';
      }

      const metaText = wantsTaxi ? slot.taxiReasonLabel : slot.reasonLabel;
      const safeTime = escapeHtml(slot.time);
      const safeMeta = escapeHtml(metaText);

      return `
        <button
          type="button"
          class="booking-slot-btn ${stateClass}"
          data-slot-time="${safeTime}"
          role="radio"
          aria-checked="${isSelected}"
          ${usable ? '' : 'disabled aria-disabled="true"'}
        >
          <span class="booking-slot-btn__time">${safeTime}</span>
          <span class="booking-slot-btn__meta">${safeMeta}</span>
        </button>
      `;
    })
    .join('');

  if (pickupPreviewEl) {
    const activeSlot = selectedTime ? report.slots.find((s) => s.time === selectedTime) : null;
    if (wantsTaxi && activeSlot && isSlotUsable(activeSlot)) {
      pickupPreviewEl.hidden = false;
      pickupPreviewEl.innerHTML = `🚐 <strong>Rota programada:</strong> banho às <strong>${escapeHtml(
        activeSlot.time
      )}</strong> na loja · motorista passa no seu endereço por volta das <strong>${escapeHtml(
        activeSlot.pickupTime
      )}</strong> (janela ${escapeHtml(activeSlot.pickupWindow)}).`;
    } else {
      pickupPreviewEl.hidden = true;
      pickupPreviewEl.textContent = '';
    }
  }
}

function selectBookingDate(nextDateIso) {
  if (!nextDateIso) return;
  selectedDate = nextDateIso;

  const dateInput = document.getElementById('booking-date-input');
  if (dateInput && dateInput.value !== nextDateIso) {
    dateInput.value = nextDateIso;
  }

  renderQuickDates();

  if (unsubDateAvailability) {
    unsubDateAvailability();
    unsubDateAvailability = null;
  }

  const captionEl = document.getElementById('booking-slots-caption');
  if (captionEl) captionEl.textContent = 'Consultando vagas...';

  unsubDateAvailability = subscribeDateAvailability(nextDateIso, (report) => {
    renderSlotsGrid(report);
  });
}

function showFormError(msg) {
  const errEl = document.getElementById('booking-form-error');
  if (!errEl) return;
  if (!msg) {
    errEl.hidden = true;
    errEl.textContent = '';
    return;
  }
  errEl.textContent = msg;
  errEl.hidden = false;
}

async function openBookingModal() {
  const snap = window.__petVillaSimulator?.getSelectionSnapshot?.();
  if (!snap || !snap.servicos || snap.servicos.length === 0) return;

  const modal = document.getElementById('booking-modal');
  const formStep = document.getElementById('booking-step-form');
  const successStep = document.getElementById('booking-step-success');
  const demoBadge = document.getElementById('booking-demo-badge');
  if (!modal) return;

  const ctx = await initBackend();
  isDemoModeActive = ctx.isDemoMode;
  currentConfig = await getConfigAgenda();

  if (demoBadge) {
    demoBadge.hidden = !ctx.isDemoMode;
  }

  // Preenche o banner de resumo do pacote escolhido no simulador
  const porteEl = document.getElementById('booking-pkg-porte');
  const servicesEl = document.getElementById('booking-pkg-services');
  const totalEl = document.getElementById('booking-pkg-total');
  const durEl = document.getElementById('booking-pkg-duration');

  if (porteEl) porteEl.textContent = `Porte ${snap.porteLabel} (${snap.weightRange})`;
  if (servicesEl) servicesEl.textContent = snap.servicos.map((s) => s.titulo).join(' + ');
  if (totalEl) totalEl.textContent = formatExactMoney(snap.totalValue);
  if (durEl) durEl.textContent = snap.durationLabel;
  syncModalPixBanner(snap);

  // Sincroniza campos e aviso de antecedência do Táxi Pet
  const taxiNotice = document.getElementById('booking-taxi-time-notice');
  const taxiGroup = document.getElementById('booking-taxi-group');
  const modalTaxiAddr = document.getElementById('booking-taxi-address');
  const modalTaxiRef = document.getElementById('booking-taxi-ref');
  const leadMins = currentConfig?.antecedenciaTaxiMinutos || 40;

  if (taxiNotice) {
    taxiNotice.hidden = !snap.temTaxiPet;
    if (snap.temTaxiPet) {
      taxiNotice.innerHTML = `🚐 <strong>Com Táxi Pet:</strong> o horário abaixo é o início do banho na loja. Nosso motorista chega no seu endereço <strong>~${escapeHtml(
        leadMins
      )} min antes</strong> (ex: banho às 10:30 → busca às ${escapeHtml(
        computeTaxiPickupTime('10:30', leadMins)
      )}) para buscar o pet e voltar a tempo!`;
    }
  }
  if (taxiGroup) {
    taxiGroup.hidden = !snap.temTaxiPet;
  }
  if (modalTaxiAddr) {
    modalTaxiAddr.value = snap.enderecoTaxi || '';
    modalTaxiAddr.required = Boolean(snap.temTaxiPet);
  }
  if (modalTaxiRef) {
    modalTaxiRef.value = snap.referenciaTaxi || '';
  }

  showFormError('');
  if (formStep) formStep.hidden = false;
  if (successStep) successStep.hidden = true;

  const todayIso = toLocalIsoDate(new Date());
  const dateInput = document.getElementById('booking-date-input');
  if (dateInput) {
    dateInput.min = todayIso;
  }

  const initialDate =
    selectedDate && selectedDate >= todayIso
      ? selectedDate
      : getNextOpenDate(currentConfig, new Date());

  selectBookingDate(initialDate);

  modal.hidden = false;
  document.body.classList.add('is-modal-open');
}

function closeBookingModal() {
  const modal = document.getElementById('booking-modal');
  if (!modal || modal.hidden) return;

  modal.hidden = true;
  document.body.classList.remove('is-modal-open');

  if (unsubDateAvailability) {
    unsubDateAvailability();
    unsubDateAvailability = null;
  }
}

function resetCopyPixButtonState() {
  const copyBtn = document.getElementById('btn-copy-pix-code');
  const copyLabel = document.getElementById('btn-copy-pix-label');
  const copyIcon = document.getElementById('btn-copy-pix-icon');
  if (copyFeedbackTimer) {
    clearTimeout(copyFeedbackTimer);
    copyFeedbackTimer = null;
  }
  if (copyBtn) copyBtn.classList.remove('is-copied');
  if (copyLabel) copyLabel.textContent = 'Copiar Código Pix';
  if (copyIcon) copyIcon.textContent = '⧉';
}

async function handleCopyPixCode() {
  const codeArea = document.getElementById('receipt-pix-code');
  const code = latestPixCode || codeArea?.value || '';
  if (!code) return;

  let copied = false;
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(code);
      copied = true;
    } catch (_) {
      copied = false;
    }
  }

  if (!copied && codeArea) {
    try {
      codeArea.focus();
      codeArea.select();
      codeArea.setSelectionRange(0, code.length);
      copied = document.execCommand('copy');
    } catch (_) {
      copied = false;
    }
  }

  const copyBtn = document.getElementById('btn-copy-pix-code');
  const copyLabel = document.getElementById('btn-copy-pix-label');
  const copyIcon = document.getElementById('btn-copy-pix-icon');

  if (copyBtn) copyBtn.classList.add('is-copied');
  if (copyLabel) copyLabel.textContent = 'Copiado!';
  if (copyIcon) copyIcon.textContent = '✓';

  if (copyFeedbackTimer) clearTimeout(copyFeedbackTimer);
  copyFeedbackTimer = setTimeout(() => {
    resetCopyPixButtonState();
  }, 2600);
}

function showSuccessStep(savedAppt, snap) {
  const formStep = document.getElementById('booking-step-form');
  const successStep = document.getElementById('booking-step-success');
  if (formStep) formStep.hidden = true;
  if (successStep) successStep.hidden = false;

  const needsPix = Boolean(savedAppt.requerSinal && savedAppt.pixCopiaECola);
  const pct = Number(savedAppt.sinalPercentual) || 30;
  const restPct = Math.max(0, 100 - pct);

  const iconEl = document.getElementById('booking-success-icon');
  const eyebrowEl = document.getElementById('booking-success-eyebrow');
  const titleEl = document.getElementById('booking-success-title');
  const subEl = document.getElementById('booking-success-sub');
  const pixCardEl = document.getElementById('receipt-pix-card');
  const pixTotalEl = document.getElementById('receipt-pix-total');
  const pixSigLabelEl = document.getElementById('receipt-pix-signal-label');
  const pixSigValueEl = document.getElementById('receipt-pix-signal-value');
  const pixRestLabelEl = document.getElementById('receipt-pix-rest-label');
  const pixRestEl = document.getElementById('receipt-pix-rest');
  const pixCodeEl = document.getElementById('receipt-pix-code');

  if (needsPix) {
    latestPixCode = savedAppt.pixCopiaECola;
    resetCopyPixButtonState();
    if (iconEl) {
      iconEl.textContent = '💠';
      iconEl.classList.add('is-pix-pending');
    }
    if (eyebrowEl) eyebrowEl.textContent = 'Pré-reserva · Aguardando sinal Pix';
    if (titleEl) titleEl.textContent = 'Horário pré-reservado!';
    if (subEl) {
      subEl.textContent = `Pague o sinal de ${pct}% (${formatExactMoney(
        savedAppt.valorSinal
      )}) via Pix Copia e Cola abaixo e envie o comprovante no WhatsApp para confirmar sua vaga.`;
    }
    if (pixCardEl) pixCardEl.hidden = false;
    if (pixTotalEl) pixTotalEl.textContent = formatExactMoney(savedAppt.valorTotal);
    if (pixSigLabelEl) pixSigLabelEl.textContent = `Sinal de ${pct}% agora`;
    if (pixSigValueEl) pixSigValueEl.textContent = formatExactMoney(savedAppt.valorSinal);
    if (pixRestLabelEl) pixRestLabelEl.textContent = `Restante na retirada (${restPct}%)`;
    if (pixRestEl) pixRestEl.textContent = formatExactMoney(savedAppt.valorRestante);
    if (pixCodeEl) pixCodeEl.value = savedAppt.pixCopiaECola;
  } else {
    latestPixCode = '';
    if (iconEl) {
      iconEl.textContent = '✓';
      iconEl.classList.remove('is-pix-pending');
    }
    if (eyebrowEl) eyebrowEl.textContent = 'Vaga reservada na agenda';
    if (titleEl) titleEl.textContent = 'Pronto, marcado!';
    if (subEl) {
      subEl.textContent =
        'Seu horário já foi registrado automaticamente na recepção da Pet Villa.';
    }
    if (pixCardEl) pixCardEl.hidden = true;
  }

  const protoEl = document.getElementById('receipt-protocol');
  const dtEl = document.getElementById('receipt-datetime');
  const petEl = document.getElementById('receipt-pet');
  const svcEl = document.getElementById('receipt-services');
  const tutorEl = document.getElementById('receipt-tutor');
  const totalEl = document.getElementById('receipt-total');
  const taxiRowEl = document.getElementById('receipt-taxi-pickup-row');
  const taxiPickupEl = document.getElementById('receipt-taxi-pickup');
  const taxiAddrEl = document.getElementById('receipt-taxi-address');
  const waBtn = document.getElementById('booking-wa-receipt-btn');
  const waLabel = document.getElementById('booking-wa-receipt-label');
  const crmDemoLink = document.getElementById('booking-open-crm-demo');
  if (crmDemoLink) crmDemoLink.hidden = !isDemoModeActive;

  if (protoEl) protoEl.textContent = `#${savedAppt.protocolo}`;
  if (dtEl) dtEl.textContent = `${formatDateBR(savedAppt.data)} às ${savedAppt.horario}`;
  if (petEl) {
    petEl.textContent = `${savedAppt.petNome} · Porte ${savedAppt.porteLabel}${
      savedAppt.petObs ? ` (${savedAppt.petObs})` : ''
    }`;
  }
  if (taxiRowEl) {
    if (savedAppt.temTaxiPet) {
      const lead = currentConfig?.antecedenciaTaxiMinutos || 40;
      const win = computeTaxiPickupWindow(savedAppt.horario, lead);
      taxiRowEl.hidden = false;
      if (taxiPickupEl) {
        taxiPickupEl.textContent = `Motorista passa às ~${savedAppt.horarioBusca} (janela ${win})`;
      }
      if (taxiAddrEl) {
        taxiAddrEl.textContent = `📍 ${savedAppt.enderecoTaxi}${
          savedAppt.referenciaTaxi ? ` · ${savedAppt.referenciaTaxi}` : ''
        }`;
      }
    } else {
      taxiRowEl.hidden = true;
    }
  }
  if (svcEl) svcEl.textContent = savedAppt.servicosResumo;
  if (tutorEl) {
    tutorEl.textContent = `${savedAppt.tutorNome} · ${formatPhoneDisplay(savedAppt.tutorWhatsapp)}`;
  }
  if (totalEl) totalEl.textContent = formatExactMoney(savedAppt.valorTotal);

  if (waBtn) {
    const storePhone = currentConfig?.whatsappLoja || snap?.whatsappNumber || '5561999999999';
    waBtn.href = buildOptionalWhatsAppReceiptUrl(savedAppt, storePhone);
    waBtn.classList.toggle('is-primary-wa', needsPix);
    if (waLabel) {
      waLabel.textContent = needsPix
        ? 'Enviar Comprovante no WhatsApp'
        : 'Enviar comprovante no WhatsApp';
    }
  }

  const dialogEl = document.querySelector('.booking-modal__dialog');
  if (dialogEl) dialogEl.scrollTop = 0;
}

async function handleConfirmSubmit(event) {
  event.preventDefault();
  if (isSubmitting) return;

  showFormError('');
  const snap = window.__petVillaSimulator?.getSelectionSnapshot?.();
  if (!snap || !snap.servicos.length) {
    showFormError('Selecione pelo menos um serviço no simulador.');
    return;
  }

  if (!selectedDate) {
    showFormError('Escolha uma data para o atendimento.');
    return;
  }

  if (!selectedTime) {
    showFormError('Escolha um horário disponível.');
    return;
  }

  const slotInfo = latestSlotsReport?.slots?.find((s) => s.time === selectedTime);
  const slotUsable = snap.temTaxiPet ? slotInfo?.availableWithTaxi : slotInfo?.available;
  if (!slotInfo || !slotUsable) {
    showFormError(
      snap.temTaxiPet
        ? 'Este horário não comporta a rota do Táxi Pet. Escolha outro horário livre acima.'
        : 'Este horário não está mais disponível. Escolha outro horário livre.'
    );
    return;
  }

  const modalTaxiAddrEl = document.getElementById('booking-taxi-address');
  const modalTaxiRefEl = document.getElementById('booking-taxi-ref');
  const enderecoTaxi = snap.temTaxiPet
    ? (modalTaxiAddrEl?.value?.trim() || snap.enderecoTaxi?.trim() || '')
    : '';
  const referenciaTaxi = snap.temTaxiPet
    ? (modalTaxiRefEl?.value?.trim() || snap.referenciaTaxi?.trim() || '')
    : '';

  if (snap.temTaxiPet && enderecoTaxi.length < 6) {
    showFormError('Informe o endereço completo (quadra/rua e número) para o Táxi Pet buscar seu pet.');
    modalTaxiAddrEl?.focus();
    return;
  }

  const petNomeEl = document.getElementById('booking-pet-name');
  const petObsEl = document.getElementById('booking-pet-obs');
  const tutorNomeEl = document.getElementById('booking-tutor-name');
  const tutorPhoneEl = document.getElementById('booking-tutor-phone');

  const petNome = petNomeEl?.value?.trim() || '';
  const petObs = petObsEl?.value?.trim() || '';
  const tutorNome = tutorNomeEl?.value?.trim() || '';
  const tutorPhone = tutorPhoneEl?.value?.trim() || '';

  if (!petNome) {
    showFormError('Informe o nome do pet.');
    petNomeEl?.focus();
    return;
  }
  if (tutorNome.length < 2) {
    showFormError('Informe o seu nome completo.');
    tutorNomeEl?.focus();
    return;
  }
  if (tutorPhone.replace(/\D/g, '').length < 10) {
    showFormError('Informe o seu WhatsApp com DDD (ex: 61 99999-9999).');
    tutorPhoneEl?.focus();
    return;
  }

  const confirmBtn = document.getElementById('booking-confirm-btn');
  const confirmLabel = document.getElementById('booking-confirm-label');

  isSubmitting = true;
  if (confirmBtn) confirmBtn.disabled = true;
  if (confirmLabel) confirmLabel.textContent = 'Validando vaga e agendando...';

  try {
    const botcheckVal = document.getElementById('booking-website-hp')?.value || '';
    const saved = await createPublicAppointment({
      data: selectedDate,
      horario: selectedTime,
      porte: snap.porte,
      porteLabel: snap.porteLabel,
      servicos: snap.servicos,
      temTaxiPet: snap.temTaxiPet,
      enderecoTaxi,
      referenciaTaxi,
      valorTotal: snap.totalValue,
      duracaoMinutos: snap.totalMinutes,
      petNome,
      petObs,
      tutorNome,
      tutorWhatsapp: tutorPhone,
      botcheck: botcheckVal,
    });

    // Limpa apenas o nome do pet/obs para um eventual próximo pet do mesmo tutor
    if (petNomeEl) petNomeEl.value = '';
    if (petObsEl) petObsEl.value = '';
    selectedTime = '';

    showSuccessStep(saved, snap);

    // Dispara notificação por e-mail em segundo plano (se WEB3FORMS_ACCESS_KEY estiver configurada)
    sendOwnerEmailNotificationSilently(saved, snap);
  } catch (err) {
    showFormError(err?.message || 'Não foi possível concluir o agendamento. Tente novamente.');
  } finally {
    isSubmitting = false;
    if (confirmBtn) confirmBtn.disabled = false;
    if (confirmLabel) confirmLabel.textContent = 'Confirmar Agendamento';
  }
}

function initBookingFlow() {
  const summaryCta = document.getElementById('summary-whatsapp-cta');
  const mobileCta = document.getElementById('mobile-whatsapp-cta');
  const closeBtn = document.getElementById('booking-modal-close');
  const backdrop = document.getElementById('booking-modal-backdrop');
  const doneBtn = document.getElementById('booking-done-btn');
  const dateInput = document.getElementById('booking-date-input');
  const quickDatesWrap = document.getElementById('booking-quick-dates');
  const slotsGrid = document.getElementById('booking-slots-grid');
  const phoneInput = document.getElementById('booking-tutor-phone');
  const form = document.getElementById('booking-checkout-form');

  summaryCta?.addEventListener('click', (e) => {
    e.preventDefault();
    openBookingModal();
  });

  mobileCta?.addEventListener('click', (e) => {
    e.preventDefault();
    openBookingModal();
  });

  closeBtn?.addEventListener('click', closeBookingModal);
  backdrop?.addEventListener('click', closeBookingModal);
  doneBtn?.addEventListener('click', closeBookingModal);
  document.getElementById('btn-copy-pix-code')?.addEventListener('click', handleCopyPixCode);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeBookingModal();
  });

  dateInput?.addEventListener('change', (e) => {
    const val = e.target.value;
    if (val) {
      selectedTime = '';
      selectBookingDate(val);
    }
  });

  quickDatesWrap?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-date-chip]');
    if (!chip) return;
    const iso = chip.getAttribute('data-date-chip');
    if (iso && iso !== selectedDate) {
      selectedTime = '';
      selectBookingDate(iso);
    }
  });

  slotsGrid?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-slot-time]');
    if (!btn || btn.disabled) return;
    const chosen = btn.getAttribute('data-slot-time');
    if (!chosen) return;
    selectedTime = chosen;
    if (latestSlotsReport) renderSlotsGrid(latestSlotsReport);
    showFormError('');
  });

  phoneInput?.addEventListener('input', (e) => {
    e.target.value = applyPhoneMask(e.target.value);
  });

  // Sincronização bidirecional do endereço do Táxi Pet entre modal e simulador
  const modalTaxiAddr = document.getElementById('booking-taxi-address');
  const modalTaxiRef = document.getElementById('booking-taxi-ref');
  const syncTaxiBackToSimulator = () => {
    window.__petVillaSimulator?.setTaxiDetails?.(
      modalTaxiAddr?.value || '',
      modalTaxiRef?.value || ''
    );
  };
  modalTaxiAddr?.addEventListener('input', syncTaxiBackToSimulator);
  modalTaxiRef?.addEventListener('input', syncTaxiBackToSimulator);

  form?.addEventListener('submit', handleConfirmSubmit);

  // Mantém `currentConfig` sincronizada em tempo real (inclusive se o admin alterar em outra aba)
  subscribeConfigAgenda((cfg) => {
    currentConfig = cfg;
    const modal = document.getElementById('booking-modal');
    if (modal && !modal.hidden) {
      renderQuickDates();
      const snap = window.__petVillaSimulator?.getSelectionSnapshot?.();
      syncModalPixBanner(snap);
    }
  });

  window.__openPetVillaBookingModal = openBookingModal;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBookingFlow);
} else {
  initBookingFlow();
}
})();
