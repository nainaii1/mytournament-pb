/* MyTournament.PB · Centre Court. The snapshot contains public fields and ISO dates. */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const RECENT_LIMIT = 6;

const BUCKET_NOVICE = "Novice <3";
const BUCKET_INTER  = "Intermediate <3.5";
const BUCKET_ADV    = "Advanced <4.0";
const BUCKET_OPEN   = "Open";
const BUCKET_ALL    = "ALL";

function numToBucket(n) {
  if (n < 3.0) return BUCKET_NOVICE;
  if (n < 3.5) return BUCKET_INTER;
  if (n < 4.0) return BUCKET_ADV;
  return BUCKET_OPEN;
}

function parseSkillLevel(raw) {
  if (!raw || !raw.trim()) return [];
  const seen = new Set();
  const result = [];
  for (const f of raw.split(",").map(x => x.trim()).filter(Boolean)) {
    let bucket, combinedCap;
    if (/all/i.test(f)) bucket = BUCKET_ALL;
    else if (/open/i.test(f)) bucket = BUCKET_OPEN;
    else if (/intermediate/i.test(f) || /<3\.5/i.test(f)) bucket = BUCKET_INTER;
    else if (/novice/i.test(f) || /<3(?!\.)/i.test(f) || /<3\.0/i.test(f)) bucket = BUCKET_NOVICE;
    else if (/advanced/i.test(f) || /<4(\.0)?/i.test(f)) bucket = BUCKET_ADV;
    else {
      const numMatch = f.match(/(\d+(?:\.\d+)?)/);
      if (!numMatch) continue;
      const n = parseFloat(numMatch[1]);
      if (n > 4.5) { combinedCap = numMatch[1]; bucket = numToBucket(n / 2); }
      else bucket = numToBucket(n);
    }
    if (!seen.has(bucket)) {
      seen.add(bucket);
      result.push(combinedCap !== undefined ? { bucket, combinedCap } : { bucket });
    }
  }
  return result;
}

function bucketToCls(bucket) {
  if (bucket === BUCKET_NOVICE) return "novice";
  if (bucket === BUCKET_INTER)  return "intermediate";
  if (bucket === BUCKET_ADV)    return "advanced";
  return "open";
}
const LANE_LABEL = { novice: ["Novice", "<3.0"], intermediate: ["Inter", "<3.5"], advanced: ["Adv", "<4.0"], open: ["Open", ""] };

// Malaysia time (UTC+8)
function todayMYT() {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}
function isPastDate(s, today) { return !!s && DATE_RE.test(s) && s < today; }
function daysUntil(s, today) {
  if (!s || !DATE_RE.test(s)) return null;
  const [ty, tm, td] = today.split("-").map(Number);
  const [sy, sm, sd] = s.split("-").map(Number);
  return Math.round((Date.UTC(sy, sm - 1, sd) - Date.UTC(ty, tm - 1, td)) / 86400000);
}
function lastDay(t) {
  const e = t["End Date"] || "";
  return DATE_RE.test(e) ? e : (t["Start Date"] || "");
}

function annotate(t, today) {
  const raw = (t["Reg Deadline"] || "").trim();
  const lower = raw.toLowerCase();
  const sStr = (t["Start Date"] || "").trim();
  const eStr = (t["End Date"] || "").trim();
  const started = DATE_RE.test(sStr) && today >= sStr;
  const isClosed = lower === "closed" || lower === "once full" || isPastDate(raw, today) || started;
  const days = daysUntil(raw, today);
  const isClosingSoon = !isClosed && days !== null && days >= 0 && days <= 7;
  const isLive = DATE_RE.test(sStr) && today >= sStr && today <= (DATE_RE.test(eStr) ? eStr : sStr);
  const isPast = isPastDate(lastDay(t), today);
  const isTour = t["Source Platform"] === "PPA Tour Asia";
  const deadlineTBC = lower === "tbc" && !isClosed;
  return { ...t, isTour, deadlineTBC, isClosed, isClosingSoon, isLive, isPast, dlDays: days };
}

async function fetchTournaments() {
  const res = await fetch("data/tournaments.json", { cache: "no-cache" });
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
  const { records, count } = await res.json();
  if (!Array.isArray(records) || !records.length || records.length !== count) {
    throw new Error("Incomplete tournament snapshot");
  }
  const today = todayMYT();
  return records
    .filter(t => t.Status === "Verified" || t.Status === "Published")
    .sort((a, b) => (a["Start Date"] || "~").localeCompare(b["Start Date"] || "~"))
    .map(t => {
      // Retain source values for reconciliation. Only display supported headline amounts.
      const pricing = t.economics;
      const headline = pricing.total.amount === null ? "" : t["Prize Pool (RM)"];
      const fee = pricing.fee.status === "conflicting" ? "Check source" : t["Entry Fee (RM)"];
      return annotate({ ...t, "Entry Fee (RM)": fee, "Prize Pool (RM)": headline }, today);
    });
}

function prizeForSort(t) {
  const economics = t.economics;
  return economics.currency === "MYR" ? (economics.total.amount ?? -1) : -1;
}

function sortTournaments(list, mode) {
  const arr = [...list];
  const byField = f => (a, b) => {
    const ad = a[f] || "", bd = b[f] || "";
    const aOk = DATE_RE.test(ad), bOk = DATE_RE.test(bd);
    if (!aOk && !bOk) return 0;
    if (!aOk) return 1;
    if (!bOk) return -1;
    return ad.localeCompare(bd);
  };
  if (mode === "deadline") arr.sort(byField("Reg Deadline"));
  else if (mode === "prize") arr.sort((a, b) => prizeForSort(b) - prizeForSort(a));
  else arr.sort(byField("Start Date"));
  return arr;
}

function bucketTournaments(list) {
  const closing = [], coming = [], past = [];
  for (const t of list) {
    if (t.isPast) past.push(t);
    else if (t.isClosingSoon) closing.push(t);
    else coming.push(t);
  }
  past.sort((a, b) => lastDay(b).localeCompare(lastDay(a)));
  return { closing, coming, past };
}

// ── Formatting ────────────────────────────────────────────────────────────
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function parts(s) {
  const [y, m, d] = s.split("-").map(Number);
  return { y, m, d, dow: DOW[new Date(Date.UTC(y, m - 1, d)).getUTCDay()], mon: MONTHS[m - 1] };
}
function shortDate(s) {
  if (!s || !DATE_RE.test(s)) return s || "";
  const p = parts(s);
  return `${p.dow} ${p.d} ${p.mon}`;
}
function dateTab(t, today) {
  const s = t["Start Date"] || "", e = t["End Date"] || "";
  if (!DATE_RE.test(s)) return "Date TBC";
  const a = parts(s);
  const yr = a.y !== Number(today.slice(0, 4)) ? ` <small>${a.y}</small>` : "";
  if (!DATE_RE.test(e) || e === s) return `${a.dow} ${a.d} ${a.mon}${yr}`;
  const b = parts(e);
  if (a.m === b.m) return `${a.dow} ${a.d}–${b.d} ${a.mon}${yr}`;
  return `${a.dow} ${a.d} ${a.mon} – ${b.d} ${b.mon}${yr}`;
}
function withRM(val) {
  const s = (val == null ? "" : String(val)).trim();
  if (!s || s === "—") return "—";
  if (/rm|usd|us\$|sgd|s\$/i.test(s)) return s;
  if (!/\d/.test(s)) return s;
  return "RM" + s;
}
const STATE_CODE = {
  "klang valley": "KV", "kuala lumpur": "KUL", "selangor": "SGR", "johor": "JHR", "penang": "PNG",
  "pulau pinang": "PNG", "perak": "PRK", "melaka": "MLK", "malacca": "MLK", "pahang": "PHG",
  "sabah": "SBH", "sarawak": "SWK", "negeri sembilan": "NSN", "kedah": "KDH", "kelantan": "KTN",
  "terengganu": "TRG", "perlis": "PLS", "putrajaya": "PJY", "labuan": "LBN"
};
function stateCode(s) {
  const k = (s || "").trim().toLowerCase();
  return STATE_CODE[k] || (s || "").trim().slice(0, 3).toUpperCase();
}
function shortName(name) {
  let n = (name || "").replace(/\[[^\]]*\]|\([^)]*\)/g, " ")
    .replace(/\b20\d\d\b/g, " ")
    .replace(/\b(pickleball|tournament|championship)\b/gi, " ")
    .replace(/\s*[-–|:]\s*$/,"").replace(/\s+/g, " ").trim();
  if (n.length > 20) n = n.slice(0, 19).replace(/\s+\S*$/, "") || n.slice(0, 19);
  return n.toUpperCase();
}
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

