// n8n Code node (Run Once for All Items): score inbound leads 0-100 and assign a tier.
const rows = $input.all().map((i) => i.json.body ?? i.json);
const FREE = /@(gmail|yahoo|hotmail|outlook)\./i;
const out = rows.map((lead) => {
  let score = 0;
  const reasons = [];
  const email = String(lead.email || '');
  if (email && !FREE.test(email)) { score += 25; reasons.push('business email'); }
  const budget = Number(lead.budget_usd || 0);
  if (budget >= 1000) { score += 35; reasons.push('budget >= 1000'); }
  else if (budget >= 300) { score += 20; reasons.push('budget >= 300'); }
  if (/whatsapp|chatbot|automation|dashboard|report/i.test(String(lead.message || ''))) { score += 20; reasons.push('relevant service'); }
  if (lead.phone) { score += 10; reasons.push('phone given'); }
  if (String(lead.message || '').length >= 80) { score += 10; reasons.push('detailed message'); }
  score = Math.min(100, score);
  const tier = score >= 70 ? 'hot' : score >= 40 ? 'warm' : 'cold';
  return { json: { name: lead.name || 'unknown', email, score, tier, reasons } };
});
return out;
