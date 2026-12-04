// Tests: structural checks on every workflow, plus the Code-node logic executed in plain Node.
// This does NOT run n8n itself; it runs each Code node's JavaScript with a minimal $input stub.
const fs = require('fs');
const assert = require('assert');
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok  ' + name); };
const load = (f) => JSON.parse(fs.readFileSync(`workflows/${f}.json`, 'utf8'));
const runCode = (wf, nodeName, items) => {
  const n = wf.nodes.find((x) => x.name === nodeName);
  const input = { all: () => items, first: () => items[0] };
  return new Function('$input', n.parameters.jsCode)(input);
};

for (const f of fs.readdirSync('workflows').filter((x) => x.endsWith('.json'))) {
  const wf = load(f.replace('.json', ''));
  t(`${f}: unique node names and valid connections`, () => {
    const names = wf.nodes.map((n) => n.name);
    assert.strictEqual(new Set(names).size, names.length);
    for (const [from, v] of Object.entries(wf.connections)) {
      assert.ok(names.includes(from), `unknown source ${from}`);
      for (const out of v.main) for (const c of out) assert.ok(names.includes(c.node), `unknown target ${c.node}`);
    }
  });
  t(`${f}: has a trigger and no credentials embedded`, () => {
    assert.ok(wf.nodes.some((n) => /trigger|webhook/i.test(n.type)));
    assert.ok(!JSON.stringify(wf).match(/"credentials"/));
  });
}

const lead = load('lead-intake-scoring');
const leads = JSON.parse(fs.readFileSync('samples/leads.json', 'utf8'));
t('lead scoring tiers match expectations', () => {
  const res = runCode(lead, 'Score lead', leads.map((l) => ({ json: { body: l } }))).map((r) => r.json);
  for (const [i, r] of res.entries()) assert.strictEqual(r.tier, leads[i].expected_tier, `${r.name}: got ${r.tier} (${r.score})`);
});
t('lead score is capped at 100 and is deterministic', () => {
  const big = { name: 'x', email: 'a@corp.com', budget_usd: 5000, message: 'whatsapp chatbot '.repeat(10), phone: '1' };
  const a = runCode(lead, 'Score lead', [{ json: big }])[0].json;
  assert.strictEqual(a.score, 100);
  assert.deepStrictEqual(a, runCode(lead, 'Score lead', [{ json: big }])[0].json);
});

const rem = load('appointment-reminders');
t('reminders: only tomorrow, correct language', () => {
  const res = runCode(rem, 'Build reminders', [{ json: { today: '2026-03-10' } }]).map((r) => r.json);
  assert.strictEqual(res.length, 2); // the third sample row is dated 2000-01-01 and must be skipped
  assert.match(res[0].message, /تذكير/);
  assert.match(res[1].message, /Reminder/);
});
t('reminders: honours supplied appointments', () => {
  const res = runCode(rem, 'Build reminders', [{ json: { today: '2026-03-10', appointments: [{ patient: 'P', date: '2026-03-11', time: '10:00', lang: 'en', service: 'x' }] } }]);
  assert.strictEqual(res.length, 1);
});

const dig = load('daily-ad-digest');
t('digest: per-channel KPIs are computed from sums', () => {
  const r = runCode(dig, 'Build digest', [{ json: {} }])[0].json;
  assert.strictEqual(r.channels.meta.spend, 220);
  assert.match(r.digest, /meta: spend 220.00, CPA 20.00, ROAS 2.10/);
});
console.log(`${passed} passed`);
