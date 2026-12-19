(() => {
const TABS = [['sum','Summary'],['terms','Terminology'],['cards','Flashcards'],['quiz','Questions'],['case','Clinical cases'],['src','Sources']];
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} }};
/* Progress is keyed by each item's permanent ID (uti-c04, uti-q02). v1 used positions (uti-3): convert it once. */
function fromV1() {
  const v1 = store.get('medstudy.v1', {}), conv = (o, k) => Object.fromEntries(Object.entries(o || {}).map(([id, v]) => [id.replace(/-(\d+)$/, (_, n) => `-${k}${String(+n + 1).padStart(2, '0')}`), v]));
  return {cards: conv(v1.cards, 'c'), quiz: conv(v1.quiz, 'q')};
}
const S = Object.assign({cards: {}, quiz: {}}, store.get('medstudy.v2', null) || fromV1());
const tabs = store.get('medstudy.tabs', {});
const save = () => { store.set('medstudy.v2', S); paintBadges(); paintProg() };
const byId = Object.fromEntries(TOPICS.map(t => [t.id, t]));
const cache = {};
let current = null;

/* ---------- diagrams ---------- */
const dark = matchMedia('(prefers-color-scheme: dark)').matches;
mermaid.initialize({startOnLoad: false, securityLevel: 'loose', theme: 'base', flowchart: {curve: 'basis', htmlLabels: true, padding: 12},
  themeVariables: dark ? {fontFamily: 'Inter, sans-serif', fontSize: '14px', primaryColor: '#18213a', primaryBorderColor: '#9db6ff', primaryTextColor: '#e8ecf4', lineColor: '#9aa3b8', edgeLabelBackground: '#0f1420', tertiaryColor: '#0f1420'}
  : {fontFamily: 'Inter, sans-serif', fontSize: '14px', primaryColor: '#eef3ff', primaryBorderColor: '#1b3a8c', primaryTextColor: '#151a26', lineColor: '#5a6275', edgeLabelBackground: '#ffffff', tertiaryColor: '#ffffff'}});
function renderVisuals(root) {
  if (!root) return;
  $$('canvas[data-chart]:not([data-done])', root).forEach(cv => { cv.dataset.done = 1; const f = window.CHARTS[cv.dataset.chart]; if (f) new Chart(cv, f(window.chartColors())) });
  const n = $$('pre.mermaid:not([data-processed])', root); if (n.length) mermaid.run({nodes: n}).catch(e => console.warn(e));
  $$('[data-waffle]:not([data-done])', root).forEach(w => { w.dataset.done = 1; const [y, n2] = w.dataset.waffle.split('/').map(Number); w.innerHTML = Array.from({length: n2}, (_, i) => `<i${i < y ? ' class="y"' : ''}></i>`).join('') });
}

/* ---------- search ---------- */
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const plain = h => new DOMParser().parseFromString(String(h).replace(/<(br|\/li|\/p|\/td|\/th|\/h\d|\/div)\b[^>]*>/gi, ' $&'), 'text/html').body.textContent;
/* searchable text of each tab, built once per topic */
function index(T) {
  if (T.index) return T.index;
  const d = T.data, parts = {sum: T.key + ' ' + T.summary, terms: d.terms.flat().join(' · '), cards: d.cards.map(c => c[0] + ' ' + c[1]).map(esc).join(' · '),
    quiz: d.quiz.map(x => esc([x.q, ...x.o, x.e].join(' '))).join(' · '), case: d.cases.map(c => esc([c.title, c.intro, ...c.steps.flat()].join(' '))).join(' · ')};
  return T.index = Object.entries(parts).map(([k, h]) => { const text = plain(h).replace(/\s+/g, ' ').normalize('NFC'); return {k, text, low: fold(text)} });
}
/* first tab containing the query, with the words around it */
function findIn(id, q) {
  if (!cache[id]) return null;
  for (const p of index(cache[id])) { const i = p.low.indexOf(q); if (i < 0) continue;
    const a = Math.max(0, i - 25), b = i + q.length + 35; return {k: p.k, snip: (a ? '…' : '') + p.text.slice(a, b) + (b < p.text.length ? '…' : '')} }
  return null;
}

