/**
 * PET VILLA — Simulador Interativo, WhatsApp 24h & Micro-interações (21st.dev + Performance)
 * Edite `WHATSAPP_NUMBER` abaixo (apenas números: DDI + DDD + Telefone)
 */

const STUDIO_CONFIG = {
  WHATSAPP_NUMBER: '5561999999999',
  STUDIO_NAME: 'Pet Villa',
};

// Ativa a folha do Google Fonts carregada como media="print" sem exigir inline JS na tag <link>
if (typeof document !== 'undefined') {
  const gfLink = document.getElementById('google-fonts-stylesheet');
  if (gfLink && gfLink.media === 'print') {
    gfLink.media = 'all';
  }
}

/**
 * Parâmetros Ajustáveis do Smooth Scroll (Lenis)
 * - wrapperSelector: contêiner raiz de rolagem ('html' -> viewport principal)
 * - contentSelector: contêiner de conteúdo medido pelo ResizeObserver interno
 * - lerp: inércia de interpolação (0.10–0.12 = deslize contínuo "no gelo" com resposta rápida)
 * - wheelMultiplier: sensibilidade do wheel/trackpad (1.0 = resposta imediata sem peso artificial)
 * - anchorDuration / anchorOffset: transição suave e margem superior para links #ancora
 * - nestedPreventSelector: seletores de modais/áreas com scroll vertical próprio a isolar
 */
const SMOOTH_SCROLL_CONFIG = {
  wrapperSelector: 'html',
  contentSelector: '.page-stack',
  lerp: 0.105,
  wheelMultiplier: 1.0,
  anchorDuration: 1.0,
  anchorOffset: -10,
  nestedPreventSelector: '[data-lenis-prevent]',
};

/**
 * Parâmetros Ajustáveis da Entrada Slide Lateral
 * - selector: seletor dos alvos animados (ex.: '[data-slide-in]')
 * - defaultDirection: direção padrão quando o atributo está vazio ('left' = -distancePx | 'right' = +distancePx)
 * - distancePx: deslocamento horizontal inicial em pixels (28 -> translateX(-28px) / translateX(28px))
 * - durationMs: duração da transição em milissegundos (600ms)
 * - easing: curva de desaceleração (cubic-bezier(0.22, 1, 0.36, 1))
 * - threshold: fração de visibilidade na viewport para disparo único (~0.2 = 20%)
 */
const SLIDE_IN_CONFIG = {
  selector: '[data-slide-in]',
  defaultDirection: 'left',
  distancePx: 28,
  durationMs: 600,
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  threshold: 0.2,
};

/**
 * Parâmetros Ajustáveis da Entrada Stagger ([CONTÊINER] -> [SELETORES DOS ITENS])
 * - containerSelector: seletor dos contêineres observados ('[data-stagger], [data-rb-stagger]')
 * - defaultItemSelector: seletor padrão dos filhos caso o atributo data-stagger esteja vazio (':scope > *')
 * - distancePx: deslocamento vertical inicial em pixels (18 -> translateY(18px))
 * - durationMs: duração da transição de cada item (450ms)
 * - stepMs: intervalo entre itens consecutivos na ordem visual/leitura (80ms)
 * - maxDelayMs: teto máximo de atraso acumulado para listas longas (480ms)
 * - easing: curva de desaceleração (cubic-bezier(0.22, 1, 0.36, 1))
 * - threshold: fração mínima de entrada do contêiner na viewport (0.12)
 * - rowTolerancePx: tolerância vertical (px) para agrupar cards da mesma linha ao ordenar leitura
 */
const STAGGER_CONFIG = {
  containerSelector: '[data-stagger], [data-rb-stagger]',
  defaultItemSelector: ':scope > *',
  distancePx: 18,
  durationMs: 450,
  stepMs: 80,
  maxDelayMs: 480,
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  threshold: 0.12,
  rowTolerancePx: 10,
};

/**
 * Parâmetros Ajustáveis do Motion Path Curvo ([CONTÊINER] + [SELETOR] + [EVENTO OU ESTADO])
 * - containerSelector: contêiner estável de referência ('#how-motion-stage')
 * - travelerSelector: elemento decorativo que percorre a curva ('#how-motion-traveler')
 * - svgSelector / guidePathSelector: trilha SVG responsiva desenhada no fundo
 * - waypointsSelector: âncoras de layout real usadas para dimensionar a curva Bézier
 * - replayTriggerSelector: seletores que reiniciam o voo ao interagir (mouseenter / click)
 * - durationMs: duração total do trajeto do início ao fim (~1200ms = 1,2s)
 * - easing: aceleração e desaceleração suaves ('cubic-bezier(0.42, 0, 0.2, 1)')
 * - rotateWithTangent: true acompanha a tangente (offset-rotate: auto); false mantém 0deg
 * - waveAmplitudePx: arqueamento vertical suave da trajetória Bézier
 * - viewportThreshold: fração visível para o disparo inicial automático (0.35)
 */
const MOTION_PATH_CONFIG = {
  containerSelector: '#how-motion-stage',
  travelerSelector: '#how-motion-traveler',
  svgSelector: '#how-motion-svg',
  guidePathSelector: '#how-motion-guide',
  waypointsSelector: '.how-step__icon-box',
  replayTriggerSelector:
    '#como-funciona .how-script-wrap, #como-funciona .how-step:first-child .how-step__icon-box',
  durationMs: 1200,
  easing: 'cubic-bezier(0.42, 0, 0.2, 1)',
  rotateWithTangent: true,
  waveAmplitudePx: 22,
  viewportThreshold: 0.35,
};

const PORTE_OPTIONS = {
  P: {
    id: 'P',
    label: 'Pequeno',
    weightRange: 'Até 10 kg',
    examples: 'Até 10 kg (ex: Shih Tzu, Pug, Spitz, Maltês)',
  },
  M: {
    id: 'M',
    label: 'Médio',
    weightRange: 'De 11 a 25 kg',
    examples: 'De 11 a 25 kg (ex: Beagle, Buldogue Francês, Cocker, SRD médio)',
  },
  G: {
    id: 'G',
    label: 'Grande',
    weightRange: 'Acima de 25 kg',
    examples: 'Acima de 25 kg (ex: Golden, Labrador, Pastor, SRD grande)',
  },
};

const SERVICES_CATALOG = [
  {
    id: 'banho',
    num: '01.',
    title: 'Banho Completo',
    desc: 'Dupla lavagem com shampoo hipoalergênico, água morna, corte de unhas, limpeza de ouvidos e escovação.',
    tags: ['Hipoalergênico', 'Unhas inclusas'],
    prices: { P: 65, M: 85, G: 115 },
    minutes: { P: 45, M: 60, G: 75 },
    handNote: 'o mais pedido da casa',
  },
  {
    id: 'tosa-higienica',
    num: '02.',
    title: 'Tosa Higiênica',
    desc: 'Aparação delicada nas patinhas, barriga e área íntima para facilitar a limpeza em casa.',
    tags: ['Conforto diário', 'Toque suave'],
    prices: { P: 30, M: 40, G: 50 },
    minutes: { P: 20, M: 25, G: 30 },
  },
  {
    id: 'tosa-tesoura',
    num: '03.',
    title: 'Tosa na Tesoura',
    desc: 'Corte feito todo à mão no comprimento que você pedir, respeitando o caimento natural da pelagem.',
    tags: ['Feita à mão', 'Corte sob medida'],
    prices: { P: 85, M: 110, G: 145 },
    minutes: { P: 50, M: 65, G: 80 },
  },
  {
    id: 'hidratacao',
    num: '04.',
    title: 'Hidratação de Pelagem',
    desc: 'Máscara nutritiva após o banho para devolver maciez aos fios ressecados pelo clima seco de Brasília.',
    tags: ['Clima seco', 'Fios macios'],
    prices: { P: 35, M: 45, G: 60 },
    minutes: { P: 15, M: 20, G: 25 },
  },
  {
    id: 'desembolo',
    num: '05.',
    title: 'Desembolo Cuidadoso',
    desc: 'Remoção paciente de nós com creme deslizante antes da água, protegendo a pele de puxões.',
    tags: ['Sem puxões', 'Creme deslizante'],
    prices: { P: 35, M: 50, G: 70 },
    minutes: { P: 25, M: 35, G: 45 },
  },
  {
    id: 'taxi-pet',
    num: '06.',
    title: 'Táxi Pet (Busca e Entrega)',
    desc: 'Busca e entrega em carro climatizado com caixa higienizada em até 8 km da 408 Sul.',
    tags: ['Raio de 8 km', 'Ida e volta'],
    prices: { P: 25, M: 30, G: 35 },
    minutes: { P: 0, M: 0, G: 0 },
  },
];

const state = {
  selectedPorte: 'P',
  selectedServices: new Set(),
  taxiAddress: '',
  taxiReference: '',
  pixEnabled: true,
  pixPercent: 30,
  displayedTotal: 0,
  inSimulatorZone: false,
  summaryCtaInView: false,
  footerInView: false,
};

// Map O(1) para atualizar cards sem reconstruir innerHTML a cada clique (js-index-maps)
const serviceCardRefs = new Map();
let numberAnimFrame = null;

function formatBRL(value) {
  return `R$ ${value}`;
}

function formatExactBRL(value) {
  if (window.PetVillaDB?.formatMoneyBR) {
    return window.PetVillaDB.formatMoneyBR(value);
  }
  const num = Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  return `R$ ${(Number.isFinite(num) ? num : 0).toFixed(2).replace('.', ',')}`;
}

function getPixSplitForTotal(totalValue) {
  if (window.PetVillaDB?.calculatePixSplit) {
    return window.PetVillaDB.calculatePixSplit(totalValue, state.pixPercent);
  }
  const pct = Math.min(100, Math.max(5, Math.round(Number(state.pixPercent) || 30)));
  const total = Math.round((Number(totalValue) + Number.EPSILON) * 100) / 100;
  const sinal = Math.round((total * (pct / 100) + Number.EPSILON) * 100) / 100;
  const restante = Math.max(0, Math.round((total - sinal + Number.EPSILON) * 100) / 100);
  return {
    percentual: pct,
    restantePercentual: Math.max(0, 100 - pct),
    valorTotal: total,
    valorSinal: sinal,
    valorRestante: restante,
  };
}

function formatDurationLabel(totalMinutes) {
  if (totalMinutes <= 0) return 'Transporte apenas';
  if (totalMinutes < 60) return `~${totalMinutes} min de atendimento`;

  const rounded = Math.round(totalMinutes / 15) * 15;
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;

  return mins === 0
    ? `~${hours}h de atendimento`
    : `~${hours}h${String(mins).padStart(2, '0')} de atendimento`;
}

