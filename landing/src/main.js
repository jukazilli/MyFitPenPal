import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import './style.css';

// Real TACO 4th ed. & TBCA (USP/FoRC) subset mirrored verbatim from app/src/diet-food-catalog.mjs
const FOODS = {
  a182: { name: 'Banana prata crua', src: 'TACO #182', kcal: 98.25, p: 1.268, c: 25.957, f: 0.065 },
  a489: { name: 'Ovo inteiro cru', src: 'TACO #489', kcal: 143.112, p: 13.03, c: 1.637, f: 8.9 },
  a488: { name: 'Ovo cozido', src: 'TACO #488', kcal: 145.7, p: 13.294, c: 0.615, f: 9.476 },
  a7: { name: 'Aveia em flocos crua', src: 'TACO #7', kcal: 393.823, p: 13.921, c: 66.636, f: 8.497 },
  a602: { name: 'Tapioca sem manteiga', src: 'TBCA BRC0906B', kcal: 289, p: 0.36, c: 71.9, f: 0 },
  a461: { name: 'Queijo minas frescal', src: 'TACO #461', kcal: 264.273, p: 17.411, c: 3.24, f: 20.181 },
  a408: { name: 'Peito de frango cozido', src: 'TACO #408', kcal: 162.875, p: 31.469, c: 0, f: 3.16 },
  a469: { name: 'Queijo ricota', src: 'TACO #469', kcal: 139.732, p: 12.601, c: 3.786, f: 8.109 },
  a449: { name: 'Iogurte natural desnatado', src: 'TACO #449', kcal: 41.493, p: 3.834, c: 5.774, f: 0.316 },
  a226: { name: 'Mamão papaia cru', src: 'TACO #226', kcal: 40.157, p: 0.456, c: 10.44, f: 0.124 },
  a533: { name: 'Cuscuz de milho cozido', src: 'TACO #533', kcal: 113.459, p: 2.156, c: 25.281, f: 0.68 },
  a52: { name: 'Pão integral de forma', src: 'TACO #52', kcal: 253.194, p: 9.425, c: 49.942, f: 3.653 },
  a604: { name: 'Leite desnatado fluido', src: 'TBCA BRC0070G', kcal: 38, p: 2.98, c: 5.95, f: 0.36 },
};

const PRESETS = {
  panqueca: [
    { id: 'a182', grams: 80 },
    { id: 'a489', grams: 50 },
    { id: 'a7', grams: 20 },
  ],
  crepioca: [
    { id: 'a489', grams: 100 },
    { id: 'a602', grams: 30 },
    { id: 'a461', grams: 30 },
  ],
  tapioca: [
    { id: 'a602', grams: 40 },
    { id: 'a408', grams: 60 },
    { id: 'a469', grams: 25 },
  ],
  iogurte: [
    { id: 'a449', grams: 170 },
    { id: 'a226', grams: 100 },
    { id: 'a7', grams: 15 },
  ],
};

const QUICK_ADD = [
  { id: 'a488', label: '+ Ovo cozido (50 g)', grams: 50 },
  { id: 'a533', label: '+ Cuscuz (100 g)', grams: 100 },
  { id: 'a52', label: '+ Pão integral (50 g)', grams: 50 },
  { id: 'a604', label: '+ Leite desnatado (150 g)', grams: 150 },
];

