/* =========================================================
   MYRA AI — script.js
   Modular, extensible frontend logic.
   ========================================================= */

/* ---------------------------------------------------------
   0. CONFIGURATION
   Fill these in when connecting real services.
   --------------------------------------------------------- */
const MYRA_CONFIG = {
  // Real MYRA AI API endpoint. Never put secret keys here —
  // route requests through your own backend.
  API_ENDPOINT: "", // e.g. "https://api.myra.ai/v1/chat"

  // Path/URL to the actual MYRA Windows installer.
  // Point this at your hosted .exe (e.g. a CDN or /downloads/ path).
  // Left pointing at the file that ships alongside this site by default.
  MYRA_EXE_URL: "./downloads/MYRAA-Setup-1_0_0.exe",
  MYRA_EXE_NAME: "MYRAA-Setup-1_0_0.exe",

  // Custom protocol for "Launch MYRA" once a registered protocol handler
  // exists in the desktop app (e.g. "myra://open"). Leave blank to always
  // fall back to downloading the installer.
  LAUNCH_PROTOCOL: "",

  SITE_NAME: "MYRA AI",
};

/* ---------------------------------------------------------
   Utilities
   --------------------------------------------------------- */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouch = window.matchMedia("(hover: none), (pointer: coarse)").matches;

function toast(message) {
  let el = $("#toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("show"), 2600);
}

/* ---------------------------------------------------------
   1. NAVBAR — sticky blur + mobile menu
   --------------------------------------------------------- */
(function initNavbar() {
  const navbar = $("#navbar");
  const onScroll = () => navbar.classList.toggle("scrolled", window.scrollY > 12);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const hamburger = $("#hamburger");
  const mobileMenu = $("#mobile-menu");
  const setMenu = (open) => {
    hamburger.classList.toggle("open", open);
    hamburger.setAttribute("aria-expanded", String(open));
    mobileMenu.classList.toggle("open", open);
    mobileMenu.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";
  };
  hamburger.addEventListener("click", () => setMenu(!hamburger.classList.contains("open")));
  $$(".mobile-link, .mobile-actions a").forEach((a) =>
    a.addEventListener("click", () => setMenu(false))
  );
})();

/* ---------------------------------------------------------
   2. SCROLL REVEAL — IntersectionObserver
   --------------------------------------------------------- */
(function initReveal() {
  const items = $$("[data-reveal]");
  if (!("IntersectionObserver" in window) || prefersReducedMotion) {
    items.forEach((el) => el.classList.add("in-view"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
  );
  items.forEach((el) => io.observe(el));
})();

/* ---------------------------------------------------------
   3. BACKGROUND FX — starfield + particles + mouse glow
   --------------------------------------------------------- */
(function initBackgroundFX() {
  const glow = $("#cursor-glow");
  let gx = window.innerWidth / 2,
    gy = window.innerHeight * 0.4,
    tx = gx,
    ty = gy;

  window.addEventListener(
    "pointermove",
    (e) => {
      tx = e.clientX;
      ty = e.clientY;
    },
    { passive: true }
  );

  function tickGlow() {
    gx += (tx - gx) * 0.08;
    gy += (ty - gy) * 0.08;
    glow.style.transform = `translate(${gx}px, ${gy}px) translate(-50%,-50%)`;
    requestAnimationFrame(tickGlow);
  }
  if (!prefersReducedMotion) requestAnimationFrame(tickGlow);

  // Starfield
  const starsCanvas = $("#fx-stars");
  const sctx = starsCanvas.getContext("2d");
  // Particles (drifting glowing dots + occasional light beam)
  const particlesCanvas = $("#fx-particles");
  const pctx = particlesCanvas.getContext("2d");

  let stars = [];
  let particles = [];
  let W, H, DPR;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    [starsCanvas, particlesCanvas].forEach((c) => {
      c.width = W * DPR;
      c.height = H * DPR;
      c.style.width = W + "px";
      c.style.height = H + "px";
    });
    sctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    pctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    seed();
  }

  function seed() {
    const starCount = Math.round((W * H) / 9000);
    stars = Array.from({ length: Math.min(starCount, 220) }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.2 + 0.2,
      tw: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.015 + 0.005,
    }));

    const pCount = isTouch ? 18 : 36;
    const palette = ["#00E5FF", "#7B61FF", "#FF3EA5"];
    particles = Array.from({ length: pCount }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.8 + 0.6,
      vx: (Math.random() - 0.5) * 0.15,
      vy: (Math.random() - 0.5) * 0.15,
      color: palette[Math.floor(Math.random() * palette.length)],
      alpha: Math.random() * 0.5 + 0.2,
    }));
  }

  function drawStars() {
    sctx.clearRect(0, 0, W, H);
    stars.forEach((s) => {
      s.tw += s.speed;
      const alpha = 0.35 + Math.sin(s.tw) * 0.3;
      sctx.beginPath();
      sctx.fillStyle = `rgba(220,235,255,${Math.max(alpha, 0.05)})`;
      sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      sctx.fill();
    });
  }

  function drawParticles() {
    pctx.clearRect(0, 0, W, H);
    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < -10) p.x = W + 10;
      if (p.x > W + 10) p.x = -10;
      if (p.y < -10) p.y = H + 10;
      if (p.y > H + 10) p.y = -10;

      pctx.beginPath();
      pctx.fillStyle = p.color;
      pctx.globalAlpha = p.alpha;
      pctx.shadowColor = p.color;
      pctx.shadowBlur = 8;
      pctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      pctx.fill();
      pctx.globalAlpha = 1;
      pctx.shadowBlur = 0;
    });
  }

  let raf;
  function loop() {
    drawStars();
    drawParticles();
    raf = requestAnimationFrame(loop);
  }

  window.addEventListener("resize", () => {
    clearTimeout(resize._t);
    resize._t = setTimeout(resize, 150);
  });

  resize();
  if (!prefersReducedMotion) {
    loop();
  } else {
    drawStars();
    drawParticles();
  }
})();