function buildWhatsAppUrl(message) {
  const cleanPhone = STUDIO_CONFIG.WHATSAPP_NUMBER.replace(/\D/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

function buildPackageMessage(porteObj, chosenServices, totalValue) {
  const serviceLines = chosenServices
    .map((svc) => `  - ${svc.title} (${formatBRL(svc.prices[porteObj.id])})`)
    .join('\n');

  return [
    `Olá, calculei um pacote de banho/tosa no site da ${STUDIO_CONFIG.STUDIO_NAME} e gostaria de agendar um horário:`,
    '',
    `• Porte: ${porteObj.label} (${porteObj.weightRange})`,
    '• Serviços selecionados:',
    serviceLines,
    `• Valor estimado total: ${formatBRL(totalValue)}`,
    '',
    `Quais são os próximos horários livres na ${STUDIO_CONFIG.STUDIO_NAME} (408 Sul)?`,
  ].join('\n');
}

/* ==========================================================================
   21st.dev #1: NumberFlow (Odômetro Suave nos Valores Totais)
   ========================================================================== */
function animateTotalDisplay(targetValue) {
  const totalValueEl = document.getElementById('summary-total-value');
  const mobileTotalEl = document.getElementById('mobile-summary-total');

  if (!totalValueEl && !mobileTotalEl) return;

  const startValue = state.displayedTotal;
  if (
    startValue === targetValue ||
    typeof requestAnimationFrame !== 'function' ||
    (typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  ) {
    state.displayedTotal = targetValue;
    if (totalValueEl) totalValueEl.textContent = formatBRL(targetValue);
    if (mobileTotalEl) mobileTotalEl.textContent = `Total: ${formatBRL(targetValue)}`;
    return;
  }

  if (numberAnimFrame) cancelAnimationFrame(numberAnimFrame);

  const duration = 260;
  const startTime = performance.now();

  if (totalValueEl) totalValueEl.classList.add('is-ticking');
  if (mobileTotalEl) mobileTotalEl.classList.add('is-ticking');

  function step(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // cubic ease-out
    const current = Math.round(startValue + (targetValue - startValue) * eased);

    state.displayedTotal = current;
    if (totalValueEl) totalValueEl.textContent = formatBRL(current);
    if (mobileTotalEl) mobileTotalEl.textContent = `Total: ${formatBRL(current)}`;

    if (progress < 1) {
      numberAnimFrame = requestAnimationFrame(step);
    } else {
      state.displayedTotal = targetValue;
      if (totalValueEl) totalValueEl.classList.remove('is-ticking');
      if (mobileTotalEl) mobileTotalEl.classList.remove('is-ticking');
      numberAnimFrame = null;
    }
  }

  numberAnimFrame = requestAnimationFrame(step);
}

/* ==========================================================================
   21st.dev #2: Sliding Pill Indicator no Seletor de Porte (P | M | G)
   ========================================================================== */
function syncSizePillSlider() {
  const track = document.getElementById('size-pills-track');
  const slider = document.getElementById('size-pill-slider');
  if (!track || !slider) return;

  const activeBtn = track.querySelector('.size-pill-btn.is-active');
  if (!activeBtn) return;

  const x = activeBtn.offsetLeft;
  const y = activeBtn.offsetTop;
  const w = activeBtn.offsetWidth;
  const h = activeBtn.offsetHeight;

  if (w > 0 && h > 0) {
    slider.style.width = `${w}px`;
    slider.style.height = `${h}px`;
    slider.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    track.classList.add('has-slider');
  }
}

/* ==========================================================================
   Renderização Inicial Única + Atualização Cirúrgica O(1) dos Cards 01.–06.
   ========================================================================== */
function mountServicesGrid() {
  const grid = document.getElementById('services-grid');
  if (!grid) return;

  const porte = state.selectedPorte;
  serviceCardRefs.clear();

  grid.innerHTML = SERVICES_CATALOG.map((svc) => {
    const isSelected = state.selectedServices.has(svc.id);
    const price = svc.prices[porte];
    const tagsHtml = svc.tags
      .map((tag) => `<span class="service-tag">${tag}</span>`)
      .join('');
    const handHtml = svc.handNote
      ? `<span class="service-card__hand">${svc.handNote}</span>`
      : '';

    return `
      <button
        type="button"
        class="service-card ${isSelected ? 'is-selected' : ''}"
        data-service-id="${svc.id}"
        aria-pressed="${isSelected}"
      >
        <div class="service-card__top">
          <span class="service-card__num">${svc.num}</span>
          <span class="service-card__toggle" aria-hidden="true">${isSelected ? '✓ Adicionado' : '+ Adicionar'}</span>
        </div>

        <div>
          <h3 class="service-card__title">${svc.title}</h3>
          <p class="service-card__desc">${svc.desc}</p>
          <div class="service-card__tags">${tagsHtml}</div>
        </div>

        <div class="service-card__footer">
          <span class="price-pill">+ ${formatBRL(price)}</span>
          ${handHtml}
        </div>
      </button>
    `;
  }).join('');

  SERVICES_CATALOG.forEach((svc) => {
    const btn = grid.querySelector(`[data-service-id="${svc.id}"]`);
    if (btn) {
      serviceCardRefs.set(svc.id, {
        btn,
        toggleEl: btn.querySelector('.service-card__toggle'),
        priceEl: btn.querySelector('.price-pill'),
        svc,
      });
    }
  });
}

function syncServicesGridState(toggledId = null) {
  const porte = state.selectedPorte;
  serviceCardRefs.forEach(({ btn, toggleEl, priceEl, svc }, id) => {
    const isSelected = state.selectedServices.has(id);
    btn.classList.toggle('is-selected', isSelected);
    btn.setAttribute('aria-pressed', String(isSelected));
    if (toggleEl) {
      toggleEl.textContent = isSelected ? '✓ Adicionado' : '+ Adicionar';
      if (id === toggledId) {
        toggleEl.classList.remove('is-popping');
        void toggleEl.offsetWidth;
        toggleEl.classList.add('is-popping');
      }
    }
    if (priceEl) priceEl.textContent = `+ ${formatBRL(svc.prices[porte])}`;
  });
}

/* ==========================================================================
   Visibilidade Inteligente da Sticky Bar Mobile
   ========================================================================== */
function syncMobileBarVisibility() {
  const mobileBarEl = document.getElementById('mobile-summary-bar');
  if (!mobileBarEl) return;

  const hasSelection = state.selectedServices.size > 0;
  const shouldShow =
    state.inSimulatorZone &&
    !state.summaryCtaInView &&
    !state.footerInView;

  mobileBarEl.classList.toggle('is-empty', !hasSelection);
  mobileBarEl.classList.toggle('is-hidden', !shouldShow);
  if (document.body && document.body.classList) {
    document.body.classList.toggle('has-mobile-bar', shouldShow);
  }
}

function initMobileBarObserver() {
  const simSection = document.getElementById('simulador');
  const summaryCta = document.getElementById('summary-whatsapp-cta');
  const footerEl = document.querySelector('footer.bento-section');

  if (!simSection || typeof window === 'undefined') return;

  let scrollTicking = false;

  const evaluateZone = () => {
    scrollTicking = false;
    // Em desktop (> 767px) a barra mobile tem display: none — evita leitura desnecessária de layout
    if (window.innerWidth > 767) return;

    const rect = simSection.getBoundingClientRect();
    const nextInZone = rect.top < window.innerHeight * 0.68 && rect.bottom > 180;
    if (nextInZone !== state.inSimulatorZone) {
      state.inSimulatorZone = nextInZone;
      syncMobileBarVisibility();
    }
  };

  const onScrollOrResize = () => {
    if (window.innerWidth > 767 || scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(evaluateZone);
  };

  window.addEventListener('scroll', onScrollOrResize, { passive: true });
  window.addEventListener('resize', onScrollOrResize, { passive: true });

  if (typeof IntersectionObserver === 'function') {
    if (summaryCta) {
      const ctaObs = new IntersectionObserver(
        (entries) => {
          state.summaryCtaInView = entries[0]?.isIntersecting ?? false;
          syncMobileBarVisibility();
        },
        { threshold: 0.35 }
      );
      ctaObs.observe(summaryCta);
    }

    if (footerEl) {
      const footerObs = new IntersectionObserver(
        (entries) => {
          state.footerInView = entries[0]?.isIntersecting ?? false;
          syncMobileBarVisibility();
        },
        { threshold: 0.15 }
      );
      footerObs.observe(footerEl);
    }
  }

  evaluateZone();
}

function updateSummary(animatePrice = true) {
  const porteObj = PORTE_OPTIONS[state.selectedPorte];
  const chosenServices = SERVICES_CATALOG.filter((svc) =>
    state.selectedServices.has(svc.id)
  );

  let totalValue = 0;
  let totalMinutes = 0;
  for (let i = 0; i < chosenServices.length; i += 1) {
    totalValue += chosenServices[i].prices[porteObj.id];
    totalMinutes += chosenServices[i].minutes[porteObj.id];
  }

  const sizeHintEl = document.getElementById('size-weight-hint');
  if (sizeHintEl) {
    sizeHintEl.textContent = porteObj.examples;
  }

  const porteLabelEl = document.getElementById('summary-porte-label');
  const durationEl = document.getElementById('summary-duration');
  const itemsListEl = document.getElementById('summary-items-list');
  const emptyStateEl = document.getElementById('summary-empty-state');
  const summaryCtaEl = document.getElementById('summary-whatsapp-cta');
  const summaryCtaLabelEl = document.getElementById('summary-cta-label');
  const countBadgeEl = document.getElementById('services-count-badge');
  const clearBtnEl = document.getElementById('services-clear-btn');

  const mobileMetaEl = document.getElementById('mobile-summary-meta');
  const mobileTotalEl = document.getElementById('mobile-summary-total');
  const mobileCtaEl = document.getElementById('mobile-whatsapp-cta');

  if (porteLabelEl) {
    porteLabelEl.textContent = `Estimativa para porte ${porteObj.label} (${porteObj.weightRange})`;
  }

  const hasSelection = chosenServices.length > 0;
  const hasGroomingService = chosenServices.some((svc) => svc.id !== 'taxi-pet');
  const canProceedToSchedule = hasSelection && hasGroomingService;

  if (countBadgeEl) {
    countBadgeEl.textContent = hasSelection
      ? `${chosenServices.length} ${chosenServices.length === 1 ? 'selecionado' : 'selecionados'}`
      : 'Nenhum selecionado';
    countBadgeEl.classList.toggle('is-active', hasSelection);
  }

  if (clearBtnEl) {
    clearBtnEl.hidden = !hasSelection;
  }

  if (hasSelection) {
    if (animatePrice) {
      animateTotalDisplay(totalValue);
    } else {
      state.displayedTotal = totalValue;
      const totalValueEl = document.getElementById('summary-total-value');
      if (totalValueEl) totalValueEl.textContent = formatBRL(totalValue);
      if (mobileTotalEl) mobileTotalEl.textContent = `Total: ${formatBRL(totalValue)}`;
    }
  } else {
    if (numberAnimFrame) {
      cancelAnimationFrame(numberAnimFrame);
      numberAnimFrame = null;
    }
    state.displayedTotal = 0;
    const totalValueEl = document.getElementById('summary-total-value');
    if (totalValueEl) {
      totalValueEl.classList.remove('is-ticking');
      totalValueEl.textContent = 'R$ 0';
    }
  }

  if (durationEl) {
    durationEl.textContent = formatDurationLabel(totalMinutes);
    durationEl.style.display = hasSelection ? 'inline-block' : 'none';
  }

  syncMobileBarVisibility();

  const pixBoxEl = document.getElementById('summary-pix-breakdown');
  const pixTotalEl = document.getElementById('summary-pix-total');
  const pixSignalLabelEl = document.getElementById('summary-pix-signal-label');
  const pixSignalEl = document.getElementById('summary-pix-signal');
  const pixRestLabelEl = document.getElementById('summary-pix-rest-label');
  const pixRestEl = document.getElementById('summary-pix-rest');

  if (!hasSelection) {
    if (itemsListEl) itemsListEl.innerHTML = '';
    if (emptyStateEl) emptyStateEl.hidden = false;
    if (pixBoxEl) pixBoxEl.hidden = true;

    if (summaryCtaLabelEl) {
      summaryCtaLabelEl.textContent = 'Escolha pelo menos 1 serviço';
    }
    if (summaryCtaEl) {
      summaryCtaEl.classList.add('is-disabled');
      summaryCtaEl.setAttribute('aria-disabled', 'true');
      summaryCtaEl.disabled = true;
    }

    if (mobileMetaEl) {
      mobileMetaEl.textContent = `Porte ${porteObj.label} · Monte seu pacote`;
    }
    if (mobileTotalEl) {
      mobileTotalEl.classList.remove('is-ticking');
      mobileTotalEl.textContent = 'Toque nos cards acima ✦';
    }
    if (mobileCtaEl) {
      mobileCtaEl.classList.add('is-disabled');
      mobileCtaEl.setAttribute('aria-disabled', 'true');
      mobileCtaEl.disabled = true;
    }
    return;
  }

  if (emptyStateEl) emptyStateEl.hidden = true;

  const pixSplit = getPixSplitForTotal(totalValue);
  if (pixBoxEl) {
    pixBoxEl.hidden = !state.pixEnabled;
    if (state.pixEnabled) {
      if (pixTotalEl) pixTotalEl.textContent = formatExactBRL(pixSplit.valorTotal);
      if (pixSignalLabelEl) {
        pixSignalLabelEl.textContent = `💠 Sinal de ${pixSplit.percentual}% agora`;
      }
      if (pixSignalEl) pixSignalEl.textContent = formatExactBRL(pixSplit.valorSinal);
      if (pixRestLabelEl) {
        pixRestLabelEl.textContent = `Restante na retirada (${pixSplit.restantePercentual}%)`;
      }
      if (pixRestEl) pixRestEl.textContent = formatExactBRL(pixSplit.valorRestante);
    }
  }

  if (summaryCtaLabelEl) {
    summaryCtaLabelEl.textContent = canProceedToSchedule
      ? 'Escolher data e horário'
      : 'Adicione também o banho ou tosa';
  }

  if (itemsListEl) {
    itemsListEl.innerHTML = chosenServices
      .map(
        (svc) => `
        <li class="summary-item">
          <span class="summary-item__name">
            <span class="summary-item__check" aria-hidden="true">✓</span>
            ${svc.title}
          </span>
          <span class="summary-item__right">
            <strong>${formatBRL(svc.prices[porteObj.id])}</strong>
            <button
              type="button"
              class="summary-item__remove"
              data-remove-service="${svc.id}"
              aria-label="Remover ${svc.title}"
              title="Remover serviço"
            >✕</button>
          </span>
        </li>
      `
      )
      .join('');
  }

  if (summaryCtaEl) {
    summaryCtaEl.classList.toggle('is-disabled', !canProceedToSchedule);
    if (canProceedToSchedule) {
      summaryCtaEl.removeAttribute('aria-disabled');
      summaryCtaEl.disabled = false;
    } else {
      summaryCtaEl.setAttribute('aria-disabled', 'true');
      summaryCtaEl.disabled = true;
    }
  }

  const countLabel =
    chosenServices.length === 1
      ? '1 serviço'
      : `${chosenServices.length} serviços`;

  if (mobileMetaEl) {
    mobileMetaEl.textContent = !canProceedToSchedule
      ? 'Táxi Pet · Falta escolher o banho/tosa'
      : state.pixEnabled
        ? `Porte ${porteObj.id} · Sinal ${pixSplit.percentual}%: ${formatExactBRL(pixSplit.valorSinal)}`
        : `Porte ${porteObj.id} · ${countLabel}`;
  }

  if (mobileCtaEl) {
    mobileCtaEl.classList.toggle('is-disabled', !canProceedToSchedule);
    if (canProceedToSchedule) {
      mobileCtaEl.removeAttribute('aria-disabled');
      mobileCtaEl.disabled = false;
    } else {
      mobileCtaEl.setAttribute('aria-disabled', 'true');
      mobileCtaEl.disabled = true;
    }
  }
}

window.__petVillaSimulator = {
  getSelectionSnapshot() {
    const porteObj = PORTE_OPTIONS[state.selectedPorte];
    const chosenServices = SERVICES_CATALOG.filter((svc) =>
      state.selectedServices.has(svc.id)
    );
    let totalValue = 0;
    let totalMinutes = 0;
    chosenServices.forEach((svc) => {
      totalValue += svc.prices[porteObj.id];
      totalMinutes += svc.minutes[porteObj.id];
    });
    const temTaxiPet = state.selectedServices.has('taxi-pet');
    const pixSplit = getPixSplitForTotal(totalValue);
    return {
      porte: porteObj.id,
      porteLabel: porteObj.label,
      weightRange: porteObj.weightRange,
      servicos: chosenServices.map((svc) => ({
        id: svc.id,
        titulo: svc.title,
        preco: svc.prices[porteObj.id],
      })),
      temTaxiPet,
      enderecoTaxi: state.taxiAddress,
      referenciaTaxi: state.taxiReference,
      totalValue,
      sinalAtivo: state.pixEnabled,
      sinalPercentual: pixSplit.percentual,
      valorSinal: pixSplit.valorSinal,
      valorRestante: pixSplit.valorRestante,
      totalMinutes,
      durationLabel: formatDurationLabel(totalMinutes),
      studioName: STUDIO_CONFIG.STUDIO_NAME,
      whatsappNumber: STUDIO_CONFIG.WHATSAPP_NUMBER,
    };
  },
  setTaxiDetails(address, reference) {
    state.taxiAddress = String(address ?? '');
    state.taxiReference = String(reference ?? '');
  },
};

function setupStaticWhatsAppLinks() {
  const staticLinks = document.querySelectorAll('[data-wa-message]');
  staticLinks.forEach((link) => {
    const msg = link.getAttribute('data-wa-message');
    if (msg) {
      link.href = buildWhatsAppUrl(msg);
    }
  });
}

function initSimulator() {
  const sizeButtons = document.querySelectorAll('[data-porte]');
  const servicesGrid = document.getElementById('services-grid');
  const sizeTrack = document.getElementById('size-pills-track');

  sizeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const chosenPorte = btn.getAttribute('data-porte');
      if (!PORTE_OPTIONS[chosenPorte] || state.selectedPorte === chosenPorte) return;

      state.selectedPorte = chosenPorte;
      sizeButtons.forEach((b) => {
        const active = b.getAttribute('data-porte') === chosenPorte;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });

      syncSizePillSlider();
      syncServicesGridState();
      updateSummary(true);
    });
  });

  if (servicesGrid) {
    servicesGrid.addEventListener('click', (event) => {
      const card = event.target.closest('[data-service-id]');
      if (!card) return;

      const serviceId = card.getAttribute('data-service-id');
      const wasSelected = state.selectedServices.has(serviceId);
      if (wasSelected) {
        state.selectedServices.delete(serviceId);
        if (serviceId === 'taxi-pet') {
          state.taxiAddress = '';
          state.taxiReference = '';
        }
      } else {
        state.selectedServices.add(serviceId);
      }

      syncServicesGridState(serviceId);
      updateSummary(true);
    });
  }

  const clearBtn = document.getElementById('services-clear-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      state.selectedServices.clear();
      state.taxiAddress = '';
      state.taxiReference = '';
      syncServicesGridState();
      updateSummary(false);
    });
  }

  const summaryItemsList = document.getElementById('summary-items-list');
  if (summaryItemsList) {
    summaryItemsList.addEventListener('click', (event) => {
      const removeBtn = event.target.closest('[data-remove-service]');
      if (!removeBtn) return;
      const serviceId = removeBtn.getAttribute('data-remove-service');
      if (serviceId && state.selectedServices.has(serviceId)) {
        state.selectedServices.delete(serviceId);
        if (serviceId === 'taxi-pet') {
          state.taxiAddress = '';
          state.taxiReference = '';
        }
        syncServicesGridState(serviceId);
        updateSummary(true);
      }
    });
  }

  mountServicesGrid();
  updateSummary(false);
  setupStaticWhatsAppLinks();
  syncSizePillSlider();

  // Sincroniza em tempo real a configuração do Sinal Pix definida no Mini-CRM
  if (window.PetVillaDB?.subscribeConfigAgenda) {
    window.PetVillaDB.subscribeConfigAgenda((cfg) => {
      const nextEnabled = cfg?.sinalAtivo !== false;
      const nextPercent = Number(cfg?.sinalPercentual) || 30;
      if (state.pixEnabled !== nextEnabled || state.pixPercent !== nextPercent) {
        state.pixEnabled = nextEnabled;
        state.pixPercent = nextPercent;
        updateSummary(false);
      }
    });
  }

  if (sizeTrack && typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => syncSizePillSlider());
    ro.observe(sizeTrack);
  } else if (typeof window !== 'undefined') {
    window.addEventListener('resize', syncSizePillSlider, { passive: true });
  }
}