/* ---------- sidebar ---------- */
function buildToc() {
  const q = fold($('#q').value.trim()), hits = {};
  let html = '', any = false;
  for (const c of COURSES) {
    const list = TOPICS.filter(t => { if (t.course !== c.id) return false; if (!q || fold(t.title + ' ' + t.group + ' ' + (t.short || '')).includes(q)) return true; return hits[t.id] = q.length > 1 && findIn(t.id, q) });
    if (!list.length) continue; any = true;
    const groups = [...new Set(list.map(t => t.group))].sort();
    html += `<details open><summary>${esc(c.title)} <span>${list.length}</span></summary>` + groups.map(g =>
      `<div class="grp">${esc(g)}</div>` + list.filter(t => t.group === g).sort((a, b) => a.title.localeCompare(b.title)).map(t =>
        `<a href="#${t.id}" data-id="${t.id}"${hits[t.id] ? ` data-tab="${hits[t.id].k}"` : ''}${current === t.id ? ' aria-current="page"' : ''}><span>${esc(t.title)}${hits[t.id] ? `<small class="hit">${esc(TABS.find(([k]) => k === hits[t.id].k)[1])}: ${esc(hits[t.id].snip)}</small>` : ''}</span><span class="bd" data-bd="${t.id}"></span></a>`).join('')).join('') + `</details>`;
  }
  $('#toc').innerHTML = any ? html : '<p class="none">No topics match.</p>';
  paintBadges();
}
function counts(id) { const d = cache[id]; if (!d) return null; const tot = d.data.cards.length, k = d.data.cards.filter(c => S.cards[id + '-' + c[2]] === 'known').length; return [k, tot] }
function paintBadges() { $$('[data-bd]').forEach(b => { const c = counts(b.dataset.bd); b.textContent = c ? `${c[0]}/${c[1]}` : '' }) }
function paintProg() { const c = current && counts(current); $('#prog').textContent = c ? `${c[0]} / ${c[1]} cards known` : '' }
const app = $('#app'), mobile = () => matchMedia('(max-width:900px)').matches;
if (store.get('medstudy.side', 'open') === 'closed') app.classList.add('collapsed');
$('#collapse').onclick = () => { if (mobile()) app.classList.remove('drawer'); else { app.classList.add('collapsed'); store.set('medstudy.side', 'closed') } };
$('#open').onclick = () => { if (mobile()) app.classList.add('drawer'); else { app.classList.remove('collapsed'); store.set('medstudy.side', 'open') } };
$('#scrim').onclick = () => app.classList.remove('drawer');
$('#q').oninput = buildToc;
$('#toc').addEventListener('click', e => {
  /* a search hit opens the tab it was found in */
  const a = e.target.closest('a[data-tab]'); if (a) { if (a.dataset.id === current) setTab(a.dataset.tab); else tabs[a.dataset.id] = a.dataset.tab }
  if (e.target.closest('a') && mobile()) app.classList.remove('drawer') });
$('#revlink').addEventListener('click', () => { if (mobile()) app.classList.remove('drawer') });

/* ---------- loading ---------- */
async function load(id) {
  if (cache[id]) return cache[id];
  const t = byId[id];
  const res = await fetch(`topics/${t.course}/${id}.html`);
  if (!res.ok) throw new Error('Could not load ' + id);
  const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
  const data = JSON.parse($('script.topic-data', doc).textContent);
  $('script.topic-data', doc).remove();
  return cache[id] = {data, head: $('.topic-head', doc).innerHTML, key: $('.key', doc)?.outerHTML || '', legend: $('.legend', doc)?.outerHTML || '', summary: $('.summary', doc).innerHTML};
}

