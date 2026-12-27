import { ic } from './icons.mjs';

const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

/**
 * Converts ISO date `'YYYY-MM-DD'` (or `'YYYY-MM-DDTHH:MM...'`) to Brazilian `'DD/MM/YYYY'`.
 */
export function isoToBrDate(iso) {
  const s = String(iso ?? '').trim().slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return '';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

/**
 * Strictly validates and converts Brazilian `'DD/MM/YYYY'` to ISO `'YYYY-MM-DD'`.
 * Returns `''` when invalid (e.g. `'31/02/2026'`).
 */
export function brToIsoDate(br) {
  const s = String(br ?? '').trim();
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  if (!m) return '';
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return '';
  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    return '';
  }
  return `${m[3]}-${m[2]}-${m[1]}`;
}

/**
 * Formats free-typed digits into `'DD/MM/YYYY'` mask as the user types.
 */
export function maskBrDate(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/**
 * Renders a sleek Brazilian `dd/mm/aaaa` date input backed by:
 * - visible numeric text input with auto mask (`dd/mm/aaaa`)
 * - hidden canonical ISO `YYYY-MM-DD` input preserving all form/FormData contracts
 * - calendar button invoking the hidden native `<input type="date">` picker
 */
export function brDateField({
  label = 'Data',
  name = 'date',
  value = '',
  min = '',
  max = '',
  required = true,
  disabled = false,
  datetimeTarget = '',
} = {}) {
  const iso = /^\d{4}-\d{2}-\d{2}/.test(String(value ?? '')) ? String(value).slice(0, 10) : '';
  const display = isoToBrDate(iso);
  const disAttr = disabled ? ' disabled' : '';
  const reqAttr = required ? ' required' : '';
  const minAttr = min ? ` min="${esc(min)}"` : '';
  const maxAttr = max ? ` max="${esc(max)}"` : '';
  const dtAttr = datetimeTarget ? ` data-br-datetime-target="${esc(datetimeTarget)}"` : '';
  return `<label class="field">${esc(label)}<span class="br-date-wrap">` +
    `<input class="br-date-display" type="text" inputmode="numeric" maxlength="10" placeholder="dd/mm/aaaa" autocomplete="off" value="${esc(display)}" data-br-date-display="1"${dtAttr}${reqAttr}${disAttr} />` +
    `<input type="hidden" name="${esc(name)}" value="${esc(iso)}" data-br-date-iso="1"${minAttr}${maxAttr}${disAttr} />` +
    `<button type="button" class="br-date-btn" data-br-date-trigger="1" aria-label="Abrir calendário para ${esc(label)}"${disAttr}>${ic('calendar', 18)}</button>` +
    `<input type="date" class="br-date-native" tabindex="-1" aria-hidden="true" value="${esc(iso)}"${minAttr}${maxAttr}${disAttr} />` +
    `</span></label>`;
}

/**
 * Renders a 2-column Brazilian date (`dd/mm/aaaa`) + 24h time (`HH:MM`) control
 * that syncs into a single hidden `<input name="${name}">` formatted as `YYYY-MM-DDTHH:MM`.
 */
export function brDateTimeFields({
  dateLabel = 'Data',
  timeLabel = 'Horário',
  name = 'measured_at',
  value = '',
  required = true,
  disabled = false,
} = {}) {
  const raw = String(value ?? '').trim();
  const isoDate = raw.slice(0, 10);
  const timePart = raw.length >= 16 ? raw.slice(11, 16) : '09:00';
  const combined = isoDate && timePart ? `${isoDate}T${timePart}` : '';
  const disAttr = disabled ? ' disabled' : '';
  const reqAttr = required ? ' required' : '';
  return `<div class="br-datetime-group" data-br-datetime-group="${esc(name)}">` +
    `<input type="hidden" name="${esc(name)}" value="${esc(combined)}" data-br-datetime-hidden="1"${disAttr} />` +
    `<div class="routine-date-grid">` +
    brDateField({
      label: dateLabel,
      name: `${name}__date`,
      value: isoDate,
      required,
      disabled,
      datetimeTarget: name,
    }) +
    `<label class="field">${esc(timeLabel)}<input type="time" name="${esc(name)}__time" value="${esc(timePart)}" data-br-datetime-time="${esc(name)}"${reqAttr}${disAttr} /></label>` +
    `</div></div>`;
}

function syncDateTimeGroup(root, targetName) {
  if (!targetName) return;
  const group = root.querySelector(`[data-br-datetime-group="${CSS.escape(targetName)}"]`);
  if (!group) return;
  const isoInput = group.querySelector('[data-br-date-iso]');
  const timeInput = group.querySelector('[data-br-datetime-time]');
  const hidden = group.querySelector('[data-br-datetime-hidden]');
  if (!hidden) return;
  const iso = isoInput?.value || '';
  const t = timeInput?.value || '';
  hidden.value = iso && /^\d{2}:\d{2}$/.test(t) ? `${iso}T${t}` : '';
}

function applyNativeDateBounds(displayEl, isoInput, isoValue) {
  const min = isoInput.getAttribute('min') || '';
  const max = isoInput.getAttribute('max') || '';
  if (!isoValue) {
    displayEl.setCustomValidity('Informe uma data válida no formato dd/mm/aaaa.');
    return;
  }
  if (min && isoValue < min) {
    displayEl.setCustomValidity(`Use uma data a partir de ${isoToBrDate(min)}.`);
    return;
  }
  if (max && isoValue > max) {
    displayEl.setCustomValidity(`Use uma data até ${isoToBrDate(max)}.`);
    return;
  }
  displayEl.setCustomValidity('');
}

/**
 * Installs delegated listeners on `root` to keep Brazilian `dd/mm/aaaa` inputs,
 * hidden ISO values, native calendar pickers, and combined datetime fields in sync.
 */
export function wireBrDateInputs(root) {
  root.addEventListener('input', (ev) => {
    const el = ev.target;
    if (!(el instanceof HTMLInputElement)) return;
    if (el.dataset.brDateDisplay) {
      const wrap = el.closest('.br-date-wrap');
      const isoInput = wrap?.querySelector('[data-br-date-iso]');
      const native = wrap?.querySelector('.br-date-native');
      if (!isoInput) return;
      const masked = maskBrDate(el.value);
      if (el.value !== masked) el.value = masked;
      const iso = brToIsoDate(masked);
      isoInput.value = iso;
      if (native) native.value = iso;
      if (masked.length === 10 || masked.length === 0) {
        if (masked.length === 0 && !el.required) el.setCustomValidity('');
        else applyNativeDateBounds(el, isoInput, iso);
      } else {
        el.setCustomValidity('Complete a data no formato dd/mm/aaaa.');
      }
      if (el.dataset.brDatetimeTarget) {
        syncDateTimeGroup(root, el.dataset.brDatetimeTarget);
      }
      isoInput.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (el.dataset.brDatetimeTime) {
      syncDateTimeGroup(root, el.dataset.brDatetimeTime);
    }
  });

  root.addEventListener('change', (ev) => {
    const el = ev.target;
    if (!(el instanceof HTMLInputElement)) return;
    if (el.classList.contains('br-date-native')) {
      const wrap = el.closest('.br-date-wrap');
      const display = wrap?.querySelector('[data-br-date-display]');
      const isoInput = wrap?.querySelector('[data-br-date-iso]');
      if (!display || !isoInput) return;
      const iso = el.value || '';
      isoInput.value = iso;
      display.value = isoToBrDate(iso);
      applyNativeDateBounds(display, isoInput, iso);
      if (display.dataset.brDatetimeTarget) {
        syncDateTimeGroup(root, display.dataset.brDatetimeTarget);
      }
      isoInput.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (el.dataset.brDatetimeTime) {
      syncDateTimeGroup(root, el.dataset.brDatetimeTime);
    }
  });

  root.addEventListener('click', (ev) => {
    const btn = ev.target.closest?.('[data-br-date-trigger]');
    if (!btn || !root.contains(btn)) return;
    const wrap = btn.closest('.br-date-wrap');
    const native = wrap?.querySelector('.br-date-native');
    if (!native || native.disabled) return;
    try {
      if (typeof native.showPicker === 'function') native.showPicker();
      else native.click();
    } catch {
      native.focus();
      native.click();
    }
  });
}