/* ==========================================================================
   21st.dev #3: Carrossel Arrastável de Depoimentos + Dots + Setas
   ========================================================================== */
function initReviewsCarousel() {
  const track = document.getElementById('reviews-carousel');
  const prevBtn = document.getElementById('reviews-prev');
  const nextBtn = document.getElementById('reviews-next');
  const dotsWrap = document.getElementById('reviews-dots');

  if (!track) return;
  const cards = Array.from(track.querySelectorAll('.review-card'));
  if (cards.length === 0) return;

  if (dotsWrap) {
    dotsWrap.innerHTML = cards
      .map(
        (_, i) =>
          `<button type="button" class="reviews-dot ${i === 0 ? 'is-active' : ''}" data-slide="${i}" aria-label="Ir para depoimento ${i + 1}"></button>`
      )
      .join('');

    dotsWrap.addEventListener('click', (e) => {
      const dot = e.target.closest('[data-slide]');
      if (!dot) return;
      const idx = Number(dot.getAttribute('data-slide'));
      const targetCard = cards[idx];
      if (targetCard) {
        track.scrollTo({ left: targetCard.offsetLeft - track.offsetLeft, behavior: 'smooth' });
      }
    });
  }

  const updateActiveDot = () => {
    if (!dotsWrap) return;
    const scrollPos = track.scrollLeft;
    let closestIdx = 0;
    let minDiff = Infinity;

    cards.forEach((card, idx) => {
      const cardLeft = card.offsetLeft - track.offsetLeft;
      const diff = Math.abs(cardLeft - scrollPos);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = idx;
      }
    });

    const dots = dotsWrap.querySelectorAll('.reviews-dot');
    dots.forEach((d, idx) => d.classList.toggle('is-active', idx === closestIdx));
  };

  track.addEventListener('scroll', updateActiveDot, { passive: true });

  const getStepWidth = () => {
    const first = cards[0];
    return first ? first.offsetWidth + 16 : 320;
  };

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      track.scrollBy({ left: -getStepWidth(), behavior: 'smooth' });
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      track.scrollBy({ left: getStepWidth(), behavior: 'smooth' });
    });
  }

  // Drag-to-scroll no mouse
  let isDown = false;
  let startX = 0;
  let startScroll = 0;

  track.addEventListener('mousedown', (e) => {
    isDown = true;
    startX = e.pageX - track.offsetLeft;
    startScroll = track.scrollLeft;
    track.classList.add('is-dragging');
  });

  const stopDrag = () => {
    if (!isDown) return;
    isDown = false;
    track.classList.remove('is-dragging');
  };

  window.addEventListener('mouseup', stopDrag, { passive: true });
  track.addEventListener('mouseleave', stopDrag, { passive: true });

  track.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - track.offsetLeft;
    const walk = (x - startX) * 1.35;
    track.scrollLeft = startScroll - walk;
  });
}

/* ==========================================================================
   21st.dev #4: Smooth Animated Accordion (Single-Open 60fps no FAQ)
   ========================================================================== */
function initFaqAccordion() {
  const accordion = document.getElementById('faq-accordion');
  if (!accordion) return;

  const items = Array.from(accordion.querySelectorAll('.faq-item'));

  accordion.addEventListener('click', (event) => {
    const btn = event.target.closest('.faq-question');
    if (!btn) return;

    const parentItem = btn.closest('.faq-item');
    if (!parentItem) return;

    const isAlreadyOpen = parentItem.classList.contains('is-open');

    items.forEach((item) => {
      const qBtn = item.querySelector('.faq-question');
      const shouldOpen = item === parentItem && !isAlreadyOpen;
      item.classList.toggle('is-open', shouldOpen);
      if (qBtn) qBtn.setAttribute('aria-expanded', String(shouldOpen));
    });
  });
}

/* ==========================================================================
   21st.dev #5: Micro-interação Magnética Sutil nos CTAs Primários (Desktop)
   ========================================================================== */
function initMagneticButtons() {
  if (
    typeof window === 'undefined' ||
    !window.matchMedia ||
    !window.matchMedia('(hover: hover) and (pointer: fine)').matches
  ) {
    return;
  }

  const magneticBtns = document.querySelectorAll('.btn-pill--dark, .btn-nav-dark');
  magneticBtns.forEach((btn) => {
    btn.addEventListener(
      'mousemove',
      (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 6;
        const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 5;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${(dy - 1).toFixed(1)}px, 0)`;
      },
      { passive: true }
    );

    btn.addEventListener(
      'mouseleave',
      () => {
        btn.style.transform = '';
      },
      { passive: true }
    );
  });
}

function initHeroMedia() {
  const heroSection = document.getElementById('hero-section');
  const heroBall = document.getElementById('hero-ball');
  const heroGif = document.getElementById('hero-dog-gif');
  const heroWebpSource = document.getElementById('hero-dog-webp-source');

  if (heroGif) {
    // Promove do pôster WebP instantâneo (LCP < 28 KB) para WebP Animado (95% menor que o GIF) após load,
    // respeitando prefers-reduced-motion e economia de dados (Save-Data / 2G)
    const upgradeToAnimatedHero = () => {
      if (prefersReducedMotion()) return;
      const conn = navigator && navigator.connection;
      if (conn && (conn.saveData || /^(slow-2g|2g)$/i.test(conn.effectiveType || ''))) {
        return;
      }

      const isMobile = window.innerWidth <= 767;
      const animSrc = isMobile
        ? heroGif.getAttribute('data-anim-mobile')
        : heroGif.getAttribute('data-anim-desktop');
      if (!animSrc) return;

      const preloader = new Image();
      preloader.decoding = 'async';
      preloader.src = animSrc;

      const applySwap = () => {
        if (heroWebpSource) {
          heroWebpSource.removeAttribute('sizes');
          heroWebpSource.srcset = animSrc;
        } else {
          heroGif.src = animSrc;
        }
      };

      if (typeof preloader.decode === 'function') {
        preloader.decode().then(applySwap).catch(() => {});
      } else {
        preloader.onload = applySwap;
      }
    };

    const scheduleHeroUpgrade = () => {
      const scheduleIdle =
        window.requestIdleCallback || ((cb) => setTimeout(cb, 120));
      scheduleIdle(upgradeToAnimatedHero, { timeout: 1200 });
    };

    if (document.readyState === 'complete') {
      scheduleHeroUpgrade();
    } else {
      window.addEventListener('load', scheduleHeroUpgrade, { once: true });
    }
  }

  if (
    !heroSection ||
    !heroBall ||
    prefersReducedMotion() ||
    !window.matchMedia ||
    !window.matchMedia('(pointer: fine)').matches
  ) {
    return;
  }

  let ballRaf = null;
  let targetX = 0;
  let targetY = 0;

  heroSection.addEventListener(
    'mousemove',
    (event) => {
      const rect = heroSection.getBoundingClientRect();
      targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 8;
      targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 6;
      if (!ballRaf) {
        ballRaf = requestAnimationFrame(() => {
          ballRaf = null;
          heroBall.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0)`;
        });
      }
    },
    { passive: true }
  );

  heroSection.addEventListener(
    'mouseleave',
    () => {
      heroBall.style.transform = 'translate3d(0, 0, 0)';
    },
    { passive: true }
  );
}

/* ==========================================================================
   Smooth Scroll Principal ("Deslizar no Gelo" com Lenis + Acessibilidade)
   ========================================================================== */
