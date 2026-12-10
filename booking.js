/* Lumina Dental: booking flow (version 2).
   Demo only: there is no backend, so availability is generated and the booking is confirmed in the browser. */
(() => {
  const root = document.getElementById("book");
  if (!root) return;
  const $ = (s, c = root) => c.querySelector(s);
  const $$ = (s, c = root) => [...c.querySelectorAll(s)];

  const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DENTISTS = $$(".bk-opt--dentist").map((b) => b.querySelector("span").textContent);
  const ANSWERS = [ // answer -> suggested treatment and why
    ["Emergency Dental Care", "It gets you a same-day visit."],
    ["Dental Checkup", "Most people need one every 6 months."],
    ["Teeth Whitening", "One in-clinic session."],
    ["Free Consultation", "It's free and you'll leave with a plan."],
  ];
  const hash = (str) => { let h = 7; for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const ft = (n) => n.toLocaleString("de-DE") + " Ft";
  const short = (d) => `${WD[d.getDay()].slice(0, 3)} ${d.getDate()} ${MO[d.getMonth()].slice(0, 3)}`;
  const isTomorrow = (d) => { const t = new Date(); t.setDate(t.getDate() + 1); return d.toDateString() === t.toDateString(); };
  const dayLabel = (d) => (isTomorrow(d) ? "Tomorrow, " : "") + short(d);
  const longDate = (d) => `${WD[d.getDay()]}, ${d.getDate()} ${MO[d.getMonth()]}`;

  // Next 12 opening days (closed on Sundays).
  const days = [];
  for (let i = 1; days.length < 12 && i < 30; i++) {
    const n = new Date(), d = new Date(n.getFullYear(), n.getMonth(), n.getDate() + i);
    if (d.getDay() !== 0) days.push({ date: d, key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` });
  }
  const slots = (day, dentist) => {
    if (hash(day.key + "full") % 5 === 0) return [];
    const close = day.date.getDay() >= 5 ? 16 : 18, out = []; // Fri–Sat until 4 PM, Mon–Thu until 6 PM
    for (let h = 8; h < close; h++) for (const m of ["00", "30"]) {
      const t = `${String(h).padStart(2, "0")}:${m}`;
      if (hash(day.key + t + dentist) % 10 < (dentist === 0 ? 6 : 3)) out.push(t);
    }
    return out;
  };

  const state = { step: 1, svc: null, dentist: 0, day: null, time: "", first: true, ref: "", rescheduling: false };
  const cards = $$(".bk-pick");
  const svcOf = (card) => card && {
    name: card.dataset.name.replace("&amp;", "&"), price: Number(card.dataset.price), time: card.dataset.time,
  };
  const form = $("#details"), nameIn = $("#b-name"), phoneIn = $("#b-phone"), msgIn = $("#b-message"), smsIn = $("#b-sms");
  const digits = () => phoneIn.value.replace(/\D/g, "");
  const phoneOk = () => digits().length >= 8 && digits().length <= 9;
  const nameOk = () => nameIn.value.trim().length > 1;
  const fullPhone = () => "+36 " + phoneIn.value.trim();
  const when = () => (state.day != null && state.time ? `${dayLabel(days[state.day].date)} · ${state.time}` : "");
  const priceText = () => (!state.svc ? "—" : state.svc.price ? "from " + ft(state.svc.price) : "Free");

  /* ---------- Progress bar ---------- */
  const steps = $$(".stepper__step");
  const drawStepper = () => {
    const n = state.step;
    const subs = [state.svc ? state.svc.name : "", state.day != null && state.time ? `${short(days[state.day].date)} · ${state.time}` : "", nameIn.value.trim(), "Booked"];
    steps.forEach((s) => {
      const k = Number(s.dataset.step), done = k < n || n === 4, cur = k === n && !done;
      const btn = $(".stepper__btn", s), label = $(".stepper__label", s).textContent;
      s.classList.toggle("is-done", done);
      s.classList.toggle("is-current", cur);
      $(".stepper__sub", s).textContent = done ? subs[k - 1] : cur ? "In progress" : "";
      btn.disabled = !(done && n < 4);
      btn.setAttribute("aria-label", label + (done ? ", done" : cur ? ", current step" : "") + (done && n < 4 ? ". Change" : ""));
      if (cur) s.setAttribute("aria-current", "step"); else s.removeAttribute("aria-current");
    });
    $$(".stepper__line").forEach((l) => l.classList.toggle("is-done", Number(l.dataset.line) < n));
  };
  $$(".stepper__btn").forEach((b) => b.addEventListener("click", () => go(Number(b.closest(".stepper__step").dataset.step))));

  /* ---------- Summary and main button ---------- */
  const next = $("#bk-next"), back = $("#bk-back");
  const blocked = () => (state.step === 1 ? !state.svc : state.step === 2 ? !state.time : !(nameOk() && phoneOk()));
  const drawSummary = () => {
    const set = (id, v, empty) => { const el = $(id); el.textContent = v; el.classList.toggle("is-empty", !!empty); };
    set("#s-treat", state.svc ? state.svc.name : "Not chosen yet", !state.svc);
    set("#s-length", state.svc ? state.svc.time : "—", !state.svc);
    set("#s-dentist", DENTISTS[state.dentist]);
    set("#s-when", when() || "Not chosen yet", !when());
    $("#s-price").textContent = priceText();
    next.hidden = state.step === 4;
    next.textContent = state.step === 3 ? "Confirm booking" : "Continue";
    next.disabled = blocked();
    back.hidden = !(state.step === 2 || state.step === 3);
    $("#bk-sum").classList.toggle("is-final", state.step === 4);
    $("#bk-flow").classList.toggle("is-final", state.step === 4);
    drawStepper();
  };

  const go = (n) => {
    state.step = n;
    $$(".bstep").forEach((p) => { p.hidden = p.dataset.panel !== String(n); });
    if (n === 2) drawDays();
    if (n === 3) drawReview();
    drawSummary();
    window.scrollTo({ top: 0, behavior: "smooth" });
    const h = $(`[data-panel="${n}"] .bstep__title`);
    if (h) h.focus({ preventScroll: true });
  };
  next.addEventListener("click", () => {
    if (blocked()) return;
    if (state.step === 3) confirm(); else go(state.step + 1);
  });
  back.addEventListener("click", () => go(state.step - 1));

  /* ---------- Step 1: treatment ---------- */
  const choose = (card) => {
    cards.forEach((c) => c.setAttribute("aria-pressed", String(c === card)));
    state.svc = svcOf(card);
    drawSummary();
  };
  cards.forEach((c) => c.addEventListener("click", () => choose(c)));
  const findCard = (name) => cards.find((c) => [c.dataset.name, c.dataset.alias].some((n) => n.replace("&amp;", "&").toLowerCase() === name.toLowerCase()));

  const quizToggle = $("#bk-quiz-toggle"), quiz = $("#bk-quiz");
  quizToggle.addEventListener("click", () => {
    quiz.hidden = !quiz.hidden;
    quizToggle.setAttribute("aria-expanded", String(!quiz.hidden));
    quizToggle.textContent = quiz.hidden ? "Help me choose" : "Close";
  });
  let suggested = null;
  $$("[data-answer]").forEach((b, _, all) => b.addEventListener("click", () => {
    all.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const [name, why] = ANSWERS[Number(b.dataset.answer)];
    suggested = findCard(name);
    $("#bk-suggest-name").textContent = name;
    $("#bk-suggest-why").textContent = why;
    $("#bk-suggest").hidden = false;
  }));
  $("#bk-suggest-take").addEventListener("click", () => { if (suggested) { choose(suggested); go(2); } });

  const wanted = (new URLSearchParams(location.search).get("service") || "").toLowerCase();
  if (wanted) { const hit = findCard(wanted === "consultation" ? "Free Consultation" : wanted); if (hit) choose(hit); }

  /* ---------- Step 2: dentist, day, time ---------- */
  const daysEl = $("#days"), groupsEl = $("#bk-groups");
  $$("[data-dentist]").forEach((b, _, all) => b.addEventListener("click", () => {
    all.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    state.dentist = Number(b.dataset.dentist);
    state.time = "";
    drawDays();
    drawSummary();
  }));
  const drawSoonest = () => {
    let s = null;
    for (let i = 0; i < days.length && !s; i++) { const t = slots(days[i], state.dentist); if (t.length) s = { i, t: t[0] }; }
    $("#bk-soonest-who").textContent = "Soonest available with " + (state.dentist ? DENTISTS[state.dentist] : "any dentist");
    $("#bk-soonest-when").textContent = s ? `${dayLabel(days[s.i].date)} · ${s.t}` : "No free times in the next two weeks";
    const take = $("#bk-soonest-take");
    take.disabled = !s;
    take.onclick = () => { if (!s) return; state.day = s.i; state.time = s.t; drawDays(); drawSummary(); };
  };
  const drawDays = () => {
    drawSoonest();
    daysEl.innerHTML = days.map((d, i) => {
      const n = slots(d, state.dentist).length, full = n === 0;
      const label = `${WD[d.date.getDay()]} ${d.date.getDate()} ${MO[d.date.getMonth()]}${full ? ", fully booked" : ""}`;
      return `<button type="button" class="day${full ? " day--full" : ""}" data-i="${i}" aria-pressed="${state.day === i}" aria-label="${label}" ${full ? "disabled" : ""}>
        <span class="day__wd">${isTomorrow(d.date) ? "Tomorrow" : WD[d.date.getDay()].slice(0, 3)}</span>
        <span class="day__date">${d.date.getDate()} ${MO[d.date.getMonth()].slice(0, 3)}</span>
        ${full ? '<span class="day__full">Fully booked</span>' : ""}</button>`;
    }).join("");
    $$(".day", daysEl).forEach((b) => b.addEventListener("click", () => { state.day = Number(b.dataset.i); state.time = ""; drawDays(); drawSummary(); }));
    drawTimes();
  };
  const drawTimes = () => {
    const day = state.day == null ? null : days[state.day];
    const times = day ? slots(day, state.dentist) : [];
    if (day && !times.length) state.day = null;
    $("#bk-time-title").textContent = day ? `Times on ${longDate(day.date)}` : "Time";
    $("#time-hint").textContent = !day ? "Pick a day to see its times." : state.time ? "" : "Choose a time that suits you.";
    groupsEl.innerHTML = !day ? "" : [["Morning", (t) => t < "12"], ["Afternoon", (t) => t >= "12" && t < "16"], ["Evening", (t) => t >= "16"]]
      .map(([g, f]) => [g, times.filter(f)]).filter(([, ts]) => ts.length)
      .map(([g, ts]) => `<div class="bk-group"><span class="bk-group__name">${g}</span><div class="slots">${
        ts.map((t) => `<button type="button" class="slot" aria-pressed="${state.time === t}">${t}</button>`).join("")}</div></div>`).join("");
    $$(".slot", groupsEl).forEach((b) => b.addEventListener("click", () => { state.time = b.textContent; drawTimes(); drawSummary(); }));
  };

  /* ---------- Step 3: details and review ---------- */
  const hint = $("#b-phone-hint");
  const drawPhone = () => {
    const empty = phoneIn.value.trim() === "";
    hint.textContent = empty ? "Mobile number without the leading 06, e.g. 30 123 4567."
      : phoneOk() ? "Looks good. We'll text your confirmation here." : "That doesn't look complete yet.";
    hint.className = "bk-hint" + (empty ? "" : phoneOk() ? " bk-hint--ok" : " bk-hint--warn");
  };
  phoneIn.addEventListener("input", () => {
    const clean = phoneIn.value.replace(/[^\d ]/g, "").slice(0, 12);
    if (clean !== phoneIn.value) phoneIn.value = clean;
    drawPhone(); drawReview(); drawSummary();
  });
  nameIn.addEventListener("input", () => { nameIn.closest(".field").classList.remove("has-error"); drawReview(); drawSummary(); });
  msgIn.addEventListener("input", () => drawReview());
  $$("[data-first]").forEach((b, _, all) => b.addEventListener("click", () => {
    all.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    state.first = b.dataset.first === "1";
  }));
  form.addEventListener("submit", (e) => { e.preventDefault(); next.click(); });

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const drawReview = () => {
    const rows = [
      ["Treatment", state.svc ? `${state.svc.name} · ${priceText()}` : "", "1"],
      ["When", `${when()} · ${DENTISTS[state.dentist]}`, "2"],
      ["Contact", `${nameIn.value.trim() || "Your name"} · ${fullPhone()}`, "phone"],
    ];
    const m = msgIn.value.trim();
    if (m) rows.push(["Message", m.length > 60 ? m.slice(0, 60) + "…" : m, "message"]);
    $("#bk-review").innerHTML = rows.map(([k, v, t]) =>
      `<div><dt>${k}</dt><dd>${esc(v)}</dd><button type="button" class="text-link" data-edit="${t}" aria-label="Edit ${k.toLowerCase()}">Edit</button></div>`).join("");
    $$("[data-edit]").forEach((b) => b.addEventListener("click", () => {
      const t = b.dataset.edit;
      if (t === "phone") phoneIn.focus(); else if (t === "message") msgIn.focus(); else go(Number(t));
    }));
  };

  /* ---------- Step 4: confirmation ---------- */
  const confirm = () => {
    if (!nameOk()) { nameIn.closest(".field").classList.add("has-error"); nameIn.focus(); return; }
    const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    state.ref = "LD-" + Array.from({ length: 3 }, () => L[Math.floor(Math.random() * L.length)]).join("") + String(100 + Math.floor(Math.random() * 900));
    const d = days[state.day].date, name = nameIn.value.trim();
    $("#c-first").textContent = name.split(/\s+/)[0];
    $("#c-line").textContent = `We've sent a confirmation to ${fullPhone()}.` + (smsIn.checked ? " We'll text you a reminder the day before." : "");
    $("#c-service").textContent = state.svc.name;
    $("#c-when").textContent = `${longDate(d)} · ${state.time}`;
    $("#c-dentist").textContent = DENTISTS[state.dentist];
    $("#c-length").textContent = state.svc.time;
    $("#c-name").textContent = name;
    $("#c-phone").textContent = fullPhone();
    $("#c-ref").textContent = state.ref;
    $("#cal-msg").textContent = "";
    $("#cal-google").href = googleLink();
    state.rescheduling = false;
    $("#bk-step2-title").textContent = "Choose A Date & Time";
    go(4);
  };
  const times = () => {
    const d = days[state.day].date, [hh, mm] = state.time.split(":").map(Number);
    const mins = parseInt(state.svc.time, 10) || 60;
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm);
    return [start, new Date(start.getTime() + mins * 60000)];
  };
  const utc = (x) => x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const ADDRESS = "32 Feuridi street, Hungary, 4276";
  const googleLink = () => {
    const [s, e] = times();
    const p = new URLSearchParams({ action: "TEMPLATE", text: `${state.svc.name} – Lumina Dental`, dates: `${utc(s)}/${utc(e)}`,
      details: `Reference ${state.ref}. Please arrive 10 minutes early.`, location: ADDRESS });
    return "https://calendar.google.com/calendar/render?" + p.toString();
  };
  $("#cal-google").addEventListener("click", () => { $("#cal-msg").textContent = "Opening Google Calendar in a new tab."; });
  $$("[data-ics]").forEach((b) => b.addEventListener("click", () => {
    const [s, e] = times();
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lumina Dental//Booking//EN", "BEGIN:VEVENT",
      `UID:${state.ref}@luminadental.com`, `DTSTAMP:${utc(new Date())}`, `DTSTART:${utc(s)}`, `DTEND:${utc(e)}`,
      `SUMMARY:${state.svc.name} – Lumina Dental`, "LOCATION:32 Feuridi street\\, Hungary\\, 4276",
      `DESCRIPTION:Reference ${state.ref}. Please arrive 10 minutes early.`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "lumina-dental-appointment.ics";
    document.body.appendChild(a); a.click(); a.remove();
    $("#cal-msg").textContent = `Downloaded. Open the file to add it to ${b.dataset.ics} Calendar.`;
  }));

  $("#bk-reschedule").addEventListener("click", () => {
    state.rescheduling = true; state.time = "";
    $("#bk-step2-title").textContent = "Pick A New Date & Time";
    go(2);
  });
  const flow = $("#bk-flow"), cancelled = $("#bk-cancelled"), stepper = $(".stepper");
  $("#bk-cancel").addEventListener("click", () => {
    flow.hidden = true; stepper.hidden = true; cancelled.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
    $(".bstep__title", cancelled).focus({ preventScroll: true });
  });
  $("#bk-restart").addEventListener("click", () => {
    Object.assign(state, { svc: null, day: null, time: "", ref: "" });
    choose(null);
    form.reset(); drawPhone();
    flow.hidden = false; stepper.hidden = false; cancelled.hidden = true;
    go(1);
  });

  drawSummary();
})();
