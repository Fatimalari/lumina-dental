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

  /* ---------- Footer year ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
})();
