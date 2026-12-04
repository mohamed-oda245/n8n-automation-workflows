// n8n Code node: build bilingual reminder texts for appointments happening tomorrow.
// SAMPLE rows are synthetic. In real use, replace this node's input with a Google Sheets / DB node.
const today = $input.first()?.json?.today || new Date().toISOString().slice(0, 10);
const tomorrow = new Date(Date.parse(today + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
const sample = [
  { patient: 'Sample Patient A', date: tomorrow, time: '17:00', lang: 'ar', service: 'تنظيف' },
  { patient: 'Sample Patient B', date: tomorrow, time: '19:30', lang: 'en', service: 'consultation' },
  { patient: 'Sample Patient C', date: '2000-01-01', time: '10:00', lang: 'en', service: 'whitening' },
];
const rows = $input.first()?.json?.appointments || sample;
return rows
  .filter((r) => r.date === tomorrow)
  .map((r) => ({
    json: {
      patient: r.patient,
      message: r.lang === 'ar'
        ? `تذكير: ميعادك بكرة الساعة ${r.time} (${r.service}). لو محتاج تغيّر الميعاد ابعتلنا.`
        : `Reminder: your appointment (${r.service}) is tomorrow at ${r.time}. Reply here if you need to reschedule.`,
    },
  }));
