/* Frontend for the Project Alignment Standard Briefing store.
   Reads data/projects.json (written by tools/build_site.py) and each data/<project>/briefing.json
   and health.json. No build step, no dependencies. */
"use strict";

// ---------- tiny html helper (escapes every interpolation unless raw) ----------
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = s => new Raw(s);
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
function esc(v) {
  if (v == null || v === false) return "";
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(esc).join("");
  return String(v).replace(/[&<>"']/g, c => ESC[c]);
}
const html = (s, ...v) => raw(s.reduce((a, str, i) => a + str + (i < v.length ? esc(v[i]) : ""), ""));
const safeUrl = u => (typeof u === "string" && /^https?:\/\//i.test(u) ? u : null);
const ext = (u, label, cls = "") => safeUrl(u) ? html`<a class="${cls}" href="${u}" target="_blank" rel="noopener">${label}</a>` : html`<span class="${cls}">${label}</span>`;
const $ = (s, el = document) => el.querySelector(s);

// ---------- time ----------
function parseTime(s) {
  if (!s) return null;
  const t = Date.parse(String(s).replace(/([+-]\d\d)(\d\d)$/, "$1:$2"));
  return Number.isNaN(t) ? null : new Date(t);
}
function ago(s) {
  const d = parseTime(s);
  if (!d) return "—";
  const sec = (Date.now() - d) / 1000;
  if (sec < 60) return "just now";
  if (sec < 3600) return `${Math.floor(sec / 60)} min ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} h ago`;
  if (sec < 86400 * 30) return `${Math.floor(sec / 86400)} d ago`;
  return d.toISOString().slice(0, 10);
}
const fullTime = s => { const d = parseTime(s); return d ? d.toLocaleString() : ""; };
const ageDays = s => { const d = parseTime(s); return d ? (Date.now() - d) / 86400000 : Infinity; };
const when = s => html`<span title="${fullTime(s)}">${ago(s)}</span>`;

// ---------- tones ----------
const TONE = {
  // health
  stable: "ok", none: "mute", degraded: "warn", flaky: "warn", stale: "warn", unchecked: "warn", down: "bad",
  // audit
  pass: "ok", pending: "info", "not-checked": "mute", tbd: "warn", fail: "bad", missing: "bad", exempt: "mute",
  // items
  done: "ok", doing: "info", todo: "mute",
  // diagrams
  current: "ok", invalid: "bad",
  // project
  active: "ok", paused: "warn", archived: "mute",
  // threads
  blocked: "bad", spike: "spike", diagram: "warn", service: "bad", "audit-fail": "bad", "audit-tbd": "warn",
};
const tone = s => TONE[s] || "mute";
const pill = (s, label) => html`<span class="pill t-${tone(s)}">${label ?? s}</span>`;
const AUDIT_ICON = { pass: "✓", fail: "✕", missing: "✕", tbd: "●", pending: "◔", "not-checked": "–", exempt: "➖" };
const TYPE_LETTER = { epic: "E", story: "S", task: "T", spike: "?", bug: "B", subtask: "t" };
const typeBadge = t => html`<span class="ty ty-${TYPE_LETTER[t] ? t : "other"}" title="${t}">${TYPE_LETTER[t] || "•"}</span>`;

function bar(counts, order = ["done", "doing", "todo"]) {
  const total = order.reduce((a, k) => a + (counts[k] || 0), 0);
  if (!total) return html`<div class="bar"></div>`;
  return html`<div class="bar" title="${order.map(k => `${counts[k] || 0} ${k}`).join(" · ")}">${order.map(k =>
    counts[k] ? html`<i class="b-${k}" style="width:${(100 * counts[k] / total).toFixed(2)}%"></i>` : "")}</div>`;
}
const sumCounts = list => list.reduce((a, c) => ({ todo: a.todo + (c.todo || 0), doing: a.doing + (c.doing || 0), done: a.done + (c.done || 0) }), { todo: 0, doing: 0, done: 0 });

// ---------- data ----------
const S = { index: null, projects: new Map(), error: null };

async function getJSON(url) {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
}
async function load() {
  S.index = await getJSON("data/projects.json");
  await Promise.all(S.index.projects.map(async p => {
    const entry = { ...p, briefing: null, health: null, error: null };
    S.projects.set(p.slug, entry);
    try { entry.briefing = await getJSON(`data/${p.slug}/briefing.json`); } catch (e) { entry.error = e.message; }
    if (p.files.includes("health.json")) { try { entry.health = await getJSON(`data/${p.slug}/health.json`); } catch { } }
  }));
}

// derived facts for one project
function facts(p) {
  const b = p.briefing;
  const svcs = b.services || [];
  const probed = svcs.filter(s => s.health && s.health.state !== "none");
  const stable = probed.filter(s => s.health.state === "stable").length;
  const ms = b.track?.roadmap || [];
  const progress = ms.length ? sumCounts(ms.map(m => m.counts || {})) : sumCounts((b.track?.epics || []).map(e => e.counts || {}));
  const total = progress.todo + progress.doing + progress.done;
  const counts = b.audit?.counts || {};
  const threads = b.plan?.threads || [];
  const health_at = b.health_refreshed_at || b.inputs?.health;
  return { svcs, probed, stable, progress, total, counts, threads, health_at,
    unhealthy: probed.filter(s => s.health.state !== "stable"),
    blocked: [...(b.plan?.doing || []), ...(b.plan?.next || [])].filter(i => i.blocked) };
}

// ---------- layout ----------
function setTop(crumbs) {
  $("#crumbs").innerHTML = esc(crumbs.map((c, i) => html`<span class="muted">/</span>${c}`));
  const i = S.index;
  $("#top-meta").innerHTML = i ? esc(html`Built ${when(i.built_at)}${i.commit ? html` · ${i.repo ? ext(`${i.repo}/commit/${i.commit}`, i.commit, "mono") : i.commit}` : ""}`) : "";
}
function render() {
  const app = $("#app");
  if (S.error) { app.innerHTML = esc(html`<div class="error">Could not load the store: ${S.error}</div>`); return; }
  const parts = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  let out;
  if (parts[0] === "p" && S.projects.has(parts[1])) out = projectView(S.projects.get(parts[1]), parts[2] || "overview");
  else out = portfolioView();
  app.innerHTML = esc(out);
  wire(app);
}

// ---------- portfolio ----------
let filter = "";
function portfolioView() {
  setTop([]);
  document.title = "Projects";
  const all = [...S.projects.values()];
  const ok = all.filter(p => p.briefing);
  const q = filter.toLowerCase();
  const shown = ok.filter(p => !q || [p.slug, p.briefing.project?.name, p.briefing.project?.summary, p.briefing.project?.tracker?.project]
    .some(v => v && String(v).toLowerCase().includes(q)));
  const F = ok.map(p => [p, facts(p)]);
  const tot = {
    projects: ok.length,
    active: ok.filter(p => p.briefing.project?.status === "active").length,
    unhealthy: F.reduce((a, [, f]) => a + f.unhealthy.length, 0),
    doing: ok.reduce((a, p) => a + (p.briefing.plan?.doing?.length || 0), 0),
    threads: F.reduce((a, [, f]) => a + f.threads.length, 0),
  };
  const attention = F.flatMap(([p, f]) => f.threads.map(t => ({ p, t })))
    .sort((a, b) => ["blocked", "service", "audit-fail"].indexOf(b.t.kind) - ["blocked", "service", "audit-fail"].indexOf(a.t.kind));

  return html`
  <div class="page-hd">
    <div><h1>Projects</h1><div class="lede">Briefings from the alignment store — where each project stands, what's next, and whether its services are up.</div></div>
    <div class="right"><input class="search" id="filter" type="search" placeholder="Filter projects…" value="${filter}" aria-label="Filter projects"></div>
  </div>
  <div class="totals">
    ${total(tot.projects, "projects", `${tot.active} active`)}
    ${total(tot.doing, "items in progress")}
    ${total(tot.unhealthy, "services not stable", "", tot.unhealthy > 0)}
    ${total(tot.threads, "open threads")}
  </div>
  <div class="cards">${shown.map(card)}${shown.length ? "" : html`<p class="empty">No project matches “${filter}”.</p>`}</div>
  ${all.filter(p => p.error).map(p => html`<p class="error section">${p.slug}: ${p.error}</p>`)}
  ${attention.length ? html`
  <div class="section">
    <div class="section-hd"><h2>Open threads</h2><span class="sub">across all projects</span></div>
    <ul class="threads panel">${attention.map(({ p, t }) => html`
      <li><a class="proj" href="#/p/${p.slug}">${p.briefing.project?.name || p.slug}</a>${pill(t.kind)}
      <span>${t.url ? ext(t.url, t.text) : t.text}</span></li>`)}</ul>
  </div>` : ""}`;
}
const total = (n, l, sub = "", alert = false) => html`<div class="panel total${alert ? " alert" : ""}"><div class="n">${n}</div><div class="l">${l}${sub ? html` · ${sub}` : ""}</div></div>`;

function card(p) {
  const b = p.briefing, pr = b.project || {}, f = facts(p);
  const focus = b.plan?.doing?.[0] ? ["Doing", b.plan.doing[0]] : b.plan?.next?.[0] ? ["Next", b.plan.next[0]] : null;
  const a = f.counts, aTotal = Object.values(a).reduce((x, y) => x + y, 0);
  const stale = ageDays(b.generated_at) > 7;
  return html`
  <a class="panel card" href="#/p/${p.slug}">
    <div class="hd"><h2>${pr.name || p.slug}</h2>${pill(pr.status || "unknown")}<span class="chip key">${pr.tracker?.project || pr.profile || ""}</span></div>
    <div class="sum">${(pr.summary || "").trim()}</div>
    <div class="stats">
      <div class="stat"><div class="l">Services</div>
        <div class="v">${f.probed.length ? `${f.stable}/${f.probed.length} stable` : "none probed"}</div>
        <div class="row" style="gap:3px">${f.svcs.map(s => html`<span class="dot t-${tone(s.health?.state)}" title="${s.id}: ${s.health?.state}"></span>`)}</div></div>
      <div class="stat"><div class="l">Audit</div>
        <div class="v">${a.pass || 0}/${aTotal} pass</div>
        ${bar({ done: a.pass || 0, doing: a.pending || 0, bad: (a.fail || 0) + (a.missing || 0), pending: a.tbd || 0, mute: (a["not-checked"] || 0) + (a.exempt || 0) }, ["done", "doing", "pending", "bad", "mute"])}</div>
      <div class="stat"><div class="l">Progress</div>
        <div class="v">${f.total ? `${Math.round(100 * f.progress.done / f.total)}% · ${f.progress.done}/${f.total}` : "—"}</div>
        ${bar(f.progress)}</div>
    </div>
    ${focus ? html`<div class="focus"><span class="l">${focus[0]}</span><span class="mono small">${focus[1].id}</span> ${focus[1].title}</div>` : ""}
    <div class="ft"><span class="${stale ? "stale" : ""}">Briefing ${when(b.generated_at)}</span><span>Health ${when(f.health_at)}</span>
      ${f.threads.length ? html`<span style="margin-left:auto">${f.threads.length} open thread${f.threads.length > 1 ? "s" : ""}</span>` : ""}</div>
  </a>`;
}

// ---------- project ----------
const TABS = [["overview", "Overview"], ["model", "Model"], ["track", "Track"], ["plan", "Plan"]];
function projectView(p, tab) {
  if (!p.briefing) return html`<div class="error">${p.slug}: ${p.error}</div>`;
  const b = p.briefing, pr = b.project || {};
  if (!TABS.some(([k]) => k === tab)) tab = "overview";
  setTop([html`<a href="#/p/${p.slug}">${pr.name || p.slug}</a>`, html`<span>${TABS.find(([k]) => k === tab)[1]}</span>`]);
  document.title = `${pr.name || p.slug} · ${TABS.find(([k]) => k === tab)[1]}`;
  const n = {
    model: b.model?.diagrams?.length, track: b.track?.epics?.length,
    plan: (b.plan?.doing?.length || 0) + (b.plan?.next?.length || 0),
  };
  const fileLink = (f, label) => p.files.includes(f) ? html`<a class="chip" href="data/${p.slug}/${f}" target="_blank" rel="noopener">${label}</a>` : "";
  const body = { overview, model, track, plan }[tab](p);
  return html`
  <div class="proj-hd">
    <div class="title">
      <h1>${pr.name || p.slug}</h1>
      <div class="row">${pill(pr.status || "unknown")}<span class="chip">${pr.profile}</span>${(pr.traits || []).map(t => html`<span class="chip">${t}</span>`)}
        ${pr.tracker ? ext(pr.tracker.url, `Jira ${pr.tracker.project}`, "chip") : ""}
        <span class="muted small">Briefing ${when(b.generated_at)} · standard ${pr.standard}</span></div>
      ${pr.summary ? html`<p class="summary">${pr.summary.trim()}</p>` : ""}
    </div>
    <div class="files">${fileLink("briefing.html", "Original HTML")}${fileLink("BRIEFING.md", "Markdown")}${fileLink("briefing.json", "JSON")}
      ${S.index.repo ? ext(`${S.index.repo}/tree/main/${p.slug}`, "In repo", "chip") : ""}</div>
  </div>
  <nav class="tabs">${TABS.map(([k, l]) => html`<a href="#/p/${p.slug}/${k}" class="${k === tab ? "on" : ""}">${l}${n[k] ? html`<span class="n">${n[k]}</span>` : ""}</a>`)}</nav>
  ${body}`;
}

function overview(p) {
  const b = p.briefing, f = facts(p);
  // Recent checks: the full history from health.json, else the briefing's own short list (as briefing.html does).
  const hist = s => {
    const full = p.health?.services?.[s.id]?.history;
    return full?.length ? full.slice(-24) : (s.health?.recent || []).map(r => ({ result: r }));
  };
  const notTbd = v => v && String(v).trim().toUpperCase() !== "TBD";
  const links = s => Object.entries(s.links || {}).filter(([, u]) => typeof u === "string" && /^https?:\/\//.test(u));
  const pr = b.project || {};
  const healthy = f.svcs.filter(s => ["stable", "none"].includes(s.health?.state)).length;
  const cmds = Object.entries(b.commands || {});
  const items = b.audit?.items || [];
  const a = f.counts;
  return html`
  <div class="totals section">
    <div class="panel total"><div class="l">Profile</div><div class="n kpi">${pr.profile || "—"}</div></div>
    <div class="panel total"><div class="l">Tracker</div><div class="n kpi">${pr.tracker ? ext(pr.tracker.url, pr.tracker.project) : "—"}</div></div>
    <div class="panel total${healthy < f.svcs.length ? " alert" : ""}"><div class="l">Services healthy</div><div class="n kpi">${healthy}/${f.svcs.length}</div></div>
    <div class="panel total"><div class="l">Audit</div><div class="n kpi">${Object.entries(a).map(([k, v]) => html`<span title="${k}">${AUDIT_ICON[k] || ""}&nbsp;${v}</span> `)}</div></div>
  </div>
  ${f.threads.length ? html`<div class="section"><div class="section-hd"><h2>Open threads</h2></div>
    <ul class="threads panel">${f.threads.map(t => html`<li>${pill(t.kind)}<span>${t.url ? ext(t.url, t.text) : t.text}</span>
      ${t.ref ? html`<span class="muted small mono" style="margin-left:auto">${t.ref}</span>` : ""}</li>`)}</ul></div>` : ""}
  <div class="section">
    <div class="section-hd"><h2>Services</h2><span class="sub">${f.probed.length ? `${f.stable} of ${f.probed.length} probed services stable` : "no health checks"} · checked ${when(f.health_at)}</span></div>
    <div class="panel scroll-x"><table class="t">
      <thead><tr><th>Service</th><th>Purpose</th><th>Health</th><th>Recent checks</th><th>Links</th><th>Secret</th></tr></thead>
      <tbody>${f.svcs.map(s => html`<tr>
        <td><div class="svc-id">${s.id}</div><div class="muted small">${[s.kind, s.provider, s.product].filter(notTbd).join(" · ")}</div></td>
        <td>${s.purpose}</td>
        <td>${pill(s.health?.state || "unknown")}<div class="muted small">${s.health?.detail || ""}</div></td>
        <td>${hist(s).length ? html`<span class="hist">${hist(s).map(h => html`<i class="${h.result}" title="${h.at ? `${fullTime(h.at)} — ` : ""}${h.result}${h.detail ? `: ${h.detail}` : ""}${h.ms != null ? ` (${h.ms} ms)` : ""}"></i>`)}</span>
            <div class="muted small">last ${when(s.health?.last_at)}</div>` : html`<span class="muted small">—</span>`}</td>
        <td>${links(s).map(([k, u]) => html`${ext(u, k)} `)}</td>
        <td>${s.secret_ref ? html`<code class="small">${s.secret_ref}</code>` : html`<span class="muted">—</span>`}</td>
      </tr>`)}</tbody></table></div>
  </div>
  <div class="grid cols-2 section">
    <div>
      <div class="section-hd"><h2>Audit</h2><span class="sub">${Object.entries(a).map(([k, v]) => `${v} ${k}`).join(" · ")}</span></div>
      <ul class="audit panel">${items.map(it => html`<li>
        <span class="num">${it.num}</span><span>${it.name}</span>${pill(it.status, `${AUDIT_ICON[it.status] || ""} ${it.status}`)}
        ${it.detail ? html`<span class="detail">${it.detail}</span>` : ""}</li>`)}</ul>
    </div>
    <div>
      <div class="section-hd"><h2>Commands</h2></div>
      <div class="panel">${cmds.length ? cmds.map(([k, c]) => html`<div class="cmd"><span class="name">${k}</span><code>${c}</code>
        <button class="copy" type="button" data-copy="${c}">Copy</button></div>`) : html`<div class="pad muted">None declared.</div>`}</div>
      <div class="section-hd section"><h2>Inputs</h2><span class="sub">what this Briefing was built from</span></div>
      <dl class="kv panel pad small">
        <dt>Generated</dt><dd>${fullTime(b.generated_at)}</dd>
        <dt>Tracker fetched</dt><dd>${fullTime(b.inputs?.tracker_fetched_at) || "—"}</dd>
        <dt>Latest Jira change</dt><dd>${fullTime(b.inputs?.tracker_max_updated) || "—"}</dd>
        <dt>Health refreshed</dt><dd>${fullTime(f.health_at) || "—"}</dd>
        <dt>Manifest hash</dt><dd class="mono">${b.inputs?.manifest || "—"}</dd>
        <dt>Store updated</dt><dd>${fullTime(p.updated) || "—"}</dd>
      </dl>
    </div>
  </div>`;
}

// Model: every diagram on one pannable, zoomable canvas (as in the generated briefing.html).
const MODEL_ORDER = ["context", "containers", "deployment", "data-model"];
const CARD_HD = 44, CARD_GAP = 40;
function sortDiagrams(cards) {
  const key = id => MODEL_ORDER.includes(id) ? [MODEL_ORDER.indexOf(id), id]
    : [id.startsWith("sequence-") ? 10 : id.startsWith("state-") ? 20 : 30, id];
  return [...cards].sort((a, b) => { const [x, y] = [key(a.id), key(b.id)]; return x[0] - y[0] || x[1].localeCompare(y[1]); });
}
// Justified rows: every card in a row is scaled to the same height so the row fills the row width
// exactly, leaving no holes under short diagrams. `breaks` are the indexes where a new row starts.
function layoutRows(sorted, breaks) {
  const rows = []; let s = 0;
  for (const b of [...breaks, sorted.length]) { rows.push(sorted.slice(s, b)); s = b; }
  // Row width in diagram pixels: the widest row at natural size, so cards stay near 100%.
  const RW = Math.max(...rows.map(r => r.reduce((t, c) => t + c.w, 0) + CARD_GAP * (r.length - 1)));
  let y = 0; const out = [];
  for (const r of rows) {
    const h = (RW - CARD_GAP * (r.length - 1)) / r.reduce((t, c) => t + c.w / c.h, 0);
    let x = 0;
    for (const c of r) { const w = h * c.w / c.h; out.push({ ...c, x, y, w, h: h + CARD_HD }); x += w + CARD_GAP; }
    y += h + CARD_HD + CARD_GAP;
  }
  return out;
}
function* rowBreaks(n) {  // every way to split n cards, in order, into rows
  for (let m = 0; m < 1 << Math.max(0, n - 1); m++) {
    const b = []; for (let i = 1; i < n; i++) if (m & (1 << (i - 1))) b.push(i);
    yield b;
  }
}
function model(p) {
  const ds = p.briefing.model?.diagrams || [];
  if (!ds.length) return html`<p class="empty section">No diagrams in this Briefing.</p>`;
  const sizes = new Map((p.diagrams || []).map(d => [d.id, d]));
  const input = sortDiagrams(ds.map(d => ({ ...d, has: sizes.has(d.id), w: sizes.get(d.id)?.w || 900, h: sizes.get(d.id)?.h || 300 })));
  // Pick the row split that fills the canvas best (largest Fit scale). The canvas fills the window
  // below the project header (cvSize), less the toolbar and Fit padding (cvFitTo).
  const vw = Math.min(window.innerWidth, 1240) - 48 - 80, vh = Math.max(460, window.innerHeight - 300) - 44 - 80;
  let cards = null, best = 0;
  const splits = input.length <= 12 ? rowBreaks(input.length) : [[...input.keys()].slice(1)];
  for (const br of splits) {
    const c = layoutRows(input, br);
    const W = Math.max(...c.map(k => k.x + k.w)), H = Math.max(...c.map(k => k.y + k.h));
    const fit = Math.min(vw / W, vh / H);
    if (fit > best * 1.001) { best = fit; cards = c; }
  }
  const W = Math.max(...cards.map(c => c.x + c.w)), H = Math.max(...cards.map(c => c.y + c.h));
  const src = id => `data/${p.slug}/diagrams/${encodeURIComponent(id)}.svg`;
  return html`
  <div class="canvas-wrap section">
    <div class="canvas" id="canvas" tabindex="0" aria-label="Diagram canvas">
      <div class="canvas-tools">
        <span class="hint">Drag to pan · scroll to zoom · double-click a diagram to focus it</span>
        <button type="button" data-cv="out" title="Zoom out (−)">−</button>
        <button type="button" data-cv="in" title="Zoom in (+)">+</button>
        <button type="button" data-cv="one" title="Actual size (0)">100%</button>
        <button type="button" data-cv="fit" title="Fit everything (F)">Fit</button>
      </div>
      <div class="world" id="world" data-w="${W.toFixed(0)}" data-h="${H.toFixed(0)}">${cards.map(c => html`
        <div class="dcard" data-id="${c.id}" style="left:${c.x.toFixed(0)}px;top:${c.y.toFixed(0)}px;width:${c.w.toFixed(0)}px"
             data-x="${c.x.toFixed(0)}" data-y="${c.y.toFixed(0)}" data-w="${c.w.toFixed(0)}" data-h="${c.h.toFixed(0)}">
          <div class="dhd">${c.id} ${pill(c.state)}${c.required ? html`<span class="chip">required</span>` : ""}
            ${c.drawn_at ? html`<span class="muted mono small">${String(c.drawn_at).slice(0, 7)}</span>` : ""}
            ${c.has ? html`<a class="open" href="${src(c.id)}" target="_blank" rel="noopener" title="Open the SVG on its own">↗</a>` : ""}</div>
          ${c.has ? html`<img src="${src(c.id)}" alt="${c.id} diagram" draggable="false" style="height:${(c.h - CARD_HD).toFixed(0)}px">`
                  : html`<div class="ph">${c.id}: no rendered SVG in the store</div>`}
        </div>`)}
      </div>
    </div>
  </div>
  <div class="section">
    <div class="section-hd"><h2>Diagrams</h2><span class="sub">${ds.length} in this Briefing · click a name to focus it on the canvas</span></div>
    <div class="panel scroll-x"><table class="t">
      <thead><tr><th>Diagram</th><th>State</th><th>Depicts</th><th>Drawn at</th><th>Source</th></tr></thead>
      <tbody>${ds.map(d => html`<tr>
        <td><button type="button" class="linkish" data-focus="${d.id}">${d.id}</button>${d.required ? html` <span class="chip">required</span>` : ""}
          ${d.note ? html`<div class="muted small">${d.note}</div>` : ""}</td>
        <td>${pill(d.state)}</td>
        <td>${(d.depicts || []).map(x => html`<span class="chip">${x}</span> `)}</td>
        <td class="mono small">${d.drawn_at ? String(d.drawn_at).slice(0, 7) : "—"}</td>
        <td class="mono small">${d.source || "—"}</td></tr>`)}</tbody></table></div>
  </div>`;
}

function track(p) {
  const t = p.briefing.track || {};
  if (!t.has_tracker && !(t.epics || []).length) return html`<p class="empty section">No tracker snapshot in this Briefing.</p>`;
  const epics = new Map((t.epics || []).map(e => [e.id, e]));
  const legend = html`<span class="legend"><span><i style="background:var(--ok)"></i>done</span><span><i style="background:var(--info)"></i>doing</span><span><i style="background:var(--line)"></i>to do</span></span>`;
  const stack = c => html`<div class="stack">${bar(c)}</div>
    <div class="muted small">${c.done || 0} done · ${c.doing || 0} in progress · ${c.todo || 0} to do</div>`;
  const epicChip = id => { const e = epics.get(id); return html`<span class="chip" title="${e?.status_name || e?.status || ""}"><span class="dot t-${tone(e?.status)}"></span> ${e ? ext(e.url, id) : id} ${e?.title || ""}</span>`; };
  const fetched = p.briefing.project?.tracker?.fetched_at;
  return html`
  <div class="section">
    <div class="section-hd"><h2>Milestones</h2>${fetched ? html`<span class="sub">tracker snapshot ${when(fetched)}</span>` : ""}<span class="right">${legend}</span></div>
    <div class="panel">${(t.roadmap || []).length ? t.roadmap.map(m => {
      const c = m.counts || {}, n = (c.todo || 0) + (c.doing || 0) + (c.done || 0);
      return html`<div class="ms">
        <div class="row"><h2>${ext(m.url, m.name)}</h2>${m.released ? pill("done", "released") : pill("todo", "unreleased")}
          <span class="muted small">${m.due ? `due ${m.due}` : "no due date"}</span>
          <span class="muted small" style="margin-left:auto">${n ? `${Math.round(100 * (c.done || 0) / n)}% · ${c.done || 0} of ${n} done${c.doing ? `, ${c.doing} doing` : ""}` : "no items"}</span></div>
        ${bar(c)}
        <div class="row small">${(m.epics || []).length ? m.epics.map(epicChip) : html`<span class="muted">no epics</span>`}</div>
      </div>`;
    }) : html`<div class="pad muted">No milestones.</div>`}
    ${t.unscheduled?.length ? html`<div class="ms"><div class="row"><h2>Unscheduled</h2><span class="muted small">open epics in no milestone</span></div>
      <div class="row small" style="margin-top:8px">${t.unscheduled.map(epicChip)}</div></div>` : ""}</div>
  </div>
  <div class="section">
    <div class="section-hd"><h2>Epics</h2><span class="sub">${(t.epics || []).length} in rank order${t.unscheduled?.length ? ` · ${t.unscheduled.length} unscheduled` : ""}</span></div>
    <div class="panel scroll-x"><table class="t">
      <thead><tr><th>Epic</th><th>Status</th><th>Milestone</th><th style="min-width:180px">Children</th><th>Updated</th></tr></thead>
      <tbody>${(t.epics || []).map(e => html`<tr>
        <td><span class="mono small">${ext(e.url, e.id)}</span> ${e.title}${e.blocked ? html` ${pill("blocked")}` : ""}
          ${(e.labels || []).map(l => html` <span class="chip">${l}</span>`)}</td>
        <td>${pill(e.status, e.status_name || e.status)}</td>
        <td>${(e.milestones || []).join(", ") || (e.status !== "done" ? html`<span class="muted">unscheduled</span>` : "")}</td>
        <td>${stack(e.counts || {})}</td>
        <td class="muted small">${when(e.resolved || e.updated)}</td>
      </tr>`)}</tbody></table></div>
  </div>`;
}

let decisionFilter = "";
function plan(p) {
  const pl = p.briefing.plan || {};
  // The window comes from the briefing (plan.recently_done_days); older briefings do not record it.
  const days = Number.isInteger(pl.recently_done_days) ? pl.recently_done_days : null;
  const doneWindow = days ? `in the last ${days} day${days === 1 ? "" : "s"}` : "";
  const doneLabel = days ? `Done ${doneWindow}` : "Recently done";
  const list = (items, empty, stamp) => items?.length ? html`<ul class="items">${items.map(i => html`<li>${typeBadge(i.type)}
    <span class="id">${ext(i.url, i.id)}</span><span class="tt">${i.title}${i.blocked ? html` ${pill("blocked")}` : ""}</span>
    <span class="when">${stamp ? when(stamp(i)) : i.status_name || ""}</span></li>`)}</ul>` : html`<div class="pad muted small">${empty}</div>`;
  const col = (title, st, items, empty, stamp) => html`<div class="panel">
    <div class="col-hd">${pill(st, title)}<span class="n">${items?.length || 0}</span></div>${list(items, empty, stamp)}</div>`;
  return html`
  <div class="grid cols-3 section">
    ${col("In progress", "doing", pl.doing, "Nothing in progress.", i => i.updated)}
    ${col("Next up", "todo", pl.next, "Nothing queued.")}
    ${col(doneLabel, "done", pl.recently_done, `Nothing finished ${doneWindow || "recently"}.`, i => i.resolved || i.updated)}
  </div>
  <div class="grid cols-2 section">
    <div>
      <div class="section-hd"><h2>Decisions</h2><span class="sub">${(pl.decisions || []).length} recorded</span>
        <span class="right"><input class="search" id="dfilter" type="search" placeholder="Search decisions…" value="${decisionFilter}" aria-label="Search decisions"></span></div>
      <div class="panel" id="decisions">${decisions(pl.decisions || [])}</div>
    </div>
    <div>
      <div class="section-hd"><h2>Open threads</h2></div>
      <div class="panel">${pl.threads?.length ? html`<ul class="threads">${pl.threads.map(t => html`<li>${pill(t.kind)}<span>${t.url ? ext(t.url, t.text) : t.text}</span></li>`)}</ul>`
        : html`<div class="pad muted small">None.</div>`}</div>
      <div class="section-hd section"><h2>Recent commits</h2><span class="sub">project repo</span></div>
      <div class="panel">${pl.commits?.length ? html`<ul class="items">${pl.commits.map(c => html`<li><span class="id">${c.sha}</span>
        <span class="tt">${c.subject}</span><span class="when">${c.date}</span></li>`)}</ul>` : html`<div class="pad muted small">None.</div>`}</div>
    </div>
  </div>`;
}
function decisions(all) {
  const q = decisionFilter.trim().toLowerCase();
  const hit = d => !q || [d.text, d.title, d.source].some(v => v && v.toLowerCase().includes(q));
  const mark = s => {
    if (!q) return s;
    const i = s.toLowerCase().indexOf(q);
    return i < 0 ? s : html`${s.slice(0, i)}<mark>${s.slice(i, i + q.length)}</mark>${s.slice(i + q.length)}`;
  };
  const ds = all.filter(hit);
  if (!ds.length) return html`<div class="pad muted small">${all.length ? "No decision matches." : "None recorded."}</div>`;
  const days = [];
  for (const d of ds) { const last = days[days.length - 1]; if (last && last.date === d.date) last.items.push(d); else days.push({ date: d.date, items: [d] }); }
  return html`<ul class="timeline">${days.map(g => html`<li class="day">${g.date || "undated"}</li>${g.items.map(d => html`
    <li class="dec"><span>${mark(d.text)}</span><span class="src">${ext(d.url, d.source)}</span>
    ${d.title ? html`<span class="muted small">${mark(d.title)}</span>` : ""}</li>`)}`)}</ul>`;
}

// ---------- interactions ----------
function wire(root) {
  const f = $("#filter", root);
  if (f) f.addEventListener("input", () => {
    filter = f.value; const pos = f.selectionStart; render();
    const g = $("#filter"); g.focus(); g.setSelectionRange(pos, pos);
  });
  const df = $("#dfilter", root);
  if (df) df.addEventListener("input", () => {
    decisionFilter = df.value;
    const p = S.projects.get(location.hash.split("/")[2]);
    $("#decisions").innerHTML = esc(decisions(p.briefing.plan?.decisions || []));
  });
  root.querySelectorAll("[data-copy]").forEach(b => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Copied"; b.classList.add("done"); }
    catch { b.textContent = "Copy failed"; }
    setTimeout(() => { b.textContent = "Copy"; b.classList.remove("done"); }, 1400);
  }));
  if ($("#canvas", root)) initCanvas($("#canvas", root));
}

// ---------- diagram canvas ----------
const CV = { s: 1, x: 0, y: 0 };
function cvApply() { const w = $("#world"); if (w) w.style.transform = `translate(${CV.x}px,${CV.y}px) scale(${CV.s})`; }
function cvFitTo(bx, by, bw, bh, pad = 80) {
  const vp = $("#canvas"); if (!vp || !vp.clientWidth) return;
  const top = 44; // room for the toolbar
  CV.s = Math.min((vp.clientWidth - pad) / bw, (vp.clientHeight - top - pad) / bh, 2);
  CV.x = (vp.clientWidth - bw * CV.s) / 2 - bx * CV.s;
  CV.y = top + (vp.clientHeight - top - bh * CV.s) / 2 - by * CV.s;
  cvApply();
}
function cvFit() { const w = $("#world"); if (w) cvFitTo(0, 0, +w.dataset.w, +w.dataset.h); }
function cvZoomAt(f, cx, cy) {
  const n = Math.min(Math.max(CV.s * f, .03), 4);
  CV.x = cx - (cx - CV.x) * n / CV.s; CV.y = cy - (cy - CV.y) * n / CV.s; CV.s = n; cvApply();
}
function cvCenter() { const vp = $("#canvas"); return [vp.clientWidth / 2, vp.clientHeight / 2]; }
function cvFocus(card) { if (card) cvFitTo(+card.dataset.x, +card.dataset.y, +card.dataset.w, +card.dataset.h, 40); }
// The canvas fills the rest of the window below the project header, so Fit shows everything.
function cvSize() {
  const vp = $("#canvas"); if (!vp) return;
  const top = vp.getBoundingClientRect().top + window.scrollY;
  vp.style.height = `${Math.max(460, window.innerHeight - top - 16)}px`;
}
function initCanvas(vp) {
  requestAnimationFrame(() => { cvSize(); cvFit(); });
  vp.addEventListener("wheel", e => {
    e.preventDefault();
    const r = vp.getBoundingClientRect();
    cvZoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  let drag = null;
  vp.addEventListener("pointerdown", e => {
    if (e.button !== 0 || e.target.closest("a, button")) return;
    // Without this the browser starts a text selection, and the next drag picks that selection up
    // as a native drag-and-drop of the whole canvas instead of panning.
    e.preventDefault(); getSelection().removeAllRanges(); vp.focus({ preventScroll: true });
    drag = { x: e.clientX - CV.x, y: e.clientY - CV.y, id: e.pointerId };
    vp.setPointerCapture(e.pointerId); vp.classList.add("drag");
  });
  vp.addEventListener("pointermove", e => {
    if (drag && e.pointerId === drag.id) { CV.x = e.clientX - drag.x; CV.y = e.clientY - drag.y; cvApply(); }
  });
  const end = e => { if (drag && e.pointerId === drag.id) { drag = null; vp.classList.remove("drag"); } };
  vp.addEventListener("pointerup", end); vp.addEventListener("pointercancel", end);
  vp.addEventListener("lostpointercapture", end);
  vp.addEventListener("dragstart", e => e.preventDefault());
  // Pointer capture retargets the double-click to the canvas itself, so find the card under the pointer.
  vp.addEventListener("dblclick", e =>
    cvFocus(document.elementsFromPoint(e.clientX, e.clientY).map(el => el.closest(".dcard")).find(Boolean)));
  vp.querySelectorAll("[data-cv]").forEach(b => b.addEventListener("click", () => {
    const k = b.dataset.cv;
    if (k === "fit") cvFit();
    else if (k === "one") cvZoomAt(1 / CV.s, ...cvCenter());
    else cvZoomAt(k === "in" ? 1.25 : 0.8, ...cvCenter());
  }));
  document.querySelectorAll("[data-focus]").forEach(b => b.addEventListener("click", () => {
    const card = [...vp.querySelectorAll(".dcard")].find(c => c.dataset.id === b.dataset.focus);
    vp.scrollIntoView({ behavior: "smooth", block: "nearest" }); cvFocus(card);
  }));
}
document.addEventListener("keydown", e => {
  if (e.target.matches("input, textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
  const parts = location.hash.replace(/^#\/?/, "").split("/");
  const k = Number(e.key);
  if (parts[0] === "p" && k >= 1 && k <= TABS.length) { location.hash = `#/p/${parts[1]}/${TABS[k - 1][0]}`; return; }
  if (!$("#canvas")) return;
  if (e.key === "f" || e.key === "F") cvFit();
  else if (e.key === "+" || e.key === "=") cvZoomAt(1.25, ...cvCenter());
  else if (e.key === "-") cvZoomAt(0.8, ...cvCenter());
  else if (e.key === "0") cvZoomAt(1 / CV.s, ...cvCenter());
});
window.addEventListener("resize", () => { if ($("#canvas")) { cvSize(); cvFit(); } });

window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });
load().catch(e => { S.error = e.message; }).finally(render);
