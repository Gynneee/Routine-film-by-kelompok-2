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

  const prismRedOff = document.getElementById("prism-red-off");
  const prismCyanOff = document.getElementById("prism-cyan-off");
  let activePrismTween = null;
  let activePrismHost = null;

  function triggerPrismFlash(containerEl, durationSec = 0.54) {
    if (!containerEl || REDUCED_MOTION || !hasGSAP) return;
    if (activePrismTween) activePrismTween.kill();
    if (activePrismHost && activePrismHost !== containerEl) {
      activePrismHost.classList.remove("is-prism-shift");
    }
    activePrismHost = containerEl;
    containerEl.classList.add("is-prism-shift");

    const state = { shift: 4.5 };
    const applyShift = () => {
      const v = state.shift.toFixed(3);
      if (prismRedOff) prismRedOff.setAttribute("dx", String(-v));
      if (prismCyanOff) prismCyanOff.setAttribute("dx", String(v));
    };
    applyShift();

    activePrismTween = window.gsap.to(state, {
      shift: 0,
      duration: durationSec,
      ease: "expo.out",
      onUpdate: applyShift,
      onComplete: () => {
        if (prismRedOff) prismRedOff.setAttribute("dx", "0");
        if (prismCyanOff) prismCyanOff.setAttribute("dx", "0");
        containerEl.classList.remove("is-prism-shift");
        if (activePrismHost === containerEl) activePrismHost = null;
        activePrismTween = null;
      },
    });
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

  function positionGlider(gliderEl, containerEl, activeEl, immediate = false) {
    if (!gliderEl || !containerEl || !activeEl) return;
    const cRect = containerEl.getBoundingClientRect();
    const aRect = activeEl.getBoundingClientRect();
    const x = aRect.left - cRect.left + containerEl.scrollLeft;
    const y = aRect.top - cRect.top + containerEl.scrollTop;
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

  const ytIframe = document.getElementById("yt-player");
  if (ytIframe) {
    const YT_BASE = "https://www.youtube.com/embed/OTWtXHBT84o?si=Q0X2FY3EicLduNP7";
    const FILM_DURATION = 68.04;
    const WATCH_CHAPTERS = [
      { sec: 0, tc: "00:00", img: "src/media/scenes/s01-brief-faces.webp" },
      { sec: 6, tc: "00:06", img: "src/media/scenes/s03-watch.webp" },
      { sec: 18, tc: "00:18", img: "src/media/scenes/s07-noodles.webp" },
      { sec: 28, tc: "00:28", img: "src/media/scenes/s10-foosball-wide.webp" },
      { sec: 44, tc: "00:44", img: "src/media/scenes/s14-shotlist-focus.webp" },
      { sec: 56, tc: "00:56", img: "src/media/scenes/s17-laptop-close.webp" },
      { sec: 61, tc: "01:01", img: "src/media/scenes/s18-resolve.webp" },
      { sec: 65, tc: "01:05", img: "src/media/scenes/s19-finale.webp" },
    ];

    const WATCH_PREVIEW_FRAMES = [
      { sec: 0, img: "src/media/scenes/s01-brief-faces.webp" },
      { sec: 3, img: "src/media/scenes/s02-brief-screen.webp" },
      { sec: 6, img: "src/media/scenes/s03-watch.webp" },
      { sec: 12, img: "src/media/scenes/s04-calendar.webp" },
      { sec: 14, img: "src/media/scenes/s05-abyss.webp" },
      { sec: 17, img: "src/media/scenes/s06-stove-flame.webp" },
      { sec: 18, img: "src/media/scenes/s07-noodles.webp" },
      { sec: 21, img: "src/media/scenes/s08-dumbbell.webp" },
      { sec: 25, img: "src/media/scenes/s09-brainstorm.webp" },
      { sec: 28, img: "src/media/scenes/s10-foosball-wide.webp" },
      { sec: 31, img: "src/media/scenes/s11-foosball-macro.webp" },
      { sec: 36, img: "src/media/scenes/s12-desk-pen.webp" },
      { sec: 41, img: "src/media/scenes/s13-pen-nib.webp" },
      { sec: 44, img: "src/media/scenes/s14-shotlist-focus.webp" },
      { sec: 50, img: "src/media/scenes/s15-plant.webp" },
      { sec: 52, img: "src/media/scenes/s16-phone-rig.webp" },
      { sec: 56, img: "src/media/scenes/s17-laptop-close.webp" },
      { sec: 61, img: "src/media/scenes/s18-resolve.webp" },
      { sec: 65, img: "src/media/scenes/s19-finale.webp" },
    ];

    const scrubWrap = document.querySelector("[data-nf-scrub]");
    const scrubTrack = document.querySelector("[data-scrub-track]");
    const scrubHover = document.querySelector("[data-scrub-hover]");
    const scrubFill = document.querySelector("[data-scrub-fill]");
    const scrubThumb = document.querySelector("[data-scrub-thumb]");
    const scrubMarkersEl = document.querySelector("[data-scrub-markers]");
    const loupeEl = document.querySelector("[data-scrub-preview]");
    const loupeImg = document.querySelector("[data-scrub-img]");
    const loupeTc = document.querySelector("[data-scrub-tc]");
    const timeEl = document.querySelector("[data-watch-time]");
    const prevBtn = document.querySelector("[data-watch-prev]");
    const nextBtn = document.querySelector("[data-watch-next]");
    const dimBtn = document.querySelector("[data-watch-dim]");
    const trayBtn = document.querySelector("[data-watch-tray-toggle]");
    const trayEl = document.querySelector("[data-watch-tray]");
    const trayStrip = document.querySelector("[data-watch-strip]");
    const veilEl = document.querySelector("[data-watch-veil]");
    const veilTc = document.querySelector("[data-veil-tc]");
    const backLink = document.querySelector("[data-watch-back]");
    const ambientHost = document.querySelector("[data-watch-ambient]");
    const ambFirst = document.querySelector("[data-amb-a]");
    const ambLayers = [ambFirst, null];

    const notchBtns = [];
    const thumbBtns = [];
    let veilImg = null;
    let ambIdx = 0;
    let currentAmbSrc = ambFirst?.getAttribute("src") || "";
    let currentChapterIdx = 0;
    let lastLoupeSrc = loupeImg?.getAttribute("src") || "";
    let swapTimer = 0;
    let veilTimer = 0;
    let idleTimer = 0;
    let isDragging = false;
    let isTrayOpen = false;

    const loupeXTo =
      loupeEl && hasGSAP && !REDUCED_MOTION
        ? window.gsap.quickTo(loupeEl, "x", { duration: 0.16, ease: "power3.out" })
        : null;

    function formatTimecode(totalSec) {
      const s = Math.max(0, Math.min(Math.floor(FILM_DURATION), Math.round(totalSec)));
      const mm = String(Math.floor(s / 60)).padStart(2, "0");
      const ss = String(s % 60).padStart(2, "0");
      return `${mm}:${ss}`;
    }

    function matchFrameAt(sec) {
      const clamped = Math.max(0, Math.min(FILM_DURATION, Number(sec) || 0));
      let match = WATCH_PREVIEW_FRAMES[0];
      for (let i = 0; i < WATCH_PREVIEW_FRAMES.length; i += 1) {
        if (clamped >= WATCH_PREVIEW_FRAMES[i].sec) match = WATCH_PREVIEW_FRAMES[i];
      }
      return match;
    }

    function setAmbientScene(imgSrc) {
      if (!imgSrc || imgSrc === currentAmbSrc) return;
      currentAmbSrc = imgSrc;
      const nextIdx = ambIdx === 0 ? 1 : 0;
      if (!ambLayers[nextIdx] && ambientHost && ambFirst) {
        const extra = document.createElement("img");
        extra.className = "watch-amb-layer";
        extra.alt = "";
        ambFirst.after(extra);
        ambLayers[nextIdx] = extra;
      }
      const nextLayer = ambLayers[nextIdx];
      const prevLayer = ambLayers[ambIdx];
      if (!nextLayer) return;
      nextLayer.src = imgSrc;
      nextLayer.classList.add("is-active");
      prevLayer?.classList.remove("is-active");
      ambIdx = nextIdx;
    }

    function hideVeil() {
      window.clearTimeout(veilTimer);
      veilEl?.classList.remove("is-visible");
    }

    function flashVeil(frame, tc) {
      if (!veilEl || REDUCED_MOTION) return;
      window.clearTimeout(veilTimer);
      if (frame?.img) {
        if (!veilImg) {
          veilImg = document.createElement("img");
          veilImg.alt = "";
          veilEl.prepend(veilImg);
        }
        veilImg.src = frame.img;
      }
      if (veilTc) veilTc.textContent = tc;
      veilEl.classList.add("is-visible");
      veilTimer = window.setTimeout(hideVeil, 520);
    }

    ytIframe.addEventListener("load", () => {
      if (veilEl?.classList.contains("is-visible")) {
        window.clearTimeout(veilTimer);
        veilTimer = window.setTimeout(hideVeil, 160);
      }
    });

    function showLoupeAt(sec, overrideImg) {
      if (!loupeEl || !scrubWrap || isTrayOpen) return;
      const clampedSec = Math.max(0, Math.min(FILM_DURATION, Number(sec) || 0));
      const pct = clampedSec / FILM_DURATION;
      const wrapW = scrubWrap.clientWidth || 800;
      const cardW = loupeEl.offsetWidth || 188;
      const trackRect = scrubTrack?.getBoundingClientRect();
      const wrapRect = scrubWrap.getBoundingClientRect();
      const trackLeft = trackRect ? trackRect.left - wrapRect.left : 0;
      const trackW = trackRect ? trackRect.width : wrapW;
      const rawLeft = trackLeft + pct * trackW - cardW / 2;
      const clampedX = Math.max(0, Math.min(wrapW - cardW, rawLeft));

      const match = matchFrameAt(clampedSec);
      const nextImg = overrideImg || match.img;
      if (loupeImg && nextImg !== lastLoupeSrc) {
        lastLoupeSrc = nextImg;
        loupeEl.classList.add("is-swapping");
        loupeImg.src = nextImg;
        window.clearTimeout(swapTimer);
        swapTimer = window.setTimeout(() => loupeEl.classList.remove("is-swapping"), 110);
      }
      if (loupeTc) loupeTc.textContent = formatTimecode(clampedSec);

      if (loupeXTo) {
        if (!loupeEl.classList.contains("is-open")) {
          window.gsap.set(loupeEl, { x: clampedX, y: 0, scale: 0.94 });
          window.gsap.to(loupeEl, { scale: 1, duration: 0.18, ease: "power3.out", overwrite: "auto" });
        } else {
          loupeXTo(clampedX);
        }
      } else {
        loupeEl.style.transform = `translate3d(${clampedX.toFixed(1)}px, 0, 0) scale(1)`;
      }
      loupeEl.classList.add("is-open");
    }

    function hideLoupe() {
      if (!loupeEl || isDragging) return;
      loupeEl.classList.remove("is-open");
    }

    function syncTimelineUI(sec, animateTime = false) {
      const clamped = Math.max(0, Math.min(FILM_DURATION, Number(sec) || 0));
      const ratio = clamped / FILM_DURATION;
      if (scrubFill) scrubFill.style.transform = `scaleX(${Math.max(0.01, ratio).toFixed(4)})`;
      if (scrubThumb) scrubThumb.style.left = `${(ratio * 100).toFixed(2)}%`;
      if (scrubTrack) scrubTrack.setAttribute("aria-valuenow", String(Math.round(clamped)));

      const tc = formatTimecode(clamped);
      if (timeEl) {
        if (animateTime) decodeTelemetry(timeEl, tc, 0.26);
        else timeEl.textContent = tc;
      }

      let activeIdx = 0;
      WATCH_CHAPTERS.forEach((ch, i) => {
        if (clamped >= ch.sec) activeIdx = i;
      });
      currentChapterIdx = activeIdx;
      notchBtns.forEach((b, i) => b.classList.toggle("is-active", i === activeIdx));
      thumbBtns.forEach((b, i) => {
        const active = i === activeIdx;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });

      const match = matchFrameAt(clamped);
      setAmbientScene(match.img);

      if (isTrayOpen && thumbBtns[activeIdx]) {
        thumbBtns[activeIdx].scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      }
    }

    function loadYouTubeAt(startSec, showTransition = true) {
      const sec = Math.max(0, Math.min(Math.floor(FILM_DURATION), Math.floor(Number(startSec) || 0)));
      const match = matchFrameAt(sec);
      if (showTransition) flashVeil(match, formatTimecode(sec));

      const params = new URLSearchParams();
      if (sec > 0) params.set("start", String(sec));
      params.set("autoplay", "1");
      params.set("rel", "0");
      ytIframe.src = `${YT_BASE}&${params.toString()}`;
      syncTimelineUI(sec, showTransition);
      try {
        const nextUrl = sec > 0 ? `watch.html?t=${sec}` : "watch.html";
        window.history.replaceState(null, "", nextUrl);
      } catch {}
    }

    function setTrayOpen(open) {
      isTrayOpen = Boolean(open);
      if (isTrayOpen) hideLoupe();
      trayEl?.classList.toggle("is-open", isTrayOpen);
      trayEl?.setAttribute("aria-hidden", String(!isTrayOpen));
      trayBtn?.setAttribute("aria-expanded", String(isTrayOpen));
      if (isTrayOpen) {
        document.body.classList.remove("watch-idle");
        thumbBtns[currentChapterIdx]?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      }
    }

    function stepChapter(delta) {
      const next = Math.max(0, Math.min(WATCH_CHAPTERS.length - 1, currentChapterIdx + delta));
      loadYouTubeAt(WATCH_CHAPTERS[next].sec, true);
    }

    WATCH_CHAPTERS.forEach((ch, idx) => {
      const pct = (ch.sec / FILM_DURATION) * 100;

      if (scrubMarkersEl) {
        const notch = document.createElement("button");
        notch.type = "button";
        notch.className = "watch-notch";
        notch.style.left = `${pct.toFixed(2)}%`;
        notch.setAttribute("aria-label", `Jump to ${ch.tc}`);
        notch.addEventListener("pointerenter", () => showLoupeAt(ch.sec, ch.img));
        notch.addEventListener("focus", () => showLoupeAt(ch.sec, ch.img));
        notch.addEventListener("pointerdown", (e) => e.stopPropagation());
        notch.addEventListener("click", (e) => {
          e.stopPropagation();
          loadYouTubeAt(ch.sec, true);
        });
        scrubMarkersEl.append(notch);
        notchBtns.push(notch);
      }

      if (trayStrip) {
        const thumb = document.createElement("button");
        thumb.type = "button";
        thumb.className = "watch-thumb";
        thumb.setAttribute("role", "option");
        thumb.setAttribute("aria-selected", String(idx === 0));
        thumb.setAttribute("aria-label", `Jump to ${ch.tc}`);
        const img = document.createElement("img");
        img.src = ch.img;
        img.alt = "";
        img.loading = "lazy";
        img.decoding = "async";
        const tc = document.createElement("span");
        tc.className = "watch-thumb-tc";
        tc.textContent = ch.tc;
        thumb.append(img, tc);
        thumb.addEventListener("click", () => loadYouTubeAt(ch.sec, true));
        trayStrip.append(thumb);
        thumbBtns.push(thumb);
      }
    });

    function ratioFromPointer(e) {
      if (!scrubTrack) return 0;
      const r = scrubTrack.getBoundingClientRect();
      return Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
    }

    scrubTrack?.addEventListener("pointermove", (e) => {
      const ratio = ratioFromPointer(e);
      if (scrubHover) scrubHover.style.transform = `scaleX(${ratio.toFixed(4)})`;
      const sec = ratio * FILM_DURATION;
      if (isDragging) syncTimelineUI(sec, false);
      showLoupeAt(sec);
    });

    scrubTrack?.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      isDragging = true;
      scrubTrack.classList.add("is-dragging");
      try {
        scrubTrack.setPointerCapture(e.pointerId);
      } catch {}
      const sec = ratioFromPointer(e) * FILM_DURATION;
      syncTimelineUI(sec, false);
      showLoupeAt(sec);
    });

    const endScrubDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      scrubTrack?.classList.remove("is-dragging");
      try {
        scrubTrack?.releasePointerCapture(e.pointerId);
      } catch {}
      const sec = Math.round(ratioFromPointer(e) * FILM_DURATION);
      loadYouTubeAt(sec, true);
      hideLoupe();
    };

    scrubTrack?.addEventListener("pointerup", endScrubDrag);
    scrubTrack?.addEventListener("pointercancel", endScrubDrag);

    scrubWrap?.addEventListener("pointerleave", hideLoupe);
    scrubWrap?.addEventListener("focusout", (e) => {
      if (!scrubWrap.contains(e.relatedTarget)) hideLoupe();
    });

    prevBtn?.addEventListener("click", () => stepChapter(-1));
    nextBtn?.addEventListener("click", () => stepChapter(1));
    trayBtn?.addEventListener("click", () => setTrayOpen(!isTrayOpen));

    dimBtn?.addEventListener("click", () => {
      const dimmed = document.body.classList.toggle("watch-dimmed");
      dimBtn.setAttribute("aria-pressed", String(dimmed));
    });

    backLink?.addEventListener("click", (e) => {
      if (REDUCED_MOTION || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      const href = backLink.getAttribute("href") || "/";
      document.body.classList.add("watch-leaving");
      window.setTimeout(() => {
        window.location.href = href;
      }, 200);
    });

    window.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepChapter(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepChapter(1);
      } else if (e.key === "l" || e.key === "L") {
        dimBtn?.click();
      } else if (e.key === "c" || e.key === "C") {
        setTrayOpen(!isTrayOpen);
      } else if (e.key === "Escape") {
        if (isTrayOpen) setTrayOpen(false);
        else if (document.body.classList.contains("watch-dimmed")) dimBtn?.click();
      }
    });

    if (FINE_POINTER && !REDUCED_MOTION) {
      const resetIdle = () => {
        document.body.classList.remove("watch-idle");
        window.clearTimeout(idleTimer);
        idleTimer = window.setTimeout(() => {
          if (!isTrayOpen && !isDragging) {
            document.body.classList.add("watch-idle");
          }
        }, 3600);
      };
      window.addEventListener("pointermove", resetIdle, { passive: true });
      window.addEventListener("pointerdown", resetIdle, { passive: true });
      window.addEventListener("keydown", resetIdle, { passive: true });
      resetIdle();
    }

    if (window.matchMedia("(max-width: 768px)").matches) {
      setTrayOpen(true);
    }

    function parseTimeParam(raw) {
      if (!raw) return 0;
      const clean = String(raw).trim().toLowerCase();
      if (/^\d+(\.\d+)?s?$/.test(clean)) {
        return Math.floor(parseFloat(clean));
      }
      const colonMatch = clean.match(/^(\d+):(\d{1,2})$/);
      if (colonMatch) {
        return Number(colonMatch[1]) * 60 + Number(colonMatch[2]);
      }
      const hmsMatch = clean.match(/^(?:(\d+)m)?(?:(\d+)s?)?$/);
      if (hmsMatch && (hmsMatch[1] || hmsMatch[2])) {
        return Number(hmsMatch[1] || 0) * 60 + Number(hmsMatch[2] || 0);
      }
      return 0;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const initialSec = parseTimeParam(urlParams.get("t"));
    if (initialSec > 0) {
      loadYouTubeAt(initialSec, false);
    } else {
      syncTimelineUI(0, false);
    }

    if (hasGSAP && !REDUCED_MOTION) {
      const enterTl = window.gsap.timeline();
      enterTl
        .fromTo(
          ".watch-gate",
          { scale: 0.968, opacity: 0, filter: "blur(5px)" },
          {
            scale: 1,
            opacity: 1,
            filter: "blur(0px)",
            duration: 0.7,
            ease: EASE_SNAP,
            clearProps: "transform,filter,opacity",
          },
          0,
        )
        .fromTo(
          "[data-watch-chrome]",
          { y: 8, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            stagger: 0.06,
            ease: EASE_GLIDE,
            clearProps: "transform,opacity",
          },
          0.16,
        );
    }
    return;
  }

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
              duration: 0.78,
              stagger: { amount: 0.14, from: "center" },
              ease: "power2.inOut",
            },
            0.78,
          )
          .to(
            introBg,
            { opacity: 0, duration: 0.72, ease: "power2.inOut" },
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

  const SCENE_DATA = [
    {
      num: "01",
      tc: "00:01",
      sec: 1,
      img: "src/media/scenes/s01-brief-faces.webp",
      title: "Classroom brief",
      quip: "Nodding politely. Retaining nothing.",
      size: "medium",
      sizeLabel: "Medium Close-Up",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Eye-level three-shot catches the exact second everyone pretends to understand the brief.",
    },
    {
      num: "02",
      tc: "00:03",
      sec: 3,
      img: "src/media/scenes/s02-brief-screen.webp",
      title: "Assignment slide",
      quip: "There goes the weekend.",
      size: "wide",
      sizeLabel: "Wide Shot",
      angle: "low",
      angleLabel: "Low Angle",
      why: "Silhouetted low-angle wide shot makes one PowerPoint slide feel like a boss fight.",
    },
    {
      num: "03",
      tc: "00:06",
      sec: 6,
      img: "src/media/scenes/s03-watch.webp",
      title: "5:44 AM watch",
      quip: "5:44 AM. Nobody asked for this.",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "high",
      angleLabel: "High Angle",
      why: "Cold blue dawn light and a tight f/2.8 macro prove we actually woke up early once.",
    },
    {
      num: "04",
      tc: "00:12",
      sec: 12,
      img: "src/media/scenes/s04-calendar.webp",
      title: "Red deadline",
      quip: "Red ink adds zero extra hours.",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "high",
      angleLabel: "High Angle",
      why: "High desk angle turns circling one date into a low-budget thriller.",
    },
    {
      num: "05",
      tc: "00:14",
      sec: 14,
      img: "src/media/scenes/s05-abyss.webp",
      title: "Bedroom void",
      quip: "Ten minutes of staring at nothing.",
      size: "medium",
      sizeLabel: "Medium Shot",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Cold window daylight against one warm lamp splits the frame cleanly in half.",
    },
    {
      num: "06",
      tc: "00:17",
      sec: 17,
      img: "src/media/scenes/s06-stove-flame.webp",
      title: "Gas burner spark",
      quip: "Action-movie flame for instant noodles.",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "low",
      angleLabel: "Low Angle",
      why: "Burner-level extreme close-up makes boiling water look wildly overqualified.",
    },
    {
      num: "07",
      tc: "00:18",
      sec: 18,
      img: "src/media/scenes/s07-noodles.webp",
      title: "Boiling noodles",
      quip: "Fine dining on a student budget.",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "birdseye",
      angleLabel: "Birds-Eye",
      why: "Flat 90 degree birds-eye framing treats ninety-cent noodles like a cooking show.",
    },
    {
      num: "08",
      tc: "00:21",
      sec: 21,
      img: "src/media/scenes/s08-dumbbell.webp",
      title: "Four reps",
      quip: "Four reps. Call it a workout.",
      size: "medium",
      sizeLabel: "Medium Close-Up",
      angle: "low",
      angleLabel: "Low Angle",
      why: "Inverted low angle sells the delusion of lifting a dumbbell four times and quitting.",
    },
    {
      num: "09",
      tc: "00:25",
      sec: 25,
      img: "src/media/scenes/s09-brainstorm.webp",
      title: "Group brainstorm",
      quip: "Three laptops open. Zero ideas.",
      size: "wide",
      sizeLabel: "Wide Shot",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Backlit wide shot frames the whole team aggressively thinking about nothing.",
    },
    {
      num: "10",
      tc: "00:28",
      sec: 28,
      img: "src/media/scenes/s10-foosball-wide.webp",
      title: "Foosball break",
      quip: "Five-minute break. Emotionally forty.",
      size: "wide",
      sizeLabel: "Wide Shot",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Wide window-grid framing documents the exact moment the schedule died.",
    },
    {
      num: "11",
      tc: "00:31",
      sec: 31,
      img: "src/media/scenes/s11-foosball-macro.webp",
      title: "Red striker",
      quip: "Losing badly, but in f/2.8.",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Shallow depth of field gives a plastic foosball man more focus than our assignment.",
    },
    {
      num: "12",
      tc: "00:36",
      sec: 36,
      img: "src/media/scenes/s12-desk-pen.webp",
      title: "Desk reset",
      quip: "Panic kicked in. Grabbed a pen.",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "high",
      angleLabel: "High Angle",
      why: "High angle marks the sudden switch from stalling to actually making a film.",
    },
    {
      num: "13",
      tc: "00:41",
      sec: 41,
      img: "src/media/scenes/s13-pen-nib.webp",
      title: "Pen nib macro",
      quip: "Unnecessary cinema for a cheap pen.",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "low",
      angleLabel: "Low Angle",
      why: "Paper-level macro shoots a regular ballpoint like an anime sword draw.",
    },
    {
      num: "14",
      tc: "00:44",
      sec: 44,
      img: "src/media/scenes/s14-shotlist-focus.webp",
      title: "Shot list focus",
      quip: "Wrote a list. Prayed it worked.",
      size: "ecu",
      sizeLabel: "Extreme Close-Up",
      angle: "pov",
      angleLabel: "POV / OTS",
      why: "Shallow rack focus lands straight on the paper shot list from the writer's POV.",
    },
    {
      num: "15",
      tc: "00:50",
      sec: 50,
      img: "src/media/scenes/s15-plant.webp",
      title: "Sunlit plant",
      quip: "Booked the whole room for this plant.",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Golden-hour backlight gives the montage two seconds to breathe before edit chaos.",
    },
    {
      num: "16",
      tc: "00:52",
      sec: 52,
      img: "src/media/scenes/s16-phone-rig.webp",
      title: "Monitor POV",
      quip: "Filming a camera filming us.",
      size: "medium",
      sizeLabel: "Medium Close-Up",
      angle: "pov",
      angleLabel: "POV / OTS",
      why: "Frame inside a frame shows the real rig setup without pretending we had a big crew.",
    },
    {
      num: "17",
      tc: "00:56",
      sec: 56,
      img: "src/media/scenes/s17-laptop-close.webp",
      title: "Laptop snap",
      quip: "One dramatic lid shut into editing.",
      size: "closeup",
      sizeLabel: "Close-Up",
      angle: "low",
      angleLabel: "Low Angle",
      why: "Table-height low angle turns closing a laptop into the hard cut into post.",
    },
    {
      num: "18",
      tc: "01:01",
      sec: 61,
      img: "src/media/scenes/s18-resolve.webp",
      title: "DaVinci scopes",
      quip: "Twelve nodes to fix one lamp.",
      size: "medium",
      sizeLabel: "Medium Close-Up",
      angle: "eye",
      angleLabel: "Eye Level",
      why: "Eye-level monitor shot shows the real Resolve wheels and RGB scopes doing heavy lifting.",
    },
    {
      num: "19",
      tc: "01:05",
      sec: 65,
      img: "src/media/scenes/s19-finale.webp",
      title: "High-five finale",
      quip: "Somehow submitted before midnight.",
      size: "wide",
      sizeLabel: "Wide Shot",
      angle: "birdseye",
      angleLabel: "Birds-Eye",
      why: "Full overhead wide leaves clean room for the depth-masked red ROUTINE title.",
    },
  ];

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

      const tapCue = document.createElement("span");
      tapCue.className = "nf-poster-tap";
      tapCue.setAttribute("aria-hidden", "true");
      tapCue.append(makeSymbolIcon("ico-play", "ico-play"));

      overlay.append(top, title, drawer);
      link.append(img, scrim, tapCue, overlay);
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

  const ATLAS_CONFIG = {
    size: [
      { key: "wide", label: "Wide Shot", count: 4, heading: "Wide Shots (4)", note: "Shows the whole room right before productivity leaves it." },
      { key: "medium", label: "Medium", count: 5, heading: "Medium Shots (5)", note: "Blank stares, fake confidence, and four questionable dumbbell reps." },
      { key: "closeup", label: "Close-Up", count: 5, heading: "Close-Ups (5)", note: "Cheap everyday objects treated like museum pieces." },
      { key: "ecu", label: "Extreme Close-Up", count: 5, heading: "Extreme Close-Ups (5)", note: "A Tamron 17-70mm f/2.8 way too close to things that do not deserve it." },
    ],
    angle: [
      { key: "birdseye", label: "Birds-Eye", count: 2, heading: "Birds-Eye (2)", note: "Dead-center 90 degree overhead for cheap noodles and a rare win." },
      { key: "high", label: "High Angle", count: 3, heading: "High Angle (3)", note: "Looking down on bad alarms, worse deadlines, and zero plans." },
      { key: "low", label: "Low Angle", count: 5, heading: "Low & Inverted (5)", note: "Camera on the floor so a ballpoint pen looks vaguely heroic." },
      { key: "eye", label: "Eye Level", count: 7, heading: "Eye Level (7)", note: "Honest documentary height for stalling, losing, and color grading." },
      { key: "pov", label: "POV / OTS", count: 2, heading: "POV & OTS (2)", note: "Right behind the pen nib and straight through our own camera rig." },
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

  function showSpotlightScene(item, animate = true, force = false) {
    if (!item || (!force && currentSpotScene && currentSpotScene.num === item.num && animate)) return;
    currentSpotScene = item;

    const primaryText = atlasMode === "size" ? item.sizeLabel : item.angleLabel;
    const secondaryText = atlasMode === "size" ? item.angleLabel : item.sizeLabel;

    if (animate && !REDUCED_MOTION) {
      if (spotPrimary) decodeTelemetry(spotPrimary, primaryText, 0.36);
      if (spotAngle) decodeTelemetry(spotAngle, secondaryText, 0.38);
      if (spotTc) decodeTelemetry(spotTc, item.tc, 0.34);
    } else {
      if (spotPrimary) spotPrimary.textContent = primaryText;
      if (spotAngle) spotAngle.textContent = secondaryText;
      if (spotTc) spotTc.textContent = item.tc;
    }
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

      prevImg.alt = "";
      prevImg.setAttribute("aria-hidden", "true");
      nextImg.src = item.img;
      nextImg.alt = `${item.title} (${item.sizeLabel}, ${item.angleLabel})`;
      nextImg.removeAttribute("aria-hidden");

      if (animate && hasGSAP && !REDUCED_MOTION) {
        triggerPrismFlash(spotStageEl, 0.56);
        prevImg.classList.remove("is-active");
        prevImg.classList.add("is-under");
        nextImg.classList.remove("is-under");
        nextImg.classList.add("is-active");

        window.gsap.to(prevImg, {
          xPercent: -3,
          opacity: 0.25,
          duration: 0.52,
          ease: EASE_GLIDE,
          overwrite: "auto",
        });

        window.gsap.fromTo(
          nextImg,
          { clipPath: "inset(0% 0% 0% 100%)", xPercent: 3, scale: 1.035, opacity: 0.78 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            xPercent: 0,
            scale: 1,
            opacity: 1,
            duration: 0.56,
            ease: EASE_GLIDE,
            overwrite: "auto",
            onComplete: () => {
              prevImg.classList.remove("is-under");
              window.gsap.set(prevImg, { clearProps: "clipPath,transform,opacity" });
              window.gsap.set(nextImg, { clearProps: "clipPath,transform,opacity" });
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
      showSpotlightScene(matches[0], animate, animate);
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

  const pillarCards = Array.from(document.querySelectorAll("[data-pillar-card]"));
  const pillarBtns = Array.from(document.querySelectorAll("[data-pillar-btn]"));
  const stillImgs = Array.from(document.querySelectorAll("[data-still]"));
  const stillMetaEl = document.querySelector("[data-still-meta]");
  const stillBox = document.querySelector("[data-still-box]");
  const stillNextBtn = document.querySelector("[data-still-next]");
  const craftStageEl = document.querySelector("[data-stage-reveal]");

  const PILLAR_META = [
    "01 / 04  00:06  5:44 AM WATCH MACRO",
    "02 / 04  00:17  STOVE SPARK FOLEY",
    "03 / 04  01:05  BIG RED TITLE LOCK",
    "04 / 04  01:01  RESOLVE COLOR SPIRAL",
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
      decodeTelemetry(stillMetaEl, PILLAR_META[idx] || PILLAR_META[0], 0.4);
    }

    const prevImg = stillImgs[prevIdx];
    const nextImg = stillImgs[idx];
    if (nextImg && hasGSAP && !REDUCED_MOTION) {
      triggerPrismFlash(craftStageEl, 0.54);
      stillImgs.forEach((img, i) => {
        if (i !== prevIdx && i !== idx) {
          img.classList.remove("is-active", "is-under");
          window.gsap.set(img, { clearProps: "clipPath,transform,opacity" });
        }
      });

      if (prevImg) {
        prevImg.classList.remove("is-active");
        prevImg.classList.add("is-under");
        window.gsap.to(prevImg, {
          xPercent: -3,
          opacity: 0.25,
          duration: 0.48,
          ease: EASE_GLIDE,
          overwrite: "auto",
        });
      }

      nextImg.classList.remove("is-under");
      nextImg.classList.add("is-active");
      window.gsap.fromTo(
        nextImg,
        { clipPath: "inset(0% 0% 0% 100%)", xPercent: 3, scale: 1.035, opacity: 0.78 },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          xPercent: 0,
          scale: 1,
          opacity: 1,
          duration: 0.54,
          ease: EASE_GLIDE,
          overwrite: "auto",
          onComplete: () => {
            if (prevImg) {
              prevImg.classList.remove("is-under");
              window.gsap.set(prevImg, { clearProps: "clipPath,transform,opacity" });
            }
            window.gsap.set(nextImg, { clearProps: "clipPath,transform,opacity" });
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

  const cyclePillarStill = () => {
    setActivePillar((activePillar + 1) % pillarBtns.length);
  };

  stillBox?.addEventListener("click", cyclePillarStill);
  stillNextBtn?.addEventListener("click", cyclePillarStill);

  const copySpecsBtn = document.querySelector("[data-copy-specs]");
  if (copySpecsBtn) {
    const specText = [
      "ROUTINE | Technical Metadata & Post-Production Specs",
      "Duration: 1 minute 8 seconds (01:08, 1,701 frames)",
      "Resolution & Aspect Ratio: 3840 x 2160 (4K UHD), 16:9",
      "Frame Rate: 25 fps Constant Frame Rate",
      "Audio Config: Stereo (2.0), 48 kHz, 320 kbps AAC-LC (8.9 LU LRA, -4.4 dB peak)",
      "File Format & Container: .MP4 (MPEG-4 Part 14, mp42)",
      "Video & Audio Codec: H.264 (AVC) Main Profile + AAC-LC (57.1 Mbps)",
      "Master File Size: 465.7 MB (488,317,680 bytes)",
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
      if (labelSpan) labelSpan.textContent = ok ? "Copied!" : "Copy specs";
      copySpecsBtn.classList.toggle("is-copied", ok);
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        if (labelSpan) labelSpan.textContent = "Copy specs";
        copySpecsBtn.classList.remove("is-copied");
      }, 2000);
    });
  }

  const qaDrawer = document.querySelector("[data-qa-drawer]");
  const qaToggle = document.querySelector("[data-qa-toggle]");
  const qaPanel = document.querySelector("[data-qa-panel]");
  if (qaDrawer && qaToggle && qaPanel) {
    qaToggle.addEventListener("click", () => {
      const nextOpen = !qaDrawer.classList.contains("is-open");
      qaDrawer.classList.toggle("is-open", nextOpen);
      qaToggle.setAttribute("aria-expanded", String(nextOpen));
      qaPanel.hidden = !nextOpen;
      if (nextOpen && hasGSAP && !REDUCED_MOTION) {
        window.gsap.fromTo(
          qaPanel.querySelectorAll(".qa-block"),
          { y: 10, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.34,
            stagger: 0.05,
            ease: EASE_SNAP,
            clearProps: "transform,opacity",
          },
        );
      }
      if (hasST) window.ScrollTrigger.refresh();
    });
  }

  function initCinemaReveals() {
    if (!hasGSAP || !hasST || REDUCED_MOTION) return;

    const mm = window.gsap.matchMedia();

    mm.add("(min-width: 1px)", () => {
      const splitInstances = [];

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

      document.querySelectorAll("[data-scramble]").forEach((el) => {
        const finalText = el.textContent || "";
        window.ScrollTrigger.create({
          trigger: el,
          start: "top 90%",
          once: true,
          onEnter: () => decodeTelemetry(el, finalText, 0.38),
        });
      });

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

      const footerWord = document.querySelector("[data-footer-scrub]");
      if (footerWord) {
        window.gsap.fromTo(
          footerWord,
          { yPercent: 100, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.68,
            ease: EASE_SNAP,
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: ".footer-monument",
              start: "top 94%",
              once: true,
            },
          },
        );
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