const fmt = (n, digits = 1) =>
  new Intl.NumberFormat('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);

// 1. Checkout URL override support (defaults to live Kiwify checkout)
const DEFAULT_KIWIFY_CHECKOUT_URL = 'https://pay.kiwify.com.br/Ebt41AG';
const configuredCheckout = (import.meta.env.VITE_KIWIFY_CHECKOUT_URL || DEFAULT_KIWIFY_CHECKOUT_URL).trim();
try {
  const parsed = new URL(configuredCheckout);
  if (parsed.protocol === 'https:') {
    document.querySelectorAll('a[href*="pay.kiwify.com.br"]').forEach((link) => {
      link.setAttribute('href', parsed.toString());
    });
  }
} catch {
  // Keep valid HTML fallback URL
}

// 2. Hero interactive phone screen switcher
const heroImg = document.getElementById('hero-screen-img');
const heroCaption = document.getElementById('hero-screen-caption');
const deviceTabs = [...document.querySelectorAll('.lp-device-tab')];
deviceTabs.forEach((btn) => {
  btn.addEventListener('click', () => {
    deviceTabs.forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    if (heroImg) {
      heroImg.style.opacity = '0.35';
      const nextSrc = btn.dataset.screen || '/screens/home.png';
      const nextAlt = btn.dataset.alt || '';
      window.setTimeout(() => {
        heroImg.setAttribute('src', nextSrc);
        heroImg.setAttribute('alt', nextAlt);
        heroImg.style.opacity = '1';
      }, 90);
    }
    if (heroCaption) {
      heroCaption.innerHTML = '';
      const strong = document.createElement('strong');
      strong.textContent = btn.dataset.title || '';
      const span = document.createElement('span');
      span.textContent = btn.dataset.desc || '';
      heroCaption.append(strong, span);
    }
  });
});

// 3. Live TACO/TBCA breakfast simulator
let mealItems = PRESETS.panqueca.map((item) => ({ ...item }));
const simList = document.getElementById('sim-ingredients');
const simChips = document.getElementById('sim-add-chips');
const presetButtons = [...document.querySelectorAll('.lp-preset')];

function renderSimulator() {
  if (!simList) return;
  simList.innerHTML = '';

  let totalG = 0;
  let totalKcal = 0;
  let totalP = 0;
  let totalC = 0;
  let totalF = 0;
  const usedSources = [];

  if (mealItems.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'lp-sim__empty';
    empty.textContent = 'Sua refeição está vazia. Escolha uma combinação acima ou adicione um alimento abaixo.';
    simList.appendChild(empty);
  }

  mealItems.forEach((item, index) => {
    const food = FOODS[item.id];
    if (!food) return;
    const ratio = item.grams / 100;
    const kcal = food.kcal * ratio;
    const p = food.p * ratio;
    const c = food.c * ratio;
    const f = food.f * ratio;

    totalG += item.grams;
    totalKcal += kcal;
    totalP += p;
    totalC += c;
    totalF += f;
    usedSources.push(food.src);

    const row = document.createElement('div');
    row.className = 'lp-sim-item';

    const meta = document.createElement('div');
    meta.className = 'lp-sim-item__meta';
    const title = document.createElement('strong');
    title.textContent = food.name;
    const sub = document.createElement('span');
    sub.textContent = `${food.src} · ${Math.round(kcal)} kcal · ${fmt(p)} g prot.`;
    meta.append(title, sub);

    const stepper = document.createElement('div');
    stepper.className = 'lp-sim-item__stepper';
    const minus = document.createElement('button');
    minus.type = 'button';
    minus.className = 'lp-step-btn';
    minus.textContent = '−';
    minus.setAttribute('aria-label', `Diminuir 10 gramas de ${food.name}`);
    minus.addEventListener('click', () => {
      if (item.grams > 10) {
        item.grams -= 10;
      } else {
        mealItems.splice(index, 1);
      }
      renderSimulator();
    });

    const val = document.createElement('span');
    val.className = 'lp-step-val';
    val.textContent = `${item.grams} g`;

    const plus = document.createElement('button');
    plus.type = 'button';
    plus.className = 'lp-step-btn';
    plus.textContent = '+';
    plus.setAttribute('aria-label', `Adicionar 10 gramas de ${food.name}`);
    plus.addEventListener('click', () => {
      item.grams = Math.min(500, item.grams + 10);
      renderSimulator();
    });
    stepper.append(minus, val, plus);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'lp-sim-remove';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Remover ${food.name}`);
    remove.addEventListener('click', () => {
      mealItems.splice(index, 1);
      renderSimulator();
    });

    row.append(meta, stepper, remove);
    simList.appendChild(row);
  });

  const proteinPct = totalKcal > 0 ? Math.min(100, Math.round(((totalP * 4) / totalKcal) * 100)) : 0;

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  setText('sim-total-weight', `${totalG} g`);
  setText('sim-total-kcal', String(Math.round(totalKcal)));
  setText('sim-total-protein', `${fmt(totalP)} g`);
  setText('sim-total-carbs', `${fmt(totalC)} g`);
  setText('sim-total-fat', `${fmt(totalF)} g`);
  setText('sim-protein-pct', `${proteinPct}%`);
  setText(
    'sim-sources',
    usedSources.length ? `Fontes: ${[...new Set(usedSources)].join(' · ')}` : 'Selecione um alimento para calcular',
  );
  const bar = document.getElementById('sim-protein-bar');
  if (bar) bar.style.width = `${proteinPct}%`;
}

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.preset;
    if (!key || !PRESETS[key]) return;
    presetButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
    mealItems = PRESETS[key].map((item) => ({ ...item }));
    renderSimulator();
  });
});

if (simChips) {
  QUICK_ADD.forEach((opt) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'lp-chip-add';
    chip.textContent = opt.label;
    chip.addEventListener('click', () => {
      const existing = mealItems.find((i) => i.id === opt.id);
      if (existing) {
        existing.grams = Math.min(500, existing.grams + opt.grams);
      } else {
        mealItems.push({ id: opt.id, grams: opt.grams });
      }
      renderSimulator();
    });
    simChips.appendChild(chip);
  });
}

renderSimulator();

// 4. PWA platform selector (iPhone Safari / Android Chrome)
const pwaTabs = [...document.querySelectorAll('.lp-pwa-tab')];
pwaTabs.forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.pwa;
    pwaTabs.forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    const iosPanel = document.getElementById('pwa-ios');
    const androidPanel = document.getElementById('pwa-android');
    if (iosPanel) iosPanel.hidden = target !== 'ios';
    if (androidPanel) androidPanel.hidden = target !== 'android';
  });
});

// 5. Scroll reveal (progressive enhancement — visible by default if reduced motion or no JS)
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!prefersReduced && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('js-motion');
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -30px 0px' },
  );
  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
}

// 6. Mobile sticky bar (visible after Hero leaves screen, hidden when #preco is visible)
const stickyBar = document.getElementById('mobile-sticky-bar');
const stickyCta = document.getElementById('sticky-bar-cta');
const heroZone = document.getElementById('hero-cta-zone');
const pricingSection = document.getElementById('preco');
if (stickyBar && heroZone && pricingSection && 'IntersectionObserver' in window) {
  let pastHero = false;
  let inPricing = false;
  const syncSticky = () => {
    const show = pastHero && !inPricing;
    stickyBar.classList.toggle('is-visible', show);
    stickyBar.setAttribute('aria-hidden', String(!show));
    if (stickyCta) stickyCta.setAttribute('tabindex', show ? '0' : '-1');
  };
  new IntersectionObserver((entries) => {
    pastHero = !entries[0].isIntersecting && entries[0].boundingClientRect.top < 0;
    syncSticky();
  }).observe(heroZone);
  new IntersectionObserver(
    (entries) => {
      inPricing = entries[0].isIntersecting;
      syncSticky();
    },
    { threshold: 0.15 },
  ).observe(pricingSection);
}