function easeOutExpo(t) {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function initSmoothScroll() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  // Reutiliza instância existente para evitar dupla inicialização
  if (window.__petVillaSmoothScroll) {
    return window.__petVillaSmoothScroll;
  }

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  let lenis = null;
  let rafId = null;
  let idleFrames = 0;
  let isDestroyed = false;
  let lenisScriptLoading = false;

  const isFinePointerDesktop = () =>
    Boolean(
      window.innerWidth > 767 &&
        window.matchMedia &&
        window.matchMedia('(hover: hover) and (pointer: fine)').matches
    );

  const stopRaf = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const runRaf = (time) => {
    if (!lenis || document.hidden) {
      rafId = null;
      return;
    }
    lenis.raf(time);

    // Pausa o loop rAF automaticamente após ~300ms de repouso (0% de CPU ociosa durante leitura)
    if (lenis.isScrolling) {
      idleFrames = 0;
    } else {
      idleFrames += 1;
    }

    if (idleFrames < 20) {
      rafId = requestAnimationFrame(runRaf);
    } else {
      rafId = null;
    }
  };

  const startRaf = () => {
    idleFrames = 0;
    if (lenis && rafId === null && !document.hidden) {
      rafId = requestAnimationFrame(runRaf);
    }
  };

  const resolveAnchorTarget = (hash) => {
    if (!hash || hash === '#') return 0;
    try {
      const id = decodeURIComponent(hash.slice(1));
      return document.getElementById(id) || document.querySelector(hash);
    } catch {
      return null;
    }
  };

  const scrollToTarget = (target, options = {}) => {
    const isReduced = Boolean(reducedMotionQuery && reducedMotionQuery.matches);
    const offset = options.offset ?? SMOOTH_SCROLL_CONFIG.anchorOffset;

    if (lenis && !isReduced) {
      startRaf();
      lenis.scrollTo(target, {
        offset,
        duration: options.duration ?? SMOOTH_SCROLL_CONFIG.anchorDuration,
        easing: options.easing ?? easeOutExpo,
        immediate: Boolean(options.immediate),
      });
      return;
    }

    const behavior = isReduced || options.immediate ? 'auto' : 'smooth';
    if (target === 0) {
      window.scrollTo({ top: 0, behavior });
    } else if (target && typeof target.getBoundingClientRect === 'function') {
      const top = target.getBoundingClientRect().top + window.scrollY + offset;
      window.scrollTo({ top, behavior });
    }
  };

  // Preserva links de âncora (#simulador, #cuidados, #duvidas, #) + foco acessível + histórico
  const onAnchorClick = (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const link = event.target.closest('a[href^="#"]');
    if (!link) return;

    const href = link.getAttribute('href');
    if (!href) return;

    const target = resolveAnchorTarget(href);
    if (target === null) return;

    event.preventDefault();

    if (href === '#') {
      if (window.location.hash) {
        history.pushState(null, '', window.location.pathname + window.location.search);
      }
      scrollToTarget(0);
      return;
    }

    if (window.location.hash !== href) {
      history.pushState(null, '', href);
    }

    scrollToTarget(target);

    if (target instanceof HTMLElement) {
      if (!target.hasAttribute('tabindex')) {
        target.setAttribute('tabindex', '-1');
      }
      target.focus({ preventScroll: true });
    }
  };

  // Preserva navegação Voltar/Avançar do histórico para hashes
  const onPopState = () => {
    if (!window.location.hash) return;
    const target = resolveAnchorTarget(window.location.hash);
    if (target) {
      scrollToTarget(target, { duration: 0.75 });
    }
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      stopRaf();
    } else {
      startRaf();
    }
  };

  const loadLenisScriptIfNeeded = (onLoaded) => {
    if (typeof window.Lenis === 'function') {
      onLoaded();
      return;
    }
    if (lenisScriptLoading) return;
    lenisScriptLoading = true;

    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/lenis@1.1.20/dist/lenis.min.js';
    script.crossOrigin = 'anonymous';
    script.integrity =
      'sha384-eD5ubmuCcvTdCADWuSchJYE7wcj2nzNr0itbrh6w/KJyBiltSZ8w3VFRBSWu5YQ8';
    script.async = true;
    script.onload = () => {
      lenisScriptLoading = false;
      onLoaded();
    };
    script.onerror = () => {
      lenisScriptLoading = false;
    };
    document.head.appendChild(script);
  };

  const mountLenis = () => {
    // Em touch/mobile (syncTouch: false), preserva scroll nativo sem baixar nem rodar biblioteca externa
    if (
      isDestroyed ||
      lenis ||
      !isFinePointerDesktop() ||
      (reducedMotionQuery && reducedMotionQuery.matches)
    ) {
      return;
    }

    if (typeof window.Lenis !== 'function') {
      const scheduleIdle =
        window.requestIdleCallback || ((cb) => setTimeout(cb, 150));
      scheduleIdle(() => loadLenisScriptIfNeeded(mountLenis), { timeout: 1500 });
      return;
    }

    const contentEl =
      document.querySelector(SMOOTH_SCROLL_CONFIG.contentSelector) ||
      document.body;

    lenis = new window.Lenis({
      content: contentEl,
      lerp: SMOOTH_SCROLL_CONFIG.lerp,
      wheelMultiplier: SMOOTH_SCROLL_CONFIG.wheelMultiplier,
      smoothWheel: true,
      syncTouch: false, // Touch 100% nativo no mobile/tablet
      gestureOrientation: 'vertical', // Preserva swipe horizontal nativo no #reviews-carousel
      autoResize: true,
      prevent: (node) => {
        if (!node || !(node instanceof HTMLElement)) return false;
        if (node.closest(SMOOTH_SCROLL_CONFIG.nestedPreventSelector)) {
          return true;
        }
        // Preserva automaticamente qualquer modal ou contêiner interno com rolagem vertical própria
        let el = node;
        while (el && el !== document.body && el !== document.documentElement) {
          if (el.scrollHeight > el.clientHeight + 1) {
            const oy = window.getComputedStyle(el).overflowY;
            if (oy === 'auto' || oy === 'scroll') return true;
          }
          el = el.parentElement;
        }
        return false;
      },
    });

    startRaf();
  };

  const unmountLenis = () => {
    stopRaf();
    if (lenis) {
      lenis.destroy();
      lenis = null;
    }
  };

  const onReducedMotionChange = () => {
    if (reducedMotionQuery && reducedMotionQuery.matches) {
      unmountLenis();
    } else {
      mountLenis();
    }
  };

  const destroy = () => {
    if (isDestroyed) return;
    isDestroyed = true;
    unmountLenis();
    document.removeEventListener('click', onAnchorClick);
    window.removeEventListener('popstate', onPopState);
    window.removeEventListener('wheel', startRaf);
    window.removeEventListener('keydown', startRaf);
    window.removeEventListener('scroll', startRaf);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('pagehide', destroy);
    if (reducedMotionQuery && reducedMotionQuery.removeEventListener) {
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
    }
    delete window.__petVillaSmoothScroll;
  };

  document.addEventListener('click', onAnchorClick);
  window.addEventListener('popstate', onPopState);
  window.addEventListener('wheel', startRaf, { passive: true });
  window.addEventListener('keydown', startRaf, { passive: true });
  window.addEventListener('scroll', startRaf, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', destroy, { once: true });

  if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);
  }

  mountLenis();

  const controller = {
    get instance() {
      return lenis;
    },
    scrollTo: scrollToTarget,
    pause: () => lenis && lenis.stop(),
    resume: () => lenis && lenis.start(),
    destroy,
  };

  window.__petVillaSmoothScroll = controller;
  return controller;
}

/* ==========================================================================
   REACT BITS — 6 Componentes Interativos Integrados (reactbits.dev)
   1. Click Spark (<canvas> radial burst em #F2C057 e #3FBF7F)
   2. Scroll Reveal (Palavra por palavra em "Sobre a Pet Villa" + "cuidados")
   3. Bounce Cards (Física de mola 240Hz nas 4 Polaroids de Cuidados)
   4. Spotlight Card (Luz radial suave acompanhando o cursor nos cards)
   5. Animated Content (Entrada escalonada com limpeza de transform)
   6. Count Up (Contagem progressiva no badge de tutores da Hero)
   ========================================================================== */

function prefersReducedMotion() {
  return Boolean(
    typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/* React Bits #1: Click Spark (Canvas alocado preguiçosamente apenas no 1º clique) */
function initClickSpark() {
  if (typeof document === 'undefined' || prefersReducedMotion()) return;

  let canvas = null;
  let ctx = null;
  let dpr = 1;
  const sparks = [];
  const palette = ['#F2C057', '#3FBF7F', '#0E6D48'];
  let sparkRaf = null;

  const resizeCanvas = () => {
    if (!canvas || !ctx) return;
    const maxDpr = window.innerWidth <= 767 ? 1.5 : 2;
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const ensureCanvas = () => {
    if (canvas && ctx) return true;
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9998;';
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    if (!ctx) return false;
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });
    return true;
  };

  const renderSparks = (now) => {
    if (!ctx) {
      sparkRaf = null;
      return;
    }
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      const elapsed = now - s.start;
      if (elapsed >= s.duration) {
        sparks.splice(i, 1);
        continue;
      }

      const t = elapsed / s.duration;
      const eased = 1 - Math.pow(1 - t, 3);
      const dist = eased * s.radius;
      const lineLen = s.size * (1 - eased * 0.75);

      const x1 = s.x + Math.cos(s.angle) * dist;
      const y1 = s.y + Math.sin(s.angle) * dist;
      const x2 = s.x + Math.cos(s.angle) * (dist + lineLen);
      const y2 = s.y + Math.sin(s.angle) * (dist + lineLen);

      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = 1 - t;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }

    if (sparks.length > 0) {
      sparkRaf = requestAnimationFrame(renderSparks);
    } else {
      sparkRaf = null;
    }
  };

  document.addEventListener(
    'click',
    (e) => {
      if (prefersReducedMotion()) return;
      const interactive = e.target.closest(
        '.service-card, .size-pill-btn, .btn-pill, .btn-nav-dark, .reviews-nav-btn, .faq-question, .how-step__icon-box'
      );
      if (!interactive || !ensureCanvas()) return;

      let cx = e.clientX;
      let cy = e.clientY;
      // Caso acionado via teclado (Enter/Space -> detail === 0), centraliza no elemento
      if (e.detail === 0) {
        const r = interactive.getBoundingClientRect();
        cx = r.left + r.width / 2;
        cy = r.top + r.height / 2;
      }

      const now = performance.now();
      const count = 8;
      for (let i = 0; i < count; i += 1) {
        const baseAngle = (Math.PI * 2 * i) / count;
        sparks.push({
          x: cx,
          y: cy,
          angle: baseAngle + (Math.random() - 0.5) * 0.25,
          radius: 22 + Math.random() * 8,
          size: 11,
          duration: 400,
          start: now,
          color: palette[i % palette.length],
        });
      }

      if (!sparkRaf) {
        sparkRaf = requestAnimationFrame(renderSparks);
      }
    },
    { passive: true }
  );
}

/* React Bits #2: Scroll Reveal (Coalescido em rAF e restrito à visibilidade da seção) */
function initScrollReveal() {
  if (typeof document === 'undefined' || prefersReducedMotion()) return;

  const heading = document.getElementById('sobre-scroll-reveal');
  const cuidadosWord = document.getElementById('cuidados-word-scrub');
  const wordSpans = [];

  if (heading) {
    const plainLabel = heading.textContent.replace(/\s+/g, ' ').trim();
    heading.setAttribute('aria-label', plainLabel);

    const wrapTextNodes = (node) => {
      const children = Array.from(node.childNodes);
      children.forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const parts = (child.textContent || '').split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
            } else {
              const span = document.createElement('span');
              span.className = 'rb-reveal-word';
              span.setAttribute('aria-hidden', 'true');
              span.textContent = part;
              wordSpans.push(span);
              frag.appendChild(span);
            }
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          wrapTextNodes(child);
        }
      });
    };

    wrapTextNodes(heading);
  }

  if (wordSpans.length === 0 && !cuidadosWord) return;

  let scrubTicking = false;
  let headingNearView = true;
  let cuidadosNearView = true;
  let lastHeadingProgress = -1;

  const updateScrub = () => {
    scrubTicking = false;
    const vh = window.innerHeight || 800;

    if (heading && wordSpans.length > 0 && headingNearView) {
      const rect = heading.getBoundingClientRect();
      const start = vh * 0.88;
      const end = vh * 0.42;
      const rawProgress = (start - rect.top) / (start - end);
      const progress = Math.max(0, Math.min(1, rawProgress));

      if (Math.abs(progress - lastHeadingProgress) > 0.002) {
        lastHeadingProgress = progress;
        const total = wordSpans.length;
        for (let i = 0; i < total; i += 1) {
          const wordStart = (i / total) * 0.65;
          const local = Math.max(0, Math.min(1, (progress - wordStart) / 0.35));
          const opacity = 0.22 + local * 0.78;
          const y = (1 - local) * 4;
          wordSpans[i].style.opacity = opacity.toFixed(3);
          wordSpans[i].style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
        }
      }
    }

    if (
      cuidadosWord &&
      cuidadosNearView &&
      !cuidadosWord.classList.contains('is-prox-ready')
    ) {
      const rect = cuidadosWord.getBoundingClientRect();
      const start = vh * 0.90;
      const end = vh * 0.38;
      const pct = Math.max(0, Math.min(100, ((start - rect.top) / (start - end)) * 100));
      cuidadosWord.style.setProperty('--scrub-pct', `${pct.toFixed(1)}%`);
    }
  };

  const requestScrub = () => {
    if (scrubTicking || (!headingNearView && !cuidadosNearView)) return;
    scrubTicking = true;
    requestAnimationFrame(updateScrub);
  };

  if (typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target === heading) {
            headingNearView = entry.isIntersecting;
          } else if (entry.target === cuidadosWord) {
            cuidadosNearView = entry.isIntersecting;
          }
        });
        if (headingNearView || cuidadosNearView) requestScrub();
      },
      { rootMargin: '150px 0px' }
    );
    if (heading) io.observe(heading);
    if (cuidadosWord) io.observe(cuidadosWord);
  }

  window.addEventListener('scroll', requestScrub, { passive: true });
  window.addEventListener('resize', requestScrub, { passive: true });
  updateScrub();
}

/* Compartilhamento leve de cena ativa entre o Diagrama Cuidados e as Polaroids 3D */
let activateCareSceneExternal = null;

