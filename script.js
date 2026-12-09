/* Lumina Dental — interactions */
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
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  const burger = $("#burger");
  const nav = $("#nav");
  const setMenu = (open) => {
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
  };
  burger.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
  $$("a", nav).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  /* ---------- Active nav link follows the section in view ---------- */
  const links = $$(".nav__link");
  const sections = links
    .map((l) => $(l.getAttribute("href")))
    .filter((s, i, arr) => s && arr.indexOf(s) === i);
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const id = "#" + entry.target.id;
      links.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => spy.observe(s));

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        // Stagger siblings in the same grid
        const siblings = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
        el.style.transitionDelay = `${Math.min(siblings.indexOf(el), 5) * 70}ms`;
        el.classList.add("is-visible");
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------- Count-up stats ---------- */
  const counters = $$("[data-count]");
  const runCounter = (el) => {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    if (reduceMotion) { el.textContent = target.toFixed(decimals); return; }
    const duration = 1400;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals);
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

  /* ---------- Testimonials slider ---------- */
  const track = $("#track");
  const prev = $("#prev");
  const next = $("#next");
  let index = 0;

  const perView = () => (window.innerWidth <= 600 ? 1 : window.innerWidth <= 900 ? 2 : 3);
  const maxIndex = () => Math.max(0, track.children.length - perView());

  const update = () => {
    index = Math.min(index, maxIndex());
    const card = track.children[0];
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.style.transform = `translateX(${-index * (card.offsetWidth + gap)}px)`;
    prev.disabled = index === 0;
    next.disabled = index >= maxIndex();
  };
  prev.addEventListener("click", () => { index = Math.max(0, index - 1); update(); });
  next.addEventListener("click", () => { index = Math.min(maxIndex(), index + 1); update(); });
  window.addEventListener("resize", update);

  // Swipe on touch screens
  let startX = null;
  track.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener("touchend", (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) (dx < 0 ? next : prev).click();
    startX = null;
  });
  update();

  /* ---------- "Book Service" pre-selects the service in the form ---------- */
  const serviceSelect = $("#service");
  $$("[data-service]").forEach((link) => {
    link.addEventListener("click", () => {
      serviceSelect.value = link.dataset.service;
      validate();
    });
  });

  /* ---------- Contact form ---------- */
  const form = $("#contact-form");
  const submit = $("#submit");
  const status = $("#form-status");
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  function validate() {
    const ok = form.name.value.trim().length > 1 && emailOk(form.email.value.trim()) && form.service.value !== "";
    submit.disabled = !ok;
    return ok;
  }
  form.addEventListener("input", validate);
  form.addEventListener("change", validate);

  // Show an error only after the visitor leaves a field
  ["name", "email", "service"].forEach((n) => {
    form[n].addEventListener("blur", () => {
      const v = form[n].value.trim();
      const bad = n === "email" ? v !== "" && !emailOk(v) : false;
      form[n].closest(".field").classList.toggle("has-error", bad);
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate()) return;
    submit.disabled = true;
    submit.textContent = "Sending…";
    // Demo only: no backend. Simulate a successful send.
    setTimeout(() => {
      const first = form.name.value.trim().split(" ")[0];
      form.reset();
      submit.textContent = "Send Message";
      validate();
      status.textContent = `Thank you, ${first}! We'll be in touch shortly.`;
      status.classList.add("is-success");
    }, 900);
  });

  /* ---------- Footer year ---------- */
  $("#year").textContent = new Date().getFullYear();
})();
