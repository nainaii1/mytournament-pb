/* MyTournament.PB · mytournamentpb.com
   Part 1: data layer, unchanged in behaviour from the previous site:
   gviz CSV → Verified rows → Malaysia-time status → sections and filters.
   Part 2: "Centre Court" front end (court, rally, scoreboards, sound). */

const SHEET_ID = "1fBi6Mxz0pY8IFCP9hhLWB_R_i9J7obMEA5YoA6PkpDg";
const SHEET_NAME = "Tournaments";
const CSV_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(SHEET_NAME)}`;
const AI_NOTES_URL = "data/ai-notes.json";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_MAP = { jan:"01",feb:"02",mar:"03",apr:"04",may:"05",jun:"06",jul:"07",aug:"08",sep:"09",oct:"10",nov:"11",dec:"12" };
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const RECENT_LIMIT = 6;

// ── Parsing (from app.js) ─────────────────────────────────────────────────
function normalizeDate(s) {
  if (!s) return s;
  s = s.trim();
  if (DATE_RE.test(s)) return s;
  const m = s.match(/^(\d{1,2})-([A-Za-z]{3,})-(\d{4})$/);
  if (m) {
    const mon = MONTH_MAP[m[2].slice(0,3).toLowerCase()];
    if (mon) return `${m[3]}-${mon}-${m[1].padStart(2,"0")}`;
  }
  return s;
}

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

function parseCSV(text) {
  const rows = []; let row = []; let field = ""; let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false; }
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}

const DATE_FIELDS = new Set(["Start Date", "End Date", "Reg Deadline"]);
const HEADER_ALIASES = { "Entry Fee (RM) per team": "Entry Fee (RM)", "Merch Value (RM)": "Merch (RM)" };

function rowsToObjects(rows) {
  if (rows.length < 2) return [];
  const headers = rows[0].map(h => HEADER_ALIASES[h.trim()] ?? h.trim());
  if (headers[0] && headers[0] !== "Status" && headers[0].endsWith("Status")) headers[0] = "Status";
  return rows.slice(1).map(r => {
    const obj = {};
    headers.forEach((key, i) => {
      const val = (r[i] ?? "").trim();
      obj[key] = DATE_FIELDS.has(key) ? normalizeDate(val) : val;
    });
    return obj;
  });
}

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
  return { ...t, isClosed, isClosingSoon, isLive, isPast, dlDays: days };
}

async function fetchTournaments() {
  const res = await fetch(CSV_URL);
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
  const rows = parseCSV(await res.text());
  const today = todayMYT();
  return rowsToObjects(rows)
    .filter(t => t.Status === "Verified" || t.Status === "Published")
    .sort((a, b) => (a["Start Date"] || "~").localeCompare(b["Start Date"] || "~"))
    .map(t => annotate(t, today));
}

function parseMoney(s) { return parseFloat(String(s).replace(/[^0-9.]/g, "")) || 0; }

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
  else if (mode === "prize") arr.sort((a, b) => parseMoney(b["Prize Pool (RM)"]) - parseMoney(a["Prize Pool (RM)"]));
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
  if (/rm/i.test(s)) return s;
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
  if (t.isClosed) {
    const sd = daysUntil(t["Start Date"], today);
    const sub = sd === 1 ? "Starts tomorrow" : sd > 1 ? `Starts in ${plural(sd, "day")}` : "";
    return { cls: "is-closed", word: "Reg closed", sub };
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
const Sound = (() => {
  let ctx = null, master = null, noise = null, lastBounce = 0;
  let muted = false;
  try { muted = localStorage.getItem("pb-sound") === "off"; } catch {}

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.7;
      master.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 0.12);
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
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
    get muted() { return muted; },
    setMuted(m) {
      muted = m;
      try { localStorage.setItem("pb-sound", m ? "off" : "on"); } catch {}
      if (!m) ensure();
    },
    state: () => (ctx ? ctx.state : "none"),
    hit: () => pock({ tone: 1150, band: 2600, q: 4, gain: 0.34, decay: 0.055 }),
    bounce(s = 1) {
      const now = performance.now();
      if (now - lastBounce < 165) return false;          // at most ~6 per second
      lastBounce = now;
      return pock({ tone: 620, band: 1500, q: 3, gain: 0.22 * clamp(s, 0.2, 1), decay: 0.08 });
    },
    tock: () => pock({ tone: 1700, band: 3400, q: 6, gain: 0.07, decay: 0.03 }),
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
const sectionCollapsed = { closing: false, coming: false, past: false };

const matchesSkill = t => {
  if (!skillFilters.size) return true;
  const b = parseSkillLevel((t["Skill Level"] || "").trim());
  if (!b.length) return true;
  return b.some(s => s.bucket === BUCKET_ALL || skillFilters.has(bucketToCls(s.bucket)));
};
const matchesMonth = t => !monthFilter || !DATE_RE.test(t["Start Date"] || "") || t["Start Date"].startsWith(monthFilter);
const matchesState = t => !stateFilter || (t.State || "").trim() === stateFilter;
const matchesSearch = t => !searchQuery || ["Tournament Name", "Venue", "State", "Skill Level", "Organizer"].some(k => (t[k] || "").toLowerCase().includes(searchQuery));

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
    else action = `<a class="btn-reg" data-hit href="${href}" target="_blank" rel="noopener">Register${on} ${icon("i-out")}</a>`;
  }

  return `
