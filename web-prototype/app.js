// Little Tusk – web prototype
// A baby elephant walks a long journey while you focus.

(() => {
  // ---------- Content ----------
  // Regions, landmarks, sightings, growth stages and scenery come from
  // content.js, generated from the mobile app (mobile/scripts/sync-web-prototype.js).
  const { REGIONS, STOPS, SIGHTINGS, AGES, SCENERY, NAP_CARD, WEATHERS, WEATHER_THOUGHTS, cloudXml, snowGroundXml, leafXml, GUST_XML } = window.LT;

  const WALK_THOUGHTS = ["Step by step 🐾", "I can smell water…", "We're doing great!", "Hmm hmm hmm 🎵", "Almost there?", "Look, a butterfly!", "Keep going, I'm with you"];
  const walkThoughts = () => [...WALK_THOUGHTS, ...(WEATHER_THOUGHTS[state.settings.weather] || [])];
  const POKE_THOUGHTS = ["Boop! 🎶", "Hi! Walk with me?", "Hehe, that tickles", "Where are we going today?", "I love you 🩷"];

  // ---------- State ----------
  const STORE_KEY = "littletusk.v1";
  const defaults = {
    name: "Pebble",
    totalMin: 0,
    sessions: 0,
    naps: 0,
    book: [],
    welcomed: false,
    settings: { focus: 25, brk: 5, sound: true, demo: false, weather: "clear", ambient: true },
  };
  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        return { ...defaults, ...s, settings: { ...defaults.settings, ...(s.settings || {}) } };
      }
    } catch (e) { /* storage unavailable */ }
    return structuredClone(defaults);
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  // Runtime
  let phase = "idle"; // idle | focus | break | sleeping
  let endAt = 0, durMs = 0, tickId = null, thoughtId = null, quitArmed = null;

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);
  const app = $("app"), scene = $("scene"), calf = $("calf"), calfWrap = $("calfWrap");
  const timerEl = $("timer"), modeLabel = $("modeLabel"), ringFill = $("ringFill");
  const btnStart = $("btnStart"), btnQuit = $("btnQuit"), btnSkipBreak = $("btnSkipBreak");
  const durations = $("durations"), landmark = $("landmark"), bubble = $("bubble"), toast = $("sceneToast");

  const unitMs = () => (state.settings.demo ? 1000 : 60000);
  const fill = (s) => s.replaceAll("{name}", state.name);

  // ---------- Journey helpers ----------
  function stopAt(pos) {
    let prev = STOPS[0], next = null;
    for (const s of STOPS) { if (s.at <= pos) prev = s; else { next = s; break; } }
    return { prev, next };
  }
  function ageFor(min) {
    let a = AGES[0];
    for (const x of AGES) if (min >= x.at) a = x;
    return a;
  }
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // ---------- Scenery (paper cut-out tiles from content.js) ----------
  const url = (svg) => `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;

  let currentRegion = null;
  function setRegion(region) {
    if (region === currentRegion) return;
    currentRegion = region;
    scene.dataset.region = region;
    scene.style.setProperty("--sky", REGIONS[region].sky);
    const t = SCENERY[region];
    $("layerFar").style.backgroundImage = url(t.far.xml);
    $("layerMid").style.backgroundImage = url(t.mid.xml);
    $("layerGround").style.backgroundImage = url(t.ground.xml);
  }

  // ---------- Weather ----------
  // Paper rain, snow and wind drawn over whichever region the calf is in.
  // Shapes come from content.js (shared with the Android app).
  const rand = (a, b) => a + Math.random() * (b - a);
  function piece(cls, style, bg) {
    const el = document.createElement("div");
    el.className = cls;
    Object.entries(style).forEach(([k, v]) => el.style.setProperty(k, v));
    if (bg) el.style.backgroundImage = url(bg);
    return el;
  }
  function clouds(into, color, count, secs) {
    for (let i = 0; i < count; i++) {
      const s = 1.3 - (i % 3) * 0.2;
      into.appendChild(piece("w-cloud", { top: 10 + (i % 3) * 34 + "px", width: 124 * s + "px", height: 44 * s + "px", "--d": secs + i * 7 + "s", "--delay": -i * (secs / count) + "s" }, cloudXml(color)));
    }
  }
  function renderWeather() {
    const w = state.settings.weather;
    const back = $("weatherBack"), front = $("weatherFront");
    back.innerHTML = ""; front.innerHTML = "";
    $("btnWeather").textContent = (WEATHERS.find((x) => x.id === w) || WEATHERS[0]).icon;
    if (w === "rainy") {
      back.appendChild(piece("w-tint", { background: "rgba(70,92,125,.22)" }));
      clouds(back, "#b6c0cc", 4, 30);
      for (let i = 0; i < 7; i++) back.appendChild(piece("w-ripple", { left: rand(0, 88) + "%", bottom: rand(6, 50) + "px", "--d": rand(1.2, 2) + "s", "--delay": -rand(0, 2) + "s" }));
      for (let i = 0; i < 46; i++) front.appendChild(piece("w-drop", { left: rand(0, 120) + "%", height: rand(12, 22) + "px", "--d": rand(0.6, 0.95) + "s", "--delay": -rand(0, 1) + "s" }));
    } else if (w === "snowy") {
      back.appendChild(piece("w-tint", { background: "rgba(232,240,250,.38)" }));
      clouds(back, "#f3f6fa", 3, 50);
      back.appendChild(piece("w-snowground", {}, snowGroundXml(400)));
      for (let i = 0; i < 38; i++) {
        const size = rand(4, 10) + "px";
        front.appendChild(piece("w-flake", { left: rand(0, 100) + "%", width: size, height: size, "--sway": rand(10, 28) + "px", "--d": rand(6, 12) + "s", "--delay": -rand(0, 12) + "s" }));
      }
    } else if (w === "windy") {
      clouds(back, "#fffaf0", 3, 14);
      for (let i = 0; i < 5; i++) back.appendChild(piece("w-gust", { top: rand(12, 67) + "%", "--d": rand(2.4, 3.8) + "s", "--delay": -rand(0, 3) + "s" }, GUST_XML));
      const colors = ["#6fae5e", "#e0a03a", "#d9733f", "#9cc06a"];
      for (let i = 0; i < 10; i++) front.appendChild(piece("w-leaf", { top: rand(15, 85) + "%", "--lift": rand(20, 60) + "px", "--d": rand(2.6, 4.8) + "s", "--delay": -rand(0, 4.8) + "s" }, leafXml(colors[i % colors.length])));
    }
  }

  // Looping weather sounds (same files as the Android app), only while the page is visible.
  const AMBIENT = { rainy: ["sounds/rain.wav", 0.45], windy: ["sounds/wind.wav", 0.6], snowy: ["sounds/snow.wav", 0.5] };
  const ambientPlayers = {};
  function updateAmbient() {
    const w = state.settings.weather;
    const want = state.settings.sound && state.settings.ambient && !document.hidden && AMBIENT[w] ? w : null;
    Object.entries(ambientPlayers).forEach(([k, a]) => { if (k !== want) a.pause(); });
    if (!want) return;
    let a = ambientPlayers[want];
    if (!a) {
      a = ambientPlayers[want] = new Audio(AMBIENT[want][0]);
      a.loop = true;
      a.volume = AMBIENT[want][1];
    }
    // Browsers only allow sound after the first tap, so this also runs on every tap.
    if (a.paused) a.play().catch(() => {});
  }
  document.addEventListener("pointerdown", updateAmbient);

  function renderWeatherSheet() {
    $("weatherGrid").innerHTML = WEATHERS.map((w) =>
      `<button class="weather-card ${w.id === state.settings.weather ? "active" : ""}" data-weather="${w.id}"><span class="w-icon">${w.icon}</span><b>${w.label}</b><small>${w.hint}</small></button>`).join("");
    $("inpAmbient").checked = state.settings.ambient;
  }

  // ---------- Sound (Web Audio, no files) ----------
  let actx = null;
  function ctx() {
    if (!state.settings.sound) return null;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      return actx;
    } catch (e) { return null; }
  }
  // A soft two-note kalimba "hello" (replaced the old trumpet).
  function hello() {
    const c = ctx(); if (!c) return;
    [[783.99, 0], [1046.5, 0.13]].forEach(([fr, at]) => {
      const t = c.currentTime + at;
      [[1, 0.2, 1.1], [2, 0.07, 0.5], [5.4, 0.035, 0.15]].forEach(([mult, peak, len]) => {
        const o = c.createOscillator(), g = c.createGain();
        o.type = "sine"; o.frequency.value = fr * mult;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + len + 0.05);
      });
    });
  }
  function chime() {
    const c = ctx(); if (!c) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((fr, i) => {
      const t = c.currentTime + i * 0.12, o = c.createOscillator(), g = c.createGain();
      o.type = "sine"; o.frequency.value = fr;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.95);
    });
  }
  function splashSound() {
    const c = ctx(); if (!c) return;
    const len = c.sampleRate * 0.35, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; f.type = "bandpass"; f.frequency.value = 1400; f.Q.value = 0.8; g.gain.value = 0.5;
    src.connect(f); f.connect(g); g.connect(c.destination); src.start();
  }

  // ---------- Little animations ----------
  let bubbleTimer = null;
  function say(text, ms = 2600) {
    bubble.textContent = text;
    bubble.classList.add("show");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove("show"), ms);
  }
  let toastTimer = null;
  function showToast(text, ms = 3200) {
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), ms);
  }
  function poke() {
    calf.classList.remove("poke"); void calf.getBBox(); calf.classList.add("poke");
    setTimeout(() => calf.classList.remove("poke"), 1000);
  }
  function splash() {
    const g = $("drops"), NS = "http://www.w3.org/2000/svg";
    const drops = [];
    for (let i = 0; i < 18; i++) {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("class", "drop");
      c.setAttribute("r", 2 + Math.random() * 3);
      g.appendChild(c);
      drops.push({ el: c, x: 222, y: 92, vx: 1 + Math.random() * 3.5, vy: -5 - Math.random() * 4 });
    }
    let frames = 0;
    (function step() {
      frames++;
      for (const d of drops) {
        d.vy += 0.35; d.x += d.vx; d.y += d.vy;
        d.el.setAttribute("cx", d.x); d.el.setAttribute("cy", d.y);
        d.el.style.opacity = Math.max(0, 1 - frames / 55);
      }
      if (frames < 55) requestAnimationFrame(step);
      else drops.forEach((d) => d.el.remove());
    })();
  }
  function celebrate() {
    app.classList.remove("celebrate"); void app.offsetWidth; app.classList.add("celebrate");
    setTimeout(() => app.classList.remove("celebrate"), 1600);
  }
  function showLandmark(emoji) {
    landmark.style.transition = "none";
    landmark.style.right = "";
    landmark.classList.remove("show");
    landmark.textContent = emoji;
    void landmark.offsetWidth;
    landmark.style.transition = "";
    landmark.classList.add("show");
  }
  function landmarkLeave() {
    if (!landmark.classList.contains("show")) return;
    landmark.style.transition = "right 4s linear";
    landmark.style.right = "calc(100% + 60px)";
    setTimeout(() => {
      landmark.style.transition = "none";
      landmark.classList.remove("show");
      landmark.style.right = "";
    }, 4100);
  }

  // ---------- Rendering ----------
  const fmt = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };

  function renderHeader() {
    $("calfName").textContent = state.name;
    const age = ageFor(state.totalMin);
    $("calfAge").textContent = `${age.label} · ${REGIONS[stopAt(state.totalMin).prev.region].name}`;
    calfWrap.style.setProperty("--grow", age.grow);
  }

  function renderTrail(extra = 0) {
    const pos = state.totalMin + extra;
    const { prev, next } = stopAt(pos);
    $("trailHere").textContent = `${prev.emoji} ${prev.name}`;
    if (next) {
      const pct = ((pos - prev.at) / (next.at - prev.at)) * 100;
      $("trailNext").textContent = `${next.emoji} ${next.name} · ${Math.max(1, Math.ceil(next.at - pos))} min`;
      $("trailFill").style.width = pct + "%";
      $("trailDot").style.left = pct + "%";
    } else {
      $("trailNext").textContent = "Journey complete 🎉";
      $("trailFill").style.width = "100%";
      $("trailDot").style.left = "100%";
    }
    setRegion(prev.region);
  }

  function todayKey(d = new Date()) { return d.toISOString().slice(0, 10); }

  function renderStats() {
    const today = state.book.filter((b) => b.type === "walk" && b.date.slice(0, 10) === todayKey()).length;
    $("statsLine").textContent = `🐾 ${today} walk${today === 1 ? "" : "s"} today · ${state.totalMin} min walked together`;
  }

  function renderIdleTimer() {
    timerEl.textContent = fmt(state.settings.focus * 60000);
    ringFill.style.width = "0%";
    [...durations.children].forEach((b) => b.classList.toggle("active", +b.dataset.min === state.settings.focus));
  }

  function setPhase(p) {
    phase = p;
    app.classList.toggle("walking", p === "focus");
    app.classList.toggle("sleeping", p === "sleeping");
    app.classList.toggle("break", p === "break");
    btnStart.classList.toggle("hidden", p === "focus" || p === "break");
    btnQuit.classList.toggle("hidden", p !== "focus");
    btnSkipBreak.classList.toggle("hidden", p !== "break");
    durations.classList.toggle("hidden", p === "focus" || p === "break");
    btnStart.textContent = p === "sleeping" ? `Wake ${state.name} & walk` : "Start walking";
    if (p === "idle") modeLabel.textContent = "Ready when you are";
    if (p === "sleeping") modeLabel.textContent = `${state.name} is napping on the path`;
    if (p === "focus") modeLabel.textContent = `Walking with ${state.name} · stay focused`;
    if (p === "break") modeLabel.textContent = `Break time · tap ${state.name} to splash 💦`;
    if (p === "idle" || p === "sleeping") { renderIdleTimer(); document.title = "Little Tusk"; }
  }

  // ---------- Timer flow ----------
  function startFocus() {
    const min = state.settings.focus;
    durMs = min * unitMs();
    endAt = Date.now() + durMs;
    setPhase("focus");
    landmarkLeave();
    const { next } = stopAt(state.totalMin);
    showToast(next ? `${state.name} sets off toward ${next.name} ${next.emoji}` : `${state.name} goes for a happy wander`);
    clearInterval(tickId); tickId = setInterval(tick, 200);
    clearInterval(thoughtId);
    thoughtId = setInterval(() => { if (phase === "focus") say(pick(walkThoughts())); }, state.settings.demo ? 7000 : 90000);
    tick();
  }

  function startBreak() {
    durMs = state.settings.brk * unitMs();
    endAt = Date.now() + durMs;
    setPhase("break");
    clearInterval(tickId); tickId = setInterval(tick, 200);
    tick();
  }

  function tick() {
    const left = endAt - Date.now();
    const done = 1 - Math.max(0, left) / durMs;
    timerEl.textContent = fmt(left);
    ringFill.style.width = done * 100 + "%";
    document.title = `${fmt(left)} · Little Tusk`;
    if (phase === "focus") renderTrail(state.settings.focus * done);
    if (left <= 0) {
      clearInterval(tickId);
      if (phase === "focus") completeFocus();
      else if (phase === "break") endBreak();
    }
  }

  function completeFocus() {
    clearInterval(thoughtId);
    const min = state.settings.focus;
    const before = state.totalMin;
    state.totalMin += min;
    state.sessions += 1;
    const reached = STOPS.filter((s) => s.at > before && s.at <= state.totalMin);
    const region = stopAt(state.totalMin).prev.region;
    const [sText, sEmoji] = pick(SIGHTINGS[region]);
    const now = new Date().toISOString();
    const walk = { type: "walk", date: now, min, region, sight: sText, emoji: sEmoji };
    state.book.push(walk);
    reached.forEach((s) => state.book.push({ type: "stop", date: now, stopId: s.id }));
    const ageBefore = ageFor(before).label, ageAfter = ageFor(state.totalMin).label;
    const newRegion = stopAt(before).prev.region !== region ? REGIONS[region] : null;
    save();

    app.classList.remove("walking");
    phase = "reward";
    modeLabel.textContent = "Walk complete! 🎉";
    btnQuit.classList.add("hidden");
    renderTrail(); renderHeader(); renderStats();
    showLandmark(reached.length ? reached[reached.length - 1].emoji : sEmoji);
    celebrate(); chime(); setTimeout(hello, 450);
    if (navigator.vibrate) navigator.vibrate([60, 40, 60]);

    const card = reached.length ? postcardHTML({ type: "stop", date: now, stopId: reached[reached.length - 1].id }, true) : postcardHTML(walk, true);
    const { next } = stopAt(state.totalMin);
    let extra = "";
    const banner = newRegion ? `<div class="new-region" style="background-color:${newRegion.card}"><small>NEW REGION</small>Welcome to ${newRegion.name}!</div>` : "";
    if (reached.length) extra += `<p class="sheet-sub">🎉 New place reached! Saved in your Memory Book.</p>`;
    else extra += `<p class="sheet-sub">On the way, ${state.name} saw ${sText} ${sEmoji}</p>`;
    if (ageBefore !== ageAfter) extra += `<p class="sheet-sub">🎂 ${state.name} grew up a little: now a <b>${ageAfter}</b>!</p>`;
    if (next) extra += `<p class="sheet-sub">Next stop: ${next.emoji} ${next.name} in ${next.at - state.totalMin} min</p>`;
    $("rewardBody").innerHTML = `<h2>+${min} minutes walked 🐾</h2>${banner}${card}${extra}`;
    setTimeout(() => openSheet("sheetReward"), 900);
  }

  function endBreak() {
    setPhase("idle");
    showToast(`${state.name} is ready for another walk`);
    hello();
  }

  function quit() {
    if (!quitArmed) {
      btnQuit.textContent = "Tap again to give up";
      say("Are we stopping? 🥺");
      quitArmed = setTimeout(() => { quitArmed = null; btnQuit.textContent = "Give up"; }, 3000);
      return;
    }
    clearTimeout(quitArmed); quitArmed = null; btnQuit.textContent = "Give up";
    clearInterval(tickId); clearInterval(thoughtId);
    const walked = Math.floor(((Date.now() - (endAt - durMs)) / unitMs()));
    state.naps += 1;
    state.book.push({ type: "nap", date: new Date().toISOString(), min: walked });
    save();
    setPhase("sleeping");
    bubble.classList.remove("show");
    renderTrail(); renderStats();
    showToast(`${state.name} got sleepy and lay down on the path 💤`);
  }

  // ---------- Postcards / sheets ----------
  function fmtDate(iso) {
    return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  }
  function postcardHTML(e, big = false) {
    const cls = `postcard ${big ? "big" : ""}`;
    if (e.type === "stop") {
      const s = STOPS.find((x) => x.id === e.stopId);
      return `<div class="${cls}" style="background-color:${REGIONS[s.region].card}"><span class="stamp">${REGIONS[s.region].short}</span>
        <div class="pc-emoji">${s.emoji}</div>
        <div><div class="pc-title">${s.name}</div><div class="pc-note">${fill(s.note)}</div><div class="pc-meta">${fmtDate(e.date)} · Landmark</div></div></div>`;
    }
    if (e.type === "walk") {
      return `<div class="${cls}" style="background-color:${REGIONS[e.region].card}"><span class="stamp">${REGIONS[e.region].short}</span>
        <div class="pc-emoji">${e.emoji}</div>
        <div><div class="pc-title">Saw ${e.sight}</div><div class="pc-note">${e.min}-minute walk through ${REGIONS[e.region].name}</div><div class="pc-meta">${fmtDate(e.date)}</div></div></div>`;
    }
    return `<div class="${cls}" style="background-color:${NAP_CARD}"><div class="pc-emoji">💤</div>
      <div><div class="pc-title">Nap on the path</div><div class="pc-note">${state.name} got sleepy after ${e.min} min. Next time!</div><div class="pc-meta">${fmtDate(e.date)}</div></div></div>`;
  }

  function renderBook() {
    const grid = $("bookGrid");
    if (!state.book.length) { grid.innerHTML = `<div class="empty">No memories yet.<br/>Finish your first walk with ${state.name} 🐘</div>`; return; }
    grid.innerHTML = [...state.book].reverse().map((e) => postcardHTML(e)).join("");
  }

  function renderJourney() {
    $("journeySub").textContent = `${state.name} has walked ${state.totalMin} minutes with you across ${STOPS.filter((s) => s.at <= state.totalMin).length} of ${STOPS.length} places.`;
    const cur = stopAt(state.totalMin).prev.id;
    let html = "", lastRegion = null;
    for (const s of STOPS) {
      if (s.region !== lastRegion) { html += `<div class="region-title">${REGIONS[s.region].name}</div>`; lastRegion = s.region; }
      const locked = s.at > state.totalMin;
      html += `<div class="stop ${locked ? "locked" : ""} ${s.id === cur ? "current" : ""}">
        <div class="s-emoji">${locked ? "🔒" : s.emoji}</div>
        <div><div class="s-name">${s.name}</div><div class="s-min">${locked ? `${s.at - state.totalMin} more minutes` : s.id === cur ? `${state.name} is here` : "Visited ✓"}</div></div></div>`;
    }
    $("journeyList").innerHTML = html;
  }

  function openSheet(id) {
    $("backdrop").classList.remove("hidden");
    $(id).classList.remove("hidden");
  }
  function closeSheets() {
    $("backdrop").classList.add("hidden");
    document.querySelectorAll(".sheet").forEach((s) => s.classList.add("hidden"));
    if (phase === "reward") startBreak();
  }

  // ---------- Events ----------
  btnStart.addEventListener("click", () => { ctx(); startFocus(); });
  btnQuit.addEventListener("click", quit);
  btnSkipBreak.addEventListener("click", () => { clearInterval(tickId); endBreak(); });
  $("btnRewardOk").addEventListener("click", closeSheets);

  durations.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    state.settings.focus = +b.dataset.min; save(); renderIdleTimer();
  });

  calfWrap.addEventListener("click", () => {
    if (phase === "sleeping") { say("zzz… five more minutes…"); return; }
    if (phase === "focus") { say(pick(walkThoughts())); return; }
    if (phase === "break") { poke(); splash(); splashSound(); say(pick(["Splash! 💦", "Wheee!", "Cool water!", "Again! Again!"]), 1500); return; }
    poke(); hello(); say(pick(POKE_THOUGHTS));
  });

  $("btnBook").addEventListener("click", () => { renderBook(); openSheet("sheetBook"); });
  $("btnJourney").addEventListener("click", () => { renderJourney(); openSheet("sheetJourney"); });
  $("btnWeather").addEventListener("click", () => { renderWeatherSheet(); openSheet("sheetWeather"); });
  $("weatherGrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-weather]"); if (!b) return;
    state.settings.weather = b.dataset.weather; save();
    renderWeather(); renderWeatherSheet(); updateAmbient();
  });
  $("inpAmbient").addEventListener("change", (e) => { state.settings.ambient = e.target.checked; save(); updateAmbient(); });
  $("btnSettings").addEventListener("click", () => {
    $("inpName").value = state.name;
    $("inpBreak").value = state.settings.brk;
    $("inpSound").checked = state.settings.sound;
    $("inpDemo").checked = state.settings.demo;
    openSheet("sheetSettings");
  });
  document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", closeSheets));
  $("backdrop").addEventListener("click", () => { if (!$("sheetWelcome").classList.contains("hidden")) return; closeSheets(); });

  $("inpName").addEventListener("change", (e) => { state.name = e.target.value.trim() || "Pebble"; save(); renderHeader(); setPhase(phase === "focus" || phase === "break" ? phase : phase); });
  $("inpBreak").addEventListener("change", (e) => { state.settings.brk = Math.min(30, Math.max(1, +e.target.value || 5)); save(); });
  $("inpSound").addEventListener("change", (e) => { state.settings.sound = e.target.checked; save(); updateAmbient(); });
  $("inpDemo").addEventListener("change", (e) => { state.settings.demo = e.target.checked; save(); });
  $("btnReset").addEventListener("click", () => {
    if (!confirm(`Reset all of ${state.name}'s progress and memories?`)) return;
    state = structuredClone(defaults); state.welcomed = true; save(); location.reload();
  });

  $("btnWelcomeGo").addEventListener("click", () => {
    state.name = $("inpWelcomeName").value.trim() || "Pebble";
    state.welcomed = true; save();
    closeSheets(); renderHeader(); setPhase("idle");
    poke(); hello(); say(`Hi! I'm ${state.name} 🩷`, 3000);
  });

  document.addEventListener("visibilitychange", () => {
    updateAmbient();
    if (!document.hidden && phase === "focus") setTimeout(() => say("You're back! I kept walking 🐾"), 300);
  });

  // ---------- Boot ----------
  renderWeather();
  renderHeader(); renderTrail(); renderStats(); setPhase("idle");
  showLandmark(stopAt(state.totalMin).prev.emoji);
  if (!state.welcomed) openSheet("sheetWelcome");
})();