/* ---------- topic rendering ---------- */
function card(t, i) {
  const [q, a, cid] = cache[t].data.cards[i], id = t + '-' + cid, s = S.cards[id] || '';
  return `<div class="fc" data-id="${id}" data-s="${s}"><div class="q">${esc(q)}</div><div class="a">${esc(a)}</div><div class="bt"><button class="btn" data-act="flip">Show answer</button><button class="btn" data-act="known">Known</button><button class="btn" data-act="again">Again</button></div><div class="st">${esc(byId[t].short || byId[t].title)}${s ? ' · marked ' + s : ''}</div></div>`;
}
function renderTopic(id) {
  const T = cache[id], d = T.data, t = byId[id];
  const course = COURSES.find(c => c.id === t.course);
  $('#crumb').textContent = `Year ${course.year} › ${course.title} › ${t.title}`;
  document.title = `${t.title} · Med School Notes`;
  const panes = {
    sum: T.summary,
    terms: `<p>Terms from the lecture that a Romanian-trained reader and an English examiner may read differently.</p><table class="stack"><thead><tr><th>As in the lecture</th><th>Note</th><th>Standard English</th></tr></thead><tbody>${d.terms.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table>`,
    cards: `<div class="fc-grid">${d.cards.map((_, i) => card(id, i)).join('')}</div>`,
    quiz: `<p id="score"></p>` + d.quiz.map((x, i) => `<div class="mcq" data-q="${id}-${x.id}"><b>${i + 1}. ${esc(x.q)}</b><ol>${x.o.map((o, j) => `<li><button data-j="${j}">${esc(o)}</button></li>`).join('')}</ol><div class="ex">${esc(x.e)}</div></div>`).join('') + `<button class="btn" data-reset="${id}">Reset answers</button>`,
    case: `<div class="case-pick">${d.cases.map((c, i) => `<button data-case="${i}" aria-pressed="${i === 0}">Case ${i + 1}<small>${esc(c.title || '')}</small></button>`).join('')}</div>` +
      d.cases.map((c, i) => `<div class="case${i === 0 ? ' on' : ''}" data-ci="${i}"><p><b>${esc(c.intro)}</b></p>${c.steps.map(([q, a]) => `<div class="step"><p style="margin:0 0 6px">${esc(q)}</p><button class="btn" data-act="step">Think, then reveal</button><div class="rev">${esc(a)}</div></div>`).join('')}</div>`).join('') +
      `<p class="note">Teaching cases. Doses deliberately left out: check them in a current formulary.</p>`,
    src: `<ol>${d.src.map(([n, u]) => `<li>${esc(n)}${u ? ` <a href="${u}" rel="noopener">Link</a>` : ''}</li>`).join('')}</ol><p class="note">Lecture data are marked <span class="t l">Lecture</span>, additions <span class="t g">Guideline</span>. Illustrations were generated for this site and labelled from the text; diagrams and charts were drawn for this site.</p>`
  };
  $('#content').innerHTML = `<article class="topic">${T.head}${T.key}${T.legend}<div class="tabs">${TABS.map(([k, n]) => `<button data-k="${k}" aria-pressed="false">${n}${k === 'cards' ? ` (${d.cards.length})` : k === 'quiz' ? ` (${d.quiz.length})` : k === 'case' ? ` (${d.cases.length})` : ''}</button>`).join('')}</div>${TABS.map(([k]) => `<div class="pane" data-p="${k}">${panes[k]}</div>`).join('')}</article>`;
  $$('.feat img').forEach(i => { const hide = () => i.closest('figure').hidden = true; i.addEventListener('error', hide); if (i.complete && !i.naturalWidth) hide() });
  paintQuiz(id);
  setTab(tabs[id] || 'sum');
}
function setTab(k) {
  tabs[current] = k; store.set('medstudy.tabs', tabs);
  $$('.tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
  $$('.pane').forEach(p => p.classList.toggle('on', p.dataset.p === k));
  renderVisuals($(`.pane[data-p="${k}"]`));
}
function paintQuiz(id) {
  let c = 0, n = 0; const qz = cache[id].data.quiz;
  qz.forEach(x => { const el = $(`[data-q="${id}-${x.id}"]`), a = S.quiz[id + '-' + x.id]; if (!el) return;
    el.classList.toggle('done', a != null);
    $$('button', el).forEach(b => { b.className = ''; if (a != null) { const j = +b.dataset.j; if (j === x.a) b.className = 'ok'; else if (j === a) b.className = 'no' } });
    if (a != null) { n++; if (a === x.a) c++ } });
  const sc = $('#score'); if (sc) sc.textContent = n ? `Score: ${c} / ${n} answered (${qz.length} total)` : `${qz.length} questions. Choose an answer to see the explanation.`;
}

/* ---------- home & review ---------- */
function renderHome() {
  $('#crumb').textContent = 'Med School Notes'; document.title = 'Med School Notes'; $('#prog').textContent = '';
  $('#content').innerHTML = `<div class="hero"><h2>Med School Notes</h2><p style="margin:0">Fifth-year study notes, one section per course. Pick a topic from the sidebar or below. Each topic has a summary with illustrations and flowcharts, terminology, flashcards, questions and clinical cases.</p></div>` +
    COURSES.map(c => `<h3>${esc(c.title)}</h3><div class="cards-home">${TOPICS.filter(t => t.course === c.id).map(t => `<a href="#${t.id}"><b>${esc(t.title)}</b><br><small>${esc(t.group)}</small></a>`).join('')}</div>`).join('');
}
async function renderReview() {
  $('#crumb').textContent = 'Review'; document.title = 'Review · Med School Notes'; $('#prog').textContent = '';
  $('#content').innerHTML = '<h2>Review</h2><p class="note">Loading…</p>';
  await Promise.all(TOPICS.map(t => load(t.id).catch(() => null)));
  const again = [], stats = [];
  for (const t of TOPICS) { const d = cache[t.id]; if (!d) continue;
    d.data.cards.forEach((c, i) => { if (S.cards[t.id + '-' + c[2]] === 'again') again.push(card(t.id, i)) });
    const qn = d.data.quiz.map(x => [x, S.quiz[t.id + '-' + x.id]]).filter(([, a]) => a != null);
    if (qn.length) stats.push(`<div class="tile"><b>${qn.filter(([x, a]) => a === x.a).length}/${qn.length}</b><span>${esc(t.short || t.title)} quiz</span></div>`) }
  $('#content').innerHTML = `<h2>Review</h2><p>Cards you marked <b>Again</b>, from every topic. Clear a card by marking it <b>Known</b>.</p>${stats.length ? `<div class="tiles">${stats.join('')}</div>` : ''}<div class="fc-grid" style="margin-top:16px">${again.join('') || '<p class="note">No cards marked Again yet. Use the Flashcards tab in each topic.</p>'}</div><p class="note" style="margin-top:24px">Progress is saved in this browser only.</p>`;
  paintBadges();
}

/* ---------- router ---------- */
async function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  current = byId[h] ? h : null;
  $$('#toc a').forEach(a => a.toggleAttribute('aria-current', a.dataset.id === current));
  $('#revlink').toggleAttribute('aria-current', h === 'review');
  if (h === 'review') return renderReview();
  if (!current) return renderHome();
  $('#content').innerHTML = '<p class="note">Loading…</p>';
  try { await load(current); renderTopic(current); paintProg(); paintBadges(); }
  catch (e) { $('#content').innerHTML = `<p>Couldn't load this topic. ${esc(e.message)}</p>` }
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);