/* React Bits #2B: Variable Proximity no letreiro "cuidados" (Desktop c/ ponteiro fino + centros cacheados) */
function initCareVariableProximity() {
  if (
    typeof document === 'undefined' ||
    prefersReducedMotion() ||
    !window.matchMedia ||
    !window.matchMedia('(hover: hover) and (pointer: fine)').matches
  ) {
    return;
  }
  const wordEl = document.getElementById('cuidados-word-scrub');
  const sectionEl = document.getElementById('cuidados');
  if (!wordEl || !sectionEl) return;

  const rawText = wordEl.getAttribute('data-proximity-word') || wordEl.textContent.trim();
  if (!rawText) return;

  wordEl.textContent = '';
  const letters = [];
  for (const ch of rawText) {
    const span = document.createElement('span');
    span.className = 'rb-prox-letter';
    span.textContent = ch;
    wordEl.appendChild(span);
    letters.push(span);
  }
  wordEl.classList.add('is-prox-ready');

  // Cacheia coordenadas locais de cada letra relativas ao contêiner (evita 8 getBoundingClientRect/frame)
  let localCenters = [];
  const cacheLetterCenters = () => {
    localCenters = letters.map((el) => ({
      x: el.offsetLeft + el.offsetWidth * 0.5,
      y: el.offsetTop + el.offsetHeight * 0.52,
    }));
  };
  requestAnimationFrame(cacheLetterCenters);
  window.addEventListener('resize', cacheLetterCenters, { passive: true });

  let pointerX = -9999;
  let pointerY = -9999;
  let pointerActive = false;
  let isVisible = false;
  let rafId = null;

  const lerp = (a, b, t) => a + (b - a) * t;
  const mixRgb = (c1, c2, t) => {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return `rgb(${r}, ${g}, ${b})`;
  };

  const COL_MUTED = [222, 203, 212]; // #DECBD4
  const COL_EMERALD = [14, 109, 72]; // #0E6D48
  const COL_MINT = [63, 191, 127];   // #3FBF7F

  const renderLetters = (now) => {
    if (!isVisible || document.hidden) {
      rafId = null;
      return;
    }

    if (localCenters.length !== letters.length) {
      cacheLetterCenters();
    }

    const vh = window.innerHeight || 800;
    const wordRect = wordEl.getBoundingClientRect();
    const scrollProgress = Math.max(
      0,
      Math.min(1, (vh * 0.9 - wordRect.top) / (vh * 0.52))
    );

    const sigma = 92;
    const twoSigmaSq = 2 * sigma * sigma;
    const tSec = now * 0.001;

    for (let i = 0; i < letters.length; i += 1) {
      const el = letters[i];
      const lc = localCenters[i];
      const cx = wordRect.left + lc.x;
      const cy = wordRect.top + lc.y;

      let prox = 0;
      if (pointerActive) {
        const dx = pointerX - cx;
        const dy = pointerY - cy;
        const distSq = dx * dx + dy * dy;
        prox = Math.exp(-distSq / twoSigmaSq);
      }

      // Ondulação orgânica sutil quando em repouso para convidar interação
      const idleWave = (Math.sin(tSec * 2.2 - i * 0.55) + 1) * 0.5 * 0.16;
      const energy = Math.min(1, Math.max(prox, idleWave * scrollProgress));

      const letterReveal = Math.max(
        0,
        Math.min(1, (scrollProgress - i * 0.06) / 0.48)
      );

      const wght = Math.round(lerp(620, 800, Math.max(letterReveal * 0.55, energy)));
      const opsz = Math.round(lerp(22, 96, energy));
      const liftY = -10 * prox - 2.2 * idleWave * letterReveal;
      const scale = 1 + 0.13 * prox + 0.018 * idleWave * letterReveal;

      const baseCol = mixRgb(COL_MUTED, COL_EMERALD, letterReveal);
      const finalCol = prox > 0.03
        ? mixRgb(
            [
              Math.round(lerp(COL_MUTED[0], COL_EMERALD[0], letterReveal)),
              Math.round(lerp(COL_MUTED[1], COL_EMERALD[1], letterReveal)),
              Math.round(lerp(COL_MUTED[2], COL_EMERALD[2], letterReveal)),
            ],
            COL_MINT,
            Math.min(1, prox * 1.15)
          )
        : baseCol;

      el.style.fontVariationSettings = `'opsz' ${opsz}, 'wght' ${wght}`;
      el.style.transform = `translate3d(0, ${liftY.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
      el.style.color = finalCol;
    }

    rafId = requestAnimationFrame(renderLetters);
  };

  const startLoop = () => {
    if (!rafId && isVisible) {
      rafId = requestAnimationFrame(renderLetters);
    }
  };

  window.addEventListener(
    'mousemove',
    (e) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      pointerActive = true;
    },
    { passive: true }
  );

  window.addEventListener(
    'mouseleave',
    () => {
      pointerActive = false;
    },
    { passive: true }
  );

  if (typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
          if (isVisible) startLoop();
        });
      },
      { rootMargin: '120px 0px' }
    );
    io.observe(sectionEl);
  } else {
    isVisible = true;
    startLoop();
  }
}

/* Diagrama Orbital Interativo de Cuidados (4 Pilares + Portal Circular + SVG Bezier) */
function initInteractiveCareSection() {
  if (typeof document === 'undefined') return;
  const diagram = document.getElementById('care-interactive-diagram');
  if (!diagram) return;

  const points = Array.from(diagram.querySelectorAll('.care-point'));
  const scenes = Array.from(diagram.querySelectorAll('.care-scene-img'));
  const dots = Array.from(diagram.querySelectorAll('.care-stage-dot'));
  const polaroids = Array.from(document.querySelectorAll('#polaroid-bounce-grid .polaroid-card'));
  const liveNum = document.getElementById('care-live-num');
  const liveLabel = document.getElementById('care-live-label');
  const svgEl = document.getElementById('care-connectors-svg');
  const circleWrap = diagram.querySelector('.care-circle-wrap');

  if (points.length === 0 || scenes.length === 0) return;

  const SCENE_META = [
    { num: '01', label: 'Sala envidraçada' },
    { num: '02', label: 'Toalha lacrada' },
    { num: '03', label: 'Espuma neutra' },
    { num: '04', label: 'Aviso com foto' },
  ];

  let activeIdx = 0;
  let connectorGroups = [];

  const buildConnectors = () => {
    if (!svgEl || !circleWrap) return;
    const isDesktop = window.matchMedia && window.matchMedia('(min-width: 1041px)').matches;
    if (!isDesktop) {
      svgEl.innerHTML = '';
      connectorGroups = [];
      return;
    }

    const dRect = diagram.getBoundingClientRect();
    const cRect = circleWrap.getBoundingClientRect();
    if (dRect.width < 100 || cRect.width < 50) return;

    svgEl.setAttribute('viewBox', `0 0 ${dRect.width.toFixed(1)} ${dRect.height.toFixed(1)}`);
    const cx = cRect.left - dRect.left + cRect.width * 0.5;
    const cy = cRect.top - dRect.top + cRect.height * 0.5;
    const radius = cRect.width * 0.5 + 4;

    // Ângulos de ancoragem no círculo para os pilares 01, 02 (esq) e 03, 04 (dir)
    const targetAnglesDeg = [-148, 148, -32, 32];
    const ns = 'http://www.w3.org/2000/svg';
    svgEl.innerHTML = '';
    connectorGroups = [];

    points.forEach((pt, idx) => {
      const pRect = pt.getBoundingClientRect();
      const isLeft = idx < 2;
      const sx = isLeft ? pRect.right - dRect.left + 2 : pRect.left - dRect.left - 2;
      const sy = pRect.top - dRect.top + pRect.height * 0.5;

      const rad = (targetAnglesDeg[idx] * Math.PI) / 180;
      const ex = cx + Math.cos(rad) * radius;
      const ey = cy + Math.sin(rad) * radius;

      const spanX = Math.abs(ex - sx);
      const c1x = sx + (isLeft ? spanX * 0.52 : -spanX * 0.52);
      const c1y = sy;
      const c2x = ex + (isLeft ? -spanX * 0.36 : spanX * 0.36);
      const c2y = ey;

      const dPath = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`;

      const g = document.createElementNS(ns, 'g');
      g.setAttribute('class', `care-connector-group${idx === activeIdx ? ' is-active' : ''}`);

      const base = document.createElementNS(ns, 'path');
      base.setAttribute('class', 'care-connector-base');
      base.setAttribute('d', dPath);

      const active = document.createElementNS(ns, 'path');
      active.setAttribute('class', 'care-connector-active');
      active.setAttribute('d', dPath);

      const flow = document.createElementNS(ns, 'path');
      flow.setAttribute('class', 'care-connector-flow');
      flow.setAttribute('d', dPath);

      const endNode = document.createElementNS(ns, 'circle');
      endNode.setAttribute('class', 'care-connector-node');
      endNode.setAttribute('cx', ex.toFixed(1));
      endNode.setAttribute('cy', ey.toFixed(1));
      endNode.setAttribute('r', '4.5');

      g.appendChild(base);
      g.appendChild(active);
      g.appendChild(flow);
      g.appendChild(endNode);
      svgEl.appendChild(g);
      connectorGroups.push(g);
    });
  };

  const setActiveScene = (nextIdx) => {
    const safeIdx = ((nextIdx % SCENE_META.length) + SCENE_META.length) % SCENE_META.length;
    activeIdx = safeIdx;

    points.forEach((pt, i) => {
      const isAct = i === safeIdx;
      pt.classList.toggle('is-active', isAct);
      pt.setAttribute('aria-pressed', String(isAct));

      // Reinicia suavemente a barra de progresso do card ativo
      const fill = pt.querySelector('.care-point__progress-fill');
      if (fill && isAct) {
        fill.style.animation = 'none';
        void fill.offsetWidth;
        fill.style.animation = '';
      }
    });

    scenes.forEach((img, i) => {
      img.classList.toggle('is-active', i === safeIdx);
    });

    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === safeIdx);
    });

    connectorGroups.forEach((g, i) => {
      g.classList.toggle('is-active', i === safeIdx);
    });

    polaroids.forEach((card) => {
      const mapped = Number(card.getAttribute('data-polaroid-scene'));
      card.classList.toggle('is-scene-synced', mapped === safeIdx);
    });

    if (liveNum && liveLabel && SCENE_META[safeIdx]) {
      liveNum.textContent = SCENE_META[safeIdx].num;
      liveLabel.textContent = SCENE_META[safeIdx].label;
    }
  };

  activateCareSceneExternal = setActiveScene;

  points.forEach((pt, idx) => {
    pt.addEventListener('mouseenter', () => setActiveScene(idx), { passive: true });
    pt.addEventListener('click', () => setActiveScene(idx));
    pt.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setActiveScene(idx);
      }
    });

    const fill = pt.querySelector('.care-point__progress-fill');
    if (fill) {
      fill.addEventListener('animationend', () => {
        if (idx === activeIdx && !prefersReducedMotion()) {
          setActiveScene((activeIdx + 1) % SCENE_META.length);
        }
      });
    }
  });

  dots.forEach((dot, idx) => {
    dot.addEventListener('click', () => setActiveScene(idx));
  });

  diagram.addEventListener('mouseenter', () => diagram.classList.add('is-paused'), { passive: true });
  diagram.addEventListener('mouseleave', () => diagram.classList.remove('is-paused'), { passive: true });
  diagram.addEventListener('focusin', () => diagram.classList.add('is-paused'));
  diagram.addEventListener('focusout', (e) => {
    if (!diagram.contains(e.relatedTarget)) {
      diagram.classList.remove('is-paused');
    }
  });

  setActiveScene(0);
  requestAnimationFrame(buildConnectors);

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => buildConnectors());
    ro.observe(diagram);
  } else {
    window.addEventListener('resize', buildConnectors, { passive: true });
  }

  if (typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            requestAnimationFrame(buildConnectors);
          }
        });
      },
      { rootMargin: '200px 0px' }
    );
    io.observe(diagram);
  }
}

