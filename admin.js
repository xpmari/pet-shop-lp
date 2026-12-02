/**
 * PET VILLA — Painel Recepção & Mini-CRM (admin.html)
 * 3 Abas: Agendamentos (Kanban/Lista) | Agenda & Vagas (config_agenda) | Clientes (+20 dias)
 */

(() => {
const {
  DEMO_ADMIN_CREDENTIALS,
  DEFAULT_CONFIG_AGENDA,
  initBackend,
  subscribeAdminAuth,
  signInAdmin,
  signOutAdmin,
  subscribeAllAppointments,
  updateAppointmentStatus,
  getConfigAgenda,
  subscribeConfigAgenda,
  saveConfigAgenda,
  computeClientsSummary,
  computeTaxiPickupTime,
  resetDemoData,
  toLocalIsoDate,
  getNextOpenDate,
  formatDateBR,
  formatPhoneDisplay,
  normalizePhoneDigits,
  formatMoneyBR,
  calculatePixSplit,
} = window.PetVillaDB;

const ALL_STATUSES = [
  'Aguardando Sinal',
  'Agendado',
  'Em Atendimento',
  'Concluído',
  'Cancelado',
];

const state = {
  user: null,
  isDemoMode: true,
  activeTab: 'agendamentos',
  viewMode: 'kanban', // 'kanban' | 'lista'
  datePreset: 'all', // 'all' | 'next' | 'today' | 'custom'
  customDate: '',
  searchQuery: '',
  clientFilter: 'all', // 'all' | 'inactive'
  clientSearch: '',
  appointments: [],
  config: { ...DEFAULT_CONFIG_AGENDA },
  draftConfig: { ...DEFAULT_CONFIG_AGENDA },
  specificBlockDate: '',
};

let unsubAppointments = null;
let unsubConfig = null;
let toastTimer = null;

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

function showToast(msg) {
  const el = document.getElementById('crm-toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 3200);
}

function buildTutorWhatsAppUrl(phoneRaw, message) {
  const clean = normalizePhoneDigits(phoneRaw);
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

function buildReadyWhatsAppMessage(appt) {
  const firstName = String(appt.tutorNome || 'tudo bem').trim().split(/\s+/)[0];
  const pet = appt.petNome || 'seu pet';

  if (appt.status === 'Aguardando Sinal') {
    const pct = Number(appt.sinalPercentual) || 30;
    return `Oi ${firstName}! Recebemos a pré-reserva do(a) ${pet} aqui na Pet Villa para ${formatDateBR(appt.data)} às ${appt.horario} (protocolo #${appt.protocolo}). Assim que enviar o comprovante do sinal Pix de ${pct}% (${formatExactMoney(appt.valorSinal)}), já confirmamos sua vaga! 🐾`;
  }
  if (appt.status === 'Agendado') {
    return `Oi ${firstName}! Confirmando o horário do(a) ${pet} aqui na Pet Villa em ${formatDateBR(appt.data)} às ${appt.horario} (${appt.servicosResumo}). Qualquer dúvida estamos por aqui! 🐾`;
  }
  if (appt.status === 'Cancelado') {
    return `Oi ${firstName}! Vimos que o horário do(a) ${pet} (${formatDateBR(appt.data)} às ${appt.horario}) foi cancelado. Quer escolher um novo horário tranquilo aqui na Pet Villa? 🐾`;
  }
  // Em Atendimento ou Concluído -> aviso direto de pet pronto!
  return `Oi ${firstName}, o(a) ${pet} já está pronto(a) e cheiroso(a) aqui na Pet Villa! Pode vir buscar quando quiser 🐾`;
}

function buildPetReadyDirectMessage(appt) {
  const firstName = String(appt.tutorNome || 'tudo bem').trim().split(/\s+/)[0];
  const pet = appt.petNome || 'seu pet';
  if (appt.temTaxiPet && appt.enderecoTaxi) {
    return `Oi ${firstName}, o(a) ${pet} já está pronto(a) e cheiroso(a) aqui na Pet Villa! Nosso Táxi Pet já vai sair para entregar em ${appt.enderecoTaxi} 🚐🐾`;
  }
  return `Oi ${firstName}, o(a) ${pet} já está pronto(a) e cheiroso(a) aqui na Pet Villa! 🐾`;
}

function buildTaxiPickupLeavingMessage(appt) {
  const firstName = String(appt.tutorNome || 'tudo bem').trim().split(/\s+/)[0];
  const pet = appt.petNome || 'seu pet';
  const pickup = appt.horarioBusca || computeTaxiPickupTime(appt.horario, state.config.antecedenciaTaxiMinutos);
  return `Oi ${firstName}! Nosso motorista do Táxi Pet já está saindo rumo a ${appt.enderecoTaxi} (previsão ~${pickup}) para buscar o(a) ${pet} para o banho das ${appt.horario}! 🚐🐾`;
}

function buildGoogleMapsUrl(address) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${address}, Brasília - DF`
  )}`;
}

function buildInactiveReminderMessage(client) {
  const firstName = String(client.tutorNome || 'tudo bem').trim().split(/\s+/)[0];
  const pet = client.ultimoPet || 'seu pet';
  const dias = client.diasSemAgendar;
  const tempoTxt = dias && dias > 0 ? `já faz ${dias} dias desde o último banho` : 'já faz um tempinho desde a última visita';
  return `Oi ${firstName}! Tudo bem? Notamos que ${tempoTxt} do(a) ${pet} aqui na Pet Villa (408 Sul). Quer garantir um horário tranquilo pra essa semana? 🐾`;
}

/* ==========================================================================
   Filtragem & Renderização da Aba 1: Agendamentos (Kanban & Lista)
   ========================================================================== */

function getTargetFilterDate() {
  if (state.datePreset === 'all') return '';
  if (state.datePreset === 'today') return toLocalIsoDate(new Date());
  if (state.datePreset === 'next') return getNextOpenDate(state.config, new Date());
  return state.customDate || '';
}

function getFilteredAppointments() {
  const targetDate = getTargetFilterDate();
  const q = state.searchQuery.trim().toLowerCase();

  return state.appointments.filter((appt) => {
    if (targetDate && appt.data !== targetDate) return false;
    if (q) {
      const hay = `${appt.petNome || ''} ${appt.tutorNome || ''} ${appt.protocolo || ''} ${appt.tutorWhatsapp || ''} ${appt.servicosResumo || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderAppointmentCard(appt) {
  const statusOptions = ALL_STATUSES.map(
    (st) =>
      `<option value="${st}" ${appt.status === st ? 'selected' : ''}>Mover: ${st}</option>`
  ).join('');

  const waReadyUrl = buildTutorWhatsAppUrl(appt.tutorWhatsapp, buildPetReadyDirectMessage(appt));
  const waContextUrl = buildTutorWhatsAppUrl(appt.tutorWhatsapp, buildReadyWhatsAppMessage(appt));
  const isAwaitingSinal = appt.status === 'Aguardando Sinal';
  const isAgendado = appt.status === 'Agendado';
  const hasTaxi = Boolean(appt.temTaxiPet && appt.enderecoTaxi);
  const pickupTime = hasTaxi
    ? appt.horarioBusca || computeTaxiPickupTime(appt.horario, state.config.antecedenciaTaxiMinutos)
    : '';
  const mapsUrl = hasTaxi ? buildGoogleMapsUrl(appt.enderecoTaxi) : '#';
  const waDriverLeavingUrl = hasTaxi
    ? buildTutorWhatsAppUrl(appt.tutorWhatsapp, buildTaxiPickupLeavingMessage(appt))
    : '#';

  const taxiBlockHtml = hasTaxi
    ? `
      <div class="crm-taxi-box">
        <div class="crm-taxi-box__top">
          <span>🚐 Buscar às ~${escapeHtml(pickupTime)}</span>
          <a href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer" class="crm-taxi-maps-link">Abrir Mapa ↗</a>
        </div>
        <div>📍 ${escapeHtml(appt.enderecoTaxi)}${
          appt.referenciaTaxi ? ` · <em>${escapeHtml(appt.referenciaTaxi)}</em>` : ''
        }</div>
      </div>
    `
    : '';

  const pct = Number(appt.sinalPercentual) || 30;
  const hasPixSplit = Boolean(appt.requerSinal && Number(appt.valorSinal) > 0);
  const pixBadgeHtml = hasPixSplit
    ? isAwaitingSinal
      ? `
        <div class="crm-pix-badge crm-pix-badge--pending">
          <strong>⏳ Sinal ${pct}% pendente: ${escapeHtml(formatExactMoney(appt.valorSinal))}</strong>
          <span>Restante na retirada: ${escapeHtml(formatExactMoney(appt.valorRestante))}</span>
        </div>
      `
      : appt.status !== 'Cancelado'
        ? `
          <div class="crm-pix-badge crm-pix-badge--paid">
            <strong>✓ Sinal ${pct}% pago (${escapeHtml(formatExactMoney(appt.valorSinal))})</strong>
            <span>Cobrar na retirada: <strong>${escapeHtml(formatExactMoney(appt.valorRestante))}</strong></span>
          </div>
        `
        : ''
    : '';

  const awaitingSinalActionsHtml = isAwaitingSinal
    ? `
      <div class="crm-sinal-actions">
        <button
          type="button"
          class="crm-sinal-btn crm-sinal-btn--confirm"
          data-confirm-sinal="${escapeHtml(appt.id)}"
        >
          ✓ Confirmar Sinal (mover para Agendado)
        </button>
        <button
          type="button"
          class="crm-sinal-btn crm-sinal-btn--cancel"
          data-cancel-release="${escapeHtml(appt.id)}"
        >
          ✕ Cancelar e Liberar Vaga
        </button>
        <a
          href="${escapeHtml(waContextUrl)}"
          target="_blank"
          rel="noopener noreferrer"
          class="crm-wa-btn"
          style="background-color:#FFF8E7;border-color:#E5B342;color:#543B05;"
        >
          💬 Cobrar comprovante no WhatsApp
        </a>
      </div>
    `
    : '';

  return `
    <article
      class="crm-appt-card"
      draggable="true"
      data-appt-id="${escapeHtml(appt.id)}"
    >
      <div class="crm-appt-card__top">
        <span class="crm-appt-time">${escapeHtml(formatDateBR(appt.data).slice(0, 5))} · Banho ${escapeHtml(appt.horario)}</span>
        <span class="crm-appt-proto">#${escapeHtml(appt.protocolo || 'PV')}</span>
      </div>

      <div>
        <div class="crm-appt-pet">
          ${escapeHtml(appt.petNome)}
          <span style="font-size: 0.76rem; font-weight: 600; color: var(--emerald-core);">· Porte ${escapeHtml(appt.porte || 'P')}</span>
        </div>
        ${appt.petObs ? `<p class="crm-appt-obs">${escapeHtml(appt.petObs)}</p>` : ''}
      </div>

      <div class="crm-appt-tutor">
        👤 ${escapeHtml(appt.tutorNome)} · <span style="color: var(--slate-sage); font-weight: 500;">${escapeHtml(formatPhoneDisplay(appt.tutorWhatsapp))}</span>
      </div>

      ${taxiBlockHtml}

      <div class="crm-appt-services">
        <span>${escapeHtml(appt.servicosResumo || 'Banho')}</span>
        <strong>${formatBRL(appt.valorTotal)}</strong>
      </div>

      ${pixBadgeHtml}

      ${
        isAwaitingSinal
          ? awaitingSinalActionsHtml
          : `
            <div style="display: flex; flex-direction: column; gap: 6px;">
              ${
                hasTaxi && isAgendado
                  ? `<a href="${escapeHtml(waDriverLeavingUrl)}" target="_blank" rel="noopener noreferrer" class="crm-wa-btn" style="background-color:#FFF5DD;border-color:var(--warm-mustard);color:#4F3804;">🚐 Avisar: "Motorista a caminho (~${escapeHtml(pickupTime)})"</a>`
                  : ''
              }
              <a
                href="${escapeHtml(waReadyUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                class="crm-wa-btn"
                title="Abrir WhatsApp com aviso de pet pronto em 1 clique"
              >
                💬 Avisar: "${escapeHtml(appt.petNome)} já está pronto!"
              </a>
              ${
                isAgendado && !hasTaxi
                  ? `<a href="${escapeHtml(waContextUrl)}" target="_blank" rel="noopener noreferrer" style="font-size: 0.75rem; font-weight: 600; color: var(--slate-sage); text-align: center;">Enviar confirmação do horário ↗</a>`
                  : ''
              }
            </div>
          `
      }

      <select class="crm-status-select" data-status-select="${escapeHtml(appt.id)}" aria-label="Alterar status do agendamento">
        ${statusOptions}
      </select>
    </article>
  `;
}

function renderAppointmentsTab() {
  const filtered = getFilteredAppointments();

  // KPIs
  const awaitingSinalCount = filtered.filter((a) => a.status === 'Aguardando Sinal').length;
  const activeCount = filtered.filter((a) => a.status !== 'Cancelado').length;
  const inProgressCount = filtered.filter((a) => a.status === 'Em Atendimento').length;
  const completedCount = filtered.filter((a) => a.status === 'Concluído').length;
  const revenue = filtered
    .filter((a) => a.status !== 'Cancelado')
    .reduce((acc, a) => acc + (Number(a.valorTotal) || 0), 0);

  const elAwait = document.getElementById('kpi-awaiting-sinal');
  const elActive = document.getElementById('kpi-total-active');
  const elProg = document.getElementById('kpi-in-progress');
  const elComp = document.getElementById('kpi-completed');
  const elRev = document.getElementById('kpi-revenue');
  const tabBadge = document.getElementById('tab-badge-agendamentos');

  if (elAwait) elAwait.textContent = String(awaitingSinalCount);
  if (elActive) elActive.textContent = String(activeCount);
  if (elProg) elProg.textContent = String(inProgressCount);
  if (elComp) elComp.textContent = String(completedCount);
  if (elRev) elRev.textContent = formatBRL(revenue);
  if (tabBadge) {
    const globalOpen = state.appointments.filter(
      (a) =>
        a.status === 'Aguardando Sinal' ||
        a.status === 'Agendado' ||
        a.status === 'Em Atendimento'
    ).length;
    tabBadge.textContent = String(globalOpen);
  }

  // Colunas Kanban (5 etapas)
  const groups = {
    'Aguardando Sinal': [],
    Agendado: [],
    'Em Atendimento': [],
    Concluído: [],
    Cancelado: [],
  };

  // Ordena por data + horário crescente dentro das colunas do dia
  const chronological = [...filtered].sort((a, b) =>
    `${a.data} ${a.horario || ''}`.localeCompare(`${b.data} ${b.horario || ''}`)
  );

  chronological.forEach((appt) => {
    const key = groups[appt.status] ? appt.status : 'Agendado';
    groups[key].push(appt);
  });

  const colMap = [
    {
      status: 'Aguardando Sinal',
      listId: 'list-aguardando-sinal',
      countId: 'count-aguardando-sinal',
    },
    { status: 'Agendado', listId: 'list-agendado', countId: 'count-agendado' },
    { status: 'Em Atendimento', listId: 'list-atendimento', countId: 'count-atendimento' },
    { status: 'Concluído', listId: 'list-concluido', countId: 'count-concluido' },
    { status: 'Cancelado', listId: 'list-cancelado', countId: 'count-cancelado' },
  ];

  colMap.forEach(({ status, listId, countId }) => {
    const items = groups[status];
    const countEl = document.getElementById(countId);
    const listEl = document.getElementById(listId);
    if (countEl) countEl.textContent = String(items.length);
    if (listEl) {
      listEl.innerHTML = items.length
        ? items.map(renderAppointmentCard).join('')
        : `<div class="crm-empty-col">Nenhum pet nesta etapa</div>`;
    }
  });

  // Visão em Lista
  const tbody = document.getElementById('crm-list-tbody');
  if (tbody) {
    if (chronological.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--muted-ash);padding:32px;">Nenhum agendamento encontrado para este filtro.</td></tr>`;
    } else {
      tbody.innerHTML = chronological
        .map((appt) => {
          const waReadyUrl = buildTutorWhatsAppUrl(
            appt.tutorWhatsapp,
            buildPetReadyDirectMessage(appt)
          );
          const statusOpts = ALL_STATUSES.map(
            (st) => `<option value="${st}" ${appt.status === st ? 'selected' : ''}>${st}</option>`
          ).join('');
          const isAwaitingSinal = appt.status === 'Aguardando Sinal';
          const hasPixSplit = Boolean(appt.requerSinal && Number(appt.valorSinal) > 0);

          return `
            <tr>
              <td>
                <strong style="font-family:var(--font-display);">${escapeHtml(formatDateBR(appt.data))}</strong><br/>
                <span style="color:var(--emerald-core);font-weight:700;">Banho ${escapeHtml(appt.horario)}</span>
                ${
                  appt.temTaxiPet
                    ? `<br/><span style="font-size:0.75rem;font-weight:700;color:#6E4D04;">🚐 Busca ~${escapeHtml(appt.horarioBusca || computeTaxiPickupTime(appt.horario, state.config.antecedenciaTaxiMinutos))}</span>`
                    : ''
                }
                <span style="color:var(--muted-ash);font-size:0.75rem;"> · #${escapeHtml(appt.protocolo)}</span>
              </td>
              <td>
                <strong>${escapeHtml(appt.petNome)}</strong> (Porte ${escapeHtml(appt.porte)})
                ${appt.petObs ? `<br/><span style="font-size:0.78rem;color:var(--slate-sage);">${escapeHtml(appt.petObs)}</span>` : ''}
                ${appt.temTaxiPet && appt.enderecoTaxi ? `<br/><span style="font-size:0.76rem;color:#543C06;">📍 ${escapeHtml(appt.enderecoTaxi)}</span>` : ''}
              </td>
              <td>
                ${escapeHtml(appt.tutorNome)}<br/>
                <span style="font-size:0.78rem;color:var(--slate-sage);">${escapeHtml(formatPhoneDisplay(appt.tutorWhatsapp))}</span>
              </td>
              <td>
                ${escapeHtml(appt.servicosResumo)}<br/>
                <strong style="color:var(--emerald-core);">${formatBRL(appt.valorTotal)}</strong>
                ${
                  hasPixSplit
                    ? `<br/><span style="font-size:0.74rem;font-weight:700;color:#6C4C06;">💠 Sinal ${Number(appt.sinalPercentual) || 30}%: ${escapeHtml(formatExactMoney(appt.valorSinal))} · Falta ${escapeHtml(formatExactMoney(appt.valorRestante))}</span>`
                    : ''
                }
              </td>
              <td>
                <select class="crm-status-select" data-status-select="${escapeHtml(appt.id)}">
                  ${statusOpts}
                </select>
                ${
                  isAwaitingSinal
                    ? `
                      <div style="display:flex;gap:5px;margin-top:6px;flex-wrap:wrap;">
                        <button type="button" class="crm-sinal-btn crm-sinal-btn--confirm" style="padding:6px 8px;font-size:0.73rem;" data-confirm-sinal="${escapeHtml(appt.id)}">✓ Confirmar Sinal</button>
                        <button type="button" class="crm-sinal-btn crm-sinal-btn--cancel" style="padding:6px 8px;font-size:0.73rem;" data-cancel-release="${escapeHtml(appt.id)}">✕ Cancelar e Liberar Vaga</button>
                      </div>
                    `
                    : ''
                }
              </td>
              <td>
                <a href="${escapeHtml(waReadyUrl)}" target="_blank" rel="noopener noreferrer" class="crm-wa-btn" style="white-space:nowrap;">
                  💬 "${escapeHtml(appt.petNome)} pronto!"
                </a>
              </td>
            </tr>
          `;
        })
        .join('');
    }
  }

  const kanbanView = document.getElementById('crm-kanban-view');
  const listView = document.getElementById('crm-list-view');
  if (kanbanView) kanbanView.hidden = state.viewMode !== 'kanban';
  if (listView) listView.hidden = state.viewMode !== 'lista';
}

/* ==========================================================================
   Renderização & Edição da Aba 2: Agenda & Vagas (`config_agenda`)
   ========================================================================== */

function syncPixConfigPreview() {
  const cfg = state.draftConfig;
  const isEnabled = cfg.sinalAtivo !== false;
  const pct = Math.min(100, Math.max(5, Math.round(Number(cfg.sinalPercentual) || 30)));
  const split =
    typeof calculatePixSplit === 'function'
      ? calculatePixSplit(100, pct)
      : {
          percentual: pct,
          restantePercentual: Math.max(0, 100 - pct),
          valorSinal: pct,
          valorRestante: Math.max(0, 100 - pct),
        };

  const pillEl = document.getElementById('cfg-pix-status-pill');
  const fieldsWrap = document.getElementById('cfg-pix-fields-wrap');
  const previewEl = document.getElementById('cfg-pix-preview-text');
  const toggleEl = document.getElementById('cfg-pix-enabled');

  if (toggleEl) toggleEl.checked = isEnabled;
  if (fieldsWrap) fieldsWrap.classList.toggle('is-disabled', !isEnabled);

  if (pillEl) {
    if (isEnabled) {
      pillEl.className = 'crm-active-pill';
      pillEl.textContent = `Sinal Ativo · ${split.percentual}%`;
    } else {
      pillEl.className = 'crm-inactive-pill';
      pillEl.textContent = 'Sinal Desativado';
    }
  }

  if (previewEl) {
    previewEl.innerHTML = isEnabled
      ? `Simulação rápida (pacote de R$ 100,00): <strong>Sinal de ${split.percentual}% agora = ${formatExactMoney(
          split.valorSinal
        )}</strong> · Restante na retirada (${split.restantePercentual}%) = ${formatExactMoney(
          split.valorRestante
        )}`
      : `Sinal Pix <strong>desativado</strong>: novos agendamentos no site entram direto na coluna <strong>Agendado</strong> sem exigir pagamento antecipado.`;
  }
}

function renderAgendaConfigTab() {
  const cfg = state.draftConfig;

  const pixKeyEl = document.getElementById('cfg-pix-key');
  const pixNameEl = document.getElementById('cfg-pix-name');
  const pixCityEl = document.getElementById('cfg-pix-city');
  const pixPctEl = document.getElementById('cfg-pix-percent');

  if (pixKeyEl && document.activeElement !== pixKeyEl) {
    pixKeyEl.value = cfg.chavePix ?? DEFAULT_CONFIG_AGENDA.chavePix;
  }
  if (pixNameEl && document.activeElement !== pixNameEl) {
    pixNameEl.value = cfg.nomeRecebedorPix ?? DEFAULT_CONFIG_AGENDA.nomeRecebedorPix;
  }
  if (pixCityEl && document.activeElement !== pixCityEl) {
    pixCityEl.value = cfg.cidadeRecebedorPix ?? DEFAULT_CONFIG_AGENDA.cidadeRecebedorPix;
  }
  if (pixPctEl && document.activeElement !== pixPctEl) {
    pixPctEl.value = String(cfg.sinalPercentual || 30);
  }
  syncPixConfigPreview();

  const capDisplay = document.getElementById('cfg-cap-display');
  if (capDisplay) {
    capDisplay.textContent = `${cfg.vagasPorHorario} ${cfg.vagasPorHorario === 1 ? 'pet' : 'pets'}`;
  }

  const taxiCapDisplay = document.getElementById('cfg-taxi-cap-display');
  if (taxiCapDisplay) {
    const tc = cfg.vagasTaxiPorHorario || 1;
    taxiCapDisplay.textContent = `${tc} ${tc === 1 ? 'táxi/h' : 'táxis/h'}`;
  }

  const taxiLeadDisplay = document.getElementById('cfg-taxi-lead-display');
  if (taxiLeadDisplay) {
    taxiLeadDisplay.textContent = `${cfg.antecedenciaTaxiMinutos || 40} min antes`;
  }

  const waInput = document.getElementById('cfg-store-whatsapp');
  if (waInput && document.activeElement !== waInput) {
    waInput.value = cfg.whatsappLoja || '';
  }

  // Dias da semana
  document.querySelectorAll('[data-weekday]').forEach((btn) => {
    const day = Number(btn.getAttribute('data-weekday'));
    btn.classList.toggle('is-open', cfg.diasFuncionamento.includes(day));
  });

  // Lista de horários padrão
  const slotsWrap = document.getElementById('cfg-slots-list');
  if (slotsWrap) {
    slotsWrap.innerHTML = cfg.horariosPadrao
      .map(
        (t) => `
        <span class="crm-slot-pill">
          <span>${escapeHtml(t)}</span>
          <button type="button" data-remove-slot="${escapeHtml(t)}" title="Remover horário">✕</button>
        </span>
      `
      )
      .join('');
  }

  // Datas bloqueadas
  const blockedDatesEl = document.getElementById('cfg-blocked-dates-list');
  if (blockedDatesEl) {
    if (!cfg.datasBloqueadas.length) {
      blockedDatesEl.innerHTML = `<span style="font-size:0.82rem;color:var(--muted-ash);">Nenhuma data inteira bloqueada no momento.</span>`;
    } else {
      blockedDatesEl.innerHTML = cfg.datasBloqueadas
        .map((iso) => {
          const reason = cfg.motivosDatasBloqueadas?.[iso];
          return `
            <span class="crm-blocked-date-tag">
              <span>🚫 ${escapeHtml(formatDateBR(iso))}${reason ? ` · ${escapeHtml(reason)}` : ''}</span>
              <button type="button" data-unblock-date="${escapeHtml(iso)}" style="font-weight:800;color:#7C3105;">Liberar ✕</button>
            </span>
          `;
        })
        .join('');
    }
  }

  // Horários específicos bloqueados por data
  if (!state.specificBlockDate) {
    state.specificBlockDate = getNextOpenDate(cfg, new Date());
  }
  const specPicker = document.getElementById('cfg-specific-date-picker');
  if (specPicker && specPicker.value !== state.specificBlockDate) {
    specPicker.value = state.specificBlockDate;
  }

  const specGrid = document.getElementById('cfg-specific-slots-grid');
  if (specGrid) {
    const blockedForDay = new Set(cfg.horariosBloqueados?.[state.specificBlockDate] || []);
    specGrid.innerHTML = cfg.horariosPadrao
      .map((t) => {
        const isBlocked = blockedForDay.has(t);
        return `
          <button
            type="button"
            class="crm-block-slot-btn ${isBlocked ? 'is-blocked' : ''}"
            data-toggle-specific-slot="${escapeHtml(t)}"
          >
            ${escapeHtml(t)} · ${isBlocked ? 'Bloqueado' : 'Livre'}
          </button>
        `;
      })
      .join('');
  }
}

/* ==========================================================================
   Renderização da Aba 3: Clientes (+20 dias sem agendar & Lembrete WhatsApp)
   ========================================================================== */

function renderClientsTab() {
  const allClients = computeClientsSummary(state.appointments);
  const inactiveClients = allClients.filter((c) => c.inativoMaisDe20Dias);

  const badgeClientes = document.getElementById('tab-badge-clientes');
  if (badgeClientes) {
    if (inactiveClients.length > 0) {
      badgeClientes.hidden = false;
      badgeClientes.textContent = `${inactiveClients.length} +20d`;
    } else {
      badgeClientes.hidden = true;
    }
  }

  const summaryEl = document.getElementById('crm-clients-summary-text');
  if (summaryEl) {
    summaryEl.textContent = `${allClients.length} ${
      allClients.length === 1 ? 'tutor cadastrado' : 'tutores cadastrados'
    } · ${inactiveClients.length} sem agendar há mais de 20 dias`;
  }

  const q = state.clientSearch.trim().toLowerCase();
  const visible = allClients.filter((c) => {
    if (state.clientFilter === 'inactive' && !c.inativoMaisDe20Dias) return false;
    if (q) {
      const petNames = c.pets.map((p) => p.nome).join(' ');
      const hay = `${c.tutorNome} ${c.tutorWhatsapp} ${c.tutorWhatsappDisplay} ${petNames}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const grid = document.getElementById('crm-clients-grid');
  if (!grid) return;

  if (visible.length === 0) {
    grid.innerHTML = `<div class="crm-empty-col" style="grid-column: 1 / -1;">Nenhum tutor encontrado para este filtro.</div>`;
    return;
  }

  grid.innerHTML = visible
    .map((client) => {
      const statusPill = client.inativoMaisDe20Dias
        ? `<span class="crm-inactive-pill">⏰ Há ${escapeHtml(client.diasSemAgendar)} dias sem agendar</span>`
        : client.diasSemAgendar !== null && client.diasSemAgendar < 0
          ? `<span class="crm-active-pill">Agendado (${escapeHtml(formatDateBR(client.ultimaData))})</span>`
          : `<span class="crm-active-pill">${
              client.diasSemAgendar === 0
                ? 'Atendido hoje'
                : client.diasSemAgendar !== null
                  ? `Última visita há ${escapeHtml(client.diasSemAgendar)}d`
                  : 'Sem visitas concluídas'
            }</span>`;

      const petsHtml = client.pets
        .map(
          (p) =>
            `<span class="crm-pet-chip">🐾 ${escapeHtml(p.nome)} (${escapeHtml(p.porte)})</span>`
        )
        .join('');

      const waReminderUrl = buildTutorWhatsAppUrl(
        client.tutorWhatsapp,
        buildInactiveReminderMessage(client)
      );

      const historyRows = client.historico
        .slice(0, 6)
        .map(
          (h) => `
          <div style="display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #EEF2F0;padding-bottom:4px;">
            <span><strong>${escapeHtml(formatDateBR(h.data))}</strong> · ${escapeHtml(h.petNome)} (${escapeHtml(h.servicosResumo)})</span>
            <span style="white-space:nowrap;font-weight:700;">${escapeHtml(h.status)} · ${formatBRL(h.valorTotal)}</span>
          </div>
        `
        )
        .join('');

      return `
        <article class="crm-client-card ${client.inativoMaisDe20Dias ? 'is-inactive' : ''}">
          <div class="crm-client-card__head">
            <div>
              <h3 class="heading-h3">${escapeHtml(client.tutorNome)}</h3>
              <p style="font-size: 0.82rem; color: var(--slate-sage); margin-top: 2px;">
                ${escapeHtml(client.tutorWhatsappDisplay)}
              </p>
            </div>
            ${statusPill}
          </div>

          <div class="crm-client-pets">${petsHtml}</div>

          <div class="crm-client-stats">
            <span>Último horário: <strong>${client.ultimaData ? escapeHtml(formatDateBR(client.ultimaData)) : '—'}</strong></span>
            <span>Visitas: <strong>${client.totalVisitas}</strong></span>
            <span>Total investido: <strong style="color:var(--emerald-core);">${formatBRL(client.totalInvestido)}</strong></span>
          </div>

          <a
            href="${escapeHtml(waReminderUrl)}"
            target="_blank"
            rel="noopener noreferrer"
            class="crm-wa-btn"
            style="${
              client.inativoMaisDe20Dias
                ? 'background-color:var(--warm-mustard);border-color:#DFAA3B;color:var(--carbon-ink);'
                : ''
            }"
          >
            ${
              client.inativoMaisDe20Dias
                ? `💬 Enviar lembrete de retorno (+${client.diasSemAgendar} dias)`
                : '💬 Chamar tutor no WhatsApp'
            }
          </a>

          <details>
            <summary style="font-size:0.8rem;font-weight:700;color:var(--emerald-core);cursor:pointer;">
              Ver histórico de agendamentos (${client.historico.length})
            </summary>
            <div class="crm-client-history" style="margin-top:8px;">
              ${historyRows}
            </div>
          </details>
        </article>
      `;
    })
    .join('');
}

/* ==========================================================================
   Navegação de Abas, Eventos e Inicialização Autenticada
   ========================================================================== */

function switchTab(nextTab) {
  state.activeTab = nextTab;
  document.querySelectorAll('[data-crm-tab]').forEach((btn) => {
    const active = btn.getAttribute('data-crm-tab') === nextTab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  const panels = {
    agendamentos: document.getElementById('crm-panel-agendamentos'),
    agenda: document.getElementById('crm-panel-agenda'),
    clientes: document.getElementById('crm-panel-clientes'),
  };

  Object.entries(panels).forEach(([key, el]) => {
    if (el) el.hidden = key !== nextTab;
  });
}

async function handleStatusChange(apptId, nextStatus, customToast = '') {
  try {
    await updateAppointmentStatus(apptId, nextStatus);
    showToast(customToast || `Status atualizado para "${nextStatus}"`);
  } catch (err) {
    showToast(err?.message || 'Erro ao atualizar status.');
    renderAppointmentsTab();
  }
}

function startAuthenticatedListeners() {
  if (!unsubConfig) {
    unsubConfig = subscribeConfigAgenda((cfg) => {
      state.config = cfg;
      state.draftConfig = JSON.parse(JSON.stringify(cfg));
      renderAgendaConfigTab();
      renderAppointmentsTab();
    });
  }

  if (!unsubAppointments) {
    unsubAppointments = subscribeAllAppointments(
      (list) => {
        state.appointments = list;
        renderAppointmentsTab();
        renderClientsTab();
      },
      (err) => {
        showToast(err?.message || 'Acesso negado à coleção de agendamentos.');
      }
    );
  }
}

function stopAuthenticatedListeners() {
  if (unsubAppointments) {
    unsubAppointments();
    unsubAppointments = null;
  }
  if (unsubConfig) {
    unsubConfig();
    unsubConfig = null;
  }
}

async function persistDraftConfig(successMessage = 'Configurações salvas e sincronizadas com o simulador!') {
  const waInput = document.getElementById('cfg-store-whatsapp');
  if (waInput) {
    state.draftConfig.whatsappLoja = waInput.value.replace(/\D/g, '') || DEFAULT_CONFIG_AGENDA.whatsappLoja;
  }

  const pixToggle = document.getElementById('cfg-pix-enabled');
  const pixKeyEl = document.getElementById('cfg-pix-key');
  const pixNameEl = document.getElementById('cfg-pix-name');
  const pixCityEl = document.getElementById('cfg-pix-city');
  const pixPctEl = document.getElementById('cfg-pix-percent');

  if (pixToggle) {
    state.draftConfig.sinalAtivo = Boolean(pixToggle.checked);
  }
  if (pixKeyEl) {
    state.draftConfig.chavePix = pixKeyEl.value.trim();
  }
  if (pixNameEl) {
    state.draftConfig.nomeRecebedorPix = pixNameEl.value.trim();
  }
  if (pixCityEl) {
    state.draftConfig.cidadeRecebedorPix = pixCityEl.value.trim();
  }
  if (pixPctEl) {
    const rawPct = Math.round(Number(pixPctEl.value));
    state.draftConfig.sinalPercentual = Number.isFinite(rawPct)
      ? Math.min(100, Math.max(5, rawPct))
      : 30;
  }

  if (state.draftConfig.sinalAtivo && !state.draftConfig.chavePix) {
    showToast('Informe uma Chave Pix válida ou desligue a exigência de sinal.');
    pixKeyEl?.focus();
    return;
  }
  if (state.draftConfig.diasFuncionamento.length === 0) {
    showToast('Mantenha pelo menos 1 dia de funcionamento ativo.');
    return;
  }
  if (state.draftConfig.horariosPadrao.length === 0) {
    showToast('Mantenha pelo menos 1 horário na grade padrão.');
    return;
  }

  try {
    await saveConfigAgenda(state.draftConfig);
    showToast(successMessage);
  } catch (err) {
    showToast(err?.message || 'Erro ao salvar configurações.');
  }
}

function bindEvents() {
  // Login form & 1-click Demo login
  const loginForm = document.getElementById('crm-login-form');
  const loginEmail = document.getElementById('crm-login-email');
  const loginPass = document.getElementById('crm-login-password');
  const loginErr = document.getElementById('crm-login-error');
  const demoFillBtn = document.getElementById('crm-demo-autofill-btn');

  demoFillBtn?.addEventListener('click', async () => {
    if (!DEMO_ADMIN_CREDENTIALS) return;
    if (loginEmail) loginEmail.value = DEMO_ADMIN_CREDENTIALS.email;
    if (loginPass) loginPass.value = DEMO_ADMIN_CREDENTIALS.password;
    if (loginErr) loginErr.hidden = true;
    try {
      await signInAdmin(DEMO_ADMIN_CREDENTIALS.email, DEMO_ADMIN_CREDENTIALS.password);
    } catch (err) {
      if (loginErr) {
        loginErr.textContent = err?.message || 'Falha no login demo.';
        loginErr.hidden = false;
      }
    }
  });

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (loginErr) loginErr.hidden = true;
    try {
      await signInAdmin(loginEmail?.value, loginPass?.value);
    } catch (err) {
      if (loginErr) {
        loginErr.textContent = err?.message || 'E-mail ou senha inválidos.';
        loginErr.hidden = false;
      }
    }
  });

  document.getElementById('crm-logout-btn')?.addEventListener('click', async () => {
    await signOutAdmin();
  });

  document.getElementById('crm-reset-demo-btn')?.addEventListener('click', () => {
    resetDemoData();
    showToast('Dados de demonstração restaurados!');
  });

  // Tabs
  document.querySelectorAll('[data-crm-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab(btn.getAttribute('data-crm-tab'));
    });
  });

  // View mode Kanban / Lista
  document.querySelectorAll('[data-view-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.viewMode = btn.getAttribute('data-view-mode');
      document.querySelectorAll('[data-view-mode]').forEach((b) =>
        b.classList.toggle('is-active', b === btn)
      );
      renderAppointmentsTab();
    });
  });

  // Date filter presets & custom date
  const dateFilterInput = document.getElementById('crm-filter-date');
  document.querySelectorAll('[data-date-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.datePreset = btn.getAttribute('data-date-preset');
      state.customDate = '';
      if (dateFilterInput) dateFilterInput.value = getTargetFilterDate();
      document.querySelectorAll('[data-date-preset]').forEach((b) =>
        b.classList.toggle('is-active', b === btn)
      );
      renderAppointmentsTab();
    });
  });

  dateFilterInput?.addEventListener('change', (e) => {
    const val = e.target.value;
    if (!val) {
      state.datePreset = 'all';
      state.customDate = '';
    } else {
      state.datePreset = 'custom';
      state.customDate = val;
      document.querySelectorAll('[data-date-preset]').forEach((b) =>
        b.classList.remove('is-active')
      );
    }
    renderAppointmentsTab();
  });

  document.getElementById('crm-search-input')?.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderAppointmentsTab();
  });

  // Mudança de status via select (Kanban ou Lista)
  document.getElementById('crm-panel-agendamentos')?.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-status-select]');
    if (!sel) return;
    const apptId = sel.getAttribute('data-status-select');
    handleStatusChange(apptId, sel.value);
  });

  // Botões rápidos da coluna Aguardando Sinal ("Confirmar Sinal" e "Cancelar e Liberar Vaga")
  document.getElementById('crm-panel-agendamentos')?.addEventListener('click', (e) => {
    const confirmBtn = e.target.closest('[data-confirm-sinal]');
    if (confirmBtn) {
      const apptId = confirmBtn.getAttribute('data-confirm-sinal');
      if (apptId) {
        handleStatusChange(
          apptId,
          'Agendado',
          '✓ Sinal Pix confirmado! Agendamento movido para "Agendado".'
        );
      }
      return;
    }

    const cancelBtn = e.target.closest('[data-cancel-release]');
    if (cancelBtn) {
      const apptId = cancelBtn.getAttribute('data-cancel-release');
      if (apptId) {
        handleStatusChange(
          apptId,
          'Cancelado',
          'Reserva cancelada e vaga liberada novamente no site!'
        );
      }
    }
  });

  // Drag-and-drop entre colunas Kanban
  let draggedApptId = null;
  const kanbanWrap = document.getElementById('crm-kanban-view');

  kanbanWrap?.addEventListener('dragstart', (e) => {
    const card = e.target.closest('[data-appt-id]');
    if (!card) return;
    draggedApptId = card.getAttribute('data-appt-id');
    e.dataTransfer.effectAllowed = 'move';
  });

  kanbanWrap?.addEventListener('dragover', (e) => {
    const col = e.target.closest('[data-kanban-status]');
    if (!col) return;
    e.preventDefault();
    col.classList.add('is-drag-over');
  });

  kanbanWrap?.addEventListener('dragleave', (e) => {
    const col = e.target.closest('[data-kanban-status]');
    if (col && !col.contains(e.relatedTarget)) {
      col.classList.remove('is-drag-over');
    }
  });

  kanbanWrap?.addEventListener('drop', (e) => {
    const col = e.target.closest('[data-kanban-status]');
    document.querySelectorAll('.crm-col').forEach((c) => c.classList.remove('is-drag-over'));
    if (!col || !draggedApptId) return;
    e.preventDefault();
    const targetStatus = col.getAttribute('data-kanban-status');
    const appt = state.appointments.find((a) => a.id === draggedApptId);
    if (appt && appt.status !== targetStatus) {
      handleStatusChange(draggedApptId, targetStatus);
    }
    draggedApptId = null;
  });

  // Aba 2: Controles de Agenda & Vagas
  document.getElementById('cfg-cap-minus')?.addEventListener('click', () => {
    state.draftConfig.vagasPorHorario = Math.max(1, state.draftConfig.vagasPorHorario - 1);
    renderAgendaConfigTab();
  });

  document.getElementById('cfg-cap-plus')?.addEventListener('click', () => {
    state.draftConfig.vagasPorHorario = Math.min(20, state.draftConfig.vagasPorHorario + 1);
    renderAgendaConfigTab();
  });

  document.getElementById('cfg-taxi-cap-minus')?.addEventListener('click', () => {
    state.draftConfig.vagasTaxiPorHorario = Math.max(
      1,
      (state.draftConfig.vagasTaxiPorHorario || 1) - 1
    );
    renderAgendaConfigTab();
  });

  document.getElementById('cfg-taxi-cap-plus')?.addEventListener('click', () => {
    state.draftConfig.vagasTaxiPorHorario = Math.min(
      10,
      (state.draftConfig.vagasTaxiPorHorario || 1) + 1
    );
    renderAgendaConfigTab();
  });

  document.getElementById('cfg-taxi-lead-minus')?.addEventListener('click', () => {
    state.draftConfig.antecedenciaTaxiMinutos = Math.max(
      15,
      (state.draftConfig.antecedenciaTaxiMinutos || 40) - 5
    );
    renderAgendaConfigTab();
  });

  document.getElementById('cfg-taxi-lead-plus')?.addEventListener('click', () => {
    state.draftConfig.antecedenciaTaxiMinutos = Math.min(
      120,
      (state.draftConfig.antecedenciaTaxiMinutos || 40) + 5
    );
    renderAgendaConfigTab();
  });

  document.getElementById('cfg-weekdays-wrap')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-weekday]');
    if (!btn) return;
    const day = Number(btn.getAttribute('data-weekday'));
    const set = new Set(state.draftConfig.diasFuncionamento);
    if (set.has(day)) set.delete(day);
    else set.add(day);
    state.draftConfig.diasFuncionamento = Array.from(set).sort();
    renderAgendaConfigTab();
  });

  document.getElementById('cfg-add-slot-btn')?.addEventListener('click', () => {
    const input = document.getElementById('cfg-new-slot-input');
    const val = input?.value?.trim();
    if (!val || !/^\d{2}:\d{2}$/.test(val)) return;
    if (!state.draftConfig.horariosPadrao.includes(val)) {
      state.draftConfig.horariosPadrao = [...state.draftConfig.horariosPadrao, val].sort();
      renderAgendaConfigTab();
    }
  });

  document.getElementById('cfg-slots-list')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove-slot]');
    if (!btn) return;
    const target = btn.getAttribute('data-remove-slot');
    state.draftConfig.horariosPadrao = state.draftConfig.horariosPadrao.filter((t) => t !== target);
    renderAgendaConfigTab();
  });

  document.getElementById('cfg-add-block-date-btn')?.addEventListener('click', async () => {
    const dateEl = document.getElementById('cfg-block-date-input');
    const reasonEl = document.getElementById('cfg-block-reason-input');
    const iso = dateEl?.value;
    if (!iso) {
      showToast('Selecione uma data no calendário para bloquear.');
      return;
    }
    if (!state.draftConfig.datasBloqueadas.includes(iso)) {
      state.draftConfig.datasBloqueadas = [...state.draftConfig.datasBloqueadas, iso].sort();
    }
    if (reasonEl?.value?.trim()) {
      state.draftConfig.motivosDatasBloqueadas[iso] = reasonEl.value.trim();
    }
    if (reasonEl) reasonEl.value = '';
    renderAgendaConfigTab();
    await persistDraftConfig(`Data ${formatDateBR(iso)} bloqueada na agenda!`);
  });

  document.getElementById('cfg-blocked-dates-list')?.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-unblock-date]');
    if (!btn) return;
    const iso = btn.getAttribute('data-unblock-date');
    state.draftConfig.datasBloqueadas = state.draftConfig.datasBloqueadas.filter((d) => d !== iso);
    delete state.draftConfig.motivosDatasBloqueadas[iso];
    renderAgendaConfigTab();
    await persistDraftConfig(`Data ${formatDateBR(iso)} liberada novamente!`);
  });

  document.getElementById('cfg-specific-date-picker')?.addEventListener('change', (e) => {
    if (e.target.value) {
      state.specificBlockDate = e.target.value;
      renderAgendaConfigTab();
    }
  });

  document.getElementById('cfg-specific-slots-grid')?.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-toggle-specific-slot]');
    if (!btn || !state.specificBlockDate) return;
    const time = btn.getAttribute('data-toggle-specific-slot');
    const map = { ...(state.draftConfig.horariosBloqueados || {}) };
    const set = new Set(map[state.specificBlockDate] || []);
    const willBlock = !set.has(time);
    if (willBlock) set.add(time);
    else set.delete(time);

    if (set.size > 0) map[state.specificBlockDate] = Array.from(set).sort();
    else delete map[state.specificBlockDate];

    state.draftConfig.horariosBloqueados = map;
    renderAgendaConfigTab();
    await persistDraftConfig(
      willBlock
        ? `Horário ${time} de ${formatDateBR(state.specificBlockDate)} bloqueado!`
        : `Horário ${time} de ${formatDateBR(state.specificBlockDate)} liberado!`
    );
  });

  document.getElementById('crm-save-config-btn')?.addEventListener('click', () => {
    persistDraftConfig();
  });

  document.getElementById('cfg-save-pix-btn')?.addEventListener('click', () => {
    persistDraftConfig('Configuração do Sinal Pix salva e sincronizada!');
  });

  document.getElementById('cfg-pix-enabled')?.addEventListener('change', async (e) => {
    state.draftConfig.sinalAtivo = Boolean(e.target.checked);
    syncPixConfigPreview();
    await persistDraftConfig(
      state.draftConfig.sinalAtivo
        ? 'Exigência de Sinal Pix ativada no simulador!'
        : 'Exigência de Sinal Pix desativada no simulador!'
    );
  });

  ['cfg-pix-key', 'cfg-pix-name', 'cfg-pix-city', 'cfg-pix-percent'].forEach((fieldId) => {
    document.getElementById(fieldId)?.addEventListener('input', () => {
      const pctInput = document.getElementById('cfg-pix-percent');
      if (pctInput) {
        const val = Math.round(Number(pctInput.value));
        if (Number.isFinite(val) && val >= 5 && val <= 100) {
          state.draftConfig.sinalPercentual = val;
        }
      }
      syncPixConfigPreview();
    });
  });

  // Aba 3: Filtros de Clientes
  document.querySelectorAll('[data-client-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.clientFilter = btn.getAttribute('data-client-filter');
      document.querySelectorAll('[data-client-filter]').forEach((b) =>
        b.classList.toggle('is-active', b === btn)
      );
      renderClientsTab();
    });
  });

  document.getElementById('crm-client-search')?.addEventListener('input', (e) => {
    state.clientSearch = e.target.value;
    renderClientsTab();
  });
}

async function initAdminApp() {
  bindEvents();
  const ctx = await initBackend();
  state.isDemoMode = ctx.isDemoMode;

  const demoHint = document.getElementById('crm-login-demo-hint');
  const modeIndicator = document.getElementById('crm-mode-indicator');
  const resetDemoBtn = document.getElementById('crm-reset-demo-btn');

  if (demoHint) demoHint.hidden = !ctx.isDemoMode;
  if (resetDemoBtn) resetDemoBtn.hidden = !ctx.isDemoMode;
  if (modeIndicator) {
    modeIndicator.textContent = ctx.isDemoMode
      ? 'Modo Demonstração · localStorage'
      : 'Firebase Cloud · Conectado';
    modeIndicator.classList.toggle('is-demo', ctx.isDemoMode);
  }

  subscribeAdminAuth((user) => {
    state.user = user;
    const loginView = document.getElementById('crm-login-view');
    const appShell = document.getElementById('crm-app-shell');

    if (!user) {
      stopAuthenticatedListeners();
      if (loginView) loginView.hidden = false;
      if (appShell) appShell.hidden = true;
    } else {
      if (loginView) loginView.hidden = true;
      if (appShell) appShell.hidden = false;
      startAuthenticatedListeners();
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminApp);
} else {
  initAdminApp();
}
})();
