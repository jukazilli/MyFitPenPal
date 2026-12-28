const SITE_ORIGIN = 'https://sellmyfitpenpal.satortenet.com';
const PAINEL_ORIGIN = 'https://painel.satortenet.com';
const PRODUCT_ID = 'myfitpenpal';
const CHECKOUT_URL = 'https://pay.kiwify.com.br/Ebt41AG';
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/editorial-morning.webp`;

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://pagead2.googlesyndication.com https://tpc.googlesyndication.com https://adservice.google.com https://googleads.g.doubleclick.net https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self'",
  "connect-src 'self' https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://cloudflareinsights.com",
  "frame-src https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join('; ');

const BASE_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
};

const PUBLIC_CACHE_HEADERS = {
  ...BASE_SECURITY_HEADERS,
  'X-Robots-Tag': 'index, follow, max-image-preview:large',
  'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600',
};

const NOINDEX_HEADERS = {
  ...BASE_SECURITY_HEADERS,
  'X-Robots-Tag': 'noindex, nofollow',
  'Cache-Control': 'no-store',
};

function escapeHtml(raw) {
  return String(raw ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeXml(raw) {
  return escapeHtml(raw);
}

function safeJsonLd(data) {
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}

function normalizeTextForSlug(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 72);
}

function sanitizeHref(raw) {
  const href = String(raw ?? '').trim();
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  if (href.startsWith('https://') || href.startsWith('http://')) return href;
  return '';
}

function formatDatePtBr(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'America/Sao_Paulo',
    }).format(d);
  } catch {
    return '';
  }
}

function formatRfc822(iso) {
  try {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
  } catch {
    return new Date().toUTCString();
  }
}

function resolveCategoryFallback(category) {
  const norm = normalizeTextForSlug(category);
  if (norm.includes('app') || norm.includes('ferrament') || norm.includes('organiz')) {
    return '/blog-covers/apps-organizacao.svg';
  }
  if (norm.includes('treino') || norm.includes('exerc') || norm.includes('forca')) {
    return '/blog-covers/treinos-forca.svg';
  }
  if (norm.includes('caneta') || norm.includes('rotina') || norm.includes('apetite')) {
    return '/blog-covers/rotina-canetas.svg';
  }
  return '/editorial-morning.webp';
}

function renderPicture(item, size = 'cover', className = 'cover-img', eager = false) {
  const cover = item?.coverMedia ?? null;
  const alt = escapeHtml(item?.coverAlt || item?.title || 'Ilustração editorial MyFitPenPal');
  const avif = size === 'card' ? (cover?.cardAvif ?? cover?.coverAvif) : cover?.coverAvif;
  const webp = size === 'card' ? (cover?.cardWebp ?? cover?.coverWebp) : cover?.coverWebp;
  const width = size === 'card' ? 800 : 1600;
  const height = size === 'card' ? 450 : 900;
  const loadAttr = eager ? 'fetchpriority="high"' : 'loading="lazy"';

  if (avif || webp) {
    return `<picture>
      ${avif ? `<source type="image/avif" srcset="${escapeHtml(avif)}" />` : ''}
      ${webp ? `<source type="image/webp" srcset="${escapeHtml(webp)}" />` : ''}
      <img class="${className}" src="${escapeHtml(webp ?? avif)}" alt="${alt}" width="${width}" height="${height}" ${loadAttr} decoding="async" />
    </picture>`;
  }

  const fallback = resolveCategoryFallback(item?.category ?? '');
  return `<img class="${className}" src="${escapeHtml(fallback)}" alt="${alt}" width="${width}" height="${height}" ${loadAttr} decoding="async" />`;
}

function resolveOgImage(article, coverMedia) {
  if (coverMedia?.coverWebp) {
    return `${SITE_ORIGIN}${coverMedia.coverWebp}`;
  }
  const fallback = resolveCategoryFallback(article?.category ?? '');
  if (fallback.endsWith('.webp') || fallback.endsWith('.png') || fallback.endsWith('.jpg')) {
    return `${SITE_ORIGIN}${fallback}`;
  }
  return DEFAULT_OG_IMAGE;
}

function renderInlineMarkdown(escapedLine) {
  let out = escapedLine;
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, rawUrl) => {
    const decodedUrl = rawUrl.replaceAll('&amp;', '&');
    const safe = sanitizeHref(decodedUrl);
    if (!safe) return label;
    const isExternal = safe.startsWith('http://') || safe.startsWith('https://');
    const extra = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${escapeHtml(safe)}"${extra}>${label}</a>`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '<em>$1</em>');
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  return out;
}

