/* Lumina Dental: demo availability shared by the booking page and the specialist cards.
   There is no backend, so free times are generated from the date (the same on every page). */
window.LuminaAvail = (() => {
  const hash = (str) => { let h = 7; for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  // Next 12 opening days (closed on Sundays).
  const days = [];
  for (let i = 1; days.length < 12 && i < 30; i++) {
    const n = new Date(), d = new Date(n.getFullYear(), n.getMonth(), n.getDate() + i);
    if (d.getDay() !== 0) days.push({ date: d, key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` });
  }
  // dentist: 0 = any dentist, 1… = a dentist's position in the booking page's dentist list
  const slots = (day, dentist) => {
    if (hash(day.key + "full") % 5 === 0) return [];
    const close = day.date.getDay() >= 5 ? 16 : 18, out = []; // Fri–Sat until 4 PM, Mon–Thu until 6 PM
    for (let h = 8; h < close; h++) for (const m of ["00", "30"]) {
      const t = `${String(h).padStart(2, "0")}:${m}`;
      if (hash(day.key + t + dentist) % 10 < (dentist === 0 ? 6 : 3)) out.push(t);
    }
    return out;
  };
  const nextFree = (dentist) => days.find((d) => slots(d, dentist).length) || null;
  return { hash, days, slots, nextFree };
})();
