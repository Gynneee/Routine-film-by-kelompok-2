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
  if (hasGSAP && hasST) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  function formatTC(sec) {
    const s = Math.max(0, Number.isFinite(sec) ? sec : 0);
    const mm = Math.floor(s / 60);
    const ss = Math.floor(s % 60);
    const ff = Math.floor((s - Math.floor(s)) * 25);
    return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}:${String(ff).padStart(2, "0")}`;
  }

  /* ------------------------------------------------------------------
     1. Liquid Stretch Ball Cursor -> Cozy Click Icon over Media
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
      const isField = Boolean(el?.closest("input, textarea"));
      customCursor.classList.toggle("is-over-input", isField);
      const target = el?.closest("[data-cursor-media], a, button") || null;
      updateCursorTarget(target);
    });

    document.addEventListener("pointerout", (event) => {
      const rel = event.relatedTarget instanceof Element ? event.relatedTarget : null;
      const isField = Boolean(rel?.closest("input, textarea"));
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
        btn.addEventListener("pointermove", (e) => {
          const r = btn.getBoundingClientRect();
          const dx = ((e.clientX - r.left) / r.width - 0.5) * 9;
          const dy = ((e.clientY - r.top) / r.height - 0.5) * 6;
          window.gsap.to(btn, { x: dx, y: dy, duration: 0.25, ease: "power2.out", overwrite: "auto" });
        });
        btn.addEventListener("pointerleave", () => {
          window.gsap.to(btn, { x: 0, y: 0, duration: 0.45, ease: "power3.out", overwrite: "auto" });
        });
      });
    }
  }

  /* ------------------------------------------------------------------
     2. Physical 3D Viewfinder Tilt Hover (Zero Blur)
     ------------------------------------------------------------------ */
  function bindTiltCards(root = document) {
    if (!FINE_POINTER || REDUCED_MOTION || !hasGSAP) return;
    root.querySelectorAll("[data-tilt-card]").forEach((card) => {
      if (card.dataset.tiltBound === "1") return;
      card.dataset.tiltBound = "1";

      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const nx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
        const ny = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
        window.gsap.to(card, {
          transformPerspective: 900,
          rotateY: nx * 7,
          rotateX: -ny * 6,
          y: -4,
          duration: 0.28,
          ease: "power2.out",
          overwrite: "auto",
        });
      });

      card.addEventListener("pointerleave", () => {
        window.gsap.to(card, {
          rotateY: 0,
          rotateX: 0,
          y: 0,
          duration: 0.55,
          ease: "expo.out",
          overwrite: "auto",
          clearProps: "transform",
        });
      });
    });
  }
  bindTiltCards();

  /* ------------------------------------------------------------------
     3. Portfolio-Style 60-Segment Tick Progress Bar Along Top Edge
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
     3. Calm, Steady Hero Reveal + Full-Page GSAP Scroll Choreography
     ------------------------------------------------------------------ */
  const heroAmbient = document.getElementById("hero-ambient");
  const heroTitleInner = document.querySelector("[data-hero-title] .mask-inner");
  const heroSubs = document.querySelectorAll("[data-hero-sub]");
  const heroContent = document.querySelector("[data-hero-content]");

  if (hasGSAP && !REDUCED_MOTION) {
    const introTl = window.gsap.timeline();
    introTl
      .fromTo(
        heroAmbient,
        { scale: 1.05 },
        { scale: 1.0, duration: 1.15, ease: "expo.out" },
        0,
      )
      .fromTo(
        heroTitleInner,
        { yPercent: 105 },
        { yPercent: 0, duration: 0.85, ease: "expo.out", clearProps: "transform" },
        0.05,
      )
      .fromTo(
        heroSubs,
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.68, stagger: 0.08, ease: "power3.out", clearProps: "transform" },
        0.2,
      );
  }

  if (hasGSAP && hasST && !REDUCED_MOTION) {
    const mm = window.gsap.matchMedia();

    mm.add("(min-width: 1px)", () => {
      // Gentle hero scroll parallax (zero dizzy jump)
      if (heroAmbient) {
        window.gsap.to(heroAmbient, {
          yPercent: 12,
          scale: 1.05,
          ease: "none",
          scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }
      if (heroContent) {
        window.gsap.to(heroContent, {
          y: -32,
          opacity: 0.2,
          ease: "none",
          scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }

      // Screening Room subtle gate reveal
      const apertureStage = document.querySelector("[data-aperture-stage]");
      if (apertureStage) {
        window.gsap.fromTo(
          apertureStage,
          { scale: 0.96, opacity: 0.75 },
          {
            scale: 1,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: apertureStage,
              start: "top 94%",
              end: "top 64%",
              scrub: 0.4,
            },
          },
        );
      }

      // Masked editorial section headings + crisp rule draws
      document.querySelectorAll("[data-mask-reveal] .mask-inner").forEach((el) => {
        window.gsap.fromTo(
          el,
          { yPercent: 105 },
          {
            yPercent: 0,
            duration: 0.72,
            ease: "expo.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: el.closest(".sec-head") || el,
              start: "top 92%",
              once: true,
            },
          },
        );
      });

      document.querySelectorAll("[data-draw-rule]").forEach((rule) => {
        window.gsap.fromTo(
          rule,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.75,
            ease: "expo.out",
            scrollTrigger: {
              trigger: rule,
              start: "top 94%",
              once: true,
            },
          },
        );
      });

      document.querySelectorAll("[data-scroll-fade]").forEach((el) => {
        window.gsap.fromTo(
          el,
          { y: 12, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            ease: "power2.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: el,
              start: "top 94%",
              once: true,
            },
          },
        );
      });

      // Calm, steady reveal for all 19 scene cards (zero skew, zero wobble)
      window.ScrollTrigger.batch("[data-calm-card]", {
        start: "top 95%",
        once: true,
        onEnter: (batch) => {
          window.gsap.fromTo(
            batch,
            { y: 14, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.45,
              stagger: 0.03,
              ease: "power2.out",
              overwrite: "auto",
              clearProps: "transform",
            },
          );
        },
      });

      // Golden-hour story photo smooth curtain reveal + mild parallax
      const storyImg = document.querySelector("[data-curtain-photo] img");
      if (storyImg) {
        window.gsap.fromTo(
          storyImg,
          { clipPath: "inset(100% 0% 0% 0%)", scale: 1.06 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            scale: 1,
            duration: 0.85,
            ease: "expo.out",
            clearProps: "clipPath",
            scrollTrigger: {
              trigger: "[data-curtain-photo]",
              start: "top 88%",
              once: true,
            },
          },
        );
        window.gsap.fromTo(
          storyImg,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: "none",
            scrollTrigger: {
              trigger: "[data-curtain-photo]",
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      }

      // Objective & pillar slide rows
      window.ScrollTrigger.batch("[data-slide-row]", {
        start: "top 94%",
        once: true,
        onEnter: (batch) => {
          window.gsap.fromTo(
            batch,
            { y: 16, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.55,
              stagger: 0.06,
              ease: "power2.out",
              clearProps: "transform",
            },
          );
        },
      });

      // Specs receipt smooth print-in
      window.ScrollTrigger.batch("[data-receipt-row]", {
        start: "top 95%",
        once: true,
        onEnter: (batch) => {
          window.gsap.fromTo(
            batch,
            { x: -14, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.48,
              stagger: 0.035,
              ease: "power2.out",
              clearProps: "transform",
            },
          );
        },
      });

      // Closing ROUTINE wordmark gentle scrub
      const footerWord = document.querySelector("[data-footer-scrub]");
      if (footerWord) {
        window.gsap.fromTo(
          footerWord,
          { yPercent: 36 },
          {
            yPercent: 0,
            ease: "none",
            scrollTrigger: {
              trigger: ".site-footer",
              start: "top bottom",
              end: "bottom bottom",
              scrub: 0.5,
            },
          },
        );
      }
    });
  }

  /* ------------------------------------------------------------------
     4. Shot Sizes & Camera Angles Explorer (With Cozy Inline SVG Arrows)
     ------------------------------------------------------------------ */
  const SCENE_DATA = [
    {
      num: "01",
      tc: "00:01",
      sec: 0.9,
      img: "src/media/scenes/s01-brief-faces.webp",
      title: "Classroom listeners",
      size: "medium",
      sizeLabel: "Medium Close-Up",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Eye-level profile puts you right beside us during the brief.",
    },
    {
      num: "02",
      tc: "00:03",
      sec: 2.6,
      img: "src/media/scenes/s02-brief-screen.webp",
      title: "Assignment slide",
      size: "wide",
      sizeLabel: "Wide Shot",
      angle: "low",
      angleLabel: "Low Angle",
      why: "Low backlit silhouettes make the projector feel like a boss fight.",
    },
    {
      num: "03",
      tc: "00:06",
      sec: 6.5,
      img: "src/media/scenes/s03-watch.webp",
      title: "5:44 AM watch",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "high",
      angleLabel: "High Angle POV",
      why: "Straight-down POV sells first-person morning regret.",
    },
    {
      num: "04",
      tc: "00:12",
      sec: 12.5,
      img: "src/media/scenes/s04-calendar.webp",
      title: "Deadline calendar",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "high",
      angleLabel: "High Angle",
      why: "High desk framing turns cheap paper into a countdown.",
    },
    {
      num: "05",
      tc: "00:14",
      sec: 14.5,
      img: "src/media/scenes/s05-abyss.webp",
      title: "Void stare",
      size: "medium",
      sizeLabel: "Medium Shot",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Dead-center eye level lets the blue shadows do the comedy.",
    },
    {
      num: "06",
      tc: "00:17",
      sec: 16.8,
      img: "src/media/scenes/s06-stove-flame.webp",
      title: "Gas burner ignition",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "low",
      angleLabel: "Low Angle",
      why: "Counter-level macro makes boiling water look way too heroic.",
    },
    {
      num: "07",
      tc: "00:18",
      sec: 18.5,
      img: "src/media/scenes/s07-noodles.webp",
      title: "Instant noodles",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "birdseye",
      angleLabel: "Birds-Eye",
      why: "True 90 degree overhead turns cheap noodles into fine art.",
    },
    {
      num: "08",
      tc: "00:21",
      sec: 21.4,
      img: "src/media/scenes/s08-dumbbell.webp",
      title: "Four-rep workout",
      size: "medium",
      sizeLabel: "Medium Close-Up",
      angle: "low",
      angleLabel: "Low / Inverted",
      why: "Inverted angle right over the weight exaggerates four lazy reps.",
    },
    {
      num: "09",
      tc: "00:25",
      sec: 25.5,
      img: "src/media/scenes/s09-brainstorm.webp",
      title: "Backlit table",
      size: "wide",
      sizeLabel: "Wide Shot",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Symmetric wide shot establishes the whole team at once.",
    },
    {
      num: "10",
      tc: "00:28",
      sec: 28.5,
      img: "src/media/scenes/s10-foosball-wide.webp",
      title: "Foosball detour",
      size: "wide",
      sizeLabel: "Wide Shot",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Tall window grid shows how completely off-track we got.",
    },
    {
      num: "11",
      tc: "00:31",
      sec: 31.5,
      img: "src/media/scenes/s11-foosball-macro.webp",
      title: "Red striker macro",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "f/2.8 bokeh makes plastic foosball feel like a World Cup final.",
    },
    {
      num: "12",
      tc: "00:36",
      sec: 36.5,
      img: "src/media/scenes/s12-desk-pen.webp",
      title: "Grabbing the pen",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "high",
      angleLabel: "High Angle",
      why: "Warm overhead desk shot marks procrastination finally ending.",
    },
    {
      num: "13",
      tc: "00:41",
      sec: 40.6,
      img: "src/media/scenes/s13-pen-nib.webp",
      title: "Pen nib macro",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "low",
      angleLabel: "Low Angle",
      why: "Paper-level low macro turns a pen into an action prop.",
    },
    {
      num: "14",
      tc: "00:44",
      sec: 44.5,
      img: "src/media/scenes/s14-shotlist-focus.webp",
      title: "Writing shot list",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "pov",
      angleLabel: "Over-the-Shoulder",
      why: "Sharp nib foreground over soft glasses shows real depth.",
    },
    {
      num: "15",
      tc: "00:50",
      sec: 50.5,
      img: "src/media/scenes/s15-plant.webp",
      title: "Sunlit plant",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Backlit leaves justify picking the entire room for one plant.",
    },
    {
      num: "16",
      tc: "00:52",
      sec: 52.5,
      img: "src/media/scenes/s16-phone-rig.webp",
      title: "Monitor POV",
      size: "medium",
      sizeLabel: "Medium Close-Up",
      angle: "pov",
      angleLabel: "POV / OTS",
      why: "Frame inside a frame lets you watch us film the film.",
    },
    {
      num: "17",
      tc: "00:56",
      sec: 56.5,
      img: "src/media/scenes/s17-laptop-close.webp",
      title: "Laptop close",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "low",
      angleLabel: "Low Angle",
      why: "Table-height angle gives the lid real punch into the edit.",
    },
    {
      num: "18",
      tc: "01:01",
      sec: 61.4,
      img: "src/media/scenes/s18-resolve.webp",
      title: "DaVinci scopes",
      size: "medium",
      sizeLabel: "Medium Close-Up",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Direct eye-level edit shot layered with live wheels and scopes.",
    },
    {
      num: "19",
      tc: "01:05",
      sec: 65.5,
      img: "src/media/scenes/s19-finale.webp",
      title: "High-five finale",
      size: "wide",
      sizeLabel: "Wide Shot",
      angle: "birdseye",
      angleLabel: "Birds-Eye",
      why: "Full overhead clears space for the masked ROUTINE title.",
    },
  ];

  const ATLAS_CONFIG = {
    size: [
      { key: "wide", label: "Wide Shot", heading: "Wide Shots (4)", note: "Sets the room before things fall apart." },
      { key: "medium", label: "Medium", heading: "Medium Shots (5)", note: "Faces, deadpan reactions, and four lazy reps." },
      { key: "closeup", label: "Close-Up", heading: "Close-Ups (5)", note: "Single props carrying the whole beat." },
      { key: "ecu", label: "Extreme Close-Up", heading: "Extreme Close-Ups (5)", note: "Tamron 17-70mm f/2.8 right on top of mundane objects." },
    ],
    angle: [
      { key: "birdseye", label: "Birds-Eye", heading: "Birds-Eye (2)", note: "Straight 90 degree overhead for noodles and the closing high five." },
      { key: "high", label: "High Angle", heading: "High Angle (3)", note: "Looking down at watches, deadlines, and notebooks." },
      { key: "low", label: "Low Angle", heading: "Low & Inverted Angles (5)", note: "Desk-level and upside-down angles making small moments absurdly dramatic." },
      { key: "eye", label: "Eye Level", heading: "Eye Level (7)", note: "Honest documentary height for talking, stalling, and grading." },
      { key: "pov", label: "POV / OTS", heading: "POV & Over-the-Shoulder (2)", note: "Behind the pen nib and behind the monitor rig." },
    ],
  };

  const SVG_NS = "http://www.w3.org/2000/svg";
  function makeCozyArrow(symbolId, cls = "ico-arrow scene-go") {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", cls);
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(SVG_NS, "use");
    use.setAttribute("href", `#${symbolId}`);
    svg.append(use);
    return svg;
  }

  const atlasModeBtns = Array.from(document.querySelectorAll("[data-atlas-mode]"));
  const atlasFiltersEl = document.querySelector("[data-atlas-filters]");
  const atlasHeadingEl = document.querySelector("[data-atlas-heading]");
  const atlasNoteEl = document.querySelector("[data-atlas-note]");
  const atlasGridEl = document.querySelector("[data-atlas-grid]");

  let atlasMode = "size";
  let atlasFilter = "wide";

  function renderAtlasFilters() {
    if (!atlasFiltersEl) return;
    const defs = ATLAS_CONFIG[atlasMode] || ATLAS_CONFIG.size;
    atlasFiltersEl.textContent = "";
    defs.forEach((def) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `filter-pill${def.key === atlasFilter ? " is-active" : ""}`;
      btn.textContent = def.label;
      btn.addEventListener("click", () => {
        if (atlasFilter === def.key) return;
        atlasFilter = def.key;
        renderAtlasFilters();
        renderAtlasGrid(true);
      });
      atlasFiltersEl.append(btn);
    });
  }

  function renderAtlasGrid(animate = false) {
    if (!atlasGridEl) return;
    const defs = ATLAS_CONFIG[atlasMode] || ATLAS_CONFIG.size;
    const activeDef = defs.find((d) => d.key === atlasFilter) || defs[0];
    if (atlasHeadingEl) atlasHeadingEl.textContent = activeDef.heading;
    if (atlasNoteEl) atlasNoteEl.textContent = activeDef.note;

    const matches = SCENE_DATA.filter((item) => item[atlasMode] === activeDef.key);

    atlasGridEl.textContent = "";
    matches.forEach((item) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "atlas-card";
      card.dataset.jump = String(item.sec);
      card.dataset.cursorMedia = "";
      card.dataset.tiltCard = "";
      card.addEventListener("click", () => scrollToFilmAndPlay(item.sec));

      const thumb = document.createElement("div");
      thumb.className = "atlas-thumb";
      const img = document.createElement("img");
      img.src = item.img;
      img.alt = `${item.title} (${item.sizeLabel}, ${item.angleLabel})`;
      img.loading = "lazy";
      img.decoding = "async";

      const brackets = document.createElement("span");
      brackets.className = "vf-brackets";
      brackets.setAttribute("aria-hidden", "true");
      brackets.innerHTML = "<i></i><i></i><i></i><i></i>";

      const jumpBadge = document.createElement("span");
      jumpBadge.className = "vf-jump";
      jumpBadge.setAttribute("aria-hidden", "true");
      const jumpTxt = document.createElement("span");
      jumpTxt.textContent = `JUMP ${item.tc}`;
      jumpBadge.append(jumpTxt, makeCozyArrow("ico-arrow-ur", "ico-arrow ico-ur"));

      thumb.append(img, brackets, jumpBadge);

      const tags = document.createElement("div");
      tags.className = "atlas-tags";
      const primary = document.createElement("span");
      primary.className = "atlas-badge-primary";
      primary.textContent = atlasMode === "size" ? item.sizeLabel : item.angleLabel;
      const sec = document.createElement("span");
      sec.className = "atlas-badge-sec";
      sec.textContent = `${item.tc} · ${atlasMode === "size" ? item.angleLabel : item.sizeLabel}`;
      tags.append(primary, sec);

      const title = document.createElement("p");
      title.className = "atlas-title";
      title.textContent = item.title;

      const why = document.createElement("p");
      why.className = "atlas-why";
      why.textContent = item.why;

      card.append(thumb, tags, title, why);
      atlasGridEl.append(card);
    });

    bindTiltCards(atlasGridEl);

    if (animate && hasGSAP && !REDUCED_MOTION) {
      const cards = atlasGridEl.querySelectorAll(".atlas-card");
      window.gsap.fromTo(
        cards,
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.42,
          stagger: 0.04,
          ease: "power2.out",
          clearProps: "transform",
        },
      );
    }
    if (hasST) window.ScrollTrigger.refresh();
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
      renderAtlasFilters();
      renderAtlasGrid(true);
    });
  });

  renderAtlasFilters();
  renderAtlasGrid(false);

  /* ------------------------------------------------------------------
     5. Master Screening Room Video Player + Chapters + Local 4K Switch
     ------------------------------------------------------------------ */
  const video = document.getElementById("routine-video");
  const cinemaFrame = document.querySelector(".cinema-frame");
  const overlayBtn = document.querySelector("[data-v-overlay]");
  const seekBar = document.getElementById("seek-bar");
  const vToggleBtn = document.querySelector("[data-v-toggle]");
  const vTimeEl = document.querySelector("[data-v-time]");
  const vMuteBtn = document.querySelector("[data-v-mute]");
  const vQualityBtn = document.querySelector("[data-v-quality]");
  const vFsBtn = document.querySelector("[data-v-fs]");
  const chapBtns = Array.from(document.querySelectorAll("[data-v-seek]"));

  function syncPlayerUI() {
    if (!video) return;
    const dur =
      Number.isFinite(video.duration) && video.duration > 0
        ? video.duration
        : 68.04;
    const cur = video.currentTime || 0;
    const pct = Math.max(0, Math.min(100, (cur / dur) * 100));
    if (seekBar) {
      seekBar.max = String(dur);
      seekBar.value = String(cur);
      seekBar.style.setProperty("--seek-pct", `${pct.toFixed(2)}%`);
    }
    if (vTimeEl) {
      vTimeEl.textContent = `${formatTC(cur)} / ${formatTC(dur)}`;
    }
    const playing = !video.paused && !video.ended;
    cinemaFrame?.classList.toggle("is-playing", playing);
    if (vToggleBtn) {
      vToggleBtn.textContent = playing ? "Pause" : "Play";
      vToggleBtn.dataset.playing = String(playing);
    }
    let activeChap = 0;
    chapBtns.forEach((btn, i) => {
      if (cur >= Number(btn.dataset.vSeek) - 0.15) activeChap = i;
    });
    chapBtns.forEach((btn, i) => {
      btn.classList.toggle("is-active", i === activeChap);
    });
  }

  function togglePlayback() {
    if (!video) return;
    if (video.paused || video.ended) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  function scrollToFilmAndPlay(seekSec = null) {
    const filmSection = document.getElementById("film");
    filmSection?.scrollIntoView({
      behavior: REDUCED_MOTION ? "auto" : "smooth",
      block: "start",
    });
    if (!video) return;
    const run = () => {
      if (typeof seekSec === "number") {
        video.currentTime = seekSec;
      }
      video.muted = false;
      if (vMuteBtn) vMuteBtn.textContent = "Sound";
      syncPlayerUI();
      video.play().catch(() => {});
    };
    if (video.readyState >= 1) {
      run();
    } else {
      video.addEventListener("loadedmetadata", run, { once: true });
      video.load();
    }
  }

  document.querySelectorAll("[data-play-hero]").forEach((btn) => {
    btn.addEventListener("click", () => scrollToFilmAndPlay(null));
  });

  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      scrollToFilmAndPlay(Number(btn.dataset.jump) || 0);
    });
  });

  overlayBtn?.addEventListener("click", togglePlayback);
  video?.addEventListener("click", togglePlayback);
  vToggleBtn?.addEventListener("click", togglePlayback);
  video?.addEventListener("play", syncPlayerUI);
  video?.addEventListener("pause", syncPlayerUI);
  video?.addEventListener("ended", syncPlayerUI);
  video?.addEventListener("timeupdate", syncPlayerUI);
  video?.addEventListener("loadedmetadata", syncPlayerUI);

  seekBar?.addEventListener("input", () => {
    if (!video) return;
    video.currentTime = Number(seekBar.value) || 0;
    syncPlayerUI();
  });

  vMuteBtn?.addEventListener("click", () => {
    if (!video) return;
    video.muted = !video.muted;
    vMuteBtn.textContent = video.muted ? "Muted" : "Sound";
  });

  vFsBtn?.addEventListener("click", () => {
    if (!video) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else if (video.requestFullscreen) {
      video.requestFullscreen().catch(() => {});
    }
  });

  chapBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!video) return;
      video.currentTime = Number(btn.dataset.vSeek) || 0;
      syncPlayerUI();
      video.play().catch(() => {});
    });
  });

  if (vQualityBtn && video && window.location.protocol !== "file:") {
    const masterUrl = "src/Project/Final_MulmedProject.mp4";
    const webUrl = "src/videos/routine-web.mp4";
    let is4k = false;
    fetch(masterUrl, { method: "HEAD" })
      .then((res) => {
        if (!res.ok) return;
        vQualityBtn.hidden = false;
        vQualityBtn.addEventListener("click", () => {
          const wasPlaying = !video.paused;
          const at = video.currentTime || 0;
          is4k = !is4k;
          vQualityBtn.textContent = is4k ? "4K Master" : "HD Stream";
          vQualityBtn.classList.toggle("is-accent", is4k);
          video.src = is4k ? masterUrl : webUrl;
          video.addEventListener(
            "loadedmetadata",
            () => {
              video.currentTime = Math.min(at, video.duration || at);
              if (wasPlaying) video.play().catch(() => {});
            },
            { once: true },
          );
          video.load();
        });
      })
      .catch(() => {});
  }

  /* ------------------------------------------------------------------
     6. Copy Technical Specs Receipt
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

    const labelSpan = copySpecsBtn.querySelector("span:first-child");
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
     7. 4-Pillar Clean 35mm Projector Gate Wipe
     ------------------------------------------------------------------ */
  const pillarCards = Array.from(document.querySelectorAll("[data-pillar-card]"));
  const pillarBtns = Array.from(document.querySelectorAll("[data-pillar-btn]"));
  const stillImgs = Array.from(document.querySelectorAll("[data-still]"));
  const stillMetaEl = document.querySelector("[data-still-meta]");
  const stillBox = document.querySelector("[data-still-box]");

  const PILLAR_META = [
    "01 / 04 · 00:06 · DAWN WATCH MACRO",
    "02 / 04 · 00:17 · STOVE FLAME FOLEY",
    "03 / 04 · 01:05 · MASKED KINETIC TITLE",
    "04 / 04 · 01:01 · DAVINCI RESOLVE SCOPES",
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

    if (stillMetaEl) stillMetaEl.textContent = PILLAR_META[idx] || PILLAR_META[0];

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
          xPercent: -6,
          duration: 0.52,
          ease: "expo.out",
          overwrite: "auto",
        });
      }

      nextImg.classList.remove("is-under");
      nextImg.classList.add("is-active");
      window.gsap.fromTo(
        nextImg,
        { clipPath: "inset(0% 0% 0% 100%)", xPercent: 6 },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          xPercent: 0,
          duration: 0.56,
          ease: "expo.out",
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

  syncPlayerUI();
})();