// The end plate: what the player needs to know about the deadline.
function endInfo(t, today) {
  if (t.isPast) return { cls: "is-past", word: "Played", sub: shortDate(lastDay(t)) };
  if (t.isLive) return { cls: "is-live", word: "On now", sub: `Ends ${shortDate(lastDay(t))}` };
  if (t.deadlineTBC) return { cls: "is-pending", word: "TBC", sub: "Reg deadline" };
  if (t.isClosed) {
    const sd = daysUntil(t["Start Date"], today);
    const sub = sd === 1 ? "Starts tomorrow" : sd > 1 ? `Starts in ${plural(sd, "day")}` : "";
    return { cls: "is-closed", word: (t["Reg Deadline"] || "").trim().toLowerCase() === "closed" ? "Closed" : "Reg closed", sub };
  }
  const raw = (t["Reg Deadline"] || "").trim();
  const d = t.dlDays;
  if (d === null) return { cls: "is-open", word: raw || "Open", sub: raw ? "" : "Deadline not listed" };
  if (d === 0) return { cls: "is-soon is-today", word: "Today", sub: "Last day to register" };
  return { cls: d <= 7 ? "is-soon" : "is-open", n: d, unit: d === 1 ? "day left" : "days left", sub: "Closes", subDate: shortDate(raw) };
}

// ── Small shared helpers ──────────────────────────────────────────────────
const icon = (id, cls = "") => `<svg class="i ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;

function nextDeadlines(all) {
  return all
    .filter(t => !t.isPast && !t.isClosed && t.dlDays !== null && t.dlDays >= 0)
    .sort((a, b) => a.dlDays - b.dlDays || (a["Start Date"] || "").localeCompare(b["Start Date"] || ""));
}

const CAL_DAYS = 70;
function addDays(s, n) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

// ═════════════════════════════════════════════════════════════════════════
// Part 2 · "Centre Court": the page is a pickleball court.
// ═════════════════════════════════════════════════════════════════════════

const $ = id => document.getElementById(id);
const MOTION = document.documentElement.classList.contains("motion");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ── Sound: synthesised "pock", on after the first tap, mute remembered ────
// iPhones silence web-page sound while the ring/silent switch is on. A casual
// first tap keeps that polite default (it won't stop someone's music); a
// deliberate tap on the ball, "Replay the rally" or the Sound button asks iOS
// to play anyway (Audio Session "playback", or a silent looping <audio> on
// older iOS, which lifts the switch's mute for Web Audio).
const Sound = (() => {
  let ctx = null, master = null, noise = null, lastBounce = 0, loud = false, loop = null;
  let muted = false;
  try { muted = localStorage.getItem("pb-sound") === "off"; } catch {}
  const IOS = /iP(hone|ad|od)/.test(navigator.platform) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 1;
      master.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 0.12);
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});   // "suspended", or "interrupted" on iOS
    return ctx;
  }
  function silentLoop() {
    if (!loop) {
      const sr = 8000, n = 4000, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
      const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
      w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt ");
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
      w(36, "data"); v.setUint32(40, n * 2, true);
      loop = document.createElement("audio");
      loop.setAttribute("x-webkit-airplay", "deny");
      loop.loop = true; loop.preload = "auto";
      loop.src = URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
    }
    loop.play().catch(() => {});
  }
  // A deliberate "I want to hear it" tap: play even when the phone is on silent.
  function boost() {
    if (muted) return Promise.resolve();
    if (IOS) {
      try {
        if (navigator.audioSession) navigator.audioSession.type = "playback";
        else silentLoop();
      } catch { silentLoop(); }
      loud = true;
    }
    const c = ensure();
    return c ? c.resume().catch(() => {}) : Promise.resolve();   // resolves once audio is really running
  }
  document.addEventListener("visibilitychange", () => {
    if (!loop) return;
    if (document.hidden || muted) loop.pause(); else if (loud) loop.play().catch(() => {});
  });
  // A pickleball "pock": a band-passed click plus a short hollow tone that drops in pitch.
  function pock({ tone, band, q, gain, decay }) {
    if (muted || !ctx || ctx.state !== "running") return false;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = noise;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = band; bp.Q.value = q;
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(gain, t); g1.gain.exponentialRampToValueAtTime(0.0005, t + decay * 0.6);
    src.connect(bp).connect(g1).connect(master); src.start(t); src.stop(t + decay);
    const o = ctx.createOscillator(); o.type = "sine";
    o.frequency.setValueAtTime(tone, t); o.frequency.exponentialRampToValueAtTime(tone * 0.62, t + decay);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(gain * 0.9, t); g2.gain.exponentialRampToValueAtTime(0.0005, t + decay);
    o.connect(g2).connect(master); o.start(t); o.stop(t + decay + 0.02);
    return true;
  }
  return {
    unlock: ensure,
    boost,
    get muted() { return muted; },
    get needsBoost() { return IOS && !loud && !muted; },
    setMuted(m) {
      muted = m;
      try { localStorage.setItem("pb-sound", m ? "off" : "on"); } catch {}
      if (m) { if (loop) loop.pause(); return Promise.resolve(); }
      return boost();
    },
    state: () => (ctx ? ctx.state : "none"),
    hit: () => pock({ tone: 1150, band: 2600, q: 4, gain: 0.55, decay: 0.06 }),
    bounce(s = 1) {
      const now = performance.now();
      if (now - lastBounce < 165) return false;          // at most ~6 per second
      lastBounce = now;
      return pock({ tone: 620, band: 1500, q: 3, gain: 0.4 * clamp(s, 0.3, 1), decay: 0.08 });
    },
    tock: () => pock({ tone: 1700, band: 3400, q: 6, gain: 0.16, decay: 0.035 }),
  };
})();

// ── State & filters ───────────────────────────────────────────────────────
let allTournaments = [];
let sortMode = "date";
const skillFilters = new Set();
let monthFilter = "";
let stateFilter = "";
let searchQuery = "";
let view = "list";
let layout = "board";            // "board" (court boxes) or "list" (compact rows)
const sectionCollapsed = { closing: false, coming: false, past: false };

const matchesSkill = t => {
  if (!skillFilters.size) return true;
  const b = parseSkillLevel((t["Skill Level"] || "").trim());
  if (!b.length) return true;
  return b.some(s => s.bucket === BUCKET_ALL || skillFilters.has(bucketToCls(s.bucket)));
};
const matchesMonth = t => !monthFilter || !DATE_RE.test(t["Start Date"] || "") || t["Start Date"].startsWith(monthFilter);
const matchesState = t => !stateFilter || (t.State || "").trim() === stateFilter;
const matchesSearch = t => !searchQuery || ["Tournament Name", "Venue", "State", "Skill Level", "Organizer", "Source Platform"].some(k => (t[k] || "").toLowerCase().includes(searchQuery));

function filteredTournaments() {
  return allTournaments.filter(matchesMonth).filter(matchesState).filter(matchesSkill).filter(matchesSearch);
}

function hasFilters() {
  return Boolean(searchQuery || monthFilter || stateFilter || skillFilters.size);
}

// ── Render helpers ────────────────────────────────────────────────────────
function flipsHTML(text, { word = false, hide = false } = {}) {
  const cards = word
    ? `<span class="flip word" style="--i:0">${esc(text)}</span>`
    : String(text).split("").map((c, i) => `<span class="flip" style="--i:${i}">${esc(c)}</span>`).join("");
  return `<span class="flips"${hide ? ' aria-hidden="true"' : ""}>${cards}</span>`;
}

function boxDate(t, today) {
  const s = t["Start Date"] || "", e = t["End Date"] || "";
  if (!DATE_RE.test(s)) return `<span class="dd">TBC</span>`;
  const a = parts(s);
  const yr = a.y !== Number(today.slice(0, 4)) ? `<span class="yr">${a.y}</span>` : "";
  let dd = String(a.d), mon = a.mon;
  if (DATE_RE.test(e) && e !== s) {
    const b = parts(e);
    dd = `${a.d}–${b.d}`;
    if (b.m !== a.m) mon = `${a.mon}–${b.mon}`;
  }
  return `<span class="dow">${a.dow}</span><span class="dd${dd.length > 4 ? " long" : ""}">${dd}</span><span class="mon">${mon}</span>${yr}`;
}

const LVL = { novice: ["Novice", "<3.0"], intermediate: ["Inter", "<3.5"], advanced: ["Adv", "<4.0"], open: ["Open", ""] };

function tourLabel(t) {
  return t.isTour ? '<span class="tour-label">PPA Tour Asia</span>' : "";
}

function renderBox(t, today) {
  const id = esc(t.ID || "");
  const e = endInfo(t, today);
  const name = t["Tournament Name"] || "Untitled tournament";
  const state = (t.State || "").trim();
  const url = (t["Registration URL"] || "").trim();
  const hasURL = /^https?:\/\//i.test(url);
  const platform = (t["Source Platform"] || "").trim();

  const lvls = parseSkillLevel(t["Skill Level"] || "").map(s => {
    const key = s.bucket === BUCKET_ALL ? "open" : bucketToCls(s.bucket);
    const [lbl, cap] = LVL[key];
    const sub = s.combinedCap ? `comb. ${s.combinedCap}` : cap;
    return `<li class="lvl">${lbl}${sub ? ` <small>${esc(sub)}</small>` : ""}</li>`;
  }).join("");
  const events = (t["Event Type"] || "").split(/[,\/]/).map(x => x.trim()).filter(Boolean);
  const ages = (t["Age Group"] || "").split(",").map(x => x.trim()).filter(Boolean);

  let score, srScore;
  if (e.n !== undefined) {
    score = flipsHTML(e.n, { hide: true }) + `<span class="score-l">${e.unit}<small><span class="cl-w">${e.sub} </span>${esc(e.subDate)}</small></span>`;
    srScore = `${e.n} ${e.unit}, closes ${e.subDate}`;
  } else {
    score = flipsHTML(e.word, { word: true, hide: true }) + (e.sub ? `<span class="score-l"><small>${esc(e.sub)}</small></span>` : "");
    srScore = [e.word, e.sub].filter(Boolean).join(", ");
  }

  let action = "";
  if (hasURL) {
    const href = esc(url);
    const on = platform ? `<span> on ${esc(platform)}</span>` : "";
    if (t.isPast) action = `<a class="btn-reg btn-reg--ghost" href="${href}" target="_blank" rel="noopener">Event page${on}</a>`;
    else if (t.isClosed) action = `<a class="btn-reg btn-reg--ghost" href="${href}" target="_blank" rel="noopener">View event${on}</a>`;
    else if (t.isTour && t.deadlineTBC) action = `<a class="btn-reg" href="${href}" target="_blank" rel="noopener">Get notified ${icon("i-out")}</a>`;
    else action = `<a class="btn-reg" data-hit href="${href}" target="_blank" rel="noopener">Register${on} ${icon("i-out")}</a>`;
  }

  return `