/* React Bits #3: Tilted Card 3D + Glare + Bounce Cards Spring Fan nas 4 Polaroids */
function initBouncePolaroids() {
  if (typeof window === 'undefined') return;
  const grid = document.getElementById('polaroid-bounce-grid');
  if (!grid) return;

  const cards = Array.from(grid.querySelectorAll('.polaroid-card'));
  if (cards.length === 0) return;

  // Em mobile ou reduced-motion, o toque ainda sincroniza a cena do diagrama acima
  cards.forEach((card) => {
    card.addEventListener('click', () => {
      const sceneAttr = card.getAttribute('data-polaroid-scene');
      if (sceneAttr !== null && typeof activateCareSceneExternal === 'function') {
        activateCareSceneExternal(Number(sceneAttr));
      }
    });
  });

  if (prefersReducedMotion()) return;

  const baseRotations = [-2.5, 1.8, -1.5, 2.5];
  const physics = cards.map((_, i) => ({
    x: 0,
    vx: 0,
    tx: 0,
    y: 0,
    vy: 0,
    ty: 0,
    rot: baseRotations[i % baseRotations.length],
    vrot: 0,
    trot: baseRotations[i % baseRotations.length],
    rx: 0,
    vrx: 0,
    trx: 0,
    ry: 0,
    vry: 0,
    try: 0,
    scale: 1,
    vscale: 0,
    tscale: 1,
  }));

  let hoveredIdx = -1;
  let animId = null;
  let lastTime = 0;

  const isDesktopHover = () =>
    window.matchMedia &&
    window.matchMedia('(min-width: 1041px) and (hover: hover)').matches;

  const stepSpring = (val, vel, target, stiffness, damping, dt) => {
    const force = -stiffness * (val - target) - damping * vel;
    const nextVel = vel + force * dt;
    const nextVal = val + nextVel * dt;
    return [nextVal, nextVel];
  };

  const tick = (now) => {
    const rawDt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
    lastTime = now;

    const stiffness = 215;
    const damping = 2 * 0.7 * Math.sqrt(stiffness);
    const substeps = 3;
    const dt = rawDt / substeps;
    let stillMoving = false;

    for (let i = 0; i < cards.length; i += 1) {
      const p = physics[i];
      for (let s = 0; s < substeps; s += 1) {
        [p.x, p.vx] = stepSpring(p.x, p.vx, p.tx, stiffness, damping, dt);
        [p.y, p.vy] = stepSpring(p.y, p.vy, p.ty, stiffness, damping, dt);
        [p.rot, p.vrot] = stepSpring(p.rot, p.vrot, p.trot, stiffness, damping, dt);
        [p.rx, p.vrx] = stepSpring(p.rx, p.vrx, p.trx, stiffness, damping, dt);
        [p.ry, p.vry] = stepSpring(p.ry, p.vry, p.try, stiffness, damping, dt);
        [p.scale, p.vscale] = stepSpring(p.scale, p.vscale, p.tscale, stiffness, damping, dt);
      }

      cards[i].style.transform =
        `perspective(950px) translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) ` +
        `rotateZ(${p.rot.toFixed(2)}deg) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) ` +
        `scale(${p.scale.toFixed(3)})`;

      if (
        Math.abs(p.x - p.tx) > 0.05 ||
        Math.abs(p.y - p.ty) > 0.05 ||
        Math.abs(p.rot - p.trot) > 0.05 ||
        Math.abs(p.rx - p.trx) > 0.05 ||
        Math.abs(p.ry - p.try) > 0.05 ||
        Math.abs(p.scale - p.tscale) > 0.002 ||
        Math.abs(p.vx) > 0.05 ||
        Math.abs(p.vscale) > 0.01
      ) {
        stillMoving = true;
      }
    }

    if (stillMoving) {
      animId = requestAnimationFrame(tick);
    } else {
      animId = null;
      lastTime = 0;
    }
  };

  const ensureTick = () => {
    if (!animId && isDesktopHover()) {
      animId = requestAnimationFrame(tick);
    }
  };

  const updateTargets = (activeIdx) => {
    hoveredIdx = activeIdx;
    for (let i = 0; i < cards.length; i += 1) {
      const p = physics[i];
      const baseRot = baseRotations[i % baseRotations.length];
      cards[i].setAttribute('data-rb-active', String(i === activeIdx));

      if (activeIdx === -1 || !isDesktopHover()) {
        p.tx = 0;
        p.ty = 0;
        p.trot = baseRot;
        p.trx = 0;
        p.try = 0;
        p.tscale = 1;
        cards[i].style.setProperty('--tc-glare', '0');
      } else if (i === activeIdx) {
        p.tx = 0;
        p.ty = -12;
        p.trot = 0;
        p.tscale = 1.07;
      } else {
        const dir = Math.sign(i - activeIdx);
        p.tx = dir * 16;
        p.ty = 3;
        p.trot = baseRot + dir * 2.2;
        p.trx = 0;
        p.try = 0;
        p.tscale = 0.985;
        cards[i].style.setProperty('--tc-glare', '0');
      }
    }
    ensureTick();
  };

  cards.forEach((card, idx) => {
    card.addEventListener(
      'mouseenter',
      () => {
        updateTargets(idx);
        const sceneAttr = card.getAttribute('data-polaroid-scene');
        if (sceneAttr !== null && typeof activateCareSceneExternal === 'function') {
          activateCareSceneExternal(Number(sceneAttr));
        }
      },
      { passive: true }
    );

    card.addEventListener(
      'mousemove',
      (e) => {
        if (!isDesktopHover() || hoveredIdx !== idx) return;
        const rect = card.getBoundingClientRect();
        const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        physics[idx].trx = (0.5 - ny) * 20;
        physics[idx].try = (nx - 0.5) * 22;
        card.style.setProperty('--tc-gx', `${(nx * 100).toFixed(1)}%`);
        card.style.setProperty('--tc-gy', `${(ny * 100).toFixed(1)}%`);
        card.style.setProperty('--tc-glare', '1');
        ensureTick();
      },
      { passive: true }
    );

    card.addEventListener(
      'mouseleave',
      () => {
        if (hoveredIdx === idx) updateTargets(-1);
      },
      { passive: true }
    );

    card.addEventListener(
      'click',
      () => {
        if (!isDesktopHover()) return;
        physics[idx].vscale -= 1.85;
        ensureTick();
      },
      { passive: true }
    );
  });

  window.addEventListener(
    'resize',
    () => {
      if (!isDesktopHover()) {
        cards.forEach((c) => {
          c.style.transform = '';
          c.style.setProperty('--tc-glare', '0');
          c.removeAttribute('data-rb-active');
        });
      }
    },
    { passive: true }
  );
}

/* React Bits #4: Spotlight Card (Luz radial suave acompanhando o ponteiro) */
function initSpotlightCards() {
  if (
    typeof document === 'undefined' ||
    prefersReducedMotion() ||
    !window.matchMedia ||
    !window.matchMedia('(hover: hover) and (pointer: fine)').matches
  ) {
    return;
  }

  const bindContainer = (containerSelector, cardSelector) => {
    const container = document.querySelector(containerSelector);
    if (!container) return;

    container.addEventListener(
      'mousemove',
      (e) => {
        const card = e.target.closest(cardSelector);
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--spot-x', `${x.toFixed(0)}px`);
        card.style.setProperty('--spot-y', `${y.toFixed(0)}px`);
        card.style.setProperty('--spot-opacity', '1');
      },
      { passive: true }
    );

    container.addEventListener(
      'mouseout',
      (e) => {
        const card = e.target.closest(cardSelector);
        if (!card) return;
        if (!card.contains(e.relatedTarget)) {
          card.style.setProperty('--spot-opacity', '0');
        }
      },
      { passive: true }
    );
  };

  bindContainer('#services-grid', '.service-card');
  bindContainer('#reviews-carousel', '.review-card');
}

/* ==========================================================================
   ENTRADA STAGGER PARA FILHOS DE CONTÊINER ([data-stagger="<seletor-itens>"])
   - Revela na ordem visual e de leitura sem reordenar o DOM
   - translateY(18px), opacity: 0 -> translateY(0), opacity: 1 em 450ms
   - Passo de 80ms limitado a 480ms; itens fora da 1ª viewport não aguardam fila longa
   - Suporta mutações dinâmicas (adição/remoção antes e depois do 1º disparo)
   - Respeita prefers-reduced-motion, foco de teclado e possui destroy() completo
   ========================================================================== */
function initStaggerReveal(customConfig = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  if (window.__petVillaStagger) {
    window.__petVillaStagger.destroy();
  }

  const cfg = { ...STAGGER_CONFIG, ...customConfig };
  const rootEl = document.documentElement;
  let containers = [];

  try {
    containers = Array.from(document.querySelectorAll(cfg.containerSelector));
  } catch {
    return null;
  }

  if (containers.length === 0) return null;

  rootEl.style.setProperty('--stagger-distance', `${cfg.distancePx}px`);
  rootEl.style.setProperty('--stagger-duration', `${cfg.durationMs}ms`);
  rootEl.style.setProperty('--stagger-easing', cfg.easing);

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  let io = null;
  let isDestroyed = false;
  const mutationObservers = new Map();
  const focusListeners = new Map();
  const settleTimers = new Map();
  const pendingRafs = new Set();

  const resolveItemSelector = (container) => {
    const attrVal = (
      container.getAttribute('data-stagger') ||
      container.getAttribute('data-rb-stagger') ||
      ''
    ).trim();
    return attrVal || cfg.itemSelector || cfg.defaultItemSelector;
  };

  const queryContainerItems = (container) => {
    const sel = resolveItemSelector(container);
    try {
      return Array.from(container.querySelectorAll(sel));
    } catch {
      return Array.from(container.children);
    }
  };

  const cleanupItemResources = (item) => {
    const onFocus = focusListeners.get(item);
    if (onFocus) {
      item.removeEventListener('focusin', onFocus);
      focusListeners.delete(item);
    }
    const timer = settleTimers.get(item);
    if (timer) {
      clearTimeout(timer);
      settleTimers.delete(item);
    }
  };

  const finalizeItem = (item) => {
    if (!item) return;
    cleanupItemResources(item);
    item.dataset.staggerDone = 'true';
    item.classList.remove(
      'stagger-item',
      'is-stagger-visible',
      'is-stagger-immediate'
    );
    item.style.removeProperty('--stagger-delay');
  };

  // Ordena cópia superficial pela posição visual e direção de leitura (sem tocar na ordem do DOM)
  const sortItemsVisualReadingOrder = (container, items) => {
    let isRtl = false;
    try {
      isRtl =
        window.getComputedStyle &&
        window.getComputedStyle(container).direction === 'rtl';
    } catch {
      isRtl = false;
    }
    const dirSign = isRtl ? -1 : 1;

    const measured = items.map((el, domIndex) => ({
      el,
      domIndex,
      rect: el.getBoundingClientRect(),
    }));

    measured.sort((a, b) => {
      const dy = a.rect.top - b.rect.top;
      if (Math.abs(dy) > cfg.rowTolerancePx) {
        return dy;
      }
      const dx = (a.rect.left - b.rect.left) * dirSign;
      if (Math.abs(dx) > 2) {
        return dx;
      }
      return a.domIndex - b.domIndex;
    });

    return measured;
  };

  const revealBatch = (container, batchItems, immediate = false) => {
    if (!batchItems || batchItems.length === 0) return;

    if (immediate || prefersReducedMotion()) {
      batchItems.forEach((item) => finalizeItem(item));
      return;
    }

    try {
      const vh = window.innerHeight || rootEl.clientHeight || 800;
      const vw = window.innerWidth || rootEl.clientWidth || 1280;
      const cRect = container.getBoundingClientRect();
      const sorted = sortItemsVisualReadingOrder(container, batchItems);

      let visibleQueueIndex = 0;

      sorted.forEach(({ el, rect }) => {
        if (el.dataset.staggerDone === 'true') return;
        cleanupItemResources(el);

        // Itens dentro da 1ª viewport (vertical e horizontal do contêiner) recebem o passo de 80ms até 480ms;
        // itens fora da 1ª viewport não esperam uma sequência interminável (delay 0ms).
        const inFirstVerticalView = rect.top <= vh * 1.08 && rect.bottom >= -40;
        const inFirstHorizontalView =
          rect.left <= Math.min(vw, cRect.right + 16) && rect.right >= -16;
        const shouldStagger = inFirstVerticalView && inFirstHorizontalView;

        const delayMs = shouldStagger
          ? Math.min(visibleQueueIndex * cfg.stepMs, cfg.maxDelayMs)
          : 0;

        if (shouldStagger) {
          visibleQueueIndex += 1;
        }

        el.style.setProperty('--stagger-delay', `${delayMs}ms`);
        el.classList.add('is-stagger-visible');

        const onEnd = (ev) => {
          if (ev && ev.target !== el) return;
          el.removeEventListener('transitionend', onEnd);
          finalizeItem(el);
        };

        el.addEventListener('transitionend', onEnd);
        const timerId = setTimeout(
          () => onEnd({ target: el }),
          delayMs + cfg.durationMs + 80
        );
        settleTimers.set(el, timerId);
      });
    } catch {
      batchItems.forEach((item) => finalizeItem(item));
    }
  };

  const revealContainer = (container, immediate = false) => {
    if (!container) return;
    container.dataset.staggerTriggered = 'true';
    if (io) io.unobserve(container);

    const pending = queryContainerItems(container).filter(
      (el) => el.dataset.staggerDone !== 'true'
    );
    revealBatch(container, pending, immediate);
  };

  const preparePendingItems = (container, items) => {
    items.forEach((el) => {
      if (
        el.dataset.staggerDone === 'true' ||
        el.classList.contains('stagger-item')
      ) {
        return;
      }
      el.classList.add('stagger-item');

      // Se um link/botão interno receber foco por teclado antes do scroll, revela o grupo na hora
      const onFocus = () => revealContainer(container, true);
      focusListeners.set(el, onFocus);
      el.addEventListener('focusin', onFocus);
    });
  };

  const revealAllImmediate = () => {
    containers.forEach((c) => {
      c.dataset.staggerTriggered = 'true';
      queryContainerItems(c).forEach((el) => finalizeItem(el));
    });
    rootEl.classList.remove('stagger-ready');
  };

  function onScrollFallback() {
    if (isDestroyed) return;
    const vh = window.innerHeight || rootEl.clientHeight || 800;
    let anyUntriggered = false;

    for (let i = 0; i < containers.length; i += 1) {
      const c = containers[i];
      if (c.dataset.staggerTriggered === 'true') continue;
      anyUntriggered = true;
      const rect = c.getBoundingClientRect();
      if (rect.height === 0 && rect.width === 0) continue;

      if (rect.top < vh * 0.92) {
        revealContainer(c, false);
      }
    }

    if (!anyUntriggered) {
      window.removeEventListener('scroll', onScrollFallback);
    }
  }

  const observeContainerMutations = (container) => {
    if (typeof MutationObserver !== 'function') return;

    const mo = new MutationObserver((mutations) => {
      if (isDestroyed) return;

      // Limpa recursos de itens removidos dinamicamente da lista
      mutations.forEach((m) => {
        m.removedNodes.forEach((node) => {
          if (node && node.nodeType === 1) {
            cleanupItemResources(node);
            if (node.querySelectorAll) {
              node
                .querySelectorAll('.stagger-item')
                .forEach((nested) => cleanupItemResources(nested));
            }
          }
        });
      });

      const freshItems = queryContainerItems(container).filter(
        (el) =>
          el.dataset.staggerDone !== 'true' &&
          !el.classList.contains('stagger-item')
      );

      if (freshItems.length === 0) return;

      if (prefersReducedMotion()) {
        freshItems.forEach((el) => finalizeItem(el));
        return;
      }

      rootEl.classList.add('stagger-ready');
      preparePendingItems(container, freshItems);

      // Se o contêiner já disparou antes, anima imediatamente o novo lote adicionado
      if (container.dataset.staggerTriggered === 'true') {
        const rafId = requestAnimationFrame(() => {
          pendingRafs.delete(rafId);
          if (!isDestroyed) {
            revealBatch(container, freshItems, false);
          }
        });
        pendingRafs.add(rafId);
      }
    });

    mo.observe(container, { childList: true, subtree: true });
    mutationObservers.set(container, mo);
  };

  const mount = () => {
    try {
      if (
        prefersReducedMotion() ||
        typeof IntersectionObserver !== 'function'
      ) {
        revealAllImmediate();
        containers.forEach((c) => observeContainerMutations(c));
        return;
      }

      rootEl.classList.add('stagger-ready');

      io = new IntersectionObserver(
        (entries) => {
          const vh = window.innerHeight || rootEl.clientHeight || 800;
          entries.forEach((entry) => {
            const c = entry.target;
            if (c.dataset.staggerTriggered === 'true') return;
            if (
              entry.isIntersecting ||
              entry.boundingClientRect.top < vh * 0.92
            ) {
              revealContainer(c, false);
            }
          });
        },
        { threshold: Math.min(cfg.threshold, 0.15) }
      );

      containers.forEach((c) => {
        const items = queryContainerItems(c);
        preparePendingItems(c, items);
        observeContainerMutations(c);
        io.observe(c);
      });

      window.addEventListener('scroll', onScrollFallback, { passive: true });
      requestAnimationFrame(onScrollFallback);
    } catch {
      revealAllImmediate();
    }
  };

  const onReducedMotionChange = (event) => {
    if (isDestroyed) return;
    if (event.matches) {
      if (io) {
        io.disconnect();
        io = null;
      }
      window.removeEventListener('scroll', onScrollFallback);
      revealAllImmediate();
    }
  };

  const destroy = () => {
    if (isDestroyed) return;
    isDestroyed = true;

    if (io) {
      io.disconnect();
      io = null;
    }

    mutationObservers.forEach((mo) => mo.disconnect());
    mutationObservers.clear();

    pendingRafs.forEach((id) => cancelAnimationFrame(id));
    pendingRafs.clear();

    window.removeEventListener('scroll', onScrollFallback);
    window.removeEventListener('pagehide', destroy);

    if (reducedMotionQuery && reducedMotionQuery.removeEventListener) {
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
    }

    containers.forEach((c) => {
      queryContainerItems(c).forEach((el) => finalizeItem(el));
    });

    rootEl.classList.remove('stagger-ready');
    delete window.__petVillaStagger;
  };

  if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);
  }
  window.addEventListener('pagehide', destroy, { once: true });

  mount();

  const controller = {
    config: cfg,
    revealContainer: (el) => revealContainer(el, false),
    revealAll: revealAllImmediate,
    destroy,
  };

  window.__petVillaStagger = controller;
  return controller;
}

