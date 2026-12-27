import test from 'node:test';
import assert from 'node:assert/strict';
import { isoToBrDate, brToIsoDate, maskBrDate, brDateField, brDateTimeFields } from '../src/br-date-input.mjs';
import { ic } from '../src/icons.mjs';

test('br-date-input converts, masks, and validates Brazilian dd/mm/yyyy dates strictly', () => {
  assert.equal(isoToBrDate('2026-12-26'), '26/12/2026');
  assert.equal(isoToBrDate('2026-12-26T14:30:00Z'), '26/12/2026');
  assert.equal(isoToBrDate(''), '');

  assert.equal(brToIsoDate('26/12/2026'), '2026-12-26');
  assert.equal(brToIsoDate('29/02/2028'), '2028-02-29'); // leap year
  assert.equal(brToIsoDate('29/02/2026'), ''); // invalid non-leap year
  assert.equal(brToIsoDate('31/04/2026'), ''); // April has 30 days
  assert.equal(brToIsoDate('99/99/2026'), '');

  assert.equal(maskBrDate('26122026'), '26/12/2026');
  assert.equal(maskBrDate('2612'), '26/12');
  assert.equal(maskBrDate('26'), '26');
  assert.equal(maskBrDate('26/12/202699'), '26/12/2026');

  const html = brDateField({ label: 'Data', name: 'date', value: '2026-12-26', max: '2026-12-31' });
  assert.ok(html.includes('placeholder="dd/mm/aaaa"'));
  assert.ok(html.includes('value="26/12/2026"'));
  assert.ok(html.includes('name="date" value="2026-12-26"'));
  assert.ok(html.includes('<svg '));

  const dtHtml = brDateTimeFields({ name: 'measured_at', value: '2026-12-26T18:45' });
  assert.ok(dtHtml.includes('value="2026-12-26T18:45"'));
  assert.ok(dtHtml.includes('value="26/12/2026"'));
  assert.ok(dtHtml.includes('value="18:45"'));
});

test('inline Lucide ic() renders memoized SVG directly with zero data-lucide placeholders', () => {
  const s1 = ic('ellipsis', 18);
  const s2 = ic('ellipsis', 18);
  assert.equal(s1, s2);
  assert.ok(s1.startsWith('<svg '));
  assert.ok(s1.includes('width="18"'));
  assert.ok(ic('x', 18).includes('lucide-x'));
  assert.ok(ic('timer', 18).includes('lucide-timer'));
  assert.ok(ic('skip-forward', 16).includes('lucide-skip-forward'));
  assert.equal(ic('non-existent'), '');
});