<article class="box ${e.cls}${t.isTour ? " tour-stop" : ""}" id="${id}" aria-labelledby="n-${id}">
  <p class="box-date">${boxDate(t, today)}</p>
  <div class="box-head">
    ${tourLabel(t)}
    <h3 class="box-name" id="n-${id}">${esc(name)}</h3>
    <p class="box-where">${state ? `<span class="st" title="${esc(state)}">${esc(stateCode(state))}</span>` : ""}<span>${esc([t.Venue, state].filter(Boolean).join(", "))}</span></p>
  </div>
  <div class="box-meta">
    ${lvls ? `<ul class="box-lvls" aria-label="Levels">${lvls}</ul>` : ""}
    ${events.length ? `<ul class="box-events" aria-label="Events">${events.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    ${ages.length ? `<ul class="box-ages" aria-label="Age groups">${ages.map(a => `<li class="age">${esc(a)}</li>`).join("")}</ul>` : ""}
  </div>
  <div class="box-base">
    <dl class="box-money">
      <div><dt>Entry</dt><dd title="${esc(withRM(t["Entry Fee (RM)"]))}">${esc(withRM(t["Entry Fee (RM)"]))}</dd></div>
      <div><dt>Prize pool</dt><dd>${esc(withRM(t["Prize Pool (RM)"]))}</dd></div>
    </dl>
    <div class="box-foot">
      <div class="box-score">${score}<span class="sr-only">${esc(srScore)}</span></div>
      <div class="box-act">${action}<button class="btn-share" type="button" data-id="${id}" aria-label="Share ${esc(name)}">${icon("i-share")}</button></div>
    </div>
  </div>
</article>`;
}

// List layout: one compact row per event, same facts, scannable at a glance.
function renderRow(t, today) {
  const id = esc(t.ID || "");
  const e = endInfo(t, today);
  const name = t["Tournament Name"] || "Untitled tournament";
  const state = (t.State || "").trim();
  const url = (t["Registration URL"] || "").trim();
  const hasURL = /^https?:\/\//i.test(url);
  const s = t["Start Date"] || "", en = t["End Date"] || "";
  let date = "TBC";
  if (DATE_RE.test(s)) {
    const a = parts(s);
    let dd = String(a.d), mon = a.mon;
    if (DATE_RE.test(en) && en !== s) { const b = parts(en); dd = `${a.d}–${b.d}`; if (b.m !== a.m) mon = `${a.mon}–${b.mon}`; }
    date = `<span class="dow">${a.dow}</span><b>${dd}</b><span class="mon">${mon}</span>`;
  }
  const lv = parseSkillLevel(t["Skill Level"] || "").map(x => {
    const key = x.bucket === BUCKET_ALL ? "open" : bucketToCls(x.bucket);
    const [lbl, cap] = LVL[key];
    return x.combinedCap ? `${lbl} comb. ${x.combinedCap}` : `${lbl}${cap ? " " + cap : ""}`;
  });
  let count, sr;
  if (e.n !== undefined) {
    count = flipsHTML(e.n, { hide: true }) + `<span class="rc-u">${e.n === 1 ? "day" : "days"}</span>`;
    sr = `${e.n} ${e.unit}, closes ${e.subDate}`;
  } else {
    count = `<span class="rc-w" aria-hidden="true">${esc(e.word)}</span>`;
    sr = [e.word, e.sub].filter(Boolean).join(", ");
  }
  let action = "";
  if (hasURL) {
    const href = esc(url);
    if (t.isPast) action = `<a class="btn-reg btn-reg--ghost sm" href="${href}" target="_blank" rel="noopener">Event page</a>`;
    else if (t.isClosed) action = `<a class="btn-reg btn-reg--ghost sm" href="${href}" target="_blank" rel="noopener">View event</a>`;
    else if (t.isTour && t.deadlineTBC) action = `<a class="btn-reg sm" href="${href}" target="_blank" rel="noopener">Get notified ${icon("i-out")}</a>`;
    else action = `<a class="btn-reg sm" data-hit href="${href}" target="_blank" rel="noopener">Register ${icon("i-out")}</a>`;
  }
  return `
<article class="row ${e.cls}${t.isTour ? " tour-stop" : ""}" id="${id}" aria-labelledby="n-${id}">
  <p class="row-date">${date}</p>
  <div class="row-main">
    ${tourLabel(t)}
    <h3 class="row-name" id="n-${id}">${esc(name)}</h3>
    <p class="row-sub">${state ? `<span class="st" title="${esc(state)}">${esc(stateCode(state))}</span>` : ""}<span>${esc(t.Venue || state)}</span>${lv.length ? `<span class="row-lv">${esc(lv.join(", "))}</span>` : ""}</p>
  </div>
  <div class="row-count">${count}<span class="sr-only">${esc(sr)}</span></div>
  <div class="row-foot">
    <p class="row-money"><span>${esc(withRM(t["Entry Fee (RM)"]))}</span><small>Prize ${esc(withRM(t["Prize Pool (RM)"]))}</small></p>
    <div class="row-act">${action}<button class="btn-share sm" type="button" data-id="${id}" aria-label="Share ${esc(name)}">${icon("i-share")}</button></div>
  </div>
</article>`;
}