/* React Bits #6: Count Up no Badge de Tutores da Hero */
function initHeroCountUp() {
  const el = document.getElementById('hero-tutor-count');
  if (!el || prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
    return;
  }

  const target = Number(el.getAttribute('data-count-up')) || 320;
  const duration = 1100;
  let start = null;

  const step = (now) => {
    if (start === null) start = now;
    const t = Math.max(0, Math.min((now - start) / duration, 1));
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = String(Math.round(target * eased));
    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      el.textContent = String(target);
    }
  };

  requestAnimationFrame(step);
}

/* ==========================================================================
   ENTRADA SLIDE LATERAL CONFIGURÁVEL ([data-slide-in="left" | "right"])
   - Disparo único em ~20% de visibilidade (IntersectionObserver)
   - Preserva foco de teclado (revela imediatamente em focusin)
   - Respeita prefers-reduced-motion: reduce (inicial e mudança em tempo real)
   - Limpeza completa de observers, timers e listeners em destroy()
   ========================================================================== */
function initLateralSlideIn(customConfig = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  // Evita dupla inicialização caso chamado novamente
  if (window.__petVillaSlideIn) {
    window.__petVillaSlideIn.destroy();
  }

  const cfg = { ...SLIDE_IN_CONFIG, ...customConfig };
  const rootEl = document.documentElement;
  const targets = Array.from(document.querySelectorAll(cfg.selector));

  if (targets.length === 0) {
    return null;
  }

  // Sincroniza variáveis CSS com a configuração JavaScript
  rootEl.style.setProperty('--slide-in-distance', `${cfg.distancePx}px`);
  rootEl.style.setProperty('--slide-in-duration', `${cfg.durationMs}ms`);
  rootEl.style.setProperty('--slide-in-easing', cfg.easing);

  // Normaliza a direção ('left' => negativo | 'right' => positivo) sem duplicar componentes
  targets.forEach((el) => {
    const rawDir = (el.getAttribute('data-slide-in') || '').trim().toLowerCase();
    const resolvedDir =
      rawDir === 'left' || rawDir === 'right' ? rawDir : cfg.defaultDirection;
    el.dataset.slideDir = resolvedDir;
  });

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  let observer = null;
  let isDestroyed = false;
  let remainingCount = 0;
  const focusCleanupMap = new Map();
  const settleTimerMap = new Map();

  const clearElementListeners = (el) => {
    const onFocusIn = focusCleanupMap.get(el);
    if (onFocusIn) {
      el.removeEventListener('focusin', onFocusIn);
      focusCleanupMap.delete(el);
    }
    const timerId = settleTimerMap.get(el);
    if (timerId) {
      clearTimeout(timerId);
      settleTimerMap.delete(el);
    }
  };

  const detachScrollFallback = () => {
    window.removeEventListener('scroll', onScrollPastCheck);
  };

  const revealElement = (el, immediate = false) => {
    if (!el || el.dataset.slideRevealed === 'true') return;
    el.dataset.slideRevealed = 'true';

    if (observer) {
      observer.unobserve(el);
    }
    clearElementListeners(el);

    if (immediate) {
      el.classList.add('is-slide-immediate', 'is-slide-visible', 'is-slide-settled');
    } else {
      el.classList.add('is-slide-visible');
      const onSettled = (event) => {
        if (event && event.target !== el) return;
        el.removeEventListener('transitionend', onSettled);
        const pendingTimer = settleTimerMap.get(el);
        if (pendingTimer) {
          clearTimeout(pendingTimer);
          settleTimerMap.delete(el);
        }
        el.classList.add('is-slide-settled');
      };

      el.addEventListener('transitionend', onSettled);
      const timerId = setTimeout(
        () => onSettled({ target: el }),
        cfg.durationMs + 80
      );
      settleTimerMap.set(el, timerId);
    }

    remainingCount = Math.max(0, remainingCount - 1);
    if (remainingCount === 0) {
      detachScrollFallback();
      if (observer) {
        observer.disconnect();
        observer = null;
      }
    }
  };

  const revealAllImmediate = () => {
    targets.forEach((el) => revealElement(el, true));
    rootEl.classList.remove('slide-in-ready');
  };

  // Garante estado final estável caso o usuário salte direto por link de âncora (#duvidas) ou tecla End
  function onScrollPastCheck() {
    if (isDestroyed || remainingCount === 0) return;
    const vh = window.innerHeight || rootEl.clientHeight || 800;

    for (let i = 0; i < targets.length; i += 1) {
      const el = targets[i];
      if (el.dataset.slideRevealed === 'true') continue;
      const rect = el.getBoundingClientRect();
      if (rect.height === 0 && rect.width === 0) continue;

      // Já passou acima da linha de 20% ou já cruzou a viewport
      const visibleTop = Math.max(0, rect.top);
      const visibleBottom = Math.min(vh, rect.bottom);
      const visiblePx = Math.max(0, visibleBottom - visibleTop);
      const requiredRatio = Math.min(
        cfg.threshold,
        (vh / Math.max(rect.height, 1)) * 0.85
      );

      if (
        rect.bottom <= 0 ||
        (visiblePx > 0 && visiblePx / Math.max(rect.height, 1) >= requiredRatio)
      ) {
        revealElement(el, false);
      }
    }
  }

  const mountObserver = () => {
    if (
      prefersReducedMotion() ||
      typeof IntersectionObserver !== 'function'
    ) {
      revealAllImmediate();
      return;
    }

    const unrevealed = targets.filter(
      (el) => el.dataset.slideRevealed !== 'true'
    );
    remainingCount = unrevealed.length;
    if (remainingCount === 0) return;

    rootEl.classList.add('slide-in-ready');

    // Construímos degraus de threshold para suportar tanto elementos normais (20%) quanto blocos altos no mobile
    const thresholds = Array.from(
      new Set([0.05, 0.1, 0.15, cfg.threshold, 0.25])
    ).sort((a, b) => a - b);

    observer = new IntersectionObserver(
      (entries) => {
        const vh = window.innerHeight || rootEl.clientHeight || 800;
        entries.forEach((entry) => {
          const el = entry.target;
          if (el.dataset.slideRevealed === 'true') return;

          const maxAchievable =
            (vh / Math.max(entry.boundingClientRect.height, 1)) * 0.85;
          const targetRatio = Math.min(cfg.threshold, maxAchievable);

          if (
            (entry.isIntersecting && entry.intersectionRatio >= targetRatio) ||
            entry.boundingClientRect.bottom <= 0
          ) {
            revealElement(el, false);
          }
        });
      },
      { threshold: thresholds }
    );

    unrevealed.forEach((el) => {
      // Se um botão ou link interno receber foco por Tab antes do scroll, revela na hora sem atraso
      const onFocusIn = () => revealElement(el, true);
      focusCleanupMap.set(el, onFocusIn);
      el.addEventListener('focusin', onFocusIn);
      observer.observe(el);
    });

    window.addEventListener('scroll', onScrollPastCheck, { passive: true });
    requestAnimationFrame(onScrollPastCheck);
  };

  const onReducedMotionChange = (event) => {
    if (isDestroyed) return;
    if (event.matches) {
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      detachScrollFallback();
      revealAllImmediate();
    }
  };

  const destroy = () => {
    if (isDestroyed) return;
    isDestroyed = true;

    if (observer) {
      observer.disconnect();
      observer = null;
    }
    detachScrollFallback();
    targets.forEach((el) => clearElementListeners(el));
    window.removeEventListener('pagehide', destroy);

    if (reducedMotionQuery && reducedMotionQuery.removeEventListener) {
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
    }

    // Deixa todos os elementos visíveis e limpos ao desmontar
    rootEl.classList.remove('slide-in-ready');
    delete window.__petVillaSlideIn;
  };

  if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);
  }
  window.addEventListener('pagehide', destroy, { once: true });

  mountObserver();

  const controller = {
    config: cfg,
    revealAll: revealAllImmediate,
    destroy,
  };

  window.__petVillaSlideIn = controller;
  return controller;
}

/* ==========================================================================
   MOTION PATH CURVO RESPONSIVO (CSS offset-path + Fallback transform/opacity)
   - Trajetória Bézier C1 contínua dimensionada para Desktop (1x4) e Mobile (2x2)
   - Duração de 1,2s com aceleração/desaceleração suaves e rotação tangencial opcional
   - Acionamento na entrada da viewport + reinício limpo sem acumular instâncias
   - Versão estática imediata em prefers-reduced-motion: reduce
   ========================================================================== */
