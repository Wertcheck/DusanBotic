import { localToUtc, localDateOf, weekdayOf, addDays } from './time.mjs';
const MIN = 60000;
export function treatmentOf(cfg, id) { return cfg.treatments.find((t) => t.id === id && t.enabled !== false); }
/** Ist das Buchungssystem vollständig durch den Inhaber konfiguriert? Sonst werden KEINE Termine angeboten. */
export function configState(cfg) {
  const problems = [];
  if (!cfg.hours || !Object.values(cfg.hours).some((w) => Array.isArray(w) && w.length)) problems.push('Arbeitszeiten fehlen');
  if (!Number.isInteger(cfg.slotStepMinutes) || cfg.slotStepMinutes < 5) problems.push('slotStepMinutes fehlt');
  const ok = cfg.treatments.filter((t) => t.enabled !== false && Number.isInteger(t.durationMin) && t.durationMin >= 5);
  if (!ok.length) problems.push('keine Terminart mit Dauer');
  return { configured: problems.length === 0, problems, bookable: ok.map((t) => t.id) };
}
function overlapCount(db, table, s, e, excludeId) {
  const q = table === 'bookings' ? `SELECT COUNT(*) c FROM bookings WHERE status='booked' AND start_ms < ? AND end_ms > ? AND id != ?` : `SELECT COUNT(*) c FROM blocks WHERE start_ms < ? AND end_ms > ? AND id != ?`;
  return db.prepare(q).get(e, s, excludeId || '').c;
}
/** Belegung eines Zeitraums (inkl. Puffer): Anzahl überlappender Buchungen + Blocks. */
export function isFree(db, cfg, startMs, endMs, excludeId) {
  const cap = cfg.capacity || 1;
  if (overlapCount(db, 'blocks', startMs, endMs, excludeId) > 0) return false; // Pausen/Urlaub gelten für die gesamte Praxis
  return overlapCount(db, 'bookings', startMs, endMs, excludeId) < cap;
}
export function endWithBuffer(t, startMs) { return startMs + (t.durationMin + (t.bufferMin || 0)) * MIN; }
export function slotsFor(db, cfg, treatmentId, fromDate, toDate, nowMs, excludeId) {
  const st = configState(cfg); const t = treatmentOf(cfg, treatmentId);
  if (!st.configured || !t || !st.bookable.includes(t.id)) return [];
  const tz = cfg.timezone, out = [];
  const earliest = nowMs + (cfg.minLeadHours || 0) * 3600000;
  const latest = nowMs + (cfg.maxDaysAhead || 28) * 86400000;
  for (let d = fromDate; d <= toDate; d = addDays(d, 1)) {
    for (const [a, b] of (cfg.hours[weekdayOf(d)] || [])) {
      const winStart = localToUtc(d, a, tz), winEnd = localToUtc(d, b, tz);
      for (let s = winStart; s + t.durationMin * MIN <= winEnd; s += cfg.slotStepMinutes * MIN) {
        if (s < earliest || s > latest) continue;
        if (localDateOf(s, tz) !== d) continue;
        if ((cfg.breaks || {})[weekdayOf(d)]?.some(([ba, bb]) => s < localToUtc(d, bb, tz) && s + t.durationMin * MIN > localToUtc(d, ba, tz))) continue;
        if (!isFree(db, cfg, s, endWithBuffer(t, s), excludeId)) continue;
        out.push(new Date(s).toISOString());
      }
    }
  }
  return out;
}
