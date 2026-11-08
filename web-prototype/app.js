// Little Tusk – web prototype
// A baby elephant walks a long journey while you focus.

(() => {
  // ---------- Content ----------
  const REGIONS = {
    kerala: { name: "Kerala Forest", short: "KERALA" },
    thai: { name: "Thai Riverlands", short: "THAILAND" },
    serengeti: { name: "Serengeti", short: "SERENGETI" },
  };

  // `at` = total focus minutes needed to reach this stop
  const STOPS = [
    { id: "nursery", name: "Nursery Clearing", region: "kerala", at: 0, emoji: "🌿", note: "Where {name}'s long walk began." },
    { id: "banana", name: "Banana Grove", region: "kerala", at: 25, emoji: "🍌", note: "{name} ate one banana. Then six more." },
    { id: "waterfall", name: "Misty Waterfall", region: "kerala", at: 60, emoji: "💦", note: "{name} stood under the spray and trumpeted." },
    { id: "teak", name: "Old Teak Tree", region: "kerala", at: 110, emoji: "🌳", note: "The best back-scratching tree in India." },
    { id: "lotus", name: "Lotus Pond", region: "thai", at: 170, emoji: "🌸", note: "{name} tried to smell every single lotus." },
    { id: "temple", name: "Riverside Temple", region: "thai", at: 240, emoji: "🏯", note: "Quiet bells, warm stones, a long nap." },
    { id: "bridge", name: "Bamboo Bridge", region: "thai", at: 320, emoji: "🎋", note: "It creaked. {name} crossed anyway. Brave!" },
    { id: "acacia", name: "Acacia Shade", region: "serengeti", at: 420, emoji: "🦒", note: "A giraffe shared the shade with {name}." },
    { id: "waterhole", name: "Great Waterhole", region: "serengeti", at: 530, emoji: "🦛", note: "Mud bath with the hippos. Best day ever." },
    { id: "kili", name: "Kilimanjaro View", region: "serengeti", at: 660, emoji: "🏔️", note: "{name} saw snow on a mountain for the first time." },
  ];

  const SIGHTINGS = {
    kerala: [["a kingfisher", "🐦"], ["a peacock showing off", "🦚"], ["monsoon puddles", "🌧️"], ["a sleepy sloth bear", "🐻"], ["a giant jackfruit", "🍈"], ["a shy deer", "🦌"]],
    thai: [["a lazy water buffalo", "🐃"], ["floating lanterns", "🏮"], ["a gecko on a wall", "🦎"], ["a mango tree", "🥭"], ["a long-tail boat", "🛶"], ["a sleepy cat", "🐈"]],
    serengeti: [["zebras in a line", "🦓"], ["a lion yawning", "🦁"], ["pink flamingos", "🦩"], ["a busy dung beetle", "🐞"], ["a baobab tree", "🌳"], ["a meerkat lookout", "🐿️"]],
  };

  const AGES = [
    { at: 0, label: "Newborn calf", grow: 0.92 },
    { at: 120, label: "Wobbly calf", grow: 1.0 },
    { at: 300, label: "Playful calf", grow: 1.07 },
    { at: 600, label: "Young elephant", grow: 1.14 },
  ];

  const WALK_THOUGHTS = ["Step by step 🐾", "I can smell water…", "We're doing great!", "Hmm hmm hmm 🎵", "Almost there?", "Look, a butterfly!", "Keep going, I'm with you"];
  const POKE_THOUGHTS = ["Prrrrr! 🎺", "Hi! Walk with me?", "Hehe, that tickles", "Where are we going today?", "I love you 🩷"];

  // ---------- State ----------
  const STORE_KEY = "littletusk.v1";
  const defaults = {
    name: "Pebble",
    totalMin: 0,
    sessions: 0,
    naps: 0,
    book: [],
    welcomed: false,
    settings: { focus: 25, brk: 5, sound: true, demo: false },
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

  // ---------- Scenery tiles (paper cut-out) ----------
  // Each layer is a repeating SVG tile. Every shape is wrapped in the paper
  // filter (grain + soft drop shadow) so it looks like layered craft paper.
  // Shapes that span the tile run past both edges so the tiles join seamlessly.
  const url = (svg) => `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  const PAPER = `<defs><filter id='p' x='-10%' y='-25%' width='120%' height='150%'>
    <feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' seed='5' result='n'/>
    <feColorMatrix in='n' type='matrix' values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .28 0 0 0 -.08' result='nn'/>
    <feComposite in='nn' in2='SourceAlpha' operator='in' result='t'/>
    <feMerge result='m'><feMergeNode in='SourceGraphic'/><feMergeNode in='t'/></feMerge>
    <feDropShadow in='m' dx='0' dy='3' stdDeviation='2.4' flood-color='#5a3b1c' flood-opacity='.35'/>
  </filter></defs>`;
  const svg = (w, h, body) => `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${PAPER}${body}</svg>`;
  const cut = (inner) => `<g filter='url(#p)'>${inner}</g>`;

  // A zig-zag "hand-cut" ridge that starts and ends at the same height
  function ridge(w, h, base, amp, step, color, seed) {
    let d = `M-30 ${base} L0 ${base}`;
    for (let x = step, i = 0; x < w; x += step, i++) d += ` L${x} ${base - amp * (((i * 7 + seed) % 5) / 4)}`;
    d += ` L${w} ${base} L${w + 30} ${base} L${w + 30} ${h + 20} L-30 ${h + 20}Z`;
    return cut(`<path d='${d}' fill='${color}'/>`);
  }
  // A soft rolling paper hill that also matches at both edges
  function roll(w, h, base, amp, color) {
    return cut(`<path d='M-30 ${base} L0 ${base} Q${w / 4} ${base - amp} ${w / 2} ${base} Q${(3 * w) / 4} ${base + amp} ${w} ${base} L${w + 30} ${base} L${w + 30} ${h + 20} L-30 ${h + 20}Z' fill='${color}'/>`);
  }
  function lollipop(x, base, r, dark, light) {
    return cut(`<rect x='${x - 4}' y='${base - r * 2.2}' width='8' height='${r * 2.2}' rx='2' fill='#8a5a3a'/>`) +
      cut(`<circle cx='${x}' cy='${base - r * 2.3}' r='${r}' fill='${dark}'/>`) +
      cut(`<circle cx='${x}' cy='${base - r * 2.3}' r='${r * .58}' fill='${light}'/>`);
  }
  function palm(x, base, hgt) {
    const top = base - hgt;
    let leaves = "";
    [-150, -115, -70, -35, 10, 200].forEach((a, i) => {
      leaves += cut(`<path d='M0 0 Q22 -13 46 -2 Q22 4 0 0Z' fill='${i % 2 ? "#3f8a5a" : "#56a06c"}' transform='translate(${x} ${top}) rotate(${a})'/>`);
    });
    return cut(`<path d='M${x - 4} ${base} Q${x + 6} ${base - hgt / 2} ${x - 2} ${top} L${x + 4} ${top} Q${x + 12} ${base - hgt / 2} ${x + 5} ${base}Z' fill='#9a6a45'/>`) + leaves;
  }
  function pine(x, base, s) {
    return cut(`<rect x='${x - 3}' y='${base - 20 * s}' width='6' height='${20 * s}' fill='#8a5a3a'/>`) +
      cut(`<path d='M${x} ${base - 92 * s} L${x + 26 * s} ${base - 38 * s} L${x - 26 * s} ${base - 38 * s}Z' fill='#2f7a4f'/>`) +
      cut(`<path d='M${x} ${base - 70 * s} L${x + 32 * s} ${base - 18 * s} L${x - 32 * s} ${base - 18 * s}Z' fill='#3f8a5a'/>`);
  }
  function bamboo(x, base) {
    let out = "";
    [0, 14, 28].forEach((dx, i) => {
      const top = base - 120 + i * 16;
      out += cut(`<rect x='${x + dx}' y='${top}' width='10' height='${base - top}' rx='3' fill='${i === 1 ? "#a9cf7c" : "#93bf6c"}'/>`);
      for (let y = top + 24; y < base - 6; y += 26) out += `<rect x='${x + dx}' y='${y}' width='10' height='3' fill='#6f9a50'/>`;
      out += cut(`<path d='M0 0 Q14 -8 30 -1 Q14 3 0 0Z' fill='#7fae5c' transform='translate(${x + dx + 6} ${top + 10}) rotate(-20)'/>`);
    });
    return out;
  }
  function acacia(x, base) {
    return cut(`<path d='M${x - 4} ${base} L${x - 2} ${base - 60} L${x - 26} ${base - 88} L${x - 20} ${base - 92} L${x + 2} ${base - 68} L${x + 22} ${base - 94} L${x + 28} ${base - 90} L${x + 6} ${base - 60} L${x + 6} ${base}Z' fill='#6b5135'/>`) +
      cut(`<ellipse cx='${x}' cy='${base - 96}' rx='60' ry='14' fill='#6f7f38'/>`) +
      cut(`<ellipse cx='${x + 8}' cy='${base - 106}' rx='40' ry='10' fill='#8c9b4a'/>`);
  }
  function grassTri(xs, y, color) {
    return xs.map((x) => cut(`<path d='M${x} ${y} l5 -12 l5 12 l4 -9 l4 9Z' fill='${color}'/>`)).join("");
  }

  const SCENERY = {
    kerala: {
      far: svg(600, 180, ridge(600, 180, 118, 34, 40, "#a6d39a", 2)),
      mid: svg(520, 170, palm(70, 170, 110) + lollipop(200, 170, 30, "#3f8a5a", "#56a06c") + pine(330, 170, 1) + palm(450, 170, 90) + roll(520, 170, 150, 12, "#74b57d")),
      ground: svg(400, 90, cut(`<path d='M-30 22 L0 22 Q100 15 200 22 Q300 29 400 22 L430 22 L430 110 L-30 110Z' fill='#e9c48a'/>`) +
        cut(`<path d='M-30 72 L0 72 Q100 66 200 72 Q300 78 400 72 L430 72 L430 110 L-30 110Z' fill='#74b57d'/>`) +
        grassTri([20, 150, 290], 24, "#56a06c") + grassTri([80, 240, 360], 74, "#56a06c")),
    },
    thai: {
      far: svg(600, 180, ridge(600, 180, 122, 20, 50, "#f2b98f", 4) +
        cut(`<path d='M412 120 L468 120 L458 98 L450 74 L444 50 L440 22 L436 50 L430 74 L422 98Z' fill='#e59a72'/>`) +
        cut(`<path d='M120 124 L152 124 L146 108 L140 90 L136 70 L132 90 L126 108Z' fill='#ea9f7a'/>`)),
      mid: svg(520, 170, roll(520, 170, 152, 10, "#c9a46f") + bamboo(50, 170) + bamboo(260, 170) + bamboo(430, 170)),
      ground: svg(400, 90, cut(`<path d='M-30 22 L0 22 Q100 16 200 22 Q300 28 400 22 L430 22 L430 110 L-30 110Z' fill='#efd49e'/>`) +
        cut(`<path d='M-30 46 L0 46 Q100 40 200 46 Q300 52 400 46 L430 46 L430 110 L-30 110Z' fill='#8fcbe8'/>`) +
        cut(`<path d='M30 62 h44 M170 72 h56 M300 60 h40' stroke='#fffaf0' stroke-width='4' stroke-linecap='round'/>`) +
        cut(`<path d='M-30 82 L0 82 Q200 76 400 82 L430 82 L430 110 L-30 110Z' fill='#6fb7d8'/>`)),
    },
    serengeti: {
      far: svg(600, 180, ridge(600, 180, 140, 10, 60, "#e5b680", 1) +
        cut(`<path d='M180 142 L300 46 L330 58 L360 44 L470 142Z' fill='#d39f72'/>`) +
        cut(`<path d='M282 60 L300 46 L330 58 L360 44 L378 58 L352 68 L330 62 L306 70Z' fill='#fffaf0'/>`)),
      mid: svg(520, 170, roll(520, 170, 156, 8, "#d9ae62") + acacia(110, 170) + acacia(390, 170)),
      ground: svg(400, 90, cut(`<path d='M-30 22 L0 22 Q100 16 200 22 Q300 28 400 22 L430 22 L430 110 L-30 110Z' fill='#e6c066'/>`) +
        cut(`<path d='M-30 76 L0 76 Q100 70 200 76 Q300 82 400 76 L430 76 L430 110 L-30 110Z' fill='#d7a955'/>`) +
        grassTri([30, 170, 310], 24, "#b8903b") + grassTri([100, 250], 78, "#b8903b")),
    },
  };

  let currentRegion = null;
  function setRegion(region) {
    if (region === currentRegion) return;
    currentRegion = region;
    scene.dataset.region = region;
    const t = SCENERY[region];
    $("layerFar").style.backgroundImage = url(t.far);
    $("layerMid").style.backgroundImage = url(t.mid);
    $("layerGround").style.backgroundImage = url(t.ground);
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
  function trumpet() {
    const c = ctx(); if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    const lfo = c.createOscillator(), lg = c.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(240, t);
    o.frequency.exponentialRampToValueAtTime(560, t + 0.18);
    o.frequency.exponentialRampToValueAtTime(430, t + 0.6);
    lfo.frequency.value = 22; lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency);
    f.type = "lowpass"; f.frequency.value = 1500; f.Q.value = 6;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(f); f.connect(g); g.connect(c.destination);
    o.start(t); lfo.start(t); o.stop(t + 0.72); lfo.stop(t + 0.72);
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
    thoughtId = setInterval(() => { if (phase === "focus") say(pick(WALK_THOUGHTS)); }, state.settings.demo ? 7000 : 90000);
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
    save();

    app.classList.remove("walking");
    phase = "reward";
    modeLabel.textContent = "Walk complete! 🎉";
    btnQuit.classList.add("hidden");
    renderTrail(); renderHeader(); renderStats();
    showLandmark(reached.length ? reached[reached.length - 1].emoji : sEmoji);
    celebrate(); chime(); setTimeout(trumpet, 450);
    if (navigator.vibrate) navigator.vibrate([60, 40, 60]);

    const card = reached.length ? postcardHTML({ type: "stop", date: now, stopId: reached[reached.length - 1].id }, true) : postcardHTML(walk, true);
    const { next } = stopAt(state.totalMin);
    let extra = "";
    if (reached.length) extra += `<p class="sheet-sub">🎉 New place reached! Saved in your Memory Book.</p>`;
    else extra += `<p class="sheet-sub">On the way, ${state.name} saw ${sText} ${sEmoji}</p>`;
    if (ageBefore !== ageAfter) extra += `<p class="sheet-sub">🎂 ${state.name} grew up a little: now a <b>${ageAfter}</b>!</p>`;
    if (next) extra += `<p class="sheet-sub">Next stop: ${next.emoji} ${next.name} in ${next.at - state.totalMin} min</p>`;
    $("rewardBody").innerHTML = `<h2>+${min} minutes walked 🐾</h2>${card}${extra}`;
    setTimeout(() => openSheet("sheetReward"), 900);
  }

  function endBreak() {
    setPhase("idle");
    showToast(`${state.name} is ready for another walk`);
    trumpet();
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
      return `<div class="${cls} pc-${s.region}"><span class="stamp">${REGIONS[s.region].short}</span>
        <div class="pc-emoji">${s.emoji}</div>
        <div><div class="pc-title">${s.name}</div><div class="pc-note">${fill(s.note)}</div><div class="pc-meta">${fmtDate(e.date)} · Landmark</div></div></div>`;
    }
    if (e.type === "walk") {
      return `<div class="${cls} pc-${e.region}"><span class="stamp">${REGIONS[e.region].short}</span>
        <div class="pc-emoji">${e.emoji}</div>
        <div><div class="pc-title">Saw ${e.sight}</div><div class="pc-note">${e.min}-minute walk through ${REGIONS[e.region].name}</div><div class="pc-meta">${fmtDate(e.date)}</div></div></div>`;
    }
    return `<div class="${cls} pc-nap"><div class="pc-emoji">💤</div>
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
    if (phase === "focus") { say(pick(WALK_THOUGHTS)); return; }
    if (phase === "break") { poke(); splash(); splashSound(); say(pick(["Splash! 💦", "Wheee!", "Cool water!", "Again! Again!"]), 1500); return; }
    poke(); trumpet(); say(pick(POKE_THOUGHTS));
  });

  $("btnBook").addEventListener("click", () => { renderBook(); openSheet("sheetBook"); });
  $("btnJourney").addEventListener("click", () => { renderJourney(); openSheet("sheetJourney"); });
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
  $("inpSound").addEventListener("change", (e) => { state.settings.sound = e.target.checked; save(); });
  $("inpDemo").addEventListener("change", (e) => { state.settings.demo = e.target.checked; save(); });
  $("btnReset").addEventListener("click", () => {
    if (!confirm(`Reset all of ${state.name}'s progress and memories?`)) return;
    state = structuredClone(defaults); state.welcomed = true; save(); location.reload();
  });

  $("btnWelcomeGo").addEventListener("click", () => {
    state.name = $("inpWelcomeName").value.trim() || "Pebble";
    state.welcomed = true; save();
    closeSheets(); renderHeader(); setPhase("idle");
    poke(); trumpet(); say(`Hi! I'm ${state.name} 🩷`, 3000);
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && phase === "focus") setTimeout(() => say("You're back! I kept walking 🐾"), 300);
  });

  // ---------- Boot ----------
  renderHeader(); renderTrail(); renderStats(); setPhase("idle");
  showLandmark(stopAt(state.totalMin).prev.emoji);
  if (!state.welcomed) openSheet("sheetWelcome");
})();