function initMotionPath(customConfig = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  if (window.__petVillaMotionPath) {
    window.__petVillaMotionPath.destroy();
  }

  const cfg = { ...MOTION_PATH_CONFIG, ...customConfig };
  const container = document.querySelector(cfg.containerSelector);
  const traveler = container
    ? container.querySelector(cfg.travelerSelector) ||
      document.querySelector(cfg.travelerSelector)
    : null;

  if (!container || !traveler) {
    return null;
  }

  const svgEl = container.querySelector(cfg.svgSelector);
  const guidePathEl = container.querySelector(cfg.guidePathSelector);
  const rootEl = document.documentElement;

  rootEl.style.setProperty('--motion-path-duration', `${cfg.durationMs}ms`);
  rootEl.style.setProperty('--motion-path-easing', cfg.easing);
  traveler.setAttribute(
    'data-tangent-rotate',
    String(Boolean(cfg.rotateWithTangent))
  );

  const supportsOffsetPath = Boolean(
    !cfg.forceFallback &&
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('offset-path', 'path("M 0 0 C 10 10, 20 10, 30 0")')
  );

  if (!supportsOffsetPath) {
    traveler.classList.add('is-motion-fallback');
  } else {
    traveler.classList.remove('is-motion-fallback');
  }

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  let segments = [];
  let pathString = '';
  let hasTriggeredOnce = false;
  let isCompleted = false;
  let isRunning = false;
  let isDestroyed = false;
  let settleTimer = null;
  let fallbackRafId = null;
  let io = null;
  let ro = null;

  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

  // Mede posição real de layout sem interferência de transforms transitórios (stagger/hover)
  const measureBoxInContainer = (el) => {
    if (
      typeof el.offsetWidth === 'number' &&
      typeof container.offsetWidth === 'number' &&
      el.offsetParent
    ) {
      let x = 0;
      let y = 0;
      let node = el;
      while (node && node !== container) {
        x += node.offsetLeft || 0;
        y += node.offsetTop || 0;
        node = node.offsetParent;
      }
      if (node === container) {
        return {
          width: el.offsetWidth,
          height: el.offsetHeight,
          cx: x + el.offsetWidth * 0.5,
          cy: y + el.offsetHeight * 0.5,
        };
      }
    }

    const cRect = container.getBoundingClientRect();
    const bRect = el.getBoundingClientRect();
    return {
      width: bRect.width,
      height: bRect.height,
      cx: bRect.left - cRect.left + bRect.width * 0.5,
      cy: bRect.top - cRect.top + bRect.height * 0.5,
    };
  };

  // Converte pontos de passagem em spline Bézier cúbica C1 contínua (tangentes suaves sem quinas)
  const buildCubicBezierSegments = (pts, minX, maxX) => {
    const segs = [];
    for (let i = 0; i < pts.length - 1; i += 1) {
      const pPrev = pts[Math.max(0, i - 1)];
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const pNext = pts[Math.min(pts.length - 1, i + 2)];

      const c1 = {
        x: clamp(p0.x + (p1.x - pPrev.x) / 6, minX, maxX),
        y: p0.y + (p1.y - pPrev.y) / 6,
      };
      const c2 = {
        x: clamp(p1.x - (pNext.x - p0.x) / 6, minX, maxX),
        y: p1.y - (pNext.y - p0.y) / 6,
      };
      segs.push({ p0, c1, c2, p1 });
    }
    return segs;
  };

  const evalBezierPointAndAngle = (tGlobal) => {
    if (segments.length === 0) {
      return { x: 0, y: 0, angleDeg: 0 };
    }
    const clamped = clamp(tGlobal, 0, 1);
    const scaled = clamped * segments.length;
    const idx = Math.min(segments.length - 1, Math.floor(scaled));
    const t = idx === segments.length - 1 && clamped === 1 ? 1 : scaled - idx;

    const { p0, c1, c2, p1 } = segments[idx];
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;

    const x =
      mt2 * mt * p0.x +
      3 * mt2 * t * c1.x +
      3 * mt * t2 * c2.x +
      t2 * t * p1.x;
    const y =
      mt2 * mt * p0.y +
      3 * mt2 * t * c1.y +
      3 * mt * t2 * c2.y +
      t2 * t * p1.y;

    const dx =
      3 * mt2 * (c1.x - p0.x) +
      6 * mt * t * (c2.x - c1.x) +
      3 * t2 * (p1.x - c2.x);
    const dy =
      3 * mt2 * (c1.y - p0.y) +
      6 * mt * t * (c2.y - c1.y) +
      3 * t2 * (p1.y - c2.y);

    const angleDeg = cfg.rotateWithTangent
      ? (Math.atan2(dy, dx) * 180) / Math.PI
      : 0;

    return { x, y, angleDeg };
  };

  const applyFallbackPose = (tGlobal, opacity) => {
    const { x, y, angleDeg } = evalBezierPointAndAngle(tGlobal);
    traveler.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${angleDeg.toFixed(2)}deg)`;
    traveler.style.opacity = opacity.toFixed(3);
  };

  const updateTrajectory = () => {
    const stepNodes = Array.from(
      container.querySelectorAll(cfg.waypointsSelector)
    );
    const cWidth =
      container.offsetWidth || container.getBoundingClientRect().width || 320;
    const cHeight =
      container.offsetHeight || container.getBoundingClientRect().height || 180;

    if (stepNodes.length < 2 || cWidth < 80) return;

    const boxes = stepNodes.map(measureBoxInContainer);
    // Detecta se está em linha horizontal (Desktop 4 colunas) ou grade 2x2 (Tablet/Mobile)
    const isTwoRowGrid =
      boxes.length >= 4 && Math.abs(boxes[2].cy - boxes[0].cy) > 55;

    const padX = isTwoRowGrid ? 12 : 18;
    const minX = padX;
    const maxX = Math.max(padX + 20, cWidth - padX);
    const amp = cfg.waveAmplitudePx;

    let waypoints = [];
    let guideSvgOverride = '';

    if (!isTwoRowGrid && boxes.length >= 4) {
      const [b1, b2, b3, b4] = boxes;
      waypoints = [
        { x: clamp(b1.cx - b1.width * 0.62, minX, maxX), y: b1.cy + 6 },
        { x: (b1.cx + b2.cx) * 0.5, y: b1.cy - amp },
        { x: b2.cx, y: b2.cy - 2 },
        { x: (b2.cx + b3.cx) * 0.5, y: b2.cy + amp * 0.9 },
        { x: b3.cx, y: b3.cy + 2 },
        { x: (b3.cx + b4.cx) * 0.5, y: b4.cy - amp },
        { x: clamp(b4.cx + b4.width * 0.66, minX, maxX), y: b4.cy + 12 },
      ];
    } else if (boxes.length >= 4) {
      // Na grade 2x2 mobile, desenha arcos horizontais limpos (1->2 e 3->4) acima dos textos
      // sem cruzar diagonalmente por trás dos títulos, e pousa o selo na borda externa do Passo 4
      const [b1, b2, b3, b4] = boxes;
      const midTopX = (b1.cx + b2.cx) * 0.5;
      const midBotX = (b3.cx + b4.cx) * 0.5;
      const rowArch = amp * 0.65;

      const row1StartX = clamp(b1.cx + b1.width * 0.42, minX, maxX);
      const row1EndX = clamp(b2.cx - b2.width * 0.42, minX, maxX);
      const row2StartX = clamp(b3.cx - b3.width * 0.52, minX, maxX);
      const row2EndX = clamp(b4.cx + b4.width * 0.72, minX, maxX);

      waypoints = [
        { x: row2StartX, y: b3.cy + 4 },
        { x: midBotX, y: b3.cy - rowArch },
        { x: b4.cx, y: b4.cy - 2 },
        { x: row2EndX, y: b4.cy + 14 },
      ];

      guideSvgOverride =
        `M ${row1StartX.toFixed(1)} ${b1.cy.toFixed(1)} ` +
        `Q ${midTopX.toFixed(1)} ${(b1.cy - rowArch).toFixed(1)}, ${row1EndX.toFixed(1)} ${b2.cy.toFixed(1)} `;
    } else {
      const first = boxes[0];
      const last = boxes[boxes.length - 1];
      waypoints = [
        { x: clamp(first.cx, minX, maxX), y: first.cy },
        { x: (first.cx + last.cx) * 0.5, y: first.cy - amp },
        { x: clamp(last.cx, minX, maxX), y: last.cy },
      ];
    }

    segments = buildCubicBezierSegments(waypoints, minX, maxX);
    if (segments.length === 0) return;

    const dParts = [
      `M ${segments[0].p0.x.toFixed(1)} ${segments[0].p0.y.toFixed(1)}`,
    ];
    for (let i = 0; i < segments.length; i += 1) {
      const s = segments[i];
      dParts.push(
        `C ${s.c1.x.toFixed(1)} ${s.c1.y.toFixed(1)}, ${s.c2.x.toFixed(1)} ${s.c2.y.toFixed(1)}, ${s.p1.x.toFixed(1)} ${s.p1.y.toFixed(1)}`
      );
    }
    pathString = dParts.join(' ');

    if (svgEl) {
      svgEl.setAttribute(
        'viewBox',
        `0 0 ${cWidth.toFixed(1)} ${cHeight.toFixed(1)}`
      );
    }
    if (guidePathEl) {
      guidePathEl.setAttribute('d', guideSvgOverride + pathString);
    }

    if (supportsOffsetPath) {
      traveler.style.offsetPath = `path("${pathString}")`;
    } else if (isCompleted || prefersReducedMotion()) {
      applyFallbackPose(1, 1);
    }
  };

  const cancelRunningFlight = () => {
    isRunning = false;
    if (settleTimer) {
      clearTimeout(settleTimer);
      settleTimer = null;
    }
    if (fallbackRafId) {
      cancelAnimationFrame(fallbackRafId);
      fallbackRafId = null;
    }
    traveler.removeEventListener('animationend', onCssFlightEnd);
  };

  const snapToStaticEnd = () => {
    cancelRunningFlight();
    isCompleted = true;
    hasTriggeredOnce = true;

    if (supportsOffsetPath) {
      traveler.classList.remove('is-motion-running');
      traveler.classList.add('is-motion-complete');
    } else {
      applyFallbackPose(1, 1);
    }
  };

  function onCssFlightEnd(event) {
    if (event && event.target !== traveler) return;
    snapToStaticEnd();
  }

  // Easing suave de aceleração e desaceleração para o fallback sem offset-path
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const restart = () => {
    if (isDestroyed) return;
    updateTrajectory();
    if (segments.length === 0) return;

    if (prefersReducedMotion()) {
      snapToStaticEnd();
      return;
    }

    cancelRunningFlight();
    hasTriggeredOnce = true;
    isCompleted = false;
    isRunning = true;

    if (supportsOffsetPath) {
      traveler.classList.remove('is-motion-running', 'is-motion-complete');
      void traveler.offsetWidth;
      traveler.addEventListener('animationend', onCssFlightEnd);
      traveler.classList.add('is-motion-running');
      settleTimer = setTimeout(snapToStaticEnd, cfg.durationMs + 90);
    } else {
      let startTs = null;
      const stepFallback = (now) => {
        if (isDestroyed) return;
        if (startTs === null) startTs = now;
        const rawT = clamp((now - startTs) / cfg.durationMs, 0, 1);
        const easedProgress = easeInOutCubic(rawT);
        const fade = rawT < 0.12 ? rawT / 0.12 : 1;

        applyFallbackPose(easedProgress, fade);

        if (rawT < 1) {
          fallbackRafId = requestAnimationFrame(stepFallback);
        } else {
          fallbackRafId = null;
          snapToStaticEnd();
        }
      };
      fallbackRafId = requestAnimationFrame(stepFallback);
    }
  };

  // Reinício por interação nos gatilhos configurados (sem acumular se já estiver voando)
  const replayNodes = cfg.replayTriggerSelector
    ? Array.from(document.querySelectorAll(cfg.replayTriggerSelector))
    : [];

  const onReplayInteraction = () => {
    if (!isRunning) {
      restart();
    }
  };

  const onReplayClick = () => {
    restart();
  };

  replayNodes.forEach((node) => {
    node.addEventListener('mouseenter', onReplayInteraction, { passive: true });
    node.addEventListener('click', onReplayClick, { passive: true });
  });

  const onReducedMotionChange = (event) => {
    if (isDestroyed) return;
    if (event.matches) {
      snapToStaticEnd();
    }
  };

  const onWindowResize = () => updateTrajectory();

  updateTrajectory();

  if (prefersReducedMotion()) {
    snapToStaticEnd();
  } else if (typeof IntersectionObserver === 'function') {
    io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!hasTriggeredOnce && entry.isIntersecting) {
            io.unobserve(container);
            restart();
          }
        });
      },
      { threshold: cfg.viewportThreshold }
    );
    io.observe(container);
  } else {
    restart();
  }

  if (typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(() => updateTrajectory());
    ro.observe(container);
  } else {
    window.addEventListener('resize', onWindowResize, { passive: true });
  }

  if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);
  }

  const destroy = () => {
    if (isDestroyed) return;
    isDestroyed = true;

    cancelRunningFlight();
    if (io) {
      io.disconnect();
      io = null;
    }
    if (ro) {
      ro.disconnect();
      ro = null;
    }
    window.removeEventListener('resize', onWindowResize);
    window.removeEventListener('pagehide', destroy);

    replayNodes.forEach((node) => {
      node.removeEventListener('mouseenter', onReplayInteraction);
      node.removeEventListener('click', onReplayClick);
    });

    if (reducedMotionQuery && reducedMotionQuery.removeEventListener) {
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
    }

    // Preserva estado final visível e estável ao desmontar
    if (segments.length > 0) {
      if (supportsOffsetPath) {
        traveler.classList.remove('is-motion-running');
        traveler.classList.add('is-motion-complete');
      } else {
        applyFallbackPose(1, 1);
      }
    }

    delete window.__petVillaMotionPath;
  };

  window.addEventListener('pagehide', destroy, { once: true });

  const controller = {
    config: cfg,
    get isRunning() {
      return isRunning;
    },
    get isCompleted() {
      return isCompleted;
    },
    get supportsOffsetPath() {
      return supportsOffsetPath;
    },
    restart,
    updateTrajectory,
    destroy,
  };

  window.__petVillaMotionPath = controller;
  return controller;
}

document.addEventListener('DOMContentLoaded', () => {
  initSmoothScroll();
  initLateralSlideIn();
  initMotionPath();
  initSimulator();
  initMobileBarObserver();
  initReviewsCarousel();
  initFaqAccordion();
  initMagneticButtons();
  initHeroMedia();
  initClickSpark();
  initScrollReveal();
  initCareVariableProximity();
  initInteractiveCareSection();
  initBouncePolaroids();
  initSpotlightCards();
  initStaggerReveal();
  initHeroCountUp();
});