function renderZone(key, title, sub, list, today, { anchor = "", two = false } = {}) {
  const collapsed = sectionCollapsed[key];
  const rows = layout === "list";
  const cls = rows ? "rows" : `boxes${two ? " two" : ""}`;
  return `
<div class="zone-head"${anchor ? ` id="${anchor}"` : ""}>
  <h2 class="zh">${title}<em>${sub}</em></h2>
  <button class="zone-toggle" type="button" data-sec="${key}" aria-expanded="${!collapsed}" aria-controls="body-${key}">${plural(list.length, "event")} ${icon("i-chev")}</button>
</div>
<div class="${cls}" id="body-${key}"${collapsed ? " hidden" : ""}>
${list.map(t => rows ? renderRow(t, today) : renderBox(t, today)).join("")}
</div>`;
}

// ── Hero: scoreboard and next to close ───────────────────────────────────
function renderHero(all) {
  const open = all.filter(t => !t.isPast && !t.isClosed && !t.deadlineTBC);
  const soon = all.filter(t => t.isClosingSoon);
  const states = new Set(open.map(t => (t.State || "").trim()).filter(Boolean)).size;
  $("sb-closing").outerHTML = flipsHTML(soon.length).replace('class="flips"', 'class="flips sb-n" id="sb-closing"');
  $("sb-open").outerHTML = flipsHTML(open.length).replace('class="flips"', 'class="flips sb-n" id="sb-open"');
  $("sb-states").outerHTML = flipsHTML(states).replace('class="flips"', 'class="flips sb-n" id="sb-states"');
  const nx = nextDeadlines(all)[0];
  $("next-up").innerHTML = nx
    ? `Next to close: <a href="#${esc(nx.ID)}" data-jump="${esc(nx.ID)}">${esc(nx["Tournament Name"])}</a> <b>${nx.dlDays === 0 ? "today" : nx.dlDays === 1 ? "tomorrow" : `in ${nx.dlDays} days`}</b>`
    : "Nothing is open for registration right now. New events appear once they're verified.";
}

// ── List ──────────────────────────────────────────────────────────────────
function renderList() {
  const today = todayMYT();
  const { closing, coming, past } = bucketTournaments(sortTournaments(filteredTournaments(), sortMode));
  const filtersOn = hasFilters();
  const visiblePast = (searchQuery || monthFilter) ? past : past.slice(0, RECENT_LIMIT);

  const kit = $("sec-closing"), svc = $("sec-coming"), out = $("sec-past");
  kit.hidden = !closing.length;
  kit.innerHTML = closing.length
    ? renderZone("closing", "In the kitchen", `Registration closes this week<span class="sep"></span><span lang="ms">tutup minggu ini</span>`, closing, today, { anchor: "kitchen" })
    : "";

  if (!closing.length && !coming.length) {
    const nothing = searchQuery && !visiblePast.length;
    svc.innerHTML = `
<div class="zone-head"><h2 class="zh">Coming up<em lang="ms">Akan datang</em></h2></div>
<div class="empty"><b>${nothing ? "No tournaments match that search." : "Nothing on court yet."}</b>${
  nothing ? "Try a venue, state or organiser, or clear the search."
  : filtersOn ? "No upcoming events match these filters. Try clearing one."
  : "We only list a tournament after checking the organiser's own page, so new events show up here once they're verified."}${visiblePast.length ? " Recently played events are below." : ""}</div>`;
  } else if (coming.length) {
    svc.innerHTML = renderZone("coming", "Coming up", `Service courts<span class="sep"></span><span lang="ms">akan datang</span>`, coming, today, { two: true });
  } else {
    svc.innerHTML = "";
  }

  out.hidden = !visiblePast.length;
  out.innerHTML = visiblePast.length
    ? renderZone("past", "Recently played", `Behind the baseline<span class="sep"></span><span lang="ms">sudah dimainkan</span>`, visiblePast, today)
    : "";

  $("tally").innerHTML = `<b>${closing.length + coming.length}</b> upcoming`;
  $("clear-all").hidden = !filtersOn;
  afterRender();
}

// ── Calendar: the season ──────────────────────────────────────────────────
function calendarWindow(today, month) {
  if (!month) return { start: today, length: CAL_DAYS };
  const start = month + "-01";
  const { y, m } = parts(start);
  return { start, length: new Date(Date.UTC(y, m, 0)).getUTCDate() };
}

function renderCalendar() {
  const today = todayMYT();
  const { start, length } = calendarWindow(today, monthFilter);
  const end = addDays(start, length - 1);
  const list = sortTournaments(filteredTournaments(), "date")
    .filter(t => DATE_RE.test(t["Start Date"] || "") && lastDay(t) >= start && t["Start Date"] <= end);
  const { mon: monthName, y } = parts(start);
  const heading = monthFilter
    ? `${monthName} ${y}${stateFilter ? " · " + esc(stateFilter) : ""}`
    : `Next 10 weeks<span class="sep"></span><span lang="ms">sepuluh minggu akan datang</span>`;
  $("tally").textContent = plural(list.length, "event");
  $("clear-all").hidden = !hasFilters();

  const hasToday = start <= today && today <= end;
  const hasTour = list.some(t => t.isTour && !t.isClosed && !t.isClosingSoon);
  let days = "", bg = "";
  for (let i = 0; i < length; i++) {
    const ds = addDays(start, i), p = parts(ds);
    const we = p.dow === "Sat" || p.dow === "Sun", mon = p.dow === "Mon";
    const label = ds === today ? `<span class="wk">Today</span>` : (mon || p.d === 1) ? `<span class="wk">${p.d} ${p.mon}</span>` : "";
    days += `<div class="sd">${label}<b>${p.d}</b>${p.dow.slice(0, 2)}</div>`;
    bg += `<i class="${we ? "we" : ""}${mon ? " mon" : ""}${ds === today ? " today" : ""}"></i>`;
  }
  const rows = list.map(t => {
    const s = t["Start Date"], e = lastDay(t);
    const c0 = Math.max(0, daysUntil(s, start)) + 1;
    const c1 = Math.min(length - 1, daysUntil(e, start)) + 2;
    const dl = (t["Reg Deadline"] || "").trim();
    const dd = daysUntil(dl, start);
    let extra = "";
    if (!t.isClosed && dd !== null && dd >= 0 && dd < length && dl < s) {
      extra = `<i class="s-dl" style="grid-column:${dd + 1}" title="Registration closes ${esc(shortDate(dl))}"></i>`;
      if (dd + 2 < c0) extra += `<i class="s-wait" style="grid-column:${dd + 2} / ${c0}"></i>`;
    }
    const cls = t.isClosed ? " closed" : t.isClosingSoon ? " soon" : t.isTour ? " tour-bar" : "";
    const status = t.isPast ? "played" : t.isClosed ? "registration closed"
      : t.deadlineTBC ? "deadline TBC" : t.isClosingSoon ? "closing this week" : "registration open";
    const dates = e !== s ? `${shortDate(s)} – ${shortDate(e)}` : shortDate(s);
    const deadline = t.isPast ? " · Played" : t.deadlineTBC ? " · Deadline TBC" : t.isClosed ? " · Closed" : "";
    return `<div class="s-row">
      <a class="s-name" href="#${esc(t.ID)}" data-jump="${esc(t.ID)}"><span>${esc(t["Tournament Name"])}</span><small>${esc(dates)}${deadline}</small></a>
      <div class="s-lane">${extra}<span class="s-bar${cls}" style="grid-column:${c0} / ${c1}" title="${esc(t["Tournament Name"])} · ${esc(dates)} · ${status}"></span></div>
    </div>`;
  }).join("");

  $("calendar-view").innerHTML = `
  <div class="season-head">
    <h2 class="season-h">The season<em>${heading}</em></h2>
    <div class="legend" aria-label="Legend">
      ${hasTour ? '<span><i class="lg tour-bar"></i>PPA Tour Asia</span>' : ""}
      <span><i class="lg lg-open"></i>Event dates</span>
      <span><i class="lg lg-closed"></i>Registration closed</span>
      <span><i class="lg lg-dl"></i>Deadline</span>
      ${hasToday ? '<span><i class="lg lg-net"></i>Today</span>' : ""}
    </div>
  </div>
  <div class="season-scroll" style="--days:${length}">
    <div class="season-grid">
      <div class="s-bg" aria-hidden="true">${bg}</div>
      <div class="s-top"><div class="s-row"><div class="s-corner">${plural(list.length, "event")}</div><div class="s-days">${days}</div></div></div>
      ${rows || `<div class="season-empty">No tournaments match this date range. Try another month or clear filters.</div>`}
    </div>
  </div>
  ${rows ? '<p class="season-note">Tap an event name to open it in the list.</p>' : ""}`;

  // Bring the first match into view on narrow screens, leaving room for its sticky name.
  if (monthFilter && list.length) {
    const scroller = $("calendar-view").querySelector(".season-scroll");
    const lane = scroller.querySelector(".s-lane");
    const bar = lane.querySelector(".s-bar");
    const bounds = bar.getBoundingClientRect();
    const track = lane.getBoundingClientRect();
    const right = scroller.getBoundingClientRect().left + scroller.clientLeft + scroller.clientWidth;
    if (bounds.right > right) {
      const lead = Math.min(2 * track.width / length, Math.max(0, right - track.left - bounds.width));
      scroller.scrollLeft = Math.max(0, bounds.left - track.left - lead);
    }
  }
}

