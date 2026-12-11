/* Lumina Dental — interactions (shared by every page; each part runs only if its section exists) */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Missing photos: show a soft placeholder instead of a broken icon ---------- */
  const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  const markMissing = (img) => {
    if (img.src === BLANK) return;
    img.classList.add("is-missing");
    img.src = BLANK;
  };
  $$("img").forEach((img) => {
    if (img.complete && img.naturalWidth === 0) markMissing(img);
    img.addEventListener("error", () => markMissing(img));
  });

  /* ---------- Header: shadow on scroll ---------- */
  const header = $("#header");
  if (header) {
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Mobile menu ---------- */
  const burger = $("#burger");
  const nav = $("#nav");
  if (burger && nav) {
    const setMenu = (open) => {
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("is-open", open);
    };
    burger.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
    $$("a", nav).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revealIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const siblings = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
        el.style.transitionDelay = `${Math.min(siblings.indexOf(el), 5) * 70}ms`;
        el.classList.add("is-visible");
        revealIO.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach((el) => revealIO.observe(el));
  }

  /* ---------- Count-up stats ---------- */
  const counters = $$("[data-count]");
  if (counters.length) {
    const runCounter = (el) => {
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimals || "0", 10);
      if (reduceMotion) { el.textContent = target.toFixed(decimals); return; }
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / 1400, 1);
        el.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(decimals);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const countIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        runCounter(entry.target);
        countIO.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => countIO.observe(c));
  }

  /* ---------- Testimonials slider ---------- */
  const track = $("#track");
  if (track) {
    const prev = $("#prev");
    const next = $("#next");
    let index = 0;
    const perView = () => (window.innerWidth <= 600 ? 1 : window.innerWidth <= 900 ? 2 : 3);
    const maxIndex = () => Math.max(0, track.children.length - perView());
    const update = () => {
      index = Math.min(index, maxIndex());
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      track.style.transform = `translateX(${-index * (track.children[0].offsetWidth + gap)}px)`;
      prev.disabled = index === 0;
      next.disabled = index >= maxIndex();
    };
    prev.addEventListener("click", () => { index = Math.max(0, index - 1); update(); });
    next.addEventListener("click", () => { index = Math.min(maxIndex(), index + 1); update(); });
    window.addEventListener("resize", update);
    let startX = null;
    track.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
    track.addEventListener("touchend", (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) (dx < 0 ? next : prev).click();
      startX = null;
    });
    update();
  }

  /* ---------- Contact form ---------- */
  const form = $("#contact-form");
  if (form) {
    const submit = $("#submit");
    const status = $("#form-status");
    const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    const validate = () => {
      const ok = form.name.value.trim().length > 1 && emailOk(form.email.value.trim()) && form.service.value !== "";
      submit.disabled = !ok;
      return ok;
    };
    form.addEventListener("input", validate);
    form.addEventListener("change", validate);
    form.email.addEventListener("blur", () => {
      const v = form.email.value.trim();
      form.email.closest(".field").classList.toggle("has-error", v !== "" && !emailOk(v));
    });

    // "Book Service" links pre-select the service
    $$("[data-service]").forEach((link) => {
      link.addEventListener("click", () => { form.service.value = link.dataset.service; validate(); });
    });
    // ?service=… in the URL also pre-selects it (used when booking from another page)
    const wanted = new URLSearchParams(location.search).get("service");
    if (wanted && [...form.service.options].some((o) => o.value === wanted)) form.service.value = wanted;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validate()) return;
      submit.disabled = true;
      submit.textContent = "Sending…";
      // Demo only: there is no backend, so a successful send is simulated.
      setTimeout(() => {
        const first = form.name.value.trim().split(" ")[0];
        form.reset();
        submit.textContent = "Send Message";
        validate();
        status.textContent = `Thank you, ${first}! We'll be in touch shortly.`;
        status.classList.add("is-success");
      }, 900);
    });
    validate();
  }

  /* ---------- Blog filters + search ---------- */
  const postGrid = $("#post-grid");
  if (postGrid) {
    const posts = $$(".post", postGrid);
    const chips = $$(".filter");
    const search = $("#blog-search");
    const empty = $("#no-posts");
    let category = "all";
    const apply = () => {
      const q = search.value.trim().toLowerCase();
      let shown = 0;
      posts.forEach((p) => {
        const okCat = category === "all" || p.dataset.category === category;
        const okText = !q || p.textContent.toLowerCase().includes(q);
        p.hidden = !(okCat && okText);
        if (!p.hidden) shown++;
      });
      empty.hidden = shown > 0;
    };
    chips.forEach((chip) => chip.addEventListener("click", () => {
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      category = chip.dataset.filter;
      apply();
    }));
    search.addEventListener("input", apply);
    $("#search-form").addEventListener("submit", (e) => { e.preventDefault(); apply(); });
  }

  /* ---------- Newsletter ---------- */
  const news = $("#newsletter");
  if (news) {
    news.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = news.querySelector("input");
      const msg = $("#newsletter-status");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) {
        msg.textContent = "Please enter a valid email address.";
        msg.className = "newsletter__status is-error";
        input.focus();
        return;
      }
      input.value = "";
      msg.textContent = "You're subscribed! Look out for our next issue.";
      msg.className = "newsletter__status is-success";
    });
  }

  /* ---------- Practice video ---------- */
  const videoBox = $("#practice-video");
  if (videoBox) {
    videoBox.querySelector(".play").addEventListener("click", () => {
      const video = document.createElement("video");
      video.src = videoBox.dataset.src;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      video.addEventListener("error", () => {
        video.remove();
        videoBox.classList.remove("is-playing");
        videoBox.querySelector(".video__note").hidden = false;
      });
      videoBox.classList.add("is-playing");
      videoBox.appendChild(video);
    });
  }

  /* ---------- Simple category filters (Services) ---------- */
  $$("[data-filter-for]").forEach((group) => {
    const grid = document.getElementById(group.dataset.filterFor);
    const chips = $$(".filter", group);
    chips.forEach((chip) => chip.addEventListener("click", () => {
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      const cat = chip.dataset.filter;
      [...grid.children].forEach((item) => {
        item.hidden = !(cat === "all" || item.dataset.category.split(" ").includes(cat));
      });
    }));
  });

  /* ---------- Booking (4 steps) ---------- */
  const booking = $("#booking");
  if (booking) {
    const state = { service: "", day: null, time: "" };
    const steps = $$(".stepper__step", booking);
    const panels = $$(".bstep", booking);
    const go = (n) => {
      panels.forEach((p) => { p.hidden = p.dataset.panel !== String(n); });
      const subs = [
        state.service,
        state.day && state.time ? `${WD[state.day.date.getDay()].slice(0, 3)} ${state.day.date.getDate()} ${MO[state.day.date.getMonth()].slice(0, 3)} · ${state.time}` : "",
        $("#details").name.value.trim(),
        "Booked",
      ];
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
      $$(".stepper__line", booking).forEach((l) => l.classList.toggle("is-done", Number(l.dataset.line) < n));
      window.scrollTo({ top: 0, behavior: "smooth" });
      const h = $(`[data-panel="${n}"] .bstep__title`, booking);
      if (h) h.focus({ preventScroll: true });
    };
    $$(".stepper__btn", booking).forEach((b) => b.addEventListener("click", () => go(Number(b.closest(".stepper__step").dataset.step))));
    $$("[data-next]", booking).forEach((b) => b.addEventListener("click", () => go(Number(b.dataset.next))));
    $$("[data-back]", booking).forEach((b) => b.addEventListener("click", () => go(Number(b.dataset.back))));

    // Step 1: treatment
    const picks = $$(".pick", booking);
    const next1 = $('[data-panel="1"] [data-next]', booking);
    const choose = (card) => {
      picks.forEach((c) => c.setAttribute("aria-pressed", String(c === card)));
      state.service = card ? card.dataset.name.replace("&amp;", "&") : "";
      next1.disabled = !card;
    };
    picks.forEach((c) => c.addEventListener("click", () => choose(c)));
    $("#pick-consult").addEventListener("click", () => { choose(null); state.service = "Free Consultation"; go(2); });
    const wanted = (new URLSearchParams(location.search).get("service") || "").toLowerCase();
    if (wanted === "consultation") { state.service = "Free Consultation"; }
    else if (wanted) {
      const hit = picks.find((c) => [c.dataset.name, c.dataset.alias].some((n) => n.replace("&amp;", "&").toLowerCase() === wanted));
      if (hit) choose(hit);
    }

    // Step 2: day and time (demo availability, generated for the next two weeks)
    const daysEl = $("#days"), slotsEl = $("#slots"), hint = $("#time-hint");
    const next2 = $('[data-panel="2"] [data-next]', booking);
    const hash = (str) => { let h = 7; for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
    const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const days = [];
    for (let d = new Date(), i = 0; days.length < 12 && i < 30; i++) {
      d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
      if (d.getDay() === 0) continue; // closed on Sundays
      const key = d.toISOString().slice(0, 10) + d.getDate();
      const r = hash(key) % 10;
      const status = r === 0 ? "full" : r < 4 ? "few" : "ok";
      const close = d.getDay() >= 5 ? 16 : 18; // Fri–Sat until 4 PM, Mon–Thu until 6 PM
      const slots = [];
      for (let hr = 8; hr < close; hr++) {
        for (const m of ["00", "30"]) {
          const t = `${String(hr).padStart(2, "0")}:${m}`;
          const roll = hash(key + t) % 10;
          slots.push({ t, free: status === "full" ? false : status === "few" ? roll < 2 : roll < 7 });
        }
      }
      if (status === "few" && !slots.some((s) => s.free)) slots[3].free = true;
      days.push({ date: d, status, slots });
    }
    const LABEL = { ok: "Available", few: "Few left", full: "Fully Booked" };
    daysEl.innerHTML = days.map((d, i) => `
      <button type="button" class="day" data-i="${i}" aria-pressed="false" ${d.status === "full" ? "disabled" : ""}>
        <span class="day__wd">${WD[d.date.getDay()]}</span>
        <span class="day__date">${d.date.getDate()} ${MO[d.date.getMonth()]}</span>
        <span class="badge badge--${d.status}">${LABEL[d.status]}</span>
      </button>`).join("");
    const dayBtns = $$(".day", daysEl);
    dayBtns.forEach((b) => b.addEventListener("click", () => {
      dayBtns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      state.day = days[Number(b.dataset.i)];
      state.time = "";
      next2.disabled = true;
      hint.textContent = "Choose a time that suits you.";
      slotsEl.innerHTML = state.day.slots.map((s) =>
        `<button type="button" class="slot" aria-pressed="false" ${s.free ? "" : "disabled"} aria-label="${s.t}${s.free ? "" : ", booked"}">${s.t}</button>`).join("");
      $$(".slot", slotsEl).forEach((sb, _, all) => sb.addEventListener("click", () => {
        all.forEach((x) => x.setAttribute("aria-pressed", String(x === sb)));
        state.time = sb.textContent;
        next2.disabled = false;
      }));
    }));

    // Step 3: details
    const form = $("#details");
    const check = (input, ok) => { input.closest(".field").classList.toggle("has-error", !ok); return ok; };
    const valid = () => {
      const a = check(form.name, form.name.value.trim().length > 1);
      const e = form.email.value.trim();
      const b = check(form.email, e === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
      const c = check(form.phone, form.phone.value.replace(/\D/g, "").length >= 7);
      return a && b && c;
    };
    form.addEventListener("input", (ev) => { if (ev.target.closest(".field.has-error")) valid(); });
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (!valid()) { const bad = $(".has-error input", form); if (bad) bad.focus(); return; }
      // Demo only: there is no backend, so the booking is confirmed in the browser.
      const name = form.name.value.trim(), phone = form.phone.value.trim();
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ";
      const ref = "LD-" + Array.from({ length: 3 }, () => chars[Math.floor(Math.random() * chars.length)]).join("") + String(Math.floor(100 + Math.random() * 900));
      const d = state.day.date;
      $("#c-first").textContent = name.split(/\s+/)[0];
      $("#c-phone-text").textContent = phone.startsWith("+") ? phone : "+" + phone.replace(/\s/g, "");
      $("#c-service").textContent = state.service;
      $("#c-when").textContent = `${WD[d.getDay()]}, ${d.getDate()} ${MO[d.getMonth()]} · ${state.time}`;
      $("#c-name").textContent = name;
      $("#c-phone").textContent = phone;
      $("#c-ref").textContent = ref;
      state.ref = ref;
      go(4);
    });

    // Step 4: add to calendar (.ics download)
    $("#add-cal").addEventListener("click", () => {
      const d = state.day.date, [hh, mm] = state.time.split(":").map(Number);
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm);
      const end = new Date(start.getTime() + 60 * 60 * 1000);
      const f = (x) => x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
      const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lumina Dental//Booking//EN", "BEGIN:VEVENT",
        `UID:${state.ref}@luminadental.com`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(start)}`, `DTEND:${f(end)}`,
        `SUMMARY:${state.service} – Lumina Dental`, "LOCATION:32 Feuridi street\\, Hungary\\, 4276",
        `DESCRIPTION:Reference ${state.ref}. Please arrive 10 minutes early.`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
      a.download = "lumina-dental-appointment.ics";
      document.body.appendChild(a); a.click(); a.remove();
    });
  }

  /* ---------- Specialist cards: next free day (demo availability) ---------- */
  if (window.LuminaAvail) {
    const WD3 = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const MO3 = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    $$("[data-next-free]").forEach((el) => {
      const d = window.LuminaAvail.nextFree(Number(el.dataset.nextFree));
      el.textContent = !d ? "Call us" : d.date.toDateString() === tomorrow.toDateString() ? "Tomorrow" : `${WD3[d.date.getDay()]} ${d.date.getDate()} ${MO3[d.date.getMonth()]}`;
    });
  }

  /* ---------- Footer year ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
})();

/* team v3 */
document.querySelectorAll('.tm-card').forEach(c=>c.addEventListener('click',e=>{if(e.target.closest('a'))return;const o=c.classList.contains('is-open');document.querySelectorAll('.tm-card.is-open').forEach(x=>x.classList.remove('is-open'));if(!o)c.classList.add('is-open');}));

/* service fill */
(() => {
  // The whole service card opens booking; on touch screens the navy fill shows first.
  const touch = window.matchMedia("(hover: none)").matches;
  document.querySelectorAll(".service:not(.pick)").forEach((card) => {
    const link = card.querySelector(".link-arrow");
    if (!link) return;
    card.addEventListener("click", (e) => {
      if (e.target.closest("a")) {
        if (!touch) return;
        e.preventDefault();
      }
      card.classList.add("is-pressed");
      setTimeout(() => { window.location.href = link.href; }, touch ? 280 : 0);
    });
    card.addEventListener("touchstart", () => {}, { passive: true });
  });
  window.addEventListener("pageshow", () => document.querySelectorAll(".service.is-pressed").forEach((c) => c.classList.remove("is-pressed")));
  // Career job cards are links: on touch screens show the navy fill, then open the job.
  document.querySelectorAll("a.job").forEach((card) => {
    card.addEventListener("touchstart", () => {}, { passive: true });
    card.addEventListener("click", (e) => {
      if (!touch) return;
      e.preventDefault();
      card.classList.add("is-pressed");
      setTimeout(() => { window.location.href = card.href; }, 280);
    });
  });
  window.addEventListener("pageshow", () => document.querySelectorAll(".job.is-pressed").forEach((c) => c.classList.remove("is-pressed")));
})();
/* service fill end */