function renderMarkdownWithToc(markdown, inArticleAdHtml = '') {
  const lines = String(markdown ?? '').replace(/\r\n/g, '\n').split('\n');
  const toc = [];
  const usedIds = new Set();
  const blocks = [];

  let i = 0;
  let h2Count = 0;
  let adInserted = false;

  const maybeInsertAdBeforeNextH2 = () => {
    if (inArticleAdHtml && !adInserted && h2Count === 2) {
      blocks.push(inArticleAdHtml);
      adInserted = true;
    }
  };

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i += 1;
      continue;
    }

    if (line.startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|/.test(lines[i + 1].trim())) {
      const parseCells = (row) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => renderInlineMarkdown(escapeHtml(c.trim())));
      const headerCells = parseCells(line);
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(parseCells(lines[i]));
        i += 1;
      }
      const thead = `<thead><tr>${headerCells.map((c) => `<th>${c}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${bodyRows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>`;
      blocks.push(`<div class="table-wrap" tabindex="0" role="region" aria-label="Tabela"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    const h2Match = /^##?\s+(.+)$/.exec(line);
    const h3Match = /^###\s+(.+)$/.exec(line);

    if (h3Match) {
      const headingText = h3Match[1].trim();
      blocks.push(`<h3>${renderInlineMarkdown(escapeHtml(headingText))}</h3>`);
      i += 1;
      continue;
    }

    if (h2Match) {
      maybeInsertAdBeforeNextH2();
      h2Count += 1;
      const headingText = h2Match[1].trim();
      let slugId = normalizeTextForSlug(headingText) || `secao-${h2Count}`;
      let suffix = 2;
      while (usedIds.has(slugId)) {
        slugId = `${normalizeTextForSlug(headingText)}-${suffix}`;
        suffix += 1;
      }
      usedIds.add(slugId);
      toc.push({ id: slugId, text: headingText });
      blocks.push(`<h2 id="${escapeHtml(slugId)}">${renderInlineMarkdown(escapeHtml(headingText))}</h2>`);
      i += 1;
      continue;
    }

    if (line.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(`<blockquote><p>${renderInlineMarkdown(escapeHtml(quoteLines.join(' ')))}</p></blockquote>`);
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(renderInlineMarkdown(escapeHtml(lines[i].trim().replace(/^[-*]\s+/, ''))));
        i += 1;
      }
      blocks.push(`<ul>${items.map((it) => `<li>${it}</li>`).join('')}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(renderInlineMarkdown(escapeHtml(lines[i].trim().replace(/^\d+\.\s+/, ''))));
        i += 1;
      }
      blocks.push(`<ol>${items.map((it) => `<li>${it}</li>`).join('')}</ol>`);
      continue;
    }

    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^#{1,3}\s+/.test(lines[i].trim()) &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('|')
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(`<p>${renderInlineMarkdown(escapeHtml(paraLines.join(' ')))}</p>`);
  }

  return { html: blocks.join('\n'), toc };
}

function getAdsenseClientId(env) {
  const raw = typeof env?.ADSENSE_CLIENT_ID === 'string' ? env.ADSENSE_CLIENT_ID.trim() : '';
  return /^ca-pub-\d{10,20}$/.test(raw) ? raw : '';
}

function renderAdSlot(clientId, kind = 'banner') {
  if (!clientId) return '';
  const config = {
    leaderboard: { minHeight: '90px', format: 'horizontal', layout: '' },
    banner: { minHeight: '100px', format: 'horizontal', layout: '' },
    inarticle: { minHeight: '250px', format: 'fluid', layout: ' data-ad-layout="in-article"' },
  }[kind] ?? { minHeight: '100px', format: 'horizontal', layout: '' };

  return `<aside class="ad-slot ad-slot--${kind}" aria-label="Publicidade">
    <span class="ad-slot__label">Publicidade</span>
    <ins class="adsbygoogle" style="display:block;min-height:${config.minHeight};text-align:center;" data-ad-client="${escapeHtml(clientId)}" data-ad-format="${config.format}"${config.layout} data-full-width-responsive="true"></ins>
    <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
  </aside>`;
}

const SHARED_CSS = `
@font-face {
  font-family: 'Poppins';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url('/fonts/poppins-latin-400-normal.woff2') format('woff2');
}
@font-face {
  font-family: 'Poppins';
  font-style: normal;
  font-weight: 500;
  font-display: swap;
  src: url('/fonts/poppins-latin-500-normal.woff2') format('woff2');
}
@font-face {
  font-family: 'Poppins';
  font-style: normal;
  font-weight: 600;
  font-display: swap;
  src: url('/fonts/poppins-latin-600-normal.woff2') format('woff2');
}
@font-face {
  font-family: 'Poppins';
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url('/fonts/poppins-latin-700-normal.woff2') format('woff2');
}

:root {
  --paper: #FFFFFF;
  --surface: #FAFAFA;
  --ad-bg: #F2F2F2;
  --ink: #141414;
  --ink-body: #27272A;
  --muted: #52525B;
  --line: #E4E4E7;
  --line-strong: #D4D4D8;
  --accent: #1D4ED8;
  --accent-dark: #1E40AF;
  --footer-bg: #141414;
  --footer-ink: #F4F4F5;
  --footer-muted: #A1A1AA;
  --footer-line: #27272A;
}

*, *::before, *::after { box-sizing: border-box; }
html { background: var(--paper); scroll-behavior: smooth; }
body {
  margin: 0;
  font-family: 'Poppins', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  color: var(--ink);
  background: var(--paper);
  line-height: 1.6;
  overflow-x: clip;
  -webkit-font-smoothing: antialiased;
}
img { max-width: 100%; height: auto; display: block; }
a { color: var(--accent); }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.skip-link {
  position: absolute; left: 12px; top: -120px; z-index: 80;
  background: var(--ink); color: var(--paper); padding: 10px 16px;
  font-weight: 600; text-decoration: none;
}
.skip-link:focus { top: 12px; }

.wrap { width: min(1240px, calc(100% - 48px)); margin: 0 auto; }

/* Minimalist BBC-inspired top header */
.hdr {
  position: sticky; top: 0; z-index: 50;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: saturate(140%) blur(8px);
  -webkit-backdrop-filter: saturate(140%) blur(8px);
  border-bottom: 1px solid var(--line);
}
.hdr__in {
  min-height: 64px; display: flex; align-items: center;
  justify-content: space-between; gap: 20px;
}
.brand {
  display: inline-flex; align-items: center; gap: 10px;
  color: var(--ink); text-decoration: none; flex-shrink: 0;
  min-height: 44px;
}
.brand__mark {
  width: 30px; height: 30px;
  background: var(--ink); color: var(--paper);
  display: grid; place-items: center;
}
.brand__text {
  display: inline-flex; align-items: baseline; gap: 8px;
  font-size: 1.05rem; font-weight: 700; letter-spacing: -0.025em;
  line-height: 1;
}
.brand__accent { color: var(--accent); }
.brand__section {
  font-size: 0.78rem; font-weight: 600; color: var(--muted);
  text-transform: uppercase; letter-spacing: 0.08em;
  padding-left: 8px; border-left: 1px solid var(--line-strong);
}

.nav { display: flex; align-items: center; gap: 4px; }
.nav a {
  color: var(--muted); text-decoration: none; font-size: 0.88rem;
  font-weight: 500; min-height: 44px; padding: 0 12px;
  display: inline-flex; align-items: center;
  border-bottom: 2px solid transparent;
}
.nav a[aria-current="page"] {
  color: var(--ink); font-weight: 600; border-bottom-color: var(--ink);
}

.hdr__actions { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  min-height: 44px; padding: 0 18px;
  font-size: 0.86rem; font-weight: 600; text-decoration: none;
  border: 1px solid transparent; cursor: pointer; white-space: nowrap;
  border-radius: 2px;
}
.btn:active { transform: scale(0.98); }
.btn--primary {
  background: var(--ink); color: var(--paper);
}
.btn--accent {
  background: var(--accent); color: var(--paper);
}
.btn--secondary {
  background: var(--paper); color: var(--ink); border-color: var(--ink);
}

/* Flat underline category tabs bar */
.cat-bar {
  border-bottom: 1px solid var(--line);
  background: var(--paper);
}
.cat-tabs {
  display: flex; align-items: stretch; gap: 4px;
  overflow-x: auto; scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.cat-tabs::-webkit-scrollbar { display: none; }
.cat-tab {
  display: inline-flex; align-items: center; min-height: 46px;
  padding: 0 14px; color: var(--muted); text-decoration: none;
  font-size: 0.86rem; font-weight: 500; white-space: nowrap;
  border-bottom: 3px solid transparent; margin-bottom: -1px;
  flex-shrink: 0;
}
.cat-tab--active {
  color: var(--ink); font-weight: 700; border-bottom-color: var(--ink);
}

/* Top leaderboard strip */
.ad-band {
  padding: 12px 0 0;
  background: var(--paper);
}
.ad-slot {
  background: var(--ad-bg);
  display: grid; gap: 2px; align-content: center;
  padding: 6px 12px 8px;
  width: 100%;
}
.ad-slot--leaderboard { margin: 0 auto; }
.ad-slot--banner { margin: 32px auto 0; }
.ad-slot--inarticle { margin: 30px 0; }
.ad-slot__label {
  font-size: 0.65rem; font-weight: 500;
  text-transform: uppercase; letter-spacing: 0.1em;
  color: var(--muted); text-align: center;
}

/* Compact editorial masthead */
.blog-mast {
  padding: 18px 0 14px;
  background: var(--paper);
}
.blog-mast__eyebrow {
  margin: 0 0 4px; font-size: 0.72rem; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.1em; color: var(--accent);
}
.blog-mast h1 {
  margin: 0 0 4px; font-size: clamp(1.35rem, 2.3vw, 1.72rem);
  line-height: 1.2; font-weight: 700; letter-spacing: -0.025em;
  color: var(--ink); text-wrap: balance;
}
.blog-mast p {
  margin: 0; max-width: 72ch; color: var(--muted); font-size: 0.9rem;
}

/* BBC asymmetric 1 + 2x2 hero grid */
.blog-main { padding: 4px 0 64px; }
.bbc-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 28px;
  align-items: start;
}
.bbc-hero--single {
  grid-template-columns: minmax(0, 1fr);
  max-width: 820px;
}
.bbc-subgrid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px 20px;
  align-items: start;
}
.bbc-subgrid--cols-1 {
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
}
.bbc-card--wide {
  grid-column: 1 / -1;
}
.bbc-card--wide .ed-card {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}

/* Pure BBC card: zero box border, zero shadow, sharp 16:9 photo */
.ed-card {
  display: flex; flex-direction: column; gap: 10px;
  color: var(--ink); text-decoration: none;
}
.ed-card__media { display: block; overflow: hidden; background: var(--ad-bg); }
.ed-card__img {
  width: 100%; aspect-ratio: 16 / 9; object-fit: cover;
  border-radius: 0; background: var(--ad-bg);
}
.ed-card__body { display: flex; flex-direction: column; gap: 6px; }
.ed-card__kicker {
  margin: 0; font-size: 0.7rem; font-weight: 700;
  color: var(--accent); letter-spacing: 0.06em; text-transform: uppercase;
}
.ed-card__title {
  margin: 0; font-size: 1rem; line-height: 1.3;
  font-weight: 700; letter-spacing: -0.015em; color: var(--ink);
}
.ed-card__title--lead {
  font-size: clamp(1.45rem, 2.35vw, 1.95rem);
  line-height: 1.18; letter-spacing: -0.025em;
}
.ed-card__summary {
  margin: 0; font-size: 0.92rem; line-height: 1.52; color: var(--ink-body);
}
.ed-card__meta {
  margin: 2px 0 0; font-size: 0.78rem; color: var(--muted);
}

/* Feed grid for articles beyond the 1 + 2x2 hero */
.blog-feed {
  margin-top: 44px; padding-top: 22px;
  border-top: 2px solid var(--ink);
}
.blog-feed h2 {
  margin: 0 0 22px; font-size: 1.2rem; font-weight: 700;
  letter-spacing: -0.015em; color: var(--ink);
}
.feed-grid {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 32px 24px;
}

/* Subtle editorial conversion strip */
.cta-band {
  margin-top: 48px; padding: 32px;
  background: var(--footer-bg); color: var(--footer-ink);
  display: grid; grid-template-columns: minmax(0, 1fr) auto;
  gap: 24px; align-items: center;
}
.cta-band h2 {
  margin: 0 0 8px; font-size: clamp(1.2rem, 2vw, 1.48rem);
  line-height: 1.24; color: #FFFFFF; font-weight: 700;
}
.cta-band p {
  margin: 0; color: #D4D4D8; max-width: 56ch; font-size: 0.92rem; line-height: 1.55;
}
.cta-band__actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: flex-end; }
.cta-band .btn--secondary {
  background: transparent; color: #FFFFFF; border-color: #52525B;
}