// ── The hero rally: one full point, about 13 seconds ─────────────────────
// Court coordinates in feet: x across (0–20, left to right from the camera),
// y along (0 far baseline – 44 near baseline, net at 22), z height.
const Rally = (() => {
  const stage = $("stage"), ball = $("ball3d"), shadow = $("b-shadow"), replay = $("replay");
  let u = 20, tilt = 64, token = 0, running = false;
  // where each player stands as the point develops
  const N0 = [16.7, 45.3, 0.55], N1 = [12.9, 31.0, 0.55], N2 = [15.7, 31.0, 0.55];
  const F0 = [3.9, 1.0, 1.0], F1 = [8.3, 15.6, 0.9], F2 = [5.7, 15.6, 0.9];
  const pads = {
    near: { el: $("pad-near"), at: N0, base: -16, dir: -1 },
    far:  { el: $("pad-far"),  at: F0, base: 14,  dir: 1 },
  };
  const SHOTS = [
    // serve, cross-court; it must bounce before the return
    { from: [15.4, 44.2, 2.6], to: [6.2, 7.5, 0],     peak: 7.0, dur: 1080, hit: "near", land: 1,   spin: 540 },
    { from: [6.2, 7.5, 0],     to: [4.6, 1.9, 2.8],   peak: 4.0, dur: 420,  spin: 180 },
    // deep return, and the returner runs up to the kitchen line
    { from: [4.6, 1.9, 2.8],   to: [12.8, 37.8, 0],   peak: 8.5, dur: 1150, hit: "far",  land: 1,   spin: 600, move: ["far", F1, 1600] },
    { from: [12.8, 37.8, 0],   to: [14.4, 43.6, 2.4], peak: 3.6, dur: 380,  spin: 160 },
    // third-shot drop into the kitchen; the server follows it in
    { from: [14.4, 43.6, 2.4], to: [9.4, 18.6, 0],    peak: 7.5, dur: 1380, hit: "near", land: 1,   spin: 480, move: ["near", N1, 1500] },
    { from: [9.4, 18.6, 0],    to: [9.0, 16.6, 1.1],  peak: 1.6, dur: 330,  spin: 90 },
    // the dink battle, cross-court and back
    { from: [9.0, 16.6, 1.1],  to: [11.6, 26.8, 0],   peak: 4.0, dur: 1000, hit: "far",  land: 0.8, spin: 260 },
    { from: [11.6, 26.8, 0],   to: [12.3, 29.6, 1.0], peak: 1.7, dur: 360,  spin: 90 },
    { from: [12.3, 29.6, 1.0], to: [6.2, 18.3, 0],    peak: 4.1, dur: 1050, hit: "near", land: 0.8, spin: 280, move: ["far", F2, 700] },
    { from: [6.2, 18.3, 0],    to: [5.9, 16.4, 1.1],  peak: 1.7, dur: 340,  spin: 90 },
    { from: [5.9, 16.4, 1.1],  to: [14.6, 26.5, 0],   peak: 4.0, dur: 1050, hit: "far",  land: 0.8, spin: 280, move: ["near", N2, 700] },
    { from: [14.6, 26.5, 0],   to: [15.0, 29.4, 1.0], peak: 1.7, dur: 360,  spin: 90 },
    { from: [15.0, 29.4, 1.0], to: [9.0, 18.0, 0],    peak: 4.0, dur: 1000, hit: "near", land: 0.8, spin: 260, move: ["far", F1, 650] },
    { from: [9.0, 18.0, 0],    to: [8.6, 16.3, 1.6],  peak: 2.1, dur: 340,  spin: 90 },
    // a dink sits up: speed-up, counter, put-away at the server's feet
    { from: [8.6, 16.3, 1.6],  to: [15.3, 30.0, 2.6], peak: 3.9, dur: 430,  hit: "far",  spin: 420 },
    { from: [15.3, 30.0, 2.6], to: [8.0, 16.0, 3.0],  peak: 3.9, dur: 420,  hit: "near", spin: 420 },
    { from: [8.0, 16.0, 3.0],  to: [17.4, 36.6, 0],   peak: 3.4, dur: 460,  hit: "far",  land: 1,   spin: 520, whiff: true },
    { from: [17.4, 36.6, 0],   to: [18.5, 43.2, 0],   peak: 1.9, dur: 540,  land: 0.5,  spin: 260 },
    { from: [18.5, 43.2, 0],   to: [19.0, 46.0, 0],   peak: 0.6, dur: 300,  land: 0.25, spin: 110 },
    { from: [19.0, 46.0, 0],   to: [19.2, 46.8, 0],   peak: 0,   dur: 420,  spin: 60 },
  ];
  const REST = SHOTS[SHOTS.length - 1].to;

  function measure() {
    const cs = getComputedStyle(stage);
    u = parseFloat(cs.getPropertyValue("--u")) || 20;
    tilt = parseFloat(cs.getPropertyValue("--tilt")) || 64;
  }
  const P = (x, y, z) => [(3 + x) * u, (4 + y) * u, z * u];
  const ballTf = (x, y, z, spin = 0) => {
    const [px, py, pz] = P(x, y, z + 0.6);   // + radius, so a landed ball sits on the court, not in it
    return `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,${pz.toFixed(1)}px) rotateX(${-tilt}deg) rotate(${spin.toFixed(0)}deg)`;
  };
  const shadowKF = (x, y, z) => {
    const [px, py] = P(x, y, 0);
    return { transform: `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) scale(${Math.max(0.35, 1 - z / 9).toFixed(3)})`, opacity: Math.max(0.12, 0.85 - z * 0.08).toFixed(3) };
  };
  const padTf = (p, ang) => {
    const [px, py, pz] = P(...p);
    return `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,${pz.toFixed(1)}px) rotateX(${-tilt}deg) rotate(${ang}deg)`;
  };
  function place(x, y, z, spin = 0) {
    ball.getAnimations().forEach(a => a.cancel());
    shadow.getAnimations().forEach(a => a.cancel());
    ball.style.transform = ballTf(x, y, z, spin);
    const s = shadowKF(x, y, z);
    shadow.style.transform = s.transform; shadow.style.opacity = s.opacity;
  }
  function setPad(p, at) {
    p.el.getAnimations().forEach(a => a.cancel());
    p.at = at;
    p.el.style.transform = padTf(at, p.base);
  }
  const placePads = (end = false) => { setPad(pads.near, end ? N2 : N0); setPad(pads.far, end ? F1 : F0); };
  // a player moves after their own swing has finished (delay), then settles there
  function move(which, to, dur) {
    const p = pads[which];
    p.el.animate([{ transform: padTf(p.at, p.base) }, { transform: padTf(to, p.base) }],
      { duration: dur, delay: 320, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" })
      .finished.then(() => setPad(p, to)).catch(() => {});
  }
  function swing(which) {
    if (!MOTION) return;
    const p = pads[which];
    p.el.animate([{ transform: padTf(p.at, p.base) }, { transform: padTf(p.at, p.base + p.dir * 46) }, { transform: padTf(p.at, p.base) }],
      { duration: 300, easing: "cubic-bezier(.2,.8,.3,1)" });
  }
  function squash() {
    const svg = ball.firstElementChild;
    svg.animate([{ transform: "scale(1.3,.72)" }, { transform: "scale(.94,1.06)" }, { transform: "none" }], { duration: 170, easing: "ease-out" });
  }

  async function play() {
    measure();
    if (!MOTION) { placePads(true); place(...REST); return; }
    placePads(false);
    const my = ++token; running = true;
    replay.hidden = true; ball.classList.remove("tappable");
    let spin = 0;
    place(...SHOTS[0].from);
    await new Promise(r => setTimeout(r, 380));
    for (const s of SHOTS) {
      if (my !== token) return;
      if (s.hit) { Sound.hit(); swing(s.hit); }
      if (s.move) move(...s.move);
      if (s.whiff) setTimeout(() => { if (my === token) swing("near"); }, s.dur * 0.45);
      const N = Math.max(6, Math.round(s.dur / 50));
      const H = Math.max(0, s.peak - (s.from[2] + s.to[2]) / 2);
      const bk = [], sk = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const x = lerp(s.from[0], s.to[0], t), y = lerp(s.from[1], s.to[1], t);
        const z = Math.max(0, lerp(s.from[2], s.to[2], t) + 4 * H * t * (1 - t));
        bk.push({ transform: ballTf(x, y, z, spin + s.spin * t), offset: t });
        sk.push({ ...shadowKF(x, y, z), offset: t });
      }
      const anim = ball.animate(bk, { duration: s.dur, easing: "linear", fill: "forwards" });
      shadow.animate(sk, { duration: s.dur, easing: "linear", fill: "forwards" });
      await anim.finished.catch(() => {});
      if (my !== token) return;
      if (s.land) { Sound.bounce(s.land); squash(); }
      spin += s.spin;
    }
    place(...REST, spin);
    running = false;
    replay.hidden = false;
    ball.classList.add("tappable");
  }

  function init() {
    measure();
    if (MOTION) { placePads(false); place(...SHOTS[0].from); } else { placePads(true); place(...REST); }
    // a tap on the ball or "Replay" is a deliberate ask for sound, so it works on a silenced iPhone
    replay.addEventListener("click", () => { Sound.boost(); play(); });
    ball.addEventListener("click", () => { if (!running) { Sound.boost(); play(); } });
    let rt;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (!running) { measure(); setPad(pads.near, pads.near.at); setPad(pads.far, pads.far.at); place(...REST); } }, 150); });
  }
  return { init, play, get running() { return running; }, duration: SHOTS.reduce((a, s) => a + s.dur, 380) };
})();