<article class="box ${e.cls}" id="${id}" aria-labelledby="n-${id}">
  <p class="box-date">${boxDate(t, today)}</p>
  <div class="box-head">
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

function renderZone(key, title, sub, list, today, { anchor = "", two = false } = {}) {
  const collapsed = sectionCollapsed[key];
  return `
<div class="zone-head"${anchor ? ` id="${anchor}"` : ""}>
  <h2 class="zh">${title}<em>${sub}</em></h2>
  <button class="zone-toggle" type="button" data-sec="${key}" aria-expanded="${!collapsed}" aria-controls="body-${key}">${plural(list.length, "event")} ${icon("i-chev")}</button>
</div>
<div class="boxes${two ? " two" : ""}" id="body-${key}"${collapsed ? " hidden" : ""}>
${list.map(t => renderBox(t, today)).join("")}
</div>`;
}

// ── Hero: scoreboard and next to close ───────────────────────────────────
function renderHero(all) {
  const open = all.filter(t => !t.isPast && !t.isClosed);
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
  const filtered = allTournaments.filter(matchesMonth).filter(matchesState).filter(matchesSkill).filter(matchesSearch);
  const { closing, coming, past } = bucketTournaments(sortTournaments(filtered, sortMode));
  const filtersOn = Boolean(searchQuery || monthFilter || stateFilter || skillFilters.size);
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
function renderCalendar() {
  const today = todayMYT();
  const end = addDays(today, CAL_DAYS - 1);
  const list = sortTournaments(allTournaments.filter(t => !t.isPast).filter(matchesSkill).filter(matchesSearch), "date")
    .filter(t => DATE_RE.test(t["Start Date"] || "") && lastDay(t) >= today && t["Start Date"] <= end);

  let days = "", bg = "";
  for (let i = 0; i < CAL_DAYS; i++) {
    const ds = addDays(today, i), p = parts(ds);
    const we = p.dow === "Sat" || p.dow === "Sun", mon = p.dow === "Mon";
    const label = i === 0 ? `<span class="wk">Today</span>` : (mon || p.d === 1) ? `<span class="wk">${p.d} ${p.mon}</span>` : "";
    days += `<div class="sd">${label}<b>${p.d}</b>${p.dow.slice(0, 2)}</div>`;
    bg += `<i class="${we ? "we" : ""}${mon ? " mon" : ""}${i === 0 ? " today" : ""}"></i>`;
  }
  const rows = list.map(t => {
    const s = t["Start Date"], e = lastDay(t);
    const c0 = Math.max(0, daysUntil(s, today)) + 1;
    const c1 = Math.min(CAL_DAYS - 1, daysUntil(e, today)) + 2;
    const dl = (t["Reg Deadline"] || "").trim();
    const dd = daysUntil(dl, today);
    let extra = "";
    if (!t.isClosed && dd !== null && dd >= 0 && dd < CAL_DAYS && dl < s) {
      extra = `<i class="s-dl" style="grid-column:${dd + 1}" title="Registration closes ${esc(shortDate(dl))}"></i>`;
      if (dd + 2 < c0) extra += `<i class="s-wait" style="grid-column:${dd + 2} / ${c0}"></i>`;
    }
    const cls = t.isClosed ? " closed" : t.isClosingSoon ? " soon" : "";
    const status = t.isClosed ? "registration closed" : t.isClosingSoon ? "closing this week" : "registration open";
    return `<div class="s-row">
      <a class="s-name" href="#${esc(t.ID)}" data-jump="${esc(t.ID)}"><span>${esc(t["Tournament Name"])}</span></a>
      <div class="s-lane">${extra}<span class="s-bar${cls}" style="grid-column:${c0} / ${c1}" title="${esc(t["Tournament Name"])} · ${esc(shortDate(s))}${e !== s ? " – " + esc(shortDate(e)) : ""} · ${status}"></span></div>
    </div>`;
  }).join("");

  $("calendar-view").innerHTML = `
  <div class="season-head">
    <h2 class="season-h">The season<em>Next 10 weeks<span class="sep"></span><span lang="ms">sepuluh minggu akan datang</span></em></h2>
    <div class="legend" aria-label="Legend">
      <span><i class="lg lg-open"></i>Registration open</span>
      <span><i class="lg lg-closed"></i>Registration closed</span>
      <span><i class="lg lg-dl"></i>Deadline</span>
      <span><i class="lg lg-net"></i>Today</span>
    </div>
  </div>
  <div class="season-scroll" style="--days:${CAL_DAYS}">
    <div class="season-grid">
      <div class="s-bg" aria-hidden="true">${bg}</div>
      <div class="s-top"><div class="s-row"><div class="s-corner">${plural(list.length, "event")}</div><div class="s-days">${days}</div></div></div>
      ${rows || `<div class="season-empty">No verified tournaments in this window yet. Recently played events are in the list.</div>`}
    </div>
  </div>
  <p class="season-note">Tap an event name to open it in the list.</p>`;
}

// ── The hero rally: serve, return, third-shot drop into the kitchen ──────
// Court coordinates in feet: x across (0–20, left to right from the camera),
// y along (0 far baseline – 44 near baseline, net at 22), z height.
const Rally = (() => {
  const stage = $("stage"), ball = $("ball3d"), shadow = $("b-shadow"), padN = $("pad-near"), padF = $("pad-far"), replay = $("replay");
  let u = 20, tilt = 64, token = 0, running = false;
  // near player serves from the right; far player returns, then moves up to the kitchen line
  const PAD_N = [16.7, 45.3, 0.55], PAD_F = [3.9, 1.0, 1.0], PAD_F2 = [8.3, 15.6, 0.9];
  const SHOTS = [
    { from: [15.4, 44.2, 2.6], to: [6.2, 7.5, 0],     peak: 7.0, dur: 1080, hit: "near", land: 1,   spin: 540 },  // serve, cross-court
    { from: [6.2, 7.5, 0],     to: [4.6, 1.9, 2.8],   peak: 4.0, dur: 420,  spin: 180 },
    { from: [4.6, 1.9, 2.8],   to: [12.8, 37.8, 0],   peak: 8.5, dur: 1150, hit: "far",  land: 1,   spin: 600, farMoves: true }, // deep return
    { from: [12.8, 37.8, 0],   to: [14.4, 43.6, 2.4], peak: 3.6, dur: 380,  spin: 160 },
    { from: [14.4, 43.6, 2.4], to: [9.4, 18.6, 0],    peak: 7.5, dur: 1380, hit: "near", land: 1,   spin: 480 },  // third-shot drop
    { from: [9.4, 18.6, 0],    to: [9.0, 16.6, 1.1],  peak: 1.6, dur: 330,  spin: 90 },
    { from: [9.0, 16.6, 1.1],  to: [11.4, 26.8, 0],   peak: 4.0, dur: 900,  hit: "far2", land: 1,   spin: 260 },  // dink into the near kitchen
    { from: [11.4, 26.8, 0],   to: [11.8, 27.8, 0],   peak: 1.0, dur: 320,  land: 0.4,  spin: 110 },
    { from: [11.8, 27.8, 0],   to: [12.0, 28.3, 0],   peak: 0.3, dur: 190,  land: 0.2,  spin: 50 },
    { from: [12.0, 28.3, 0],   to: [12.1, 28.6, 0],   peak: 0,   dur: 420,  spin: 40 },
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
  let farAt = PAD_F;
  function placePads(far = PAD_F) {
    farAt = far;
    padF.getAnimations().forEach(a => a.cancel());
    padN.style.transform = padTf(PAD_N, -16);
    padF.style.transform = padTf(far, 14);
  }
  function moveFarUp(dur) {
    padF.animate([{ transform: padTf(PAD_F, 14) }, { transform: padTf(PAD_F2, 14) }], { duration: dur, delay: 250, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" })
      .finished.then(() => { if (running) { padF.getAnimations().forEach(a => a.cancel()); padF.style.transform = padTf(PAD_F2, 14); farAt = PAD_F2; } }).catch(() => {});
  }
  function swing(pad, p, base, dir) {
    if (!MOTION) return;
    pad.animate([{ transform: padTf(p, base) }, { transform: padTf(p, base + dir * 46) }, { transform: padTf(p, base) }],
      { duration: 300, easing: "cubic-bezier(.2,.8,.3,1)" });
  }
  function squash() {
    const svg = ball.firstElementChild;
    svg.animate([{ transform: "scale(1.3,.72)" }, { transform: "scale(.94,1.06)" }, { transform: "none" }], { duration: 170, easing: "ease-out" });
  }

  async function play() {
    measure();
    if (!MOTION) { placePads(PAD_F2); place(...REST); return; }
    placePads(PAD_F);
    const my = ++token; running = true;
    replay.hidden = true; ball.classList.remove("tappable");
    let spin = 0;
    place(...SHOTS[0].from);
    await new Promise(r => setTimeout(r, 380));
    for (const s of SHOTS) {
      if (my !== token) return;
      if (s.hit === "near") { Sound.hit(); swing(padN, PAD_N, -16, -1); }
      if (s.hit === "far") { Sound.hit(); swing(padF, PAD_F, 14, 1); }
      if (s.hit === "far2") { Sound.hit(); swing(padF, PAD_F2, 14, 1); }
      if (s.farMoves) moveFarUp(s.dur + 600);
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
    if (MOTION) { placePads(PAD_F); place(...SHOTS[0].from); } else { placePads(PAD_F2); place(...REST); }
    replay.addEventListener("click", () => { Sound.unlock(); play(); });
    ball.addEventListener("pointerdown", () => { if (!running) { Sound.unlock(); play(); } });
    let rt;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (!running) { measure(); placePads(farAt); place(...REST); } }, 150); });
  }
  return { init, play, get running() { return running; } };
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
    document.querySelectorAll("#board .box, #board .zone-head, #court").forEach(el => {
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
  if (v === "calendar") renderCalendar();
  if (scroll) scrollTo({ top: 0 });
  Dribble.show(!isList || heroOut);
  requestAnimationFrame(() => { Dribble.measure(); updateDraw(); });
}
const viewFromHash = () => location.hash === "#/calendar" ? "calendar" : location.hash === "#/about" ? "about" : "list";

function jumpTo(id, { smooth = true } = {}) {
  if (view !== "list") setView("list", { scroll: false });
  if (location.hash.startsWith("#/")) history.replaceState(null, "", "#/");
  let el = $(id);
  if (!el) {
    clearFilters();
    for (const k in sectionCollapsed) sectionCollapsed[k] = false;
    renderList();
    el = $(id);
  }
  if (!el) return;
  const body = el.closest(".boxes");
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
}
function clearFilters() {
  skillFilters.clear(); monthFilter = ""; stateFilter = ""; searchQuery = ""; sortMode = "date";
  syncFilterUI();
}
function rerender() {
  syncFilterUI();
  if (view === "calendar") { renderCalendar(); Dribble.measure(); } else renderList();
}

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

// ── AI notes (About) ──────────────────────────────────────────────────────
async function loadAiNotes() {
  const el = $("ai-notes");
  const say = text => { el.textContent = ""; const p = document.createElement("p"); p.textContent = text; el.appendChild(p); };
  try {
    const res = await fetch(AI_NOTES_URL, { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    const notes = Array.isArray(data.notes) ? data.notes : [];
    if (!notes.length) { say("We're building this: the first reviewed notes will appear here."); return; }
    el.textContent = "";
    for (const n of notes.slice(-6).reverse()) {
      const card = document.createElement("div"); card.className = "ai-note";
      const h = document.createElement("div"); h.className = "ai-note-name"; h.textContent = n.name || "";
      const p = document.createElement("div"); p.className = "ai-note-text"; p.textContent = n.note || "";
      card.append(h, p); el.appendChild(card);
    }
    const f = document.createElement("p"); f.className = "ai-note-foot";
    f.textContent = `Drafted by Claude, reviewed by a person. Last updated ${data.updated || "—"}.`;
    el.appendChild(f);
  } catch { say("Notes are unavailable right now."); }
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
  const syncSound = () => { sb.setAttribute("aria-pressed", String(!Sound.muted)); sb.querySelector(".sound-l").textContent = Sound.muted ? "Muted" : "Sound"; sb.setAttribute("aria-label", Sound.muted ? "Sound is off. Turn sound on" : "Sound is on. Mute"); };
  sb.addEventListener("click", () => { Sound.setMuted(!Sound.muted); syncSound(); Sound.tock(); });
  syncSound();

  const q = $("q");
  q.addEventListener("input", () => { searchQuery = q.value.trim().toLowerCase(); rerender(); });
  $("q-clear").addEventListener("click", () => { q.value = ""; searchQuery = ""; rerender(); q.focus(); });
  document.querySelectorAll(".lvl-btn").forEach(b => b.addEventListener("click", () => {
    const k = b.dataset.skill;
    skillFilters.has(k) ? skillFilters.delete(k) : skillFilters.add(k);
    Sound.tock();
    rerender();
  }));
  $("f-state").addEventListener("change", e => { stateFilter = e.target.value; rerender(); });
  $("f-month").addEventListener("change", e => { monthFilter = e.target.value; rerender(); });
  $("f-sort").addEventListener("change", e => { sortMode = e.target.value; rerender(); });
  $("clear-all").addEventListener("click", () => { clearFilters(); rerender(); });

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

  addEventListener("hashchange", () => { if (location.hash.startsWith("#/")) setView(viewFromHash()); });
  addEventListener("scroll", onScroll, { passive: true });
  let rt;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { Dribble.layout(); updateDraw(); }, 150); });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([en]) => { heroOut = !en.isIntersecting; Dribble.show(view !== "list" || heroOut); }, { threshold: 0 }).observe($("hero"));
    const gg = document.querySelector(".gg");
    new IntersectionObserver((ens, obs) => { if (ens[0].isIntersecting) { gg.classList.add("tap"); obs.disconnect(); } }, { threshold: 0.6 }).observe(gg);
  }
}

async function init() {
  wire();
  Rally.init();
  Dribble.layout();
  loadAiNotes();
  setView(viewFromHash(), { scroll: false });
  setTimeout(() => Rally.play(), 450);
  try {
    allTournaments = await fetchTournaments();
    sectionCollapsed.past = allTournaments.filter(t => !t.isPast).length >= 4;
    buildSelects();
    renderHero(allTournaments);
    rerender();
    observeFlips();
    const today = todayMYT();
    $("footer-stats").innerHTML = `${shortDate(today)} ${today.slice(0, 4)}<span class="sep"></span>${plural(allTournaments.length, "verified event")}`;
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