/* Calm editorial article layout (max-width 66ch) */
.article-wrap {
  width: min(760px, calc(100% - 48px)); margin: 0 auto; padding: 24px 0 64px;
}
.breadcrumb {
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
  font-size: 0.8rem; color: var(--muted); margin-bottom: 16px;
}
.breadcrumb a {
  color: var(--muted); text-decoration: none;
  min-height: 44px; display: inline-flex; align-items: center;
}
.article-head { display: grid; gap: 12px; margin-bottom: 22px; }
.article-kicker {
  margin: 0; font-size: 0.74rem; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent);
}
.article-head h1 {
  margin: 0; font-size: clamp(1.75rem, 3.6vw, 2.45rem);
  line-height: 1.15; letter-spacing: -0.025em; font-weight: 700;
  color: var(--ink); text-wrap: balance;
}
.article-excerpt {
  margin: 0; font-size: 1.06rem; line-height: 1.58; color: var(--muted);
}
.byline {
  display: flex; flex-wrap: wrap; gap: 6px 18px; align-items: center;
  padding: 12px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line);
  font-size: 0.82rem; color: var(--muted);
}
.byline strong { color: var(--ink); font-weight: 600; }

.cover-figure { margin: 22px 0 28px; }
.cover-img {
  width: 100%; aspect-ratio: 16 / 9; object-fit: cover;
  border-radius: 0; background: var(--ad-bg);
}
.cover-figure figcaption {
  margin-top: 8px; font-size: 0.78rem; color: var(--muted); line-height: 1.45;
}

.toc {
  margin: 0 0 28px; padding: 16px 20px;
  background: var(--surface); border-left: 3px solid var(--ink);
}
.toc h2 {
  margin: 0 0 8px; font-size: 0.76rem; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.08em; color: var(--ink);
}
.toc ol { margin: 0; padding-left: 18px; display: grid; gap: 2px; }
.toc a {
  display: inline-flex; align-items: center; min-height: 40px;
  font-size: 0.9rem; text-decoration: none; color: var(--ink-body);
}

