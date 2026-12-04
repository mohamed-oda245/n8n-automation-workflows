// n8n Code node: daily ad digest from rows. SAMPLE rows are synthetic; swap in an Ads/Sheets node.
const rows = $input.first()?.json?.rows || [
  { channel: 'meta', spend: 120.5, clicks: 210, conversions: 6, revenue: 252 },
  { channel: 'google', spend: 80, clicks: 75, conversions: 4, revenue: 220 },
  { channel: 'meta', spend: 99.5, clicks: 190, conversions: 5, revenue: 210 },
];
const by = {};
for (const r of rows) {
  const c = (by[r.channel] ||= { spend: 0, clicks: 0, conversions: 0, revenue: 0 });
  c.spend += r.spend; c.clicks += r.clicks; c.conversions += r.conversions; c.revenue += r.revenue;
}
const lines = Object.entries(by).map(([ch, c]) =>
  `${ch}: spend ${c.spend.toFixed(2)}, CPA ${c.conversions ? (c.spend / c.conversions).toFixed(2) : 'n/a'}, ROAS ${c.spend ? (c.revenue / c.spend).toFixed(2) : 'n/a'}`);
return [{ json: { digest: lines.join('\n'), channels: by } }];
