'use strict';
// Kind of sex: offered to adults only, and the "Intimacy" section of the statistics card counts days.
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const www = path.join(__dirname, '../custom_components/menstruation_cycle/www');
const read = (f) => fs.readFileSync(path.join(www, f), 'utf8');
const pl = JSON.parse(read('translations/pl.json'));
const defined = {};
global.HTMLElement = class { attachShadow() { this.shadowRoot = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [], getElementById: () => null }; return this.shadowRoot; } };
global.customElements = { define: (n, c) => { defined[n] = c; }, get: (n) => defined[n] };
global.document = { createElement: () => ({}), scripts: [], querySelectorAll: () => [] };
global.window = { customCards: [], menstruationCycleI18n: { cache: { pl, en: pl }, fallback: { en: {} }, loading: {}, load: async () => pl, normalizeLang: (l) => l.slice(0, 2), detectLang: (l) => l } };
(0, eval)(read('menstruation-functions.js'));
(0, eval)(read('menstruation-statistics-card.js'));
const mf = window.MenstruationFunctions;

const keys = (attrs, state = 'neutral') => mf.getSymptomConfig(state, false, attrs).map((c) => c.key);
assert.ok(keys({ age_at_tracking: 40, onboarding_stage: 'early_menarche' }).includes('sex_type'));
assert.ok(keys({ onboarding_stage: 'established_cycle' }).includes('sex_type'));
for (const attrs of [{ age_at_tracking: 17 }, { onboarding_stage: 'early_menarche' }, { onboarding_stage: 'pre_menarche' }, undefined]) {
  assert.ok(!keys(attrs).includes('sex_type') && !keys(attrs).includes('orgasm'), JSON.stringify(attrs));
}

assert.ok(keys({ age_at_tracking: 40 }).includes('orgasm'));
const Card = defined['menstruation-statistics-card'];
const card = new Card();
const ago = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const attrs = {
  age_at_tracking: 40,
  symptom_history: [
    { date: ago(400), sex_type: ['anal'] },
    { date: ago(20), sex_type: ['vaginal', 'oral'], intercourse: 'protected' },
    { date: ago(10), sex_type: ['oral'], orgasm: ['orgasm_together'] },
    { date: ago(5), intercourse: 'unprotected' },
    { date: ago(2), pain: ['cramps'], sex_type: [] },
  ],
};
card._hass = { language: 'pl', locale: { language: 'pl' }, states: {} };
card._config = { entity: 'sensor.x' };
card._daysBack = 90;
const stats = card._computeIntimacy(attrs);
assert.strictEqual(stats.days, 3);
assert.strictEqual(stats.perMonth, 1);
assert.deepStrictEqual(stats.types, [{ key: 'vaginal', count: 1, pct: 33 }, { key: 'oral', count: 2, pct: 67 }]);
assert.deepStrictEqual(stats.protection.map((i) => i.count), [1, 1]);
assert.strictEqual(stats.months.reduce((a, m) => a + m.count, 0), 3);
const html = card._renderIntimacy(attrs);
['Życie intymne', 'Oralny (2)', 'Bez zabezpieczenia (1)', 'Orgazm', 'Razem (1)'].forEach((text) => assert.ok(html.includes(text), text));
assert.strictEqual(card._renderIntimacy({ ...attrs, age_at_tracking: 15 }), '');
card._dashboardPrefsForProfile = () => ({ categoryVisibility: { orgasm: false, sex_type: false, intercourse: false } });
assert.strictEqual(card._renderIntimacy(attrs), '', 'hidden categories stay hidden');
console.log('ok');