.prose {
  max-width: 100%; font-size: 1.0625rem; line-height: 1.8; color: var(--ink-body);
}
.prose h2 {
  margin: 38px 0 12px; font-size: clamp(1.3rem, 2.2vw, 1.58rem);
  line-height: 1.24; font-weight: 700; color: var(--ink);
  letter-spacing: -0.02em; scroll-margin-top: 84px;
}
.prose h3 {
  margin: 26px 0 10px; font-size: 1.12rem; font-weight: 700; color: var(--ink);
}
.prose p { margin: 0 0 18px; }
.prose ul, .prose ol { margin: 0 0 20px; padding-left: 22px; display: grid; gap: 8px; }
.prose blockquote {
  margin: 24px 0; padding: 14px 20px; border-left: 3px solid var(--ink);
  background: var(--surface); color: var(--ink);
}
.prose blockquote p { margin: 0; }
.prose code {
  background: var(--surface); padding: 2px 6px;
  font-size: 0.9em; border: 1px solid var(--line);
}
.table-wrap { overflow-x: auto; margin: 24px 0; }
.prose table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
.prose th, .prose td { padding: 10px 12px; border: 1px solid var(--line); text-align: left; }
.prose th { background: var(--surface); color: var(--ink); font-weight: 600; }

/* Hairline FAQ accordion */
.faq-sec { margin-top: 40px; padding-top: 24px; border-top: 2px solid var(--ink); }
.faq-sec h2 { margin: 0 0 12px; font-size: 1.28rem; font-weight: 700; color: var(--ink); }
.faq-item { border-bottom: 1px solid var(--line); }
.faq-item summary {
  cursor: pointer; padding: 16px 0; font-weight: 600; color: var(--ink);
  min-height: 44px; list-style: none; display: flex; justify-content: space-between;
  align-items: center; gap: 12px; font-size: 0.98rem;
}
.faq-item summary::-webkit-details-marker { display: none; }
.faq-item summary::after { content: '+'; font-size: 1.25rem; color: var(--ink); flex-shrink: 0; }
.faq-item[open] summary::after { content: '−'; }
.faq-item p { margin: 0; padding: 0 0 18px; color: var(--muted); font-size: 0.94rem; line-height: 1.68; max-width: 66ch; }

/* Sources + editorial disclaimer */
.sources-sec {
  margin-top: 34px; padding: 18px 20px; background: var(--surface);
  border-top: 1px solid var(--line); border-bottom: 1px solid var(--line);
}
.sources-sec h2 { margin: 0 0 10px; font-size: 0.92rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--ink); }
.sources-sec ul { margin: 0; padding-left: 18px; display: grid; gap: 6px; font-size: 0.86rem; }
.sources-sec span { color: var(--muted); }

.disclaimer {
  margin-top: 28px; padding: 16px 20px;
  background: var(--surface); border-left: 3px solid var(--accent);
  color: var(--ink-body); font-size: 0.88rem; line-height: 1.6;
}
.disclaimer strong { display: block; margin-bottom: 4px; color: var(--ink); }

/* Related articles */
.related-sec { margin-top: 48px; padding-top: 22px; border-top: 2px solid var(--ink); }
.related-sec h2 { margin: 0 0 20px; font-size: 1.2rem; font-weight: 700; }
.related-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px 20px; }

/* Empty / 404 */
.empty-box {
  padding: 44px 24px; background: var(--surface); border-top: 2px solid var(--ink);
  text-align: center; display: grid; gap: 12px; justify-items: center;
}
.empty-box h1, .empty-box h2 { margin: 0; color: var(--ink); }
.empty-box p { margin: 0; color: var(--muted); max-width: 52ch; }