// ── Scroll: sidelines draw, scoreboards flip, the dribble ball hops ───────
let flipIO = null;
function observeFlips() {
  if (!MOTION || !("IntersectionObserver" in window)) return;
  flipIO ||= new IntersectionObserver(entries => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      en.target.classList.add("flip-in");
      flipIO.unobserve(en.target);
    }
  }, { rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll(".flips:not([data-seen])").forEach(f => { f.dataset.seen = "1"; flipIO.observe(f); });
}

function updateDraw() {
  if (!MOTION || view !== "list") return;
  const vh = innerHeight;
  for (const el of document.querySelectorAll(".court, .boxes.two")) {
    const r = el.getBoundingClientRect();
    if (!r.height) continue;
    el.style.setProperty("--draw", clamp((vh * 0.94 - r.top) / r.height, 0, 1).toFixed(4));
  }
}

const Dribble = (() => {
  const wrap = $("dribble"), b = $("dr-ball"), sh = $("dr-shadow");
  const G = 2700;
  let size = 24, floor = 0, h = 0, v = 0, spin = 0, sq = 0, lines = [];
  let lastY = scrollY, lastT = performance.now(), vScroll = 0, raf = 0, prevT = 0;
  let frames = 0, kicks = 0;

  function layout() {
    const w = innerWidth;
    const wrapW = Math.min(1240, w - 32);
    const gutter = (w - wrapW) / 2;
    size = w < 600 ? 20 : 24;
    let x;
    if (gutter >= 52) { x = w - gutter / 2 - size / 2; floor = innerHeight - 70 - size; }
    else if (w < 600) {
      const nav = document.querySelector(".views");
      x = w - 30 - size / 2;
      floor = innerHeight - (nav ? nav.offsetHeight : 74) - size - 1;
    } else { x = w - 12 - size; floor = innerHeight - 24 - size; }
    wrap.style.width = wrap.style.height = size + "px";
    wrap.style.transform = `translate(${x.toFixed(0)}px, ${floor.toFixed(0)}px)`;
    measure();
  }
  // every court line on the page: each box edge, each zone heading, the baseline
  function measure() {
    lines = [];
    const sy = scrollY;
    document.querySelectorAll("#board .box, #board .row, #board .zone-head, #court").forEach(el => {
      const r = el.getBoundingClientRect();
      if (!r.height) return;
      lines.push(r.top + sy);
      if (el.id === "court") lines.push(r.bottom + sy);
    });
    document.querySelectorAll(".s-row, .about > *, .organiser").forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.height) lines.push(r.top + sy);
    });
  }
  function render() {
    const sx = 1 + sq * 0.28, syy = 1 - sq * 0.28;
    b.style.transform = `translateY(${(-h).toFixed(1)}px) scale(${sx.toFixed(3)},${syy.toFixed(3)}) rotate(${spin.toFixed(0)}deg)`;
    sh.style.transform = `scale(${clamp(1 - h / 150, 0.35, 1).toFixed(3)})`;
    sh.style.opacity = clamp(0.85 - h / 180, 0.15, 0.85).toFixed(3);
  }
  function step(t) {
    frames++;
    const dt = prevT ? Math.min(0.034, (t - prevT) / 1000) : 0.016;
    prevT = t;
    if (h > 0 || v !== 0) {
      v -= G * dt; h += v * dt;
      if (h <= 0) {
        h = 0;
        if (v < -170) { Sound.bounce(Math.min(1, -v / 1100) * 0.6); sq = 1; v = -v * 0.46; }
        else v = 0;
      }
    }
    sq *= 0.78; if (sq < 0.01) sq = 0;
    render();
    if (h > 0 || v !== 0 || sq > 0) raf = requestAnimationFrame(step);
    else { raf = 0; prevT = 0; }
  }
  function wake() { if (!raf) raf = requestAnimationFrame(step); }
  function onScroll() {
    if (!MOTION) return;
    const y = scrollY, now = performance.now();
    const dy = y - lastY;
    vScroll = dy / Math.max(16, now - lastT) * 1000;
    spin += dy * 0.9;
    const impact = floor + size;
    for (const L of lines) {
      if ((L - lastY - impact) * (L - y - impact) < 0) {
        if (h < 4) { v = clamp(Math.abs(vScroll) * 0.5, 420, 1150); kicks++; }
        break;
      }
    }
    lastY = y; lastT = now;
    render(); wake();
  }
  function show(on) { wrap.classList.toggle("on", on); }
  return { layout, measure, onScroll, show, debug: () => ({ frames, kicks, h, v, running: !!raf }) };
})();