/* ---------------------------------------------------------
   4. CUSTOM CURSOR — desktop only
   --------------------------------------------------------- */
(function initCursor() {
  if (isTouch) return;
  const dot = $("#cursor-dot");
  const ring = $("#cursor-ring");
  let rx = 0,
    ry = 0,
    tx = 0,
    ty = 0;

  window.addEventListener(
    "pointermove",
    (e) => {
      dot.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%,-50%)`;
      tx = e.clientX;
      ty = e.clientY;
    },
    { passive: true }
  );

  function tick() {
    rx += (tx - rx) * 0.18;
    ry += (ty - ry) * 0.18;
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  const interactive = "a, button, input, textarea, select, [data-tilt], .feature-card";
  document.addEventListener("pointerover", (e) => {
    if (e.target.closest(interactive)) ring.classList.add("expand");
  });
  document.addEventListener("pointerout", (e) => {
    if (e.target.closest(interactive)) ring.classList.remove("expand");
  });
})();

/* ---------------------------------------------------------
   5. CARD TILT — 3D hover tilt
   --------------------------------------------------------- */
(function initTilt() {
  if (isTouch || prefersReducedMotion) return;
  $$("[data-tilt]").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(700px) rotateX(${-py * 8}deg) rotateY(${px * 8}deg) translateY(-4px)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
})();

/* ---------------------------------------------------------
   6. MAGNETIC BUTTONS + RIPPLE
   --------------------------------------------------------- */
(function initButtonFX() {
  if (!isTouch && !prefersReducedMotion) {
    $$("[data-magnetic]").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = `translate(${x * 0.18}px, ${y * 0.3}px)`;
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.transform = "";
      });
    });
  }

  $$(".btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const rect = btn.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      const size = Math.max(rect.width, rect.height);
      ripple.style.width = ripple.style.height = size + "px";
      ripple.style.left = e.clientX - rect.left - size / 2 + "px";
      ripple.style.top = e.clientY - rect.top - size / 2 + "px";
      btn.appendChild(ripple);
      setTimeout(() => ripple.remove(), 650);
    });
  });
})();

/* ---------------------------------------------------------
   7. MYRA CORE — connecting lines to floating labels
   --------------------------------------------------------- */
(function initCoreLines() {
  const stage = $(".core-stage");
  const connectors = $("#core-connectors");
  if (!stage || !connectors) return;

  function draw() {
    const nodes = $$(".core-node", stage);
    connectors.innerHTML = "";
    nodes.forEach((node) => {
      const xPct = parseFloat(node.style.getPropertyValue("--x")) / 100;
      const yPct = parseFloat(node.style.getPropertyValue("--y")) / 100;
      const x2 = xPct * 640;
      const y2 = yPct * 640;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", 320);
      line.setAttribute("y1", 320);
      line.setAttribute("x2", x2);
      line.setAttribute("y2", y2);
      connectors.appendChild(line);
    });
  }
  draw();
  window.addEventListener("resize", () => {
    clearTimeout(draw._t);
    draw._t = setTimeout(draw, 200);
  });
})();

/* ---------------------------------------------------------
   8. CHAT — demo responses, structured for real API later
   --------------------------------------------------------- */
(function initChat() {
  const messages = $("#chatMessages");
  const input = $("#chatInput");
  const sendBtn = $("#chatSend");
  const micBtn = $("#chatMic");
  const clearBtn = $("#clearChat");
  if (!messages) return;

  const demoReplies = [
    "I can help automate that — want me to set up a workflow?",
    "Here's a quick summary based on what you've shared so far.",
    "I've noted that. Should I schedule a reminder for it?",
    "Got it. I can draft a first version now if you'd like.",
    "That's within my current capabilities — let's break it into steps.",
    "I'm a demo response right now, but this is exactly where a real MYRA reply will appear.",
  ];

  function addMessage(text, who = "ai") {
    const row = document.createElement("div");
    row.className = `msg msg-${who}`;
    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.textContent = text;
    row.appendChild(bubble);
    messages.appendChild(row);
    messages.scrollTop = messages.scrollHeight;
    return row;
  }

  function showTyping() {
    const row = document.createElement("div");
    row.className = "msg msg-ai msg-typing";
    row.innerHTML = `<div class="msg-bubble"><span></span><span></span><span></span></div>`;
    messages.appendChild(row);
    messages.scrollTop = messages.scrollHeight;
    return row;
  }

  /**
   * sendToMyraAPI — placeholder for the real MYRA backend.
   * Replace the demo timeout below with a real fetch to MYRA_CONFIG.API_ENDPOINT.
   * Example:
   *   const res = await fetch(MYRA_CONFIG.API_ENDPOINT, {
   *     method: "POST",
   *     headers: { "Content-Type": "application/json" },
   *     body: JSON.stringify({ message: userText })
   *   });
   *   const data = await res.json();
   *   return data.reply;
   */
  function sendToMyraAPI(userText) {
    return new Promise((resolve) => {
      const delay = 700 + Math.random() * 700;
      setTimeout(() => {
        const reply = demoReplies[Math.floor(Math.random() * demoReplies.length)];
        resolve(reply);
      }, delay);
    });
  }

  async function handleSend() {
    const text = input.value.trim();
    if (!text) return;
    addMessage(text, "user");
    input.value = "";

    const typingRow = showTyping();
    const reply = await sendToMyraAPI(text);
    typingRow.remove();
    addMessage(reply, "ai");
  }

  sendBtn.addEventListener("click", handleSend);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleSend();
  });

  clearBtn.addEventListener("click", () => {
    messages.innerHTML = "";
    addMessage("Hello. I'm MYRA. How can I assist you today?", "ai");
  });

  // Mic button reuses the Web Speech API helper defined in section 9.
  micBtn.addEventListener("click", () => {
    startSpeechRecognition({
      onResult: (transcript) => {
        input.value = transcript;
      },
      onStart: () => micBtn.classList.add("listening"),
      onEnd: () => micBtn.classList.remove("listening"),
      onUnsupported: () => toast("Speech recognition isn't supported in this browser."),
    });
  });
})();

/* ---------------------------------------------------------
   9. VOICE ASSISTANT — Web Speech API (graceful fallback)
   --------------------------------------------------------- */
const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;

function startSpeechRecognition({ onResult, onStart, onEnd, onUnsupported }) {
  if (!SpeechRecognitionAPI) {
    onUnsupported && onUnsupported();
    return null;
  }
  const recognition = new SpeechRecognitionAPI();
  recognition.lang = "en-US";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => onStart && onStart();
  recognition.onend = () => onEnd && onEnd();
  recognition.onerror = () => onEnd && onEnd();
  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    onResult && onResult(transcript);
  };

  try {
    recognition.start();
  } catch (err) {
    onUnsupported && onUnsupported();
  }
  return recognition;
}

(function initVoiceAssistant() {
  const btn = $("#voiceBtn");
  const stateEl = $("#voiceState");
  const hintEl = $("#voiceHint");
  const wave = $("#voiceWave");
  if (!btn) return;

  let active = false;
  let recognition = null;

  function setState(state) {
    btn.classList.remove("listening", "thinking", "speaking");
    wave.classList.remove("active");

    if (state === "listening") {
      btn.classList.add("listening");
      wave.classList.add("active");
      stateEl.textContent = "LISTENING...";
      hintEl.textContent = "Speak now — MYRA is listening.";
    } else if (state === "thinking") {
      btn.classList.add("thinking");
      stateEl.textContent = "THINKING...";
      hintEl.textContent = "Processing what you said.";
    } else if (state === "speaking") {
      btn.classList.add("speaking");
      wave.classList.add("active");
      stateEl.textContent = "MYRA SPEAKING...";
      hintEl.textContent = "Playing MYRA's response.";
    } else {
      stateEl.textContent = "READY";
      hintEl.textContent = "Tap the orb and speak to MYRA.";
    }
  }

  btn.addEventListener("click", () => {
    if (active) {
      recognition && recognition.stop();
      active = false;
      setState("ready");
      btn.setAttribute("aria-pressed", "false");
      return;
    }

    active = true;
    btn.setAttribute("aria-pressed", "true");
    recognition = startSpeechRecognition({
      onStart: () => setState("listening"),
      onResult: (transcript) => {
        setState("thinking");
        setTimeout(() => {
          setState("speaking");
          hintEl.textContent = `Heard: "${transcript}"`;
          setTimeout(() => {
            setState("ready");
            active = false;
            btn.setAttribute("aria-pressed", "false");
          }, 1800);
        }, 900);
      },
      onEnd: () => {
        if (stateEl.textContent === "LISTENING...") {
          setState("ready");
          active = false;
          btn.setAttribute("aria-pressed", "false");
        }
      },
      onUnsupported: () => {
        active = false;
        btn.setAttribute("aria-pressed", "false");
        stateEl.textContent = "UNAVAILABLE";
        hintEl.textContent = "Voice recognition isn't supported in this browser.";
        toast("Speech recognition isn't supported here — try Chrome or Edge.");
      },
    });
  });
})();

/* ---------------------------------------------------------
   10. AUTOMATION CENTER — cards with Run / Edit / Pause
   --------------------------------------------------------- */
(function initAutomationCenter() {
  const grid = $("#automationGrid");
  if (!grid) return;

  const automations = [
    { name: "Send Email", desc: "Auto-draft and send emails based on triggers you define.", icon: "✉" },
    { name: "Schedule Task", desc: "Queue a task for MYRA to run at a set time.", icon: "◷" },
    { name: "Web Automation", desc: "Let MYRA fill forms and navigate sites for you.", icon: "◈" },
    { name: "File Management", desc: "Sort, rename, and organize files automatically.", icon: "▤" },
    { name: "Notifications", desc: "Get pinged the moment something needs attention.", icon: "◉" },
    { name: "AI Processing", desc: "Run documents or data through MYRA's reasoning core.", icon: "✦" },
  ];

  grid.innerHTML = automations
    .map(
      (a, i) => `
    <article class="automation-card" data-reveal data-index="${i}">
      <div class="feature-icon" aria-hidden="true" style="font-size:1.3rem;">${a.icon}</div>
      <h3>${a.name}</h3>
      <p>${a.desc}</p>
      <span class="automation-status" data-status>ACTIVE</span>
      <div class="automation-actions">
        <button type="button" data-action="run">Run</button>
        <button type="button" data-action="edit">Edit</button>
        <button type="button" data-action="pause">Pause</button>
      </div>
    </article>`
    )
    .join("");

  // Re-observe newly injected reveal items.
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            io.unobserve(entry.target);
          }
        }),
      { threshold: 0.15 }
    );
    $$("[data-reveal]", grid).forEach((el) => io.observe(el));
  } else {
    $$("[data-reveal]", grid).forEach((el) => el.classList.add("in-view"));
  }

  grid.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const card = btn.closest(".automation-card");
    const statusEl = card.querySelector("[data-status]");
    const name = card.querySelector("h3").textContent;
    const action = btn.dataset.action;

    if (action === "run") {
      statusEl.textContent = "RUNNING…";
      toast(`Running "${name}"…`);
      setTimeout(() => (statusEl.textContent = "ACTIVE"), 1400);
    } else if (action === "pause") {
      const paused = statusEl.textContent === "PAUSED";
      statusEl.textContent = paused ? "ACTIVE" : "PAUSED";
      toast(`${name} ${paused ? "resumed" : "paused"}.`);
    } else if (action === "edit") {
      toast(`Editing "${name}" — connect this to your workflow builder.`);
    }
  });
})();

/* ---------------------------------------------------------
   11. SCHEDULER — localStorage-backed task list
   --------------------------------------------------------- */
(function initScheduler() {
  const form = $("#taskForm");
  const list = $("#taskList");
  const empty = $("#taskEmpty");
  const saveBtn = $("#saveTasksBtn");
  if (!form) return;

  const STORAGE_KEY = "myra_tasks";
  const loadTasks = () => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  };
  const persist = (tasks) => localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));

  function formatMeta(task) {
    const date = new Date(`${task.date}T${task.time || "00:00"}`);
    const dateStr = isNaN(date) ? task.date : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    const timeStr = task.time
      ? new Date(`1970-01-01T${task.time}`).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
      : "";
    return [dateStr, timeStr, task.repeat].filter(Boolean).join(" · ");
  }

  function render() {
    const tasks = loadTasks();
    empty.style.display = tasks.length ? "none" : "block";
    list.innerHTML = tasks
      .map(
        (t, i) => `
      <li class="task-item" data-i="${i}">
        <div class="task-main">
          <span class="task-name">${escapeHTML(t.name)}</span>
          <span class="task-meta">${escapeHTML(formatMeta(t))}${t.action ? " · " + escapeHTML(t.action) : ""}</span>
        </div>
        <button type="button" aria-label="Delete task">✕</button>
      </li>`
      )
      .join("");
  }

  function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str ?? "";
    return div.innerHTML;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const task = {
      name: $("#taskName").value.trim(),
      desc: $("#taskDesc").value.trim(),
      date: $("#taskDate").value,
      time: $("#taskTime").value,
      repeat: $("#taskRepeat").value,
      action: $("#taskAction").value,
    };
    if (!task.name || !task.date || !task.time) return;

    const tasks = loadTasks();
    tasks.unshift(task);
    persist(tasks);
    render();
    form.reset();
    toast(`Task "${task.name}" created.`);
  });

  saveBtn.addEventListener("click", () => {
    persist(loadTasks());
    toast("Tasks saved.");
  });

  list.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const li = btn.closest(".task-item");
    const i = Number(li.dataset.i);
    const tasks = loadTasks();
    tasks.splice(i, 1);
    persist(tasks);
    render();
  });

  render();
})();

/* ---------------------------------------------------------
   12. DESKTOP DOWNLOAD — MYRA_EXE_URL config-driven
   --------------------------------------------------------- */
(function initDesktopDownload() {
  const downloadBtn = $("#downloadBtn");
  const launchBtn = $("#launchBtn");
  const meta = $("#downloadMeta");
  const note = $("#downloadNote");
  if (!downloadBtn) return;

  const hasExe = Boolean(MYRA_CONFIG.MYRA_EXE_URL);
  meta.textContent = hasExe ? `${MYRA_CONFIG.MYRA_EXE_NAME} · Windows 10/11` : "Installer not configured yet";
  if (!hasExe) {
    note.textContent = "Set MYRA_CONFIG.MYRA_EXE_URL in script.js to enable downloads.";
  }

  downloadBtn.addEventListener("click", () => {
    if (!hasExe) {
      toast("No installer configured yet.");
      return;
    }
    const a = document.createElement("a");
    a.href = MYRA_CONFIG.MYRA_EXE_URL;
    a.download = MYRA_CONFIG.MYRA_EXE_NAME || "";
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast("Downloading MYRA for Windows…");
  });

  launchBtn.addEventListener("click", () => {
    // A browser cannot execute a downloaded .exe directly. If a custom
    // protocol handler is registered by the desktop app, try it first;
    // otherwise fall back to downloading the installer.
    if (MYRA_CONFIG.LAUNCH_PROTOCOL) {
      window.location.href = MYRA_CONFIG.LAUNCH_PROTOCOL;
      toast("Trying to open MYRA on your desktop…");
    } else {
      toast("MYRA isn't installed yet — starting the download instead.");
      downloadBtn.click();
    }
  });
})();

/* ---------------------------------------------------------
   13. DASHBOARD PREVIEW — animated bar chart + counter
   --------------------------------------------------------- */
(function initDashboard() {
  const chart = $("#dashChart");
  const counter = $(".dash-counter");
  if (chart) {
    const bars = 24;
    chart.innerHTML = Array.from({ length: bars })
      .map(() => `<span style="height:${8 + Math.random() * 92}%"></span>`)
      .join("");
  }

  if (counter && "IntersectionObserver" in window) {
    const target = parseInt(counter.dataset.count, 10) || 0;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCount(counter, target);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.6 }
    );
    io.observe(counter);
  } else if (counter) {
    counter.textContent = counter.dataset.count;
  }

  function animateCount(el, target) {
    if (prefersReducedMotion) {
      el.textContent = target;
      return;
    }
    const duration = 1100;
    const start = performance.now();
    function step(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(eased * target);
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
})();

/* ---------------------------------------------------------
   14. LOGIN placeholder + footer modal links
   --------------------------------------------------------- */
(function initMisc() {
  const loginBtn = $("#loginBtn");
  if (loginBtn) {
    loginBtn.addEventListener("click", () => toast("Login isn't wired up in this preview yet."));
  }
  $$("[data-modal]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      toast(`${link.textContent} page coming soon.`);
    });
  });
})();

/* ---------------------------------------------------------
   15. Active nav-link highlighting on scroll
   --------------------------------------------------------- */
(function initActiveNav() {
  const sections = $$("main section[id]");
  const links = $$(".nav-link");
  if (!sections.length || !("IntersectionObserver" in window)) return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          links.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === `#${id}`));
        }
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((s) => io.observe(s));
})();