/* Satortenet editorial footer */
.ftr {
  background: var(--footer-bg); color: var(--footer-ink);
  border-top: 1px solid var(--footer-line); padding: 40px 0 48px;
}
.ftr__in { display: grid; gap: 16px; justify-items: center; text-align: center; }
.ftr__brand { margin: 0; font-weight: 700; color: #FFFFFF; font-size: 0.96rem; letter-spacing: -0.01em; }
.ftr__links { display: flex; flex-wrap: wrap; gap: 4px 18px; justify-content: center; }
.ftr__links a {
  color: #D4D4D8; text-decoration: none; font-size: 0.84rem;
  min-height: 44px; display: inline-flex; align-items: center;
}
.ftr__legal { margin: 0; max-width: 72ch; font-size: 0.78rem; color: var(--footer-muted); line-height: 1.55; }

/* Hover strictly gated to fine pointers (no touch hover) */
@media (hover: hover) and (pointer: fine) {
  .nav a:hover { color: var(--ink); }
  .cat-tab:hover { color: var(--ink); }
  .ed-card:hover .ed-card__title { text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1.5px; }
  .breadcrumb a:hover { color: var(--ink); text-decoration: underline; }
  .toc a:hover { color: var(--accent); text-decoration: underline; }
  .ftr__links a:hover { color: #FFFFFF; text-decoration: underline; text-underline-offset: 3px; }
  .btn--primary:hover { background: #27272A; }
  .btn--accent:hover { background: var(--accent-dark); }
  .btn--secondary:hover { background: var(--surface); }
  .cta-band .btn--secondary:hover { background: #27272A; border-color: #A1A1AA; }
}

@media (max-width: 980px) {
  .bbc-hero { grid-template-columns: minmax(0, 1fr); gap: 32px; }
  .bbc-subgrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bbc-card--wide .ed-card { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .feed-grid, .related-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 820px) {
  .nav { display: none; }
  .cta-band { grid-template-columns: 1fr; }
  .cta-band__actions { justify-content: flex-start; }
}
@media (max-width: 640px) {
  .wrap, .article-wrap { width: calc(100% - 32px); }
  .hdr__in { min-height: 58px; gap: 12px; }
  .brand__section { display: none; }
  .hdr__actions .btn { padding: 0 12px; font-size: 0.8rem; }
  .bbc-subgrid, .feed-grid, .related-grid { grid-template-columns: 1fr; }
  .bbc-card--wide .ed-card { grid-template-columns: 1fr; gap: 10px; }
  .blog-mast { padding: 22px 0 18px; }
  .ad-band { padding-top: 12px; }
  .ad-slot--banner { margin-top: 28px; }
  .cta-band { padding: 24px 20px; }
  .cta-band__actions { width: 100%; }
  .cta-band__actions .btn { width: 100%; }
  .prose { font-size: 1rem; line-height: 1.75; }
}
`;

function renderHeader(active = 'blog') {
  return `<header class="hdr">
    <div class="wrap hdr__in">
      <a class="brand" href="/">
        <span class="brand__mark" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 3L4 8v8l8 5 8-5V8l-8-5z" />
            <path d="M12 12l8-4" />
            <path d="M12 12v9" />
            <path d="M12 12L4 8" />
          </svg>
        </span>
        <span class="brand__text">
          <span>MyFit<span class="brand__accent">PenPal</span></span>
          <span class="brand__section">Blog</span>
        </span>
      </a>
      <nav class="nav" aria-label="Navegação principal">
        <a href="/">Início</a>
        <a href="/blog"${active === 'blog' ? ' aria-current="page"' : ''}>Blog</a>
        <a href="/#demo-interativa">Simulador</a>
        <a href="/#preco">Oferta</a>
      </nav>
      <div class="hdr__actions">
        <a class="btn btn--primary" href="/">Conhecer o app</a>
      </div>
    </div>
  </header>`;
}

function renderCategoryBar(categories, activeCategory) {
  const tabs = [
    `<a class="cat-tab${!activeCategory ? ' cat-tab--active' : ''}" href="/blog"${!activeCategory ? ' aria-current="page"' : ''}>Todos</a>`,
    ...categories.map((cat) => {
      const isActive = activeCategory.toLowerCase() === String(cat).toLowerCase();
      return `<a class="cat-tab${isActive ? ' cat-tab--active' : ''}" href="/blog?categoria=${encodeURIComponent(cat)}"${isActive ? ' aria-current="page"' : ''}>${escapeHtml(cat)}</a>`;
    }),
  ].join('\n');

  return `<nav class="cat-bar" aria-label="Categorias do blog">
    <div class="wrap cat-tabs">
      ${tabs}
    </div>
  </nav>`;
}

function renderFooter() {
  return `<footer class="ftr">
    <div class="wrap ftr__in">
      <p class="ftr__brand">MyFitPenPal · ecossistema satortenet</p>
      <nav class="ftr__links" aria-label="Links institucionais">
        <a href="/">Página inicial</a>
        <a href="/blog">Blog</a>
        <a href="https://satortenet.com">Satortenet</a>
        <a href="https://tic.satortenet.com">Tic</a>
        <a href="https://rekfy.satortenet.com">Rekfy</a>
        <a href="https://satortenet.com/privacidade/">Privacidade</a>
        <a href="https://satortenet.com/termos/">Termos</a>
        <a href="https://satortenet.com/contato/">Contato</a>
        <a href="/blog/rss.xml">Feed RSS</a>
      </nav>
      <p class="ftr__legal">
        Conteúdo educativo para adultos. Não substitui acompanhamento médico, nutricional ou de educador físico. Valores nutricionais de referência baseados em tabelas oficiais brasileiras (TACO/TBCA).
      </p>
      <p class="ftr__legal">
        Este site não faz parte do Facebook, Meta ou Google e não é endossado por nenhuma dessas empresas.
      </p>
    </div>
  </footer>`;
}

function renderDocument({
  title,
  description,
  canonical,
  ogType = 'website',
  ogImage = DEFAULT_OG_IMAGE,
  publishedTime = '',
  robots = 'index,follow,max-image-preview:large',
  jsonLdBlocks = [],
  adsenseClientId = '',
  subHeaderHtml = '',
  bodyHtml,
}) {
  const adsenseHead = adsenseClientId
    ? `<meta name="google-adsense-account" content="${escapeHtml(adsenseClientId)}" />
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${escapeHtml(adsenseClientId)}" crossorigin="anonymous"></script>`
    : '';
  const ldHtml = jsonLdBlocks
    .map((block) => `<script type="application/ld+json">${safeJsonLd(block)}</script>`)
    .join('\n');

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="robots" content="${escapeHtml(robots)}" />
  <link rel="canonical" href="${escapeHtml(canonical)}" />
  <link rel="alternate" type="application/rss+xml" title="Blog MyFitPenPal RSS" href="${SITE_ORIGIN}/blog/rss.xml" />
  <link rel="preload" as="font" type="font/woff2" href="/fonts/poppins-latin-400-normal.woff2" crossorigin />
  <link rel="preload" as="font" type="font/woff2" href="/fonts/poppins-latin-700-normal.woff2" crossorigin />
  <meta property="og:type" content="${escapeHtml(ogType)}" />
  <meta property="og:locale" content="pt_BR" />
  <meta property="og:site_name" content="MyFitPenPal" />
  <meta property="og:url" content="${escapeHtml(canonical)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${escapeHtml(ogImage)}" />
  ${publishedTime ? `<meta property="article:published_time" content="${escapeHtml(publishedTime)}" />` : ''}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
  <meta name="theme-color" content="#FFFFFF" />
  <link rel="icon" type="image/png" href="/screens/home.png" />
  ${adsenseHead}
  ${ldHtml}
  <style>${SHARED_CSS}</style>
</head>
<body>
  <a class="skip-link" href="#conteudo">Pular para o conteúdo</a>
  ${renderHeader('blog')}
  ${subHeaderHtml}
  <main id="conteudo">
    ${bodyHtml}
  </main>
  ${renderFooter()}
</body>
</html>`;
}

async function fetchFromPainel(env, apiPath, method = 'GET') {
  const targetUrl = `${PAINEL_ORIGIN}${apiPath}`;
  const req = new Request(targetUrl, {
    method,
    headers: { Accept: 'application/json' },
  });
  if (env?.PAINEL_SERVICE && typeof env.PAINEL_SERVICE.fetch === 'function') {
    return env.PAINEL_SERVICE.fetch(req);
  }
  return fetch(req);
}

function renderNotFoundPage(message = 'Artigo não encontrado.') {
  const bodyHtml = `<div class="article-wrap">
    <div class="empty-box">
      <h1>Página não encontrada</h1>
      <p>${escapeHtml(message)}</p>
      <div class="cta-band__actions">
        <a class="btn btn--primary" href="/blog">Voltar ao Blog</a>
        <a class="btn btn--secondary" href="/">Conhecer o MyFitPenPal</a>
      </div>
    </div>
  </div>`;
  return new Response(
    renderDocument({
      title: 'Artigo não encontrado | Blog MyFitPenPal',
      description: 'O conteúdo solicitado não está disponível no Blog MyFitPenPal.',
      canonical: `${SITE_ORIGIN}/blog`,
      robots: 'noindex,nofollow',
      bodyHtml,
    }),
    { status: 404, headers: { ...NOINDEX_HEADERS, 'Content-Type': 'text/html; charset=utf-8' } },
  );
}

function renderEditorialCard(art, { size = 'card', eager = false, showSummary = false, isLead = false, headingTag = 'h2' } = {}) {
  const metaParts = [formatDatePtBr(art.publishedAt), `${art.readingTimeMinutes || 5} min de leitura`].filter(Boolean);
  const titleClass = isLead ? 'ed-card__title ed-card__title--lead' : 'ed-card__title';
  return `<a class="ed-card" href="/blog/${escapeHtml(art.slug)}">
    <span class="ed-card__media">${renderPicture(art, size, 'ed-card__img', eager)}</span>
    <span class="ed-card__body">
      <span class="ed-card__kicker">${escapeHtml(art.category)}</span>
      <${headingTag} class="${titleClass}">${escapeHtml(art.title)}</${headingTag}>
      ${showSummary && (art.excerpt || art.seoDescription) ? `<span class="ed-card__summary">${escapeHtml(art.excerpt || art.seoDescription)}</span>` : ''}
      <span class="ed-card__meta">${escapeHtml(metaParts.join(' · '))}</span>
    </span>
  </a>`;
}

async function handleBlogIndex(env, url) {
  const activeCategory = (url.searchParams.get('categoria') ?? '').trim();
  const qs = activeCategory
    ? `?category=${encodeURIComponent(activeCategory)}&limit=40`
    : '?limit=40';

  let data = { categories: [], articles: [] };
  let upstreamError = false;
  try {
    const res = await fetchFromPainel(env, `/api/v1/public/editorial/${PRODUCT_ID}/articles${qs}`);
    if (res.ok) {
      data = await res.json();
    } else {
      upstreamError = true;
    }
  } catch {
    upstreamError = true;
  }

  const articles = Array.isArray(data.articles) ? data.articles : [];
  const categories = Array.isArray(data.categories) ? data.categories : [];
  const adsenseClientId = getAdsenseClientId(env);

  const canonical = activeCategory
    ? `${SITE_ORIGIN}/blog?categoria=${encodeURIComponent(activeCategory)}`
    : `${SITE_ORIGIN}/blog`;

  const lead = articles[0] ?? null;
  const secondary = articles.slice(1, 5);
  const extra = articles.slice(5);

  const leaderboardHtml = adsenseClientId
    ? `<div class="ad-band"><div class="wrap">${renderAdSlot(adsenseClientId, 'leaderboard')}</div></div>`
    : '';
  const bannerAdHtml = renderAdSlot(adsenseClientId, 'banner');

  let contentHtml = '';
  if (!lead) {
    contentHtml = `<div class="empty-box">
      <h2>${upstreamError ? 'Conteúdo temporariamente indisponível' : 'Em breve novos guias por aqui'}</h2>
      <p>${upstreamError ? 'Estamos atualizando nossa central editorial. Volte em instantes.' : 'Nenhum artigo publicado nesta categoria até o momento.'}</p>
      <a class="btn btn--primary" href="/blog">Ver todos os artigos</a>
    </div>`;
  } else {
    const heroClass = secondary.length === 0 ? 'bbc-hero bbc-hero--single' : 'bbc-hero';
    const subgridClass = secondary.length <= 2 ? 'bbc-subgrid bbc-subgrid--cols-1' : 'bbc-subgrid';

    const secondaryHtml =
      secondary.length > 0
        ? `<div class="${subgridClass}">
            ${secondary
              .map((art, idx) => {
                const isWideFallback = secondary.length === 3 && idx === 2;
                const itemClass = isWideFallback ? ' class="bbc-card--wide"' : '';
                return `<article${itemClass}>${renderEditorialCard(art, {
                  size: 'card',
                  eager: false,
                  showSummary: isWideFallback,
                  headingTag: 'h2',
                })}</article>`;
              })
              .join('\n')}
          </div>`
        : '';

    contentHtml = `<div class="${heroClass}">
      <article>
        ${renderEditorialCard(lead, {
          size: 'cover',
          eager: true,
          showSummary: true,
          isLead: true,
          headingTag: 'h2',
        })}
      </article>
      ${secondaryHtml}
    </div>
    ${bannerAdHtml}`;

    if (extra.length > 0) {
      contentHtml += `<section class="blog-feed" aria-labelledby="mais-artigos-heading">
        <h2 id="mais-artigos-heading">Mais guias publicados</h2>
        <div class="feed-grid">
          ${extra
            .map(
              (art) => `<article>${renderEditorialCard(art, {
                size: 'card',
                eager: false,
                showSummary: true,
                headingTag: 'h3',
              })}</article>`,
            )
            .join('\n')}
        </div>
      </section>`;
    }
  }

  const mastTitle = activeCategory
    ? `${activeCategory}: guias práticos`
    : 'Guias práticos para rotina com canetas, alimentação e treinos';

  const bodyHtml = `${leaderboardHtml}
  <section class="blog-mast">
    <div class="wrap">
      <p class="blog-mast__eyebrow">Editorial MyFitPenPal</p>
      <h1>${escapeHtml(mastTitle)}</h1>
      <p>Leitura direta e organizada, com base em fontes oficiais brasileiras, para apoiar sua rotina ao lado do acompanhamento profissional.</p>
    </div>
  </section>
  <section class="blog-main">
    <div class="wrap">
      ${contentHtml}
      <div class="cta-band">
        <div>
          <h2>Organize doses, alimentação e treinos em um só lugar</h2>
          <p>O MyFitPenPal reúne 203 alimentos do dia a dia brasileiro, receitas próprias, diário separado do planejado e treinos por R$ 24,90 no pagamento único anual (365 dias).</p>
        </div>
        <div class="cta-band__actions">
          <a class="btn btn--accent" href="${CHECKOUT_URL}" rel="noopener noreferrer">Garantir 1 ano · R$ 24,90</a>
          <a class="btn btn--secondary" href="/">Ver telas do app</a>
        </div>
      </div>
    </div>
  </section>`;

  const jsonLdBlocks = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Blog MyFitPenPal: Rotina com Canetas, Alimentação e Treinos',
      description:
        'Artigos práticos e revisados sobre organização alimentar, rotina com canetas emagrecedoras sob acompanhamento, aplicativos de apoio e treinos de força.',
      url: canonical,
      inLanguage: 'pt-BR',
      publisher: {
        '@type': 'Organization',
        name: 'MyFitPenPal · satortenet',
        url: SITE_ORIGIN,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_ORIGIN}/blog` },
      ],
    },
  ];

  const html = renderDocument({
    title: activeCategory
      ? `${activeCategory} | Blog MyFitPenPal`
      : 'Blog MyFitPenPal: guias de rotina, alimentação e treinos',
    description:
      'Guias práticos e educativos sobre alimentação no emagrecimento, rotina semanal com canetas, aplicativos de organização e treinos de força.',
    canonical,
    jsonLdBlocks,
    adsenseClientId,
    subHeaderHtml: renderCategoryBar(categories, activeCategory),
    bodyHtml,
  });

  return new Response(html, {
    status: upstreamError && !lead ? 503 : 200,
    headers: { ...PUBLIC_CACHE_HEADERS, 'Content-Type': 'text/html; charset=utf-8' },
  });
}