let scrollRaf = 0;
function onScroll() {
  if (scrollRaf) return;
  scrollRaf = requestAnimationFrame(() => { scrollRaf = 0; updateDraw(); Dribble.onScroll(); });
}

function afterRender() {
  observeFlips();
  updateDraw();
  Dribble.measure();
}

// ── Views ─────────────────────────────────────────────────────────────────
function setView(v, { scroll = true } = {}) {
  view = v;
  const isList = v === "list";
  $("hero").hidden = !isList;
  $("board").hidden = !isList;
  $("calendar-view").hidden = v !== "calendar";
  $("about-view").hidden = v !== "about";
  $("netbar").hidden = v === "about";
  $("netbar").classList.toggle("calendar", v === "calendar");
  for (const [k, id] of Object.entries({ list: "nav-home", calendar: "nav-calendar", about: "nav-about" })) {
    const a = $(id);
    if (k === v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  }
  if (scroll) scrollTo({ top: 0 });
  Dribble.show(!isList || heroOut);
  updateTitle();
  requestAnimationFrame(() => { Dribble.measure(); updateDraw(); });
}

// ── The address bar: every view, filter and layout lives in the URL ──────
// e.g. /?state=penang  ·  /?view=calendar&level=novice  ·  /?month=2027-01&layout=list
const slug = s => (s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const LEVEL_ALIAS = { novice: "novice", intermediate: "intermediate", inter: "intermediate", advanced: "advanced", adv: "advanced", open: "open" };
const LEVEL_NAME = { novice: "Novice", intermediate: "Intermediate", advanced: "Advanced", open: "Open" };
let pendingState = "";            // a state slug from the URL, matched once the sheet has loaded

function storedLayout() { try { return localStorage.getItem("pb-layout") === "list" ? "list" : "board"; } catch { return "board"; } }
function knownStates() { return [...new Set(allTournaments.map(t => (t.State || "").trim()).filter(Boolean))]; }
function resolveState() {
  if (!allTournaments.length) return;
  stateFilter = pendingState ? (knownStates().find(s => slug(s) === pendingState) || "") : "";
}

// Reads the URL into the filters and returns the view to show.
function readURL() {
  const p = new URLSearchParams(location.search);
  let v = p.get("view") || (location.hash === "#/calendar" ? "calendar" : location.hash === "#/about" ? "about" : "list");
  if (!["list", "calendar", "about"].includes(v)) v = "list";
  pendingState = slug(p.get("state"));
  resolveState();
  const m = p.get("month") || "";
  monthFilter = /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : "";
  skillFilters.clear();
  (p.get("level") || "").split(",").forEach(l => { const k = LEVEL_ALIAS[l.trim().toLowerCase()]; if (k) skillFilters.add(k); });
  sortMode = ["deadline", "prize"].includes(p.get("sort")) ? p.get("sort") : "date";
  searchQuery = (p.get("q") || "").trim().toLowerCase();
  const lay = p.get("layout");
  layout = lay === "list" || lay === "board" ? lay : storedLayout();
  return v;
}

function urlFor(v = view) {
  const q = [];
  if (v !== "list") q.push("view=" + v);
  const st = stateFilter ? slug(stateFilter) : (!allTournaments.length ? pendingState : "");
  if (st) q.push("state=" + st);
  if (monthFilter) q.push("month=" + monthFilter);
  if (skillFilters.size) q.push("level=" + ["novice", "intermediate", "advanced", "open"].filter(k => skillFilters.has(k)).join(","));
  if (sortMode !== "date") q.push("sort=" + sortMode);
  if (searchQuery) q.push("q=" + encodeURIComponent(searchQuery));
  if (layout === "list") q.push("layout=list");
  return location.pathname + (q.length ? "?" + q.join("&") : "");
}
function writeURL(push = false) {
  const next = urlFor();
  if (next !== location.pathname + location.search || location.hash) history[push ? "pushState" : "replaceState"](null, "", next);
  for (const [k, id] of Object.entries({ list: "nav-home", calendar: "nav-calendar", about: "nav-about" })) $(id).href = urlFor(k);
  updateTitle();
}
function updateTitle() {
  const base = "MyTournament.PB";
  if (view === "about") { document.title = `About · ${base}`; return; }
  const lv = ["novice", "intermediate", "advanced", "open"].filter(k => skillFilters.has(k)).map(k => LEVEL_NAME[k]).join(" & ");
  const mo = monthFilter ? `${MONTHS[+monthFilter.slice(5) - 1]} ${monthFilter.slice(0, 4)}` : "";
  if (!lv && !stateFilter && !mo && view === "list") { document.title = `${base} · Malaysia pickleball calendar`; return; }
  const what = `${lv ? lv + " p" : "P"}ickleball tournaments in ${stateFilter || "Malaysia"}${mo ? ", " + mo : ""}`;
  document.title = `${view === "calendar" ? "Calendar · " : ""}${what} · ${base}`;
}
function shareView() {
  const url = location.href, title = document.title;
  if (navigator.share) navigator.share({ title, url }).catch(() => {});
  else navigator.clipboard.writeText(url).then(() => toast("Link copied")).catch(() => toast("Couldn't copy. Try again."));
}

function jumpTo(id, { smooth = true } = {}) {
  if (view !== "list") {
    setView("list", { scroll: false });
    // Calendar filters may have changed since the list was last rendered.
    renderList();
    writeURL(true);
  }
  let el = $(id);
  if (!el) {
    clearFilters();
    for (const k in sectionCollapsed) sectionCollapsed[k] = false;
    renderList();
    writeURL(false);
    el = $(id);
  }
  if (!el) return;
  const body = el.closest(".boxes, .rows");
  if (body && body.hidden) body.hidden = false;
  const glide = smooth && MOTION;
  el.scrollIntoView({ behavior: glide ? "smooth" : "auto", block: "center" });
  el.classList.remove("is-target"); void el.offsetWidth; el.classList.add("is-target");
}

// ── Filters UI ────────────────────────────────────────────────────────────
function buildSelects() {
  const months = [...new Set(allTournaments.map(t => t["Start Date"] || "").filter(s => DATE_RE.test(s)).map(s => s.slice(0, 7)))].sort();
  $("f-month").innerHTML = `<option value="">Any month</option>` + months.map(ym => `<option value="${ym}">${MONTHS[+ym.slice(5) - 1]} ${ym.slice(0, 4)}</option>`).join("");
  const PRIORITY = ["Klang Valley", "Penang", "Johor"];
  const all = [...new Set(allTournaments.map(t => (t.State || "").trim()).filter(Boolean))];
  const states = [...PRIORITY.filter(s => all.includes(s)), ...all.filter(s => !PRIORITY.includes(s)).sort()];
  $("f-state").closest(".sel").hidden = states.length <= 1;
  $("f-state").innerHTML = `<option value="">All states</option>` + states.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
}
function syncFilterUI() {
  document.querySelectorAll(".lvl-btn").forEach(b => b.setAttribute("aria-pressed", String(skillFilters.has(b.dataset.skill))));
  const st = $("f-state"), mo = $("f-month"), so = $("f-sort");
  st.value = stateFilter; mo.value = monthFilter; so.value = sortMode;
  st.classList.toggle("on", !!stateFilter); mo.classList.toggle("on", !!monthFilter); so.classList.toggle("on", sortMode !== "date");
  const q = $("q");
  if (q.value.trim().toLowerCase() !== searchQuery) q.value = searchQuery;
  $("q-clear").hidden = !searchQuery;
  document.querySelectorAll(".ls-btn").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.layout === layout)));
}
function clearFilters() {
  skillFilters.clear(); monthFilter = ""; stateFilter = ""; pendingState = ""; searchQuery = ""; sortMode = "date";
  syncFilterUI();
}
function rerender() {
  syncFilterUI();
  if (view === "calendar") { renderCalendar(); Dribble.measure(); } else renderList();
}
// a filter changed: redraw and put it in the address bar
function commit() { rerender(); writeURL(false); }