/* ---------- interactions ---------- */
document.addEventListener('click', e => {
  const pin = e.target.closest('.pin, .feat ol li');
  if (pin) { const f = pin.closest('.feat'), n = pin.dataset.n; $$('.pin, ol li', f).forEach(x => x.classList.toggle('on', x.dataset.n === n)); return }
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.k && b.closest('.tabs')) return setTab(b.dataset.k);
  if (b.dataset.case != null) { $$('.case-pick button').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.case').forEach(c => c.classList.toggle('on', c.dataset.ci === b.dataset.case)); return }
  if (b.dataset.reset) { const t = b.dataset.reset; cache[t].data.quiz.forEach(x => delete S.quiz[t + '-' + x.id]); save(); paintQuiz(t); return }
  const q = b.closest('.mcq'); if (q && b.dataset.j != null) { const id = q.dataset.q; if (S.quiz[id] != null) return; S.quiz[id] = +b.dataset.j; save(); paintQuiz(id.slice(0, id.lastIndexOf('-'))); return }
  const act = b.dataset.act;
  if (act === 'step') { b.closest('.step').classList.add('open'); b.remove(); return }
  const f = b.closest('.fc'); if (!f) return;
  if (act === 'flip') { f.classList.toggle('open'); b.textContent = f.classList.contains('open') ? 'Hide answer' : 'Show answer'; return }
  if (act === 'known' || act === 'again') { S.cards[f.dataset.id] = act; save();
    $$(`.fc[data-id="${f.dataset.id}"]`).forEach(x => { x.dataset.s = act; const st = $('.st', x); st.textContent = st.textContent.split(' · ')[0] + ' · marked ' + act });
    if (location.hash === '#review' && act === 'known') renderReview() }
});
new MutationObserver(() => { for (const c of $$('.stack td:not([data-l])')) { let i = 0, p = c; while (p = p.previousElementSibling) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || '' } }).observe(document.body, {childList: true, subtree: true});

buildToc(); route();
/* fetch the other topics quietly so sidebar progress badges fill in */
(window.requestIdleCallback || setTimeout)(() => TOPICS.forEach(t => load(t.id).then(() => $('#q').value ? buildToc() : paintBadges()).catch(() => {})));
})();
