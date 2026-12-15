(() => {
  "use strict";

  const REDUCED_MOTION = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const FINE_POINTER = window.matchMedia(
    "(hover: hover) and (pointer: fine)",
  ).matches;

  const hasGSAP = typeof window.gsap !== "undefined";
  const hasST = typeof window.ScrollTrigger !== "undefined";
  const hasCustomEase = typeof window.CustomEase !== "undefined";
  const hasSplitText = typeof window.SplitText !== "undefined";
  const hasScramble = typeof window.ScrambleTextPlugin !== "undefined";

  if (hasGSAP) {
    const plugins = [];
    if (hasST) plugins.push(window.ScrollTrigger);
    if (hasCustomEase) plugins.push(window.CustomEase);
    if (hasSplitText) plugins.push(window.SplitText);
    if (hasScramble) plugins.push(window.ScrambleTextPlugin);
    if (plugins.length) window.gsap.registerPlugin(...plugins);
  }

  // OFF+BRAND (landonorris.com) & Abeto (igloo.inc) inspired physical easing curves
  const EASE_SNAP =
    hasGSAP && hasCustomEase
      ? window.CustomEase.create("landoSnap", "M0,0 C0.16,1 0.3,1 1,1")
      : "expo.out";
  const EASE_GLIDE =
    hasGSAP && hasCustomEase
      ? window.CustomEase.create("iglooGlide", "M0,0 C0.22,1 0.36,1 1,1")
      : "power4.out";
  const EASE_SHUTTER =
    hasGSAP && hasCustomEase
      ? window.CustomEase.create("shutterCut", "M0,0 C0.76,0 0.24,1 1,1")
      : "power3.inOut";

  const SVG_NS = "http://www.w3.org/2000/svg";
  function makeSymbolIcon(symbolId, cls = "ico-play") {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", cls);
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(SVG_NS, "use");
    use.setAttribute("href", `#${symbolId}`);
    svg.append(use);
    return svg;
  }

  function decodeTelemetry(el, targetText, duration = 0.38) {
    if (!el) return;
    const text = targetText !== undefined ? String(targetText) : el.textContent || "";
    if (!hasGSAP || !hasScramble || REDUCED_MOTION) {
      el.textContent = text;
      return;
    }
    window.gsap.to(el, {
      duration,
      scrambleText: {
        text,
        chars: "0123456789ABCDEF/:_-",
        speed: 0.85,
        revealDelay: 0.04,
      },
      ease: "none",
      overwrite: "auto",
    });
  }

  /* ------------------------------------------------------------------
     Shared Gliding Indicator Helper
     ------------------------------------------------------------------ */
  function positionGlider(gliderEl, containerEl, activeEl, immediate = false) {
    if (!gliderEl || !containerEl || !activeEl) return;
    const cRect = containerEl.getBoundingClientRect();
    const aRect = activeEl.getBoundingClientRect();
    const x = aRect.left - cRect.left;
    const y = aRect.top - cRect.top;
    const w = aRect.width;
    const h = aRect.height;

    if (gliderEl.classList.contains("cat-glider")) {
      if (immediate || REDUCED_MOTION || !hasGSAP) {
        gliderEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        gliderEl.style.width = `${w}px`;
        gliderEl.style.height = `${h}px`;
      } else {
        window.gsap.to(gliderEl, {
          x,
          y,
          width: w,
          height: h,
          duration: 0.34,
          ease: "expo.out",
          overwrite: "auto",
        });
      }
      return;
    }

    if (immediate || REDUCED_MOTION || !hasGSAP) {
      gliderEl.style.transform = `translate3d(${x}px, 0, 0)`;
      gliderEl.style.width = `${w}px`;
    } else {
      window.gsap.to(gliderEl, {
        x,
        width: w,
        duration: 0.32,
        ease: "expo.out",
        overwrite: "auto",
      });
    }
  }

  /* ------------------------------------------------------------------
     1. Liquid Stretch Ball Cursor (Centered 360 Spinning Play Icon)
     ------------------------------------------------------------------ */
  const customCursor = document.querySelector(".custom-cursor");

  if (customCursor && !REDUCED_MOTION && FINE_POINTER) {
    document.body.classList.add("has-custom-cursor");

    let pointerX = -100;
    let pointerY = -100;
    let pointerAngle = 0;
    let pointerStretch = 0;
    let cursorFrame = 0;
    let hoveredElement = null;
    const cursorBlob = customCursor.querySelector(".cursor-blob");
    const cursorPoint = customCursor.querySelector(".cursor-point");

    function moveCursor() {
      cursorFrame = 0;
      if (hoveredElement?.matches("[data-cursor-media]")) {
        pointerStretch = 0;
        cursorBlob.style.transform = "translate(-50%, -50%)";
        cursorPoint.style.transform = "translate(-50%, -50%)";
        return;
      }

      pointerStretch *= 0.82;
      cursorBlob.style.transform = `translate3d(${-Math.cos(pointerAngle) * pointerStretch * 14}px, ${-Math.sin(pointerAngle) * pointerStretch * 14}px, 0) translate(-50%, -50%) rotate(${pointerAngle}rad) scaleX(${1 + pointerStretch})`;
      cursorPoint.style.transform = `translate(-50%, -50%) rotate(${pointerAngle}rad) scaleX(${1 + pointerStretch * 0.45})`;

      if (pointerStretch > 0.02) {
        cursorFrame = window.requestAnimationFrame(moveCursor);
      }
    }

    function scheduleCursorMove() {
      if (!cursorFrame) cursorFrame = window.requestAnimationFrame(moveCursor);
    }

    function positionCursor() {
      customCursor.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%)`;
    }

    function updateCursorTarget(target) {
      if (target === hoveredElement) return;
      hoveredElement = target;
      customCursor.dataset.state = target
        ? target.matches("[data-cursor-media]")
          ? "media"
          : "interactive"
        : "default";
      positionCursor();
      scheduleCursorMove();
    }

    document.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse") {
          customCursor.classList.remove("visible", "pressed");
          return;
        }
        const dx = event.clientX - pointerX;
        const dy = event.clientY - pointerY;
        if (pointerX > 0 && pointerY > 0) {
          const speed = Math.hypot(dx, dy);
          pointerAngle = Math.atan2(dy, dx);
          pointerStretch = Math.min(0.68, Math.max(pointerStretch, speed * 0.022));
        }
        pointerX = event.clientX;
        pointerY = event.clientY;
        positionCursor();
        customCursor.classList.add("visible");
        scheduleCursorMove();
      },
      { passive: true },
    );

    document.addEventListener("pointerover", (event) => {
      const el = event.target instanceof Element ? event.target : null;
      const isField = Boolean(el?.closest("input, textarea, iframe"));
      customCursor.classList.toggle("is-over-input", isField);
      const target = el?.closest("[data-cursor-media], a, button") || null;
      updateCursorTarget(target);
    });

    document.addEventListener("pointerout", (event) => {
      const rel = event.relatedTarget instanceof Element ? event.relatedTarget : null;
      const isField = Boolean(rel?.closest("input, textarea, iframe"));
      customCursor.classList.toggle("is-over-input", isField);
      const nextTarget = rel?.closest("[data-cursor-media], a, button") || null;
      updateCursorTarget(nextTarget);
    });

    document.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse") customCursor.classList.add("pressed");
    });
    document.addEventListener("pointerup", () => {
      customCursor.classList.remove("pressed");
    });
    document.addEventListener("mouseleave", () => {
      customCursor.classList.remove("visible", "pressed");
    });

    if (hasGSAP) {
      document.querySelectorAll("[data-magnetic]").forEach((btn) => {
        const xTo = window.gsap.quickTo(btn, "x", { duration: 0.25, ease: "power2.out" });
        const yTo = window.gsap.quickTo(btn, "y", { duration: 0.25, ease: "power2.out" });
        btn.addEventListener("pointermove", (e) => {
          const r = btn.getBoundingClientRect();
          xTo(((e.clientX - r.left) / r.width - 0.5) * 9);
          yTo(((e.clientY - r.top) / r.height - 0.5) * 6);
        });
        btn.addEventListener("pointerleave", () => {
          xTo(0);
          yTo(0);
        });
      });
    }
  }

  /* ------------------------------------------------------------------
     2. Cozy Screening Room + Netflix Timeline Scrubber (watch.html)
     ------------------------------------------------------------------ */
  const ytIframe = document.getElementById("yt-player");
  if (ytIframe) {
    const YT_BASE = "https://www.youtube.com/embed/OTWtXHBT84o?si=Q0X2FY3EicLduNP7";
    const FILM_DURATION = 68.04;
    const WATCH_CHAPTERS = [
      { sec: 0, tc: "00:00", name: "Brief", img: "src/media/scenes/s01-brief-faces.webp" },
      { sec: 6, tc: "00:06", name: "5:44 AM", img: "src/media/scenes/s03-watch.webp" },
      { sec: 18, tc: "00:18", name: "Noodles", img: "src/media/scenes/s07-noodles.webp" },
      { sec: 28, tc: "00:28", name: "Foosball", img: "src/media/scenes/s10-foosball-wide.webp" },
      { sec: 44, tc: "00:44", name: "Shot List", img: "src/media/scenes/s14-shotlist-focus.webp" },
      { sec: 56, tc: "00:56", name: "Edit Cut", img: "src/media/scenes/s17-laptop-close.webp" },
      { sec: 61, tc: "01:01", name: "Grade", img: "src/media/scenes/s18-resolve.webp" },
      { sec: 65, tc: "01:05", name: "Finale", img: "src/media/scenes/s19-finale.webp" },
    ];

    const scrubWrap = document.querySelector("[data-nf-scrub]");
    const scrubTrack = document.querySelector("[data-scrub-track]");
    const scrubFill = document.querySelector("[data-scrub-fill]");
    const scrubThumb = document.querySelector("[data-scrub-thumb]");
    const scrubMarkersEl = document.querySelector("[data-scrub-markers]");
    const scrubLabelsEl = document.querySelector("[data-scrub-labels]");
    const previewCard = document.querySelector("[data-scrub-preview]");
    const previewImg = document.querySelector("[data-scrub-img]");
    const previewTc = document.querySelector("[data-scrub-tc]");
    const previewName = document.querySelector("[data-scrub-name]");
    const dimBtn = document.querySelector("[data-watch-dim]");
    const dimLabel = document.querySelector("[data-dim-label]");

    const tickBtns = [];
    const labelBtns = [];

    const WATCH_PREVIEW_FRAMES = [
      { sec: 0, name: "Classroom brief", img: "src/media/scenes/s01-brief-faces.webp" },
      { sec: 3, name: "Assignment slide", img: "src/media/scenes/s02-brief-screen.webp" },
      { sec: 6, name: "5:44 AM watch", img: "src/media/scenes/s03-watch.webp" },
      { sec: 12, name: "Red deadline", img: "src/media/scenes/s04-calendar.webp" },
      { sec: 14, name: "Into the abyss", img: "src/media/scenes/s05-abyss.webp" },
      { sec: 17, name: "Gas burner spark", img: "src/media/scenes/s06-stove-flame.webp" },
      { sec: 18, name: "Boiling noodles", img: "src/media/scenes/s07-noodles.webp" },
      { sec: 21, name: "Four reps", img: "src/media/scenes/s08-dumbbell.webp" },
      { sec: 25, name: "Group brainstorm", img: "src/media/scenes/s09-brainstorm.webp" },
      { sec: 28, name: "Foosball break", img: "src/media/scenes/s10-foosball-wide.webp" },
      { sec: 31, name: "Red striker", img: "src/media/scenes/s11-foosball-macro.webp" },
      { sec: 36, name: "Desk reset", img: "src/media/scenes/s12-desk-pen.webp" },
      { sec: 41, name: "Pen nib macro", img: "src/media/scenes/s13-pen-nib.webp" },
      { sec: 44, name: "Shot list focus", img: "src/media/scenes/s14-shotlist-focus.webp" },
      { sec: 50, name: "Sunlit plant", img: "src/media/scenes/s15-plant.webp" },
      { sec: 52, name: "Monitor POV", img: "src/media/scenes/s16-phone-rig.webp" },
      { sec: 56, name: "Laptop snap", img: "src/media/scenes/s17-laptop-close.webp" },
      { sec: 61, name: "DaVinci scopes", img: "src/media/scenes/s18-resolve.webp" },
      { sec: 65, name: "High-five finale", img: "src/media/scenes/s19-finale.webp" },
    ];

    function formatTimecode(totalSec) {
      const s = Math.max(0, Math.min(Math.floor(FILM_DURATION), Math.round(totalSec)));
      const mm = String(Math.floor(s / 60)).padStart(2, "0");
      const ss = String(s % 60).padStart(2, "0");
      return `${mm}:${ss}`;
    }

    function showPreviewAt(sec, overrideName, overrideImg) {
      if (!previewCard || !scrubWrap) return;
      const clampedSec = Math.max(0, Math.min(FILM_DURATION, Number(sec) || 0));
      const pct = clampedSec / FILM_DURATION;
      const wrapW = scrubWrap.clientWidth || 800;
      const cardW = 176;
      const rawLeft = pct * wrapW - cardW / 2;
      const clampedX = Math.max(0, Math.min(wrapW - cardW, rawLeft));

      let match = WATCH_PREVIEW_FRAMES[0];
      for (let i = 0; i < WATCH_PREVIEW_FRAMES.length; i += 1) {
        if (clampedSec >= WATCH_PREVIEW_FRAMES[i].sec) match = WATCH_PREVIEW_FRAMES[i];
      }

      if (previewImg) previewImg.src = overrideImg || match.img;
      if (previewTc) previewTc.textContent = formatTimecode(clampedSec);
      if (previewName) previewName.textContent = overrideName || match.name;
      previewCard.style.transform = `translate3d(${clampedX.toFixed(1)}px, 0, 0) scale(1)`;
      previewCard.classList.add("is-open");
    }

    function showPreview(ch) {
      showPreviewAt(ch.sec, ch.name, ch.img);
    }

    function hidePreview() {
      if (!previewCard) return;
      previewCard.classList.remove("is-open");
    }

    function syncTimelineUI(sec) {
      const clamped = Math.max(0, Math.min(FILM_DURATION, Number(sec) || 0));
      const ratio = clamped / FILM_DURATION;
      if (scrubFill) scrubFill.style.transform = `scaleX(${Math.max(0.015, ratio).toFixed(4)})`;
      if (scrubThumb) scrubThumb.style.left = `${(ratio * 100).toFixed(2)}%`;

      let activeIdx = 0;
      WATCH_CHAPTERS.forEach((ch, i) => {
        if (clamped >= ch.sec) activeIdx = i;
      });
      tickBtns.forEach((b, i) => b.classList.toggle("is-active", i === activeIdx));
      labelBtns.forEach((b, i) => b.classList.toggle("is-active", i === activeIdx));
    }

    function loadYouTubeAt(startSec) {
      const sec = Math.max(0, Math.floor(Number(startSec) || 0));
      const params = new URLSearchParams();
      if (sec > 0) params.set("start", String(sec));
      params.set("autoplay", "1");
      params.set("rel", "0");
      ytIframe.src = `${YT_BASE}&${params.toString()}`;
      syncTimelineUI(sec);
      try {
        const nextUrl = sec > 0 ? `watch.html?t=${sec}` : "watch.html";
        window.history.replaceState(null, "", nextUrl);
      } catch {}
    }

    WATCH_CHAPTERS.forEach((ch) => {
      const pct = (ch.sec / FILM_DURATION) * 100;

      if (scrubMarkersEl) {
        const tick = document.createElement("button");
        tick.type = "button";
        tick.className = "nf-scrub-tick";
        tick.style.left = `${pct.toFixed(2)}%`;
        tick.setAttribute("aria-label", `Jump to ${ch.tc} ${ch.name}`);
        tick.addEventListener("pointerenter", () => showPreview(ch));
        tick.addEventListener("focus", () => showPreview(ch));
        tick.addEventListener("click", (e) => {
          e.stopPropagation();
          loadYouTubeAt(ch.sec);
        });
        scrubMarkersEl.append(tick);
        tickBtns.push(tick);
      }

      if (scrubLabelsEl) {
        const lbl = document.createElement("button");
        lbl.type = "button";
        lbl.className = "nf-scrub-label";
        const tcSpan = document.createElement("span");
        tcSpan.className = "wt-tc";
        tcSpan.textContent = ch.tc;
        const nameSpan = document.createElement("span");
        nameSpan.className = "wt-name";
        nameSpan.textContent = ch.name;
        lbl.append(tcSpan, nameSpan);
        lbl.addEventListener("pointerenter", () => showPreview(ch));
        lbl.addEventListener("focus", () => showPreview(ch));
        lbl.addEventListener("click", () => loadYouTubeAt(ch.sec));
        scrubLabelsEl.append(lbl);
        labelBtns.push(lbl);
      }
    });

    scrubWrap?.addEventListener("pointerleave", hidePreview);
    scrubWrap?.addEventListener("focusout", (e) => {
      if (!scrubWrap.contains(e.relatedTarget)) hidePreview();
    });

    scrubTrack?.addEventListener("pointermove", (e) => {
      const r = scrubTrack.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      showPreviewAt(ratio * FILM_DURATION);
    });

    scrubTrack?.addEventListener("click", (e) => {
      const r = scrubTrack.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      loadYouTubeAt(Math.round(ratio * FILM_DURATION));
    });

    const urlParams = new URLSearchParams(window.location.search);
    const initialSec = Number(urlParams.get("t") || 0);
    if (initialSec > 0) {
      loadYouTubeAt(initialSec);
    } else {
      syncTimelineUI(0);
    }

    dimBtn?.addEventListener("click", () => {
      const dimmed = document.body.classList.toggle("watch-dimmed");
      dimBtn.setAttribute("aria-pressed", String(dimmed));
      if (dimLabel) dimLabel.textContent = dimmed ? "Lights on" : "Lights off";
    });

    if (hasGSAP && !REDUCED_MOTION) {
      window.gsap.fromTo(
        ".watch-frame",
        { scale: 0.96, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.68, ease: "expo.out", clearProps: "transform" },
      );
    }
    return;
  }

  /* ------------------------------------------------------------------
     3. Portfolio 60-Segment Top Progress Bar
     ------------------------------------------------------------------ */
  const pageProgress = document.querySelector("[data-page-progress]");
  const pageProgressTrack = document.querySelector("[data-page-progress-track]");
  const paperBand = document.querySelector("[data-theme='paper']");
  const SEGMENT_COUNT = 60;
  const pageProgressSegments = [];
  let displayedSegments = -1;

  if (pageProgressTrack) {
    for (let i = 0; i < SEGMENT_COUNT; i += 1) {
      const seg = document.createElement("span");
      seg.className = "page-progress-segment";
      pageProgressTrack.append(seg);
      pageProgressSegments.push(seg);
    }
  }

  function syncPageProgress() {
    if (!pageProgress) return;
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    const activeSegments = Math.round(ratio * SEGMENT_COUNT);

    if (activeSegments !== displayedSegments) {
      pageProgress.setAttribute("aria-valuenow", String(activeSegments));
      pageProgressSegments.forEach((seg, idx) => {
        seg.classList.toggle("is-active", idx < activeSegments);
        seg.classList.toggle(
          "is-current",
          activeSegments > 0 && idx === activeSegments - 1,
        );
      });
      displayedSegments = activeSegments;
    }

    if (paperBand) {
      const pr = paperBand.getBoundingClientRect();
      pageProgress.classList.toggle("is-on-paper", pr.top <= 18 && pr.bottom >= 18);
    }
  }

  window.addEventListener("scroll", syncPageProgress, { passive: true });
  window.addEventListener("resize", syncPageProgress, { passive: true });
  syncPageProgress();

  /* ------------------------------------------------------------------
     4. Resilient Silent Hero Video Autoplay Guard
     ------------------------------------------------------------------ */
  const heroAmbient = document.getElementById("hero-ambient");
  if (heroAmbient) {
    heroAmbient.muted = true;
    heroAmbient.defaultMuted = true;
    const tryPlayHero = () => {
      if (heroAmbient.paused) {
        heroAmbient.play().catch(() => {});
      }
    };
    heroAmbient.addEventListener("canplay", tryPlayHero, { once: true });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) tryPlayHero();
    });
    tryPlayHero();
  }

  /* ------------------------------------------------------------------
     5. Silky 60fps Netflix-Inspired Intro -> Exact 0.00px FLIP Morph
     ------------------------------------------------------------------ */
  const cinemaIntro = document.querySelector("[data-cinema-intro]");
  const heroWordEl = document.querySelector("[data-hero-word]");
  const heroSubs = document.querySelectorAll("[data-hero-sub]");

  function runCinemaIntro() {
    if (!cinemaIntro || !heroWordEl) return;
    const skipIntro =
      REDUCED_MOTION ||
      !hasGSAP ||
      Boolean(window.location.hash) ||
      window.scrollY > 40;

    if (skipIntro) {
      cinemaIntro.classList.add("is-done");
      return;
    }

    const introBg = cinemaIntro.querySelector("[data-intro-bg]");
    const introBars = Array.from(cinemaIntro.querySelectorAll(".intro-bar"));
    const introWord = cinemaIntro.querySelector("[data-intro-word]");
    const introSub = cinemaIntro.querySelector("[data-intro-sub]");

    document.body.classList.add("intro-lock");
    window.gsap.set(heroWordEl, { opacity: 0 });
    window.gsap.set(heroSubs, { y: 18, opacity: 0 });
    if (heroAmbient) window.gsap.set(heroAmbient, { scale: 1.09 });
    if (pageProgress) window.gsap.set(pageProgress, { opacity: 0, y: -10 });

    const fontsReady = document.fonts && document.fonts.ready
      ? Promise.race([
          document.fonts.ready,
          new Promise((r) => window.setTimeout(r, 350)),
        ])
      : Promise.resolve();

    fontsReady.then(() => {
      window.requestAnimationFrame(() => {
        const heroRect = heroWordEl.getBoundingClientRect();
        const wordRect = introWord.getBoundingClientRect();
        const startScale = 1.12;
        const startX = (window.innerWidth - wordRect.width * startScale) / 2;
        const startY = (window.innerHeight - wordRect.height * startScale) / 2;
        const subY = startY + wordRect.height * startScale + 18;

        window.gsap.set(introWord, {
          x: startX,
          y: startY + 22,
          scale: startScale * 1.04,
          opacity: 0,
        });
        window.gsap.set(introSub, { y: subY + 10, opacity: 0 });

        const finishIntro = () => {
          document.body.classList.remove("intro-lock");
          window.gsap.set(heroWordEl, { opacity: 1, clearProps: "opacity" });
          cinemaIntro.classList.add("is-done");
          window.gsap.set(heroSubs, { opacity: 1, y: 0, clearProps: "transform,opacity" });
          if (heroAmbient) window.gsap.set(heroAmbient, { scale: 1 });
          if (pageProgress) window.gsap.set(pageProgress, { opacity: 1, y: 0, clearProps: "transform,opacity" });
          if (hasST) window.ScrollTrigger.refresh();
        };

        const tl = window.gsap.timeline({ onComplete: finishIntro });

        tl.fromTo(
          introBars,
          { scaleY: 0, opacity: 0 },
          {
            scaleY: 1,
            opacity: 0.88,
            duration: 0.52,
            stagger: { amount: 0.2, from: "center" },
            ease: "expo.out",
          },
          0,
        )
          .to(
            introWord,
            {
              y: startY,
              scale: startScale,
              opacity: 1,
              duration: 0.5,
              ease: "expo.out",
            },
            0.12,
          )
          .to(
            introSub,
            { y: subY, opacity: 1, duration: 0.34, ease: "power2.out" },
            0.34,
          )
          .to(
            introSub,
            { y: subY - 8, opacity: 0, duration: 0.22, ease: "power2.in" },
            0.74,
          )
          .to(
            introBars,
            {
              x: (i) => (i - 4) * Math.max(70, window.innerWidth * 0.095),
              opacity: 0,
              duration: 0.66,
              stagger: { amount: 0.12, from: "center" },
              ease: "power3.inOut",
            },
            0.78,
          )
          .to(
            introBg,
            { opacity: 0, duration: 0.58, ease: "power2.out" },
            0.82,
          )
          .to(
            heroAmbient,
            { scale: 1, duration: 0.92, ease: "expo.out" },
            0.82,
          )
          .to(
            introWord,
            {
              x: heroRect.left,
              y: heroRect.top,
              scale: 1,
              duration: 0.76,
              ease: "expo.inOut",
            },
            0.82,
          )
          .to(
            heroSubs,
            {
              y: 0,
              opacity: 1,
              duration: 0.56,
              stagger: 0.07,
              ease: "power3.out",
              clearProps: "transform",
            },
            1.42,
          )
          .to(
            pageProgress,
            { opacity: 1, y: 0, duration: 0.42, ease: "power2.out" },
            1.48,
          );

        const skipNow = () => tl.progress(1);
        cinemaIntro.addEventListener("click", skipNow, { once: true });
        window.addEventListener(
          "keydown",
          (e) => {
            if (e.key === "Escape" && !cinemaIntro.classList.contains("is-done")) {
              skipNow();
            }
          },
          { once: true },
        );
      });
    });
  }

  runCinemaIntro();

  /* ------------------------------------------------------------------
     6. Master 19-Scene Dataset (Zero Middle Dots!)
     ------------------------------------------------------------------ */
  const SCENE_DATA = [
    {
      num: "01",
      tc: "00:01",
      sec: 1,
      img: "src/media/scenes/s01-brief-faces.webp",
      title: "Classroom brief",
      quip: "Nodding like we understood the brief.",
      size: "medium",
      sizeLabel: "Medium Close-Up",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Eye-level three-shot reads deadpan silence before the slide drops.",
    },
    {
      num: "02",
      tc: "00:03",
      sec: 3,
      img: "src/media/scenes/s02-brief-screen.webp",
      title: "Assignment slide",
      quip: "The slide that cancelled our weekend.",
      size: "wide",
      sizeLabel: "Wide Shot",
      angle: "low",
      angleLabel: "Low Angle",
      why: "Silhouetted wide frame makes the projector loom over the whole room.",
    },
    {
      num: "03",
      tc: "00:06",
      sec: 6,
      img: "src/media/scenes/s03-watch.webp",
      title: "5:44 AM watch",
      quip: "5:44 AM. Pure delusion.",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "high",
      angleLabel: "High Angle",
      why: "Blue dawn light + macro dial establishes exhaustion in one frame.",
    },
    {
      num: "04",
      tc: "00:12",
      sec: 12,
      img: "src/media/scenes/s04-calendar.webp",
      title: "Red deadline",
      quip: "Circling a deadline buys zero hours.",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "high",
      angleLabel: "High Angle",
      why: "High desk angle turns a cheap red pen into real ticking stakes.",
    },
    {
      num: "05",
      tc: "00:14",
      sec: 14,
      img: "src/media/scenes/s05-abyss.webp",
      title: "Bedroom void",
      quip: "Mandatory stare into the void.",
      size: "medium",
      sizeLabel: "Medium Shot",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Cold window light vs one warm lamp splits the frame in half.",
    },
    {
      num: "06",
      tc: "00:17",
      sec: 17,
      img: "src/media/scenes/s06-stove-flame.webp",
      title: "Gas burner spark",
      quip: "Michelin flame for cheap noodles.",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "low",
      angleLabel: "Low Angle",
      why: "Burner-level macro makes boiling water look like an action film.",
    },
    {
      num: "07",
      tc: "00:18",
      sec: 18,
      img: "src/media/scenes/s07-noodles.webp",
      title: "Boiling noodles",
      quip: "Peak nutrition. Luxury framing.",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "birdseye",
      angleLabel: "Birds-Eye",
      why: "90 degree overhead turns student instant noodles into food cinema.",
    },
    {
      num: "08",
      tc: "00:21",
      sec: 21,
      img: "src/media/scenes/s08-dumbbell.webp",
      title: "Four reps",
      quip: "Four reps. Basically an athlete.",
      size: "medium",
      sizeLabel: "Medium Close-Up",
      angle: "low",
      angleLabel: "Low Angle",
      why: "Inverted low angle sells the joke of doing four reps and quitting.",
    },
    {
      num: "09",
      tc: "00:25",
      sec: 25,
      img: "src/media/scenes/s09-brainstorm.webp",
      title: "Group brainstorm",
      quip: "Laptop open. Zero actual plan.",
      size: "wide",
      sizeLabel: "Wide Shot",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Backlit wide room establishes all three teammates stalling together.",
    },
    {
      num: "10",
      tc: "00:28",
      sec: 28,
      img: "src/media/scenes/s10-foosball-wide.webp",
      title: "Foosball break",
      quip: "Five-minute break. Allegedly.",
      size: "wide",
      sizeLabel: "Wide Shot",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Full window grid framing captures the entire procrastination detour.",
    },
    {
      num: "11",
      tc: "00:31",
      sec: 31,
      img: "src/media/scenes/s11-foosball-macro.webp",
      title: "Red striker",
      quip: "Losing at foosball in f/2.8.",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Shallow f/2.8 focus pops the red plastic figurine straight off the table.",
    },
    {
      num: "12",
      tc: "00:36",
      sec: 36,
      img: "src/media/scenes/s12-desk-pen.webp",
      title: "Desk reset",
      quip: "Behind schedule. Grab the pen.",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "high",
      angleLabel: "High Angle",
      why: "High angle marks the pivot from stalling to finally getting work done.",
    },
    {
      num: "13",
      tc: "00:41",
      sec: 41,
      img: "src/media/scenes/s13-pen-nib.webp",
      title: "Pen nib macro",
      quip: "Unnecessary drama for a ballpoint.",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "low",
      angleLabel: "Low Angle",
      why: "Paper-level macro turns a regular pen into a sword unsheathing.",
    },
    {
      num: "14",
      tc: "00:44",
      sec: 44,
      img: "src/media/scenes/s14-shotlist-focus.webp",
      title: "Shot list focus",
      quip: "Shot list written. Hoping it works.",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "pov",
      angleLabel: "POV / OTS",
      why: "Shallow foreground focus pulls straight onto the written shot list.",
    },
    {
      num: "15",
      tc: "00:50",
      sec: 50,
      img: "src/media/scenes/s15-plant.webp",
      title: "Sunlit plant",
      quip: "Picked the room for this plant.",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Golden-hour backlight gives the montage one quiet visual breather.",
    },
    {
      num: "16",
      tc: "00:52",
      sec: 52,
      img: "src/media/scenes/s16-phone-rig.webp",
      title: "Monitor POV",
      quip: "Filming ourselves filming ourselves.",
      size: "medium",
      sizeLabel: "Medium Close-Up",
      angle: "pov",
      angleLabel: "POV / OTS",
      why: "Frame inside a frame shows the real behind-the-scenes rig in action.",
    },
    {
      num: "17",
      tc: "00:56",
      sec: 56,
      img: "src/media/scenes/s17-laptop-close.webp",
      title: "Laptop snap",
      quip: "One laptop snap into edit mode.",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "low",
      angleLabel: "Low Angle",
      why: "Table-height angle gives the lid shut enough force to launch post.",
    },
    {
      num: "18",
      tc: "01:01",
      sec: 61,
      img: "src/media/scenes/s18-resolve.webp",
      title: "DaVinci scopes",
      quip: "Way too many DaVinci nodes.",
      size: "medium",
      sizeLabel: "Medium Close-Up",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Direct eye-level monitor shot layered with live wheels and scopes.",
    },
    {
      num: "19",
      tc: "01:05",
      sec: 65,
      img: "src/media/scenes/s19-finale.webp",
      title: "High-five finale",
      quip: "We survived Semester 4.",
      size: "wide",
      sizeLabel: "Wide Shot",
      angle: "birdseye",
      angleLabel: "Birds-Eye",
      why: "Full overhead clears space for the depth-masked red ROUTINE title.",
    },
  ];

  /* ------------------------------------------------------------------
     7. 19-Scene Horizontal Cinema Reel (#scenes: Clean Drag + Act Jumps)
     ------------------------------------------------------------------ */
  const sceneRail = document.querySelector("[data-scene-rail]");
  const railCounter = document.querySelector("[data-rail-counter]");
  const railFill = document.querySelector("[data-rail-fill]");
  const railPrev = document.querySelector("[data-rail-prev]");
  const railNext = document.querySelector("[data-rail-next]");
  const actBar = document.querySelector("[data-act-bar]");
  const actGlider = document.querySelector("[data-act-glider]");
  const railActBtns = Array.from(document.querySelectorAll("[data-rail-act]"));

  let lastActIdx = -1;

  function updateRailIndicators(ratio, immediate = false) {
    const r = Math.max(0, Math.min(1, ratio));
    if (railFill) {
      railFill.style.transform = `scaleX(${Math.max(0.05, r).toFixed(4)})`;
    }
    const approxIdx = Math.min(
      SCENE_DATA.length - 1,
      Math.max(0, Math.round(r * (SCENE_DATA.length - 1))),
    );
    if (railCounter) {
      railCounter.textContent = `${String(approxIdx + 1).padStart(2, "0")} / ${SCENE_DATA.length}`;
    }
    let activeAct = 0;
    railActBtns.forEach((btn, i) => {
      if (approxIdx >= Number(btn.dataset.railAct || 0)) activeAct = i;
    });
    if (activeAct !== lastActIdx || immediate) {
      lastActIdx = activeAct;
      railActBtns.forEach((btn, i) => {
        btn.classList.toggle("is-active", i === activeAct);
      });
      positionGlider(actGlider, actBar, railActBtns[activeAct], immediate);
    }
  }

  if (sceneRail) {
    SCENE_DATA.forEach((item) => {
      const link = document.createElement("a");
      link.className = "nf-poster";
      link.href = `watch.html?t=${item.sec}&scene=${encodeURIComponent(item.title)}`;
      link.dataset.cursorMedia = "";
      link.dataset.sceneIdx = String(Number(item.num) - 1);

      const img = document.createElement("img");
      img.src = item.img;
      img.alt = `Scene ${item.num}: ${item.title} (${item.sizeLabel}, ${item.angleLabel})`;
      img.loading = "lazy";
      img.decoding = "async";
      img.draggable = false;

      const scrim = document.createElement("div");
      scrim.className = "nf-poster-scrim";
      scrim.setAttribute("aria-hidden", "true");

      const overlay = document.createElement("div");
      overlay.className = "nf-poster-overlay";

      const top = document.createElement("div");
      top.className = "nf-poster-top";
      const tcGroup = document.createElement("span");
      tcGroup.className = "nf-poster-tc-group";
      const numSpan = document.createElement("span");
      numSpan.className = "nf-poster-num";
      numSpan.textContent = item.num;
      const tcSpan = document.createElement("span");
      tcSpan.className = "nf-poster-tc";
      tcSpan.textContent = item.tc;
      tcGroup.append(numSpan, tcSpan);

      const spec = document.createElement("span");
      spec.className = "nf-poster-spec";
      spec.textContent = `${item.sizeLabel} / ${item.angleLabel}`;
      top.append(tcGroup, spec);

      const title = document.createElement("h3");
      title.className = "nf-poster-title";
      title.textContent = item.title;

      const drawer = document.createElement("div");
      drawer.className = "nf-poster-drawer";
      const drawerInner = document.createElement("div");
      drawerInner.className = "nf-poster-drawer-inner";
      const quip = document.createElement("p");
      quip.className = "nf-poster-quip";
      quip.textContent = item.quip;
      const playPill = document.createElement("span");
      playPill.className = "nf-poster-play";
      playPill.append(makeSymbolIcon("ico-play", "ico-play"), document.createTextNode(item.tc));
      drawerInner.append(quip, playPill);
      drawer.append(drawerInner);

      overlay.append(top, title, drawer);
      link.append(img, scrim, overlay);
      sceneRail.append(link);
    });

    const posters = Array.from(sceneRail.querySelectorAll(".nf-poster"));

    sceneRail.addEventListener(
      "scroll",
      () => {
        const maxX = Math.max(1, sceneRail.scrollWidth - sceneRail.clientWidth);
        updateRailIndicators(sceneRail.scrollLeft / maxX, false);
      },
      { passive: true },
    );

    // Smooth pointer drag-to-scroll on desktop without intercepting real clicks
    let isDragging = false;
    let dragMoved = false;
    let dragStartX = 0;
    let dragStartScroll = 0;

    sceneRail.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      isDragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartScroll = sceneRail.scrollLeft;
      sceneRail.classList.add("is-dragging");
    });

    window.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 6) dragMoved = true;
      if (dragMoved) {
        sceneRail.scrollLeft = dragStartScroll - dx;
      }
    });

    const stopRailDrag = () => {
      if (!isDragging) return;
      isDragging = false;
      sceneRail.classList.remove("is-dragging");
      if (dragMoved) {
        window.setTimeout(() => {
          dragMoved = false;
        }, 40);
      }
    };
    window.addEventListener("pointerup", stopRailDrag);
    window.addEventListener("pointercancel", stopRailDrag);

    sceneRail.addEventListener(
      "click",
      (e) => {
        if (dragMoved) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true,
    );

    window.requestAnimationFrame(() => updateRailIndicators(0, true));
    window.addEventListener(
      "resize",
      () => positionGlider(actGlider, actBar, railActBtns[Math.max(0, lastActIdx)], true),
      { passive: true },
    );

    function scrollRailByCards(deltaCards) {
      const card = posters[0];
      const step = card ? card.getBoundingClientRect().width + 20 : 380;
      sceneRail.scrollBy({
        left: deltaCards * step,
        behavior: REDUCED_MOTION ? "auto" : "smooth",
      });
    }

    railPrev?.addEventListener("click", () => scrollRailByCards(-2));
    railNext?.addEventListener("click", () => scrollRailByCards(2));

    railActBtns.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        const targetIdx = Number(btn.dataset.railAct || 0);
        const targetCard = posters[targetIdx];
        lastActIdx = idx;
        railActBtns.forEach((b, i) => b.classList.toggle("is-active", i === idx));
        positionGlider(actGlider, actBar, btn, false);
        if (targetCard) {
          const padLeft = parseFloat(window.getComputedStyle(sceneRail).paddingLeft) || 24;
          const targetLeft = Math.max(0, targetCard.offsetLeft - padLeft);
          sceneRail.scrollTo({
            left: targetLeft,
            behavior: REDUCED_MOTION ? "auto" : "smooth",
          });
        }
      });
    });
  }

  /* ------------------------------------------------------------------
     8. Framing & Camera Angles Spotlight + Sliding Pill Selector (#angles)
     ------------------------------------------------------------------ */
  const ATLAS_CONFIG = {
    size: [
      { key: "wide", label: "Wide Shot", count: 4, heading: "Wide Shots (4)", note: "Sets the room before things fall apart." },
      { key: "medium", label: "Medium", count: 5, heading: "Medium Shots (5)", note: "Faces, deadpan reactions, and four lazy reps." },
      { key: "closeup", label: "Close-Up", count: 5, heading: "Close-Ups (5)", note: "Single props carrying the whole beat." },
      { key: "ecu", label: "Extreme Close-Up", count: 5, heading: "Extreme Close-Ups (5)", note: "Tamron 17-70mm f/2.8 right on top of mundane objects." },
    ],
    angle: [
      { key: "birdseye", label: "Birds-Eye", count: 2, heading: "Birds-Eye (2)", note: "Straight 90 degree overhead for noodles and the closing high five." },
      { key: "high", label: "High Angle", count: 3, heading: "High Angle (3)", note: "Looking down at watches, deadlines, and notebooks." },
      { key: "low", label: "Low Angle", count: 5, heading: "Low & Inverted (5)", note: "Desk-level and upside-down angles making small beats dramatic." },
      { key: "eye", label: "Eye Level", count: 7, heading: "Eye Level (7)", note: "Honest documentary height for talking, stalling, and grading." },
      { key: "pov", label: "POV / OTS", count: 2, heading: "POV & OTS (2)", note: "Behind the pen nib and behind the monitor rig." },
    ],
  };

  const atlasModeBtns = Array.from(document.querySelectorAll("[data-atlas-mode]"));
  const atlasBar = document.querySelector("[data-atlas-bar]");
  const atlasGlider = document.querySelector("[data-atlas-glider]");
  const atlasFiltersEl = document.querySelector("[data-atlas-filters]");
  const atlasHeadingEl = document.querySelector("[data-atlas-heading]");
  const atlasNoteEl = document.querySelector("[data-atlas-note]");
  const atlasStripEl = document.querySelector("[data-atlas-strip]");
  const spotStageEl = document.querySelector("[data-spotlight-stage]");
  const spotA = document.querySelector("[data-spot-a]");
  const spotB = document.querySelector("[data-spot-b]");
  const spotMedia = document.querySelector("[data-spotlight-media]");
  const spotPrimary = document.querySelector("[data-spot-primary]");
  const spotAngle = document.querySelector("[data-spot-angle]");
  const spotTc = document.querySelector("[data-spot-tc]");
  const spotTitle = document.querySelector("[data-spot-title]");
  const spotWhy = document.querySelector("[data-spot-why]");
  const spotWatch = document.querySelector("[data-spot-watch]");
  const spotWatchLabel = document.querySelector("[data-spot-watch-label]");

  let atlasMode = "size";
  let atlasFilter = "wide";
  let activeSpotLayer = "a";
  let currentSpotScene = null;

  function syncAtlasGlider(immediate = false) {
    if (!atlasFiltersEl) return;
    const activeBtn = atlasFiltersEl.querySelector(".nf-cat-tab.is-active");
    positionGlider(atlasGlider, atlasBar, activeBtn, immediate);
  }

  function showSpotlightScene(item, animate = true) {
    if (!item || (currentSpotScene && currentSpotScene.num === item.num && animate)) return;
    currentSpotScene = item;

    if (spotPrimary) {
      spotPrimary.textContent = atlasMode === "size" ? item.sizeLabel : item.angleLabel;
    }
    if (spotAngle) {
      spotAngle.textContent = atlasMode === "size" ? item.angleLabel : item.sizeLabel;
    }
    if (spotTc) spotTc.textContent = item.tc;
    if (spotTitle) spotTitle.textContent = item.title;
    if (spotWhy) spotWhy.textContent = item.why;
    if (spotWatch) {
      spotWatch.href = `watch.html?t=${item.sec}&scene=${encodeURIComponent(item.title)}`;
    }
    if (spotWatchLabel) spotWatchLabel.textContent = `Watch from ${item.tc}`;

    if (spotA && spotB) {
      const prevImg = activeSpotLayer === "a" ? spotA : spotB;
      const nextImg = activeSpotLayer === "a" ? spotB : spotA;
      activeSpotLayer = activeSpotLayer === "a" ? "b" : "a";

      nextImg.src = item.img;
      nextImg.alt = `${item.title} (${item.sizeLabel}, ${item.angleLabel})`;

      if (animate && hasGSAP && !REDUCED_MOTION) {
        prevImg.classList.remove("is-active");
        prevImg.classList.add("is-under");
        nextImg.classList.remove("is-under");
        nextImg.classList.add("is-active");

        window.gsap.to(prevImg, {
          xPercent: -3,
          duration: 0.4,
          ease: EASE_SNAP,
          overwrite: "auto",
        });

        window.gsap.fromTo(
          nextImg,
          { clipPath: "inset(0% 0% 0% 100%)", xPercent: 3 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            xPercent: 0,
            duration: 0.44,
            ease: EASE_SNAP,
            overwrite: "auto",
            onComplete: () => {
              prevImg.classList.remove("is-under");
              window.gsap.set(prevImg, { clearProps: "clipPath,transform" });
              window.gsap.set(nextImg, { clearProps: "clipPath,transform" });
            },
          },
        );
      } else {
        prevImg.classList.remove("is-active", "is-under");
        nextImg.classList.remove("is-under");
        nextImg.classList.add("is-active");
      }
    }

    if (atlasStripEl) {
      atlasStripEl.querySelectorAll(".nf-strip-thumb").forEach((btn) => {
        const on = btn.dataset.num === item.num;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-selected", String(on));
      });
    }
  }

  spotMedia?.addEventListener("click", () => {
    if (!currentSpotScene) return;
    window.location.href = `watch.html?t=${currentSpotScene.sec}&scene=${encodeURIComponent(currentSpotScene.title)}`;
  });

  function renderAtlasFilters(immediate = false) {
    if (!atlasFiltersEl) return;
    const defs = ATLAS_CONFIG[atlasMode] || ATLAS_CONFIG.size;
    atlasFiltersEl.textContent = "";
    defs.forEach((def) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `nf-cat-tab${def.key === atlasFilter ? " is-active" : ""}`;
      const labelSpan = document.createElement("span");
      labelSpan.textContent = def.label;
      const countSpan = document.createElement("span");
      countSpan.className = "cat-cnt";
      countSpan.textContent = String(def.count);
      btn.append(labelSpan, countSpan);

      btn.addEventListener("click", () => {
        if (atlasFilter === def.key) return;
        atlasFilter = def.key;
        atlasFiltersEl.querySelectorAll(".nf-cat-tab").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
        });
        syncAtlasGlider(false);
        renderAtlasStrip(true);
      });
      atlasFiltersEl.append(btn);
    });
    window.requestAnimationFrame(() => syncAtlasGlider(immediate));
  }

  function renderAtlasStrip(animate = false) {
    if (!atlasStripEl) return;
    const defs = ATLAS_CONFIG[atlasMode] || ATLAS_CONFIG.size;
    const activeDef = defs.find((d) => d.key === atlasFilter) || defs[0];
    if (atlasHeadingEl) {
      if (animate) decodeTelemetry(atlasHeadingEl, activeDef.heading, 0.48);
      else atlasHeadingEl.textContent = activeDef.heading;
    }
    if (atlasNoteEl) atlasNoteEl.textContent = activeDef.note;

    const matches = SCENE_DATA.filter((item) => item[atlasMode] === activeDef.key);
    atlasStripEl.textContent = "";

    matches.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `nf-strip-thumb${idx === 0 ? " is-active" : ""}`;
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(idx === 0));
      btn.dataset.num = item.num;

      const img = document.createElement("img");
      img.src = item.img;
      img.alt = `${item.title} (${item.tc})`;
      img.loading = "lazy";
      img.decoding = "async";

      const label = document.createElement("span");
      label.textContent = `${item.tc}  ${item.title}`;

      btn.append(img, label);
      btn.addEventListener("click", () => showSpotlightScene(item, true));
      btn.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "mouse") showSpotlightScene(item, true);
      });
      atlasStripEl.append(btn);
    });

    if (matches[0]) {
      showSpotlightScene(matches[0], animate);
    }
  }

  atlasModeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextMode = btn.dataset.atlasMode || "size";
      if (nextMode === atlasMode) return;
      atlasMode = nextMode;
      atlasFilter = ATLAS_CONFIG[atlasMode][0].key;
      atlasModeBtns.forEach((b) => {
        const on = b.dataset.atlasMode === atlasMode;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      renderAtlasFilters(true);
      renderAtlasStrip(true);
    });
  });

  window.addEventListener("resize", () => syncAtlasGlider(true), { passive: true });
  renderAtlasFilters(true);
  renderAtlasStrip(false);

  /* ------------------------------------------------------------------
     9. 4-Pillar 35mm Projector Gate Wipe & Accordion (#elements)
     ------------------------------------------------------------------ */
  const pillarCards = Array.from(document.querySelectorAll("[data-pillar-card]"));
  const pillarBtns = Array.from(document.querySelectorAll("[data-pillar-btn]"));
  const stillImgs = Array.from(document.querySelectorAll("[data-still]"));
  const stillMetaEl = document.querySelector("[data-still-meta]");
  const stillBox = document.querySelector("[data-still-box]");
  const craftStageEl = document.querySelector("[data-stage-reveal]");

  const PILLAR_META = [
    "01 / 04  00:06  DAWN WATCH MACRO",
    "02 / 04  00:17  STOVE FLAME FOLEY",
    "03 / 04  01:05  MASKED KINETIC TITLE",
    "04 / 04  01:01  DAVINCI RESOLVE SCOPES",
  ];
  let activePillar = 0;

  function setActivePillar(idx) {
    if (idx === activePillar) return;
    const prevIdx = activePillar;
    activePillar = idx;

    pillarCards.forEach((card, i) => {
      const on = i === idx;
      card.classList.toggle("is-active", on);
      const btn = card.querySelector("[data-pillar-btn]");
      const body = card.querySelector(".pillar-panel");
      if (btn) btn.setAttribute("aria-selected", String(on));
      if (body) body.hidden = !on;
    });

    if (stillMetaEl) {
      decodeTelemetry(stillMetaEl, PILLAR_META[idx] || PILLAR_META[0], 0.36);
    }

    const prevImg = stillImgs[prevIdx];
    const nextImg = stillImgs[idx];
    if (nextImg && hasGSAP && !REDUCED_MOTION) {
      stillImgs.forEach((img, i) => {
        if (i !== prevIdx && i !== idx) {
          img.classList.remove("is-active", "is-under");
          window.gsap.set(img, { clearProps: "clipPath,transform" });
        }
      });

      if (prevImg) {
        prevImg.classList.remove("is-active");
        prevImg.classList.add("is-under");
        window.gsap.to(prevImg, {
          xPercent: -3,
          duration: 0.38,
          ease: EASE_SNAP,
          overwrite: "auto",
        });
      }

      nextImg.classList.remove("is-under");
      nextImg.classList.add("is-active");
      window.gsap.fromTo(
        nextImg,
        { clipPath: "inset(0% 0% 0% 100%)", xPercent: 3 },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          xPercent: 0,
          duration: 0.42,
          ease: EASE_SNAP,
          overwrite: "auto",
          onComplete: () => {
            if (prevImg) {
              prevImg.classList.remove("is-under");
              window.gsap.set(prevImg, { clearProps: "clipPath,transform" });
            }
            window.gsap.set(nextImg, { clearProps: "clipPath,transform" });
          },
        },
      );
    } else {
      stillImgs.forEach((img, i) => {
        img.classList.remove("is-under");
        img.classList.toggle("is-active", i === idx);
      });
    }
  }

  pillarBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      setActivePillar(Number(btn.dataset.pillarBtn) || 0);
    });
  });

  stillBox?.addEventListener("click", () => {
    setActivePillar((activePillar + 1) % pillarBtns.length);
  });

  /* ------------------------------------------------------------------
     10. Copy Technical Specs Receipt
     ------------------------------------------------------------------ */
  const copySpecsBtn = document.querySelector("[data-copy-specs]");
  if (copySpecsBtn) {
    const specText = [
      "ROUTINE | Technical Metadata & Post-Production Specs",
      "Duration: 1 minute 8 seconds (01:08, 1,701 frames)",
      "Resolution & Aspect Ratio: 3840 x 2160 (4K UHD), 16:9",
      "Frame Rate: 25 fps Constant Frame Rate",
      "Audio Config: Stereo (2.0), 48 kHz, 320 kbps AAC-LC",
      "File Format & Container: .MP4 (MPEG-4 Part 14, mp42)",
      "Video & Audio Codec: H.264 (AVC) Main Profile + AAC-LC (57.1 Mbps)",
      "Master File Size: 465.9 MB (488,521,016 bytes)",
      "Capture & Editing Software: Sony a6700 & Tamron 17-70mm f/2.8, Premiere Pro (editing), DaVinci Resolve (color grading)",
    ].join("\n");

    const labelSpan = copySpecsBtn.querySelector("[data-copy-label]");
    let timerId = 0;
    copySpecsBtn.addEventListener("click", async () => {
      let ok = false;
      try {
        await navigator.clipboard.writeText(specText);
        ok = true;
      } catch {
        const ta = document.createElement("textarea");
        ta.value = specText;
        ta.style.cssText = "position:fixed;opacity:0";
        document.body.append(ta);
        ta.select();
        try {
          ok = document.execCommand("copy");
        } catch {
          ok = false;
        }
        ta.remove();
      }
      if (labelSpan) labelSpan.textContent = ok ? "Copied" : "Copy specs";
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        if (labelSpan) labelSpan.textContent = "Copy specs";
      }, 1800);
    });
  }

  /* ------------------------------------------------------------------
     11. Calm, Grounded Editorial Scroll Reveals (Zero Parallax Dizziness)
     - Clean SplitText word-mask rises (zero rotation, zero scrub drift)
     - Soft single-axis media unveils (zero blur, zero RGB shift, micro scale)
     - Subtle ScrambleText decode on select telemetry markers only
     ------------------------------------------------------------------ */
  function initCinemaReveals() {
    if (!hasGSAP || !hasST || REDUCED_MOTION) return;

    const mm = window.gsap.matchMedia();

    mm.add("(min-width: 1px)", () => {
      const splitInstances = [];

      // 01. Clean Masked Word-by-Word Section Headings (Zero Rotation)
      document.querySelectorAll("[data-split-heading]").forEach((heading) => {
        const triggerEl = heading.closest("section") || heading;
        if (hasSplitText) {
          const split = window.SplitText.create(heading, {
            type: "words",
            mask: "words",
            wordsClass: "split-word",
            aria: "auto",
          });
          splitInstances.push(split);

          window.gsap.fromTo(
            split.words,
            { yPercent: 105, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.58,
              stagger: 0.045,
              ease: EASE_SNAP,
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: triggerEl,
                start: "top 84%",
                once: true,
              },
            },
          );
        } else {
          window.gsap.fromTo(
            heading,
            { y: 16, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.52,
              ease: EASE_SNAP,
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: triggerEl,
                start: "top 84%",
                once: true,
              },
            },
          );
        }
      });

      // Quiet Architectural Hairlines
      document.querySelectorAll("[data-draw-rule]").forEach((rule) => {
        window.gsap.fromTo(
          rule,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.68,
            ease: EASE_GLIDE,
            scrollTrigger: {
              trigger: rule,
              start: "top 88%",
              once: true,
            },
          },
        );
      });

      // Side Descriptions (Calm Short Rise)
      document.querySelectorAll("[data-scroll-fade]").forEach((el) => {
        window.gsap.fromTo(
          el,
          { y: 12, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.48,
            ease: EASE_SNAP,
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              once: true,
            },
          },
        );
      });

      // Subtle Telemetry Decode on Accent Labels Only
      document.querySelectorAll("[data-scramble]").forEach((el) => {
        const finalText = el.textContent || "";
        window.ScrollTrigger.create({
          trigger: el,
          start: "top 90%",
          once: true,
          onEnter: () => decodeTelemetry(el, finalText, 0.38),
        });
      });

      // 02. #scenes: Calm Staggered Card Arrival (Single Vertical Axis)
      if (sceneRail) {
        const introPosters = Array.from(sceneRail.querySelectorAll(".nf-poster")).slice(0, 5);
        window.gsap.fromTo(
          introPosters,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.055,
            ease: EASE_SNAP,
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: "#scenes",
              start: "top 80%",
              once: true,
            },
          },
        );
      }

      // 03. #angles: Grounded Soft Curtain Unveil + Calm Thumbnail Settle
      if (spotStageEl) {
        const spotActiveImg = spotStageEl.querySelector(".nf-spot-img.is-active");
        const anglesTl = window.gsap.timeline({
          scrollTrigger: {
            trigger: spotStageEl,
            start: "top 84%",
            once: true,
          },
        });

        anglesTl.fromTo(
          spotStageEl,
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.62,
            ease: EASE_GLIDE,
            clearProps: "transform,opacity",
          },
          0,
        );

        if (spotActiveImg) {
          anglesTl.fromTo(
            spotActiveImg,
            { scale: 1.035 },
            {
              scale: 1,
              duration: 0.72,
              ease: EASE_GLIDE,
              clearProps: "transform",
            },
            0,
          );
        }
      }

      if (atlasStripEl) {
        window.ScrollTrigger.create({
          trigger: atlasStripEl,
          start: "top 92%",
          once: true,
          onEnter: () => {
            const thumbs = atlasStripEl.querySelectorAll(".nf-strip-thumb");
            if (!thumbs.length) return;
            window.gsap.fromTo(
              thumbs,
              { y: 12, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.46,
                stagger: 0.045,
                ease: EASE_SNAP,
                clearProps: "transform,opacity",
              },
            );
          },
        });
      }

      // 04. #objective: Steady Curtain Reveal (Zero Scrub Parallax!)
      const storyPhotoWrap = document.querySelector("[data-curtain-photo]");
      const storyAperture = storyPhotoWrap?.querySelector(".photo-aperture");
      const storyImg = storyPhotoWrap?.querySelector("img");
      if (storyPhotoWrap && storyAperture && storyImg) {
        const photoTl = window.gsap.timeline({
          scrollTrigger: {
            trigger: storyPhotoWrap,
            start: "top 84%",
            once: true,
          },
        });

        photoTl
          .fromTo(
            storyAperture,
            { clipPath: "inset(8% 0% 0% 0% round 10px)", opacity: 0 },
            {
              clipPath: "inset(0% 0% 0% 0% round 10px)",
              opacity: 1,
              duration: 0.64,
              ease: EASE_GLIDE,
              clearProps: "clipPath,opacity",
            },
            0,
          )
          .fromTo(
            storyImg,
            { scale: 1.04 },
            {
              scale: 1,
              duration: 0.72,
              ease: EASE_GLIDE,
              clearProps: "transform",
            },
            0,
          );
      }

      window.ScrollTrigger.batch("[data-slide-row]", {
        start: "top 88%",
        once: true,
        onEnter: (batch) => {
          window.gsap.fromTo(
            batch,
            { y: 14, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.5,
              stagger: 0.07,
              ease: EASE_SNAP,
              clearProps: "transform,opacity",
            },
          );
        },
      });

      // 05. #elements: Soft Frame Reveal + Unified Vertical Pillar Settle
      if (craftStageEl) {
        window.gsap.fromTo(
          craftStageEl,
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.58,
            ease: EASE_GLIDE,
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: craftStageEl,
              start: "top 84%",
              once: true,
            },
          },
        );
      }

      window.ScrollTrigger.batch("[data-pillar-reveal]", {
        start: "top 88%",
        once: true,
        onEnter: (batch) => {
          window.gsap.fromTo(
            batch,
            { y: 14, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.48,
              stagger: 0.06,
              ease: EASE_SNAP,
              clearProps: "transform,opacity",
            },
          );
        },
      });

      // 06. #specs: Crisp Calm Ledger Cascade (Zero Text Buzzing)
      window.ScrollTrigger.batch("[data-receipt-row]", {
        start: "top 92%",
        once: true,
        onEnter: (batch) => {
          window.gsap.fromTo(
            batch,
            { y: 10, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.42,
              stagger: 0.035,
              ease: EASE_SNAP,
              clearProps: "transform,opacity",
            },
          );
        },
      });

      // 07. Footer: Calm One-Time Word Mask Rise (No Continuous Scrub Bounce)
      const footerWord = document.querySelector("[data-footer-scrub]");
      if (footerWord) {
        if (hasSplitText) {
          const footerSplit = window.SplitText.create(footerWord, {
            type: "words",
            mask: "words",
            wordsClass: "split-word",
            aria: "auto",
          });
          splitInstances.push(footerSplit);

          window.gsap.fromTo(
            footerSplit.words,
            { yPercent: 100, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.58,
              ease: EASE_SNAP,
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: ".site-footer",
                start: "top 92%",
                once: true,
              },
            },
          );
        } else {
          window.gsap.fromTo(
            footerWord,
            { y: 16, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.52,
              ease: EASE_SNAP,
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: ".site-footer",
                start: "top 92%",
                once: true,
              },
            },
          );
        }
      }

      return () => {
        splitInstances.forEach((s) => s.revert());
      };
    });
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      initCinemaReveals();
      if (hasST) window.ScrollTrigger.refresh();
    });
  } else {
    initCinemaReveals();
  }
})();