// ── Share & toast ─────────────────────────────────────────────────────────
function handleShare(t) {
  const id = t.ID || "";
  const url = id ? `${location.origin}${location.pathname}?id=${encodeURIComponent(id)}` : location.href;
  const title = t["Tournament Name"] || "MyTournament.PB";
  if (navigator.share) navigator.share({ title, text: `${title} · Malaysian pickleball tournament`, url }).catch(() => {});
  else navigator.clipboard.writeText(url).then(() => toast("Link copied")).catch(() => toast("Couldn't copy. Try again."));
}
function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("visible");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("visible"), 2800);
}

// ── Wiring ────────────────────────────────────────────────────────────────
let heroOut = false;
function wire() {
  // sound: on by default, unlocked by the first tap or key press; the header button mutes
  const unlock = () => {
    Sound.unlock();
    if (Sound.state() === "running" || Sound.muted) ["pointerdown", "keydown", "touchend", "click"].forEach(ev => removeEventListener(ev, unlock, true));
  };
  ["pointerdown", "keydown", "touchend", "click"].forEach(ev => addEventListener(ev, unlock, true));
  const sb = $("sound");
  const syncSound = () => { sb.setAttribute("aria-pressed", String(!Sound.muted)); sb.querySelector(".sound-l").textContent = Sound.muted ? "Sound off" : "Sound on"; sb.setAttribute("aria-label", Sound.muted ? "Sound is off. Turn sound on" : "Sound is on. Mute"); };
  sb.addEventListener("click", () => {
    // On an iPhone the first press makes sure you can hear it (even on silent) instead of muting
    if (Sound.needsBoost) { Sound.boost().then(() => Sound.hit()); toast("Sound on"); return; }
    const p = Sound.setMuted(!Sound.muted); syncSound();
    if (!Sound.muted) p.then(() => Sound.hit());
  });
  syncSound();

  const q = $("q");
  let qt;
  q.addEventListener("input", () => { searchQuery = q.value.trim().toLowerCase(); rerender(); clearTimeout(qt); qt = setTimeout(() => writeURL(false), 350); });
  $("q-clear").addEventListener("click", () => { q.value = ""; searchQuery = ""; commit(); q.focus(); });
  document.querySelectorAll(".lvl-btn").forEach(b => b.addEventListener("click", () => {
    const k = b.dataset.skill;
    skillFilters.has(k) ? skillFilters.delete(k) : skillFilters.add(k);
    Sound.tock();
    commit();
  }));
  $("f-state").addEventListener("change", e => { stateFilter = e.target.value; pendingState = slug(stateFilter); commit(); });
  $("f-month").addEventListener("change", e => { monthFilter = e.target.value; commit(); });
  $("f-sort").addEventListener("change", e => { sortMode = e.target.value; commit(); });
  $("clear-all").addEventListener("click", () => { clearFilters(); commit(); });
  document.querySelectorAll(".ls-btn").forEach(b => b.addEventListener("click", () => {
    if (layout === b.dataset.layout) return;
    layout = b.dataset.layout;
    try { localStorage.setItem("pb-layout", layout); } catch {}
    Sound.tock();
    commit();
  }));
  $("share-view").addEventListener("click", shareView);

  // tabs are real links; JS keeps the filters and swaps the view without a reload
  document.querySelectorAll(".view-tab").forEach(a => a.addEventListener("click", e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    const v = a.id === "nav-calendar" ? "calendar" : a.id === "nav-about" ? "about" : "list";
    if (v === view) { scrollTo({ top: 0, behavior: MOTION ? "smooth" : "auto" }); return; }
    setView(v);
    writeURL(true);
    if (v !== "about") rerender();
  }));
  // back / forward
  const fromURL = () => { const v = readURL(); syncFilterUI(); setView(v, { scroll: false }); rerender(); writeURL(false); };
  addEventListener("popstate", fromURL);

  document.addEventListener("click", e => {
    const tog = e.target.closest(".zone-toggle");
    if (tog) {
      const k = tog.dataset.sec;
      sectionCollapsed[k] = !sectionCollapsed[k];
      $(`body-${k}`).hidden = sectionCollapsed[k];
      tog.setAttribute("aria-expanded", String(!sectionCollapsed[k]));
      Sound.tock();
      afterRender();
      return;
    }
    const sh = e.target.closest(".btn-share");
    if (sh) { const t = allTournaments.find(x => x.ID === sh.dataset.id); if (t) handleShare(t); return; }
    if (e.target.closest("[data-hit]")) { Sound.hit(); return; }
    const j = e.target.closest("[data-jump]");
    if (j) { e.preventDefault(); jumpTo(j.dataset.jump); }
  });

  addEventListener("hashchange", () => { if (location.hash.startsWith("#/")) fromURL(); });   // old #/calendar links
  addEventListener("scroll", onScroll, { passive: true });
  let rt;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { Dribble.layout(); updateDraw(); }, 150); });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([en]) => { heroOut = !en.isIntersecting; Dribble.show(view !== "list" || heroOut); }, { threshold: 0 }).observe($("hero"));
    const gg = document.querySelector(".gg");
    new IntersectionObserver((ens, obs) => { if (ens[0].isIntersecting) { gg.classList.add("tap"); obs.disconnect(); } }, { threshold: 0.6 }).observe(gg);
  }
}

// A restored page can skip navigation entirely. Check only on return, never while reading.
function watchForUpdates() {
  const release = document.documentElement.dataset.release;
  const day = todayMYT();
  let checking = false;

  async function checkRelease() {
    if (document.hidden || checking || !release) return;
    checking = true;
    try {
      const response = await fetch(location.pathname, { cache: "no-cache" });
      if (!response.ok) return;
      const latest = (await response.text()).match(/<html[^>]* data-release="([a-f0-9]+)"/)?.[1];
      if (!document.hidden && latest && (latest !== release || todayMYT() !== day)) {
        location.reload();
      }
    } catch {
      // Keep the current calendar usable offline. Retry when connectivity returns.
    } finally {
      checking = false;
    }
  }

  document.addEventListener("visibilitychange", checkRelease);
  addEventListener("pageshow", event => { if (event.persisted) checkRelease(); });
  addEventListener("online", checkRelease);
}

async function init() {
  watchForUpdates();
  wire();
  Rally.init();
  Dribble.layout();
  const v = readURL();
  syncFilterUI();
  setView(v, { scroll: false });
  setTimeout(() => Rally.play(), 450);
  try {
    allTournaments = await fetchTournaments();
    sectionCollapsed.past = allTournaments.filter(t => !t.isPast).length >= 4;
    buildSelects();
    resolveState();
    renderHero(allTournaments);
    rerender();
    if (location.hash.startsWith("#/") || (pendingState && !stateFilter)) writeURL(false);   // tidy old or unknown links
    else { updateTitle(); for (const [k, id] of Object.entries({ list: "nav-home", calendar: "nav-calendar", about: "nav-about" })) $(id).href = urlFor(k); }
    observeFlips();
    const latest = allTournaments.map(t => t.source_verified).filter(Boolean).sort().pop();
    $("footer-stats").innerHTML = `${latest ? shortDate(latest) + " " + latest.slice(0, 4) : "—"}<span class="sep"></span>${plural(allTournaments.length, "verified event")}`;
    if (document.fonts) document.fonts.ready.then(() => { Dribble.measure(); updateDraw(); });
    const deep = new URLSearchParams(location.search).get("id");
    if (deep) setTimeout(() => jumpTo(deep, { smooth: false }), 60);
  } catch (err) {
    console.error("init failed:", err);
    $("next-up").textContent = "Could not load tournaments. Check your connection and refresh.";
    $("sec-coming").innerHTML = `<div class="empty"><b>Could not load tournaments.</b>Check your connection and refresh the page.</div>`;
  }
}

document.addEventListener("DOMContentLoaded", init);
