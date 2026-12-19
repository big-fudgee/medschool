/* Chart registry: topic files reference these by name with <canvas data-chart="name">. */
(() => {
const rc = v => { const p = document.createElement('span'); p.style.color = v; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c };
window.chartColors = () => ({s1: rc('var(--s1)'), s2: rc('var(--s2)'), s3: rc('var(--s3)'), ink: rc('var(--ink)'), mut: rc('var(--mut)'), line: rc('var(--line)'), bg: rc('var(--bg)'), soft: rc('var(--soft)'), acc: rc('var(--acc)')});
const tip = c => ({backgroundColor: c.ink, titleColor: c.bg, bodyColor: c.bg, padding: 10, cornerRadius: 8});
const base = (c, extra = {}) => Object.assign({responsive: true, maintainAspectRatio: false, animation: {duration: 400},
  plugins: {legend: {labels: {color: c.ink, usePointStyle: true, boxWidth: 10, font: {family: 'Inter'}}}, tooltip: tip(c)},
  scales: {x: {grid: {display: false}, ticks: {color: c.mut}, border: {color: c.line}}, y: {grid: {color: c.line}, ticks: {color: c.mut}, border: {display: false}}}}, extra);
const bar = {borderRadius: 4, borderSkipped: false, maxBarThickness: 46};

/* draws "min–max" at the end of floating bars */
const rangeLabels = {id: 'rangeLabels', afterDatasetsDraw(ch) {
  const {ctx} = ch, c = ch.options.plugins.rangeLabels; if (!c || !c.color) return;
  ctx.save(); ctx.font = '600 11.5px Inter, sans-serif'; ctx.fillStyle = c.color; ctx.textBaseline = 'middle';
  ch.data.datasets.forEach((ds, di) => ch.getDatasetMeta(di).data.forEach((el, i) => { const v = ds.data[i]; if (!v || ch.getDatasetMeta(di).hidden) return;
    ctx.textAlign = 'left'; ctx.fillText(`${v[0]}–${v[1]}`, el.x + 6, el.y) }));
  ctx.restore() }};
/* labels each line at its last point */
const endLabels = {id: 'endLabels', afterDatasetsDraw(ch) {
  const {ctx} = ch, c = ch.options.plugins.endLabels; if (!c || !c.color) return;
  ctx.save(); ctx.font = '600 12px Inter, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
  ch.data.datasets.forEach((ds, di) => { const pts = ch.getDatasetMeta(di).data, p = pts[pts.length - 1]; if (!p) return;
    ctx.fillStyle = c.color; ctx.fillText(`${ds.label}: ${ds.data[ds.data.length - 1]}${c.unit || ''}`, p.x - 10, p.y + (c.offsets?.[di] || 0)) });
  ctx.restore() }};
/* shaded vertical bands with a title */
const bands = {id: 'bands', beforeDatasetsDraw(ch) {
  const c = ch.options.plugins.bands; if (!c || !c.list) return; const {ctx, chartArea: a, scales: {x}} = ch;
  ctx.save(); c.list.forEach(b => { const x0 = x.getPixelForValue(b.from), x1 = x.getPixelForValue(b.to);
    ctx.fillStyle = b.fill; ctx.fillRect(x0, a.top, x1 - x0, a.bottom - a.top);
    ctx.fillStyle = c.color; ctx.font = '800 12px Manrope, Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(b.label, (x0 + x1) / 2, a.top + 14) });
  ctx.restore() }};
Chart.register(rangeLabels, endLabels, bands);

window.CHARTS = {
 /* PALS: normal ranges, horizontal so each range reads left to right */
 vitals: c => ({type: 'bar', data: {labels: ['1 month', '1 year', '2 years', '5 years', '10 years', '18 years'], datasets: [
   {label: 'Heart rate', data: [[110,180],[100,170],[90,160],[70,140],[60,120],[60,100]], backgroundColor: c.s1, ...bar, maxBarThickness: 16},
   {label: 'Respiratory rate', data: [[25,60],[20,50],[18,40],[17,30],[14,25],[12,20]], backgroundColor: c.s2, ...bar, maxBarThickness: 16}]},
  options: base(c, {indexAxis: 'y', layout: {padding: {right: 54}},
   plugins: {legend: base(c).plugins.legend, tooltip: {...tip(c), callbacks: {label: x => ` ${x.dataset.label}: ${x.raw[0]}–${x.raw[1]} per minute`}}, rangeLabels: {color: c.mut}},
   scales: {x: {min: 0, max: 190, grid: {color: c.line}, ticks: {color: c.mut, stepSize: 20}, border: {display: false}, title: {display: true, text: 'per minute', color: c.mut}}, y: {grid: {display: false}, ticks: {color: c.ink}, border: {color: c.line}}}})}),
 /* PALS: lecture formula vs ERC 5th centile, the gap shaded */
 sbp: c => ({type: 'line', data: {labels: ['1 month', '1 year', '2 years', '5 years', '10 years'], datasets: [
   {label: 'Formula', data: [70,72,74,80,90], borderColor: c.s2, backgroundColor: c.s2, borderWidth: 2, borderDash: [6,4], pointRadius: 4, pointHoverRadius: 6, fill: false},
   {label: 'ERC 5th centile', data: [50,70,73,75,80], borderColor: c.s1, backgroundColor: 'rgba(37,125,224,.12)', borderWidth: 2, pointRadius: 4, pointHoverRadius: 6, fill: '-1'}]},
  options: base(c, {interaction: {mode: 'index', intersect: false}, layout: {padding: {top: 8}},
   plugins: {legend: base(c).plugins.legend, tooltip: {...tip(c), callbacks: {label: x => ` ${x.dataset.label}: ${x.raw} mmHg`}}, endLabels: {color: c.ink, unit: ' mmHg', offsets: [-14, 18]}},
   scales: {...base(c).scales, y: {...base(c).scales.y, min: 40, max: 100, title: {display: true, text: 'minimum systolic BP, mmHg', color: c.mut}}}})}),
 /* PALS: compensation, with compensated / decompensated zones */
 comp: c => ({type: 'line', data: {labels: ['0%', '10%', '20%', '30%', '40%'], datasets: [
   {label: 'Heart rate', data: [100,125,145,165,175], borderColor: c.s2, backgroundColor: c.s2, borderWidth: 2.5, pointRadius: 3, tension: .3},
   {label: 'Blood pressure', data: [100,100,98,92,62], borderColor: c.s1, backgroundColor: c.s1, borderWidth: 2.5, pointRadius: 3, tension: .3},
   {label: 'Cardiac output', data: [100,90,78,66,48], borderColor: c.s3, backgroundColor: c.s3, borderWidth: 2.5, pointRadius: 3, tension: .3}]},
  options: base(c, {interaction: {mode: 'index', intersect: false},
   plugins: {legend: base(c).plugins.legend, tooltip: tip(c), bands: {color: c.mut, list: [{from: 0, to: 3, label: 'COMPENSATED: BP normal', fill: 'rgba(0,184,148,.08)'}, {from: 3, to: 4, label: 'DECOMPENSATED', fill: 'rgba(224,83,63,.12)'}]}},
   scales: {x: {grid: {display: false}, ticks: {color: c.mut}, border: {color: c.line}, title: {display: true, text: 'blood volume lost (schematic)', color: c.mut}}, y: {...base(c).scales.y, min: 40, max: 190, title: {display: true, text: '% of baseline (illustrative)', color: c.mut}}}})}),
 /* Pertussis (unchanged) */
 ptime: c => ({type: 'bar', data: {labels: ['Catarrhal', 'Paroxysmal', 'Convalescent', 'Culture', 'PCR', 'Serology'], datasets: [
   {label: 'Clinical stage', data: [[0,2],[2,8],[8,14],null,null,null], backgroundColor: c.s1, ...bar, skipNull: true},
   {label: 'Best test window', data: [null,null,null,[0,2],[0,4],[2,12]], backgroundColor: c.s2, ...bar, skipNull: true}]},
  options: base(c, {indexAxis: 'y', plugins: {...base(c).plugins, tooltip: {...tip(c), callbacks: {label: x => x.raw ? ` weeks ${x.raw[0]}–${x.raw[1]}` : ''}}},
   scales: {x: {grid: {color: c.line}, ticks: {color: c.mut}, border: {display: false}, min: 0, max: 14, title: {display: true, text: 'weeks (approximate)', color: c.mut}}, y: {grid: {display: false}, ticks: {color: c.ink}, border: {color: c.line}}}})}),
 uscases: c => ({type: 'bar', data: {labels: ['2023', '2024 (provisional)'], datasets: [{label: 'Cases', data: [7063, 35435], backgroundColor: c.s1, ...bar}]},
  options: base(c, {plugins: {legend: {display: false}, tooltip: {...tip(c), callbacks: {label: x => ` ${x.raw.toLocaleString('en')} cases`}}}})}),
 tdap: c => ({type: 'bar', data: {labels: ['Against disease', 'Against hospitalisation'], datasets: [{label: 'Effectiveness', data: [77.7, 90.5], backgroundColor: c.s1, ...bar}]},
  options: base(c, {indexAxis: 'y', plugins: {legend: {display: false}, tooltip: {...tip(c), callbacks: {label: x => ` ${x.raw}%`}}},
   scales: {x: {min: 0, max: 100, grid: {color: c.line}, ticks: {color: c.mut, callback: v => v + '%'}, border: {display: false}}, y: {grid: {display: false}, ticks: {color: c.ink}, border: {color: c.line}}}})})
};
})();