async function handleBlogArticle(env, slug) {
  let payload;
  try {
    const res = await fetchFromPainel(
      env,
      `/api/v1/public/editorial/${PRODUCT_ID}/articles/${encodeURIComponent(slug)}`,
    );
    if (res.status === 404) {
      return renderNotFoundPage('Não encontramos um artigo publicado com este endereço.');
    }
    if (!res.ok) {
      return new Response('Conteúdo temporariamente indisponível.', {
        status: 503,
        headers: { ...NOINDEX_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
    payload = await res.json();
  } catch {
    return new Response('Conteúdo temporariamente indisponível.', {
      status: 503,
      headers: { ...NOINDEX_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const article = payload?.article ?? {};
  const coverMedia = payload?.coverMedia ?? null;
  const related = Array.isArray(payload?.related) ? payload.related : [];
  const publishedAt = payload?.publishedAt ?? new Date().toISOString();
  const adsenseClientId = getAdsenseClientId(env);
  const adPolicy = String(article.adPolicy ?? 'adsense_standard');
  const canShowAds = adPolicy === 'adsense_standard' && adsenseClientId !== '';
  const inArticleAdHtml = canShowAds ? renderAdSlot(adsenseClientId, 'inarticle') : '';
  const postArticleAdHtml = canShowAds ? renderAdSlot(adsenseClientId, 'banner') : '';

  const title = String(article.title ?? 'Artigo | Blog MyFitPenPal');
  const category = String(article.category ?? 'Geral');
  const description = String(article.seoDescription ?? article.excerpt ?? '');
  const excerpt = String(article.excerpt ?? article.seoDescription ?? '');
  const authorName = String(article.authorName ?? 'Equipe Editorial satortenet');
  const reviewerName = typeof article.reviewerName === 'string' && article.reviewerName.trim() ? article.reviewerName.trim() : null;
  const readingTime = typeof article.readingTimeMinutes === 'number' ? article.readingTimeMinutes : 5;
  const aiAssisted = Boolean(article.aiAssisted);
  const sources = Array.isArray(article.sources) ? article.sources : [];
  const faqItems = Array.isArray(article.faqItems) ? article.faqItems : [];
  const canonical = `${SITE_ORIGIN}/blog/${encodeURIComponent(slug)}`;
  const ogImage = resolveOgImage(article, coverMedia);

  const { html: articleBodyHtml, toc } = renderMarkdownWithToc(article.markdownBody ?? '', inArticleAdHtml);

  const tocHtml =
    toc.length >= 2
      ? `<nav class="toc" aria-label="Índice do artigo">
          <h2>Neste artigo</h2>
          <ol>${toc.map((t) => `<li><a href="#${escapeHtml(t.id)}">${escapeHtml(t.text)}</a></li>`).join('')}</ol>
        </nav>`
      : '';

  const faqHtml =
    faqItems.length > 0
      ? `<section class="faq-sec" aria-labelledby="faq-artigo-heading">
          <h2 id="faq-artigo-heading">Perguntas frequentes</h2>
          ${faqItems
            .map(
              (f) => `<details class="faq-item">
            <summary>${escapeHtml(f.question)}</summary>
            <p>${escapeHtml(f.answer)}</p>
          </details>`,
            )
            .join('\n')}
        </section>`
      : '';

  const sourcesHtml =
    sources.length > 0
      ? `<section class="sources-sec" aria-labelledby="fontes-heading">
          <h2 id="fontes-heading">Fontes e referências</h2>
          <ul>
            ${sources
              .map((s) => {
                const safeUrl = sanitizeHref(s.url);
                const cleanLabel = String(s.label || safeUrl || '').replaceAll(' \u2014 ', ' · ');
                const checked = s.checkedAt ? ` <span>(verificado em ${escapeHtml(s.checkedAt)})</span>` : '';
                if (safeUrl) {
                  return `<li><a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(cleanLabel)}</a>${checked}</li>`;
                }
                return `<li>${escapeHtml(cleanLabel)}${checked}</li>`;
              })
              .join('\n')}
          </ul>
        </section>`
      : '';

  const relatedHtml =
    related.length > 0
      ? `<section class="related-sec" aria-labelledby="relacionados-heading">
          <h2 id="relacionados-heading">Leia também</h2>
          <div class="related-grid">
            ${related
              .slice(0, 3)
              .map(
                (r) => `<article>${renderEditorialCard(r, {
                  size: 'card',
                  eager: false,
                  showSummary: false,
                  headingTag: 'h3',
                })}</article>`,
              )
              .join('\n')}
          </div>
        </section>`
      : '';

  const ctaHrefRaw = sanitizeHref(article.ctaHref ?? '');
  const ctaHref = ctaHrefRaw && ctaHrefRaw !== '/blog' && ctaHrefRaw !== '/' ? ctaHrefRaw : CHECKOUT_URL;
  const ctaLabel =
    ctaHref === CHECKOUT_URL ? 'Garantir 1 ano · R$ 24,90' : String(article.ctaLabel || 'Garantir 1 ano · R$ 24,90');

  const bodyHtml = `<article class="article-wrap">
    <nav class="breadcrumb" aria-label="Caminho de navegação">
      <a href="/">Início</a>
      <span aria-hidden="true">/</span>
      <a href="/blog">Blog</a>
      <span aria-hidden="true">/</span>
      <a href="/blog?categoria=${encodeURIComponent(category)}">${escapeHtml(category)}</a>
    </nav>

    <header class="article-head">
      <p class="article-kicker">${escapeHtml(category)}</p>
      <h1>${escapeHtml(title)}</h1>
      ${excerpt ? `<p class="article-excerpt">${escapeHtml(excerpt)}</p>` : ''}
      <div class="byline">
        <span>Por <strong>${escapeHtml(authorName)}</strong></span>
        ${reviewerName ? `<span>Revisão: <strong>${escapeHtml(reviewerName)}</strong></span>` : ''}
        <span>Publicado em ${escapeHtml(formatDatePtBr(publishedAt))}</span>
        <span>${escapeHtml(readingTime)} min de leitura</span>
        ${aiAssisted ? '<span>Apoio de IA com revisão editorial</span>' : ''}
      </div>
    </header>

    <figure class="cover-figure">
      ${renderPicture({ ...article, coverMedia, title, category }, 'cover', 'cover-img', true)}
      ${article.coverAlt ? `<figcaption>${escapeHtml(article.coverAlt)}</figcaption>` : ''}
    </figure>

    ${tocHtml}

    <div class="prose">
      ${articleBodyHtml}
    </div>

    ${postArticleAdHtml}

    <div class="cta-band">
      <div>
        <h2>Coloque essa rotina em prática sem planilhas soltas</h2>
        <p>O MyFitPenPal reúne 203 alimentos brasileiros, receitas pessoais, lembretes, medidas e treinos em um único app privado e sem anúncios.</p>
      </div>
      <div class="cta-band__actions">
        <a class="btn btn--accent" href="${escapeHtml(ctaHref)}"${ctaHref.startsWith('http') ? ' rel="noopener noreferrer"' : ''}>${escapeHtml(ctaLabel)}</a>
        <a class="btn btn--secondary" href="/">Conhecer o app</a>
      </div>
    </div>

    ${faqHtml}
    ${sourcesHtml}

    <aside class="disclaimer" role="note" aria-label="Aviso de saúde e responsabilidade editorial">
      <strong>Conteúdo informativo: não substitui médico, nutricionista ou educador físico</strong>
      Este material tem caráter educativo para adultos e não prescreve medicamentos, doses, interrupções de tratamento ou dietas individualizadas. Sintomas intensos ou persistentes exigem avaliação presencial de um profissional de saúde habilitado.
    </aside>

    ${relatedHtml}
  </article>`;

  const jsonLdBlocks = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: title,
      description,
      image: [ogImage],
      datePublished: publishedAt,
      dateModified: publishedAt,
      inLanguage: 'pt-BR',
      author: { '@type': 'Organization', name: authorName },
      publisher: {
        '@type': 'Organization',
        name: 'MyFitPenPal · satortenet',
        url: SITE_ORIGIN,
      },
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_ORIGIN}/blog` },
        {
          '@type': 'ListItem',
          position: 3,
          name: category,
          item: `${SITE_ORIGIN}/blog?categoria=${encodeURIComponent(category)}`,
        },
        { '@type': 'ListItem', position: 4, name: title, item: canonical },
      ],
    },
  ];

  if (faqItems.length > 0) {
    jsonLdBlocks.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqItems.map((f) => ({
        '@type': 'Question',
        name: String(f.question),
        acceptedAnswer: { '@type': 'Answer', text: String(f.answer) },
      })),
    });
  }

  const html = renderDocument({
    title: `${title} | Blog MyFitPenPal`,
    description,
    canonical,
    ogType: 'article',
    ogImage,
    publishedTime: publishedAt,
    jsonLdBlocks,
    adsenseClientId: canShowAds ? adsenseClientId : '',
    bodyHtml,
  });

  return new Response(html, {
    status: 200,
    headers: { ...PUBLIC_CACHE_HEADERS, 'Content-Type': 'text/html; charset=utf-8' },
  });
}

async function handleSitemapXml(env) {
  let articles = [];
  try {
    const res = await fetchFromPainel(env, `/api/v1/public/editorial/${PRODUCT_ID}/articles?limit=60`);
    if (res.ok) {
      const data = await res.json();
      articles = Array.isArray(data.articles) ? data.articles : [];
    }
  } catch {
    articles = [];
  }

  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    `<url><loc>${SITE_ORIGIN}/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
    `<url><loc>${SITE_ORIGIN}/blog</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
    ...articles.map((art) => {
      const lastmod = String(art.publishedAt ?? today).slice(0, 10);
      return `<url><loc>${SITE_ORIGIN}/blog/${escapeXml(art.slug)}</loc><lastmod>${escapeXml(lastmod)}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`;
    }),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      ...BASE_SECURITY_HEADERS,
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=900',
    },
  });
}

async function handleRssXml(env) {
  let articles = [];
  try {
    const res = await fetchFromPainel(env, `/api/v1/public/editorial/${PRODUCT_ID}/articles?limit=30`);
    if (res.ok) {
      const data = await res.json();
      articles = Array.isArray(data.articles) ? data.articles : [];
    }
  } catch {
    articles = [];
  }

  const items = articles
    .map((art) => {
      const link = `${SITE_ORIGIN}/blog/${escapeXml(art.slug)}`;
      return `<item>
      <title>${escapeXml(art.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <category>${escapeXml(art.category)}</category>
      <pubDate>${escapeXml(formatRfc822(art.publishedAt))}</pubDate>
      <description>${escapeXml(art.excerpt || art.seoDescription)}</description>
    </item>`;
    })
    .join('\n');

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Blog MyFitPenPal</title>
    <link>${SITE_ORIGIN}/blog</link>
    <description>Guias práticos sobre rotina com canetas, alimentação brasileira, organização semanal e treinos.</description>
    <language>pt-br</language>
    <atom:link href="${SITE_ORIGIN}/blog/rss.xml" rel="self" type="application/rss+xml" />
    ${items}
  </channel>
</rss>`;

  return new Response(rss, {
    status: 200,
    headers: {
      ...BASE_SECURITY_HEADERS,
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=900',
    },
  });
}

async function handleMediaProxy(request, env, url) {
  const key = url.pathname.slice('/media/'.length);
  if (!key || key.includes('..') || key.startsWith('/')) {
    return new Response('Not Found', { status: 404, headers: NOINDEX_HEADERS });
  }
  const upstream = await fetchFromPainel(env, `/api/v1/public/media/${key}`, request.method);
  if (!upstream.ok) {
    return new Response('Not Found', { status: 404, headers: NOINDEX_HEADERS });
  }
  const headers = new Headers();
  headers.set('Content-Type', upstream.headers.get('Content-Type') ?? 'application/octet-stream');
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  headers.set('X-Content-Type-Options', 'nosniff');
  return new Response(request.method === 'HEAD' ? null : upstream.body, {
    status: 200,
    headers,
  });
}

export async function handleBlogRequest(request, env, url) {
  const { pathname } = url;
  const method = request.method;

  if (pathname.startsWith('/media/') && (method === 'GET' || method === 'HEAD')) {
    return handleMediaProxy(request, env, url);
  }
  if (method !== 'GET' && method !== 'HEAD') {
    return null;
  }
  if (pathname === '/sitemap.xml') {
    return handleSitemapXml(env);
  }
  if (pathname === '/blog/rss.xml') {
    return handleRssXml(env);
  }
  if (pathname === '/blog' || pathname === '/blog/') {
    return handleBlogIndex(env, url);
  }
  const articleMatch = /^\/blog\/([a-z0-9-]+)\/?$/i.exec(pathname);
  if (articleMatch) {
    return handleBlogArticle(env, articleMatch[1].toLowerCase());
  }
  if (pathname.startsWith('/blog/')) {
    return renderNotFoundPage('O endereço solicitado não foi encontrado no Blog MyFitPenPal.');
  }
  return null;
}
