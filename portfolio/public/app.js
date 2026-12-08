const $ = s => document.querySelector(s), app = $('#app');
const TYPES = [['all','All'],['art-direction','Art Direction'],['photography','Photography'],['creative-production','Creative / Community Production']];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const paras = s => esc(s).split(/\n{2,}/).map(t => `<p>${t.replace(/\n/g,'<br>')}</p>`).join('');
// Every project gets its own hand-drawn dot, generated from its slug so it stays the same on each visit
const seeded = str => { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
const blob = seed => {
  const r = seeded(seed), n = 8 + Math.floor(r() * 4), sx = .8 + r() * .35, sy = .8 + r() * .35, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (r() - .5) * .42;
    let rad = 3.5 + r() * 1.5;
    if (r() < .3) rad *= .86;
    pts.push([5 + Math.cos(a) * rad * sx, 5 + Math.sin(a) * rad * sy]);
  }
  const f = v => v.toFixed(2);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return { d: d + 'Z', rot: Math.floor(r() * 360), size: .56 + r() * .2 };
};
const dot = slug => { const b = blob(String(slug)); return `<svg class="dot" viewBox="-.5 -.5 11 11" aria-hidden="true" style="width:${b.size.toFixed(2)}em;height:${b.size.toFixed(2)}em;transform:rotate(${b.rot}deg)"><path d="${b.d}"/></svg>`; };
let data = {}, cleanup = () => {};

async function load() {
  const [p, i] = await Promise.all([fetch('/data/projects.json').then(r => r.json()), fetch('/data/info.json').then(r => r.json())]);
  data = { p, i };
  $('#name').textContent = i.name || '';
  document.title = i.name || 'Portfolio';
  route();
}
addEventListener('hashchange', route);

function route() {
  cleanup(); cleanup = () => {}; scrollTo(0, 0);
  const [, view, arg] = location.hash.split('/');
  $('#nav-projects').classList.toggle('on', view === 'projects' || view === 'project' || !view);
  $('#nav-info').classList.toggle('on', view === 'information');
  if (view === 'project') return project(arg);
  if (view === 'information') return info();
  home(arg || 'all');
}

function home(type) {
  const list = data.p.filter(p => type === 'all' || (p.categories || []).includes(type));
  app.innerHTML = `
    <nav class="filters">${TYPES.map(([k, l]) => `<a href="#/projects/${k}" class="${k === type ? 'on' : ''}">${l}</a>`).join('')}</nav>
    <section class="grid" id="grid">${list.length ? '' : '<p class="empty">Nothing here yet.</p>'}</section>`;
  const grid = $('#grid'); let n = 0;
  // Reveal 3 projects (one row) at a time as you scroll
  const add = () => {
    list.slice(n, n + 3).forEach((p, k) => grid.insertAdjacentHTML('beforeend',
      `<a class="card" href="#/project/${esc(p.slug)}"><img src="${esc(p.cover)}" alt="${esc(p.title)}">
       <p class="cap">${dot(p.slug)} ${esc(p.title)}${p.role ? ' - ' + esc(p.role) : ''}</p></a>`));
    n += 3;
  };
  const check = () => { if (n < list.length && innerHeight + scrollY > document.documentElement.scrollHeight - 500) add(); };
  add(); setTimeout(check, 150);
  addEventListener('scroll', check); grid.addEventListener('load', check, true);
  cleanup = () => removeEventListener('scroll', check);
}

function project(slug) {
  const p = data.p.find(x => x.slug === slug);
  if (!p) return home('all');
  const media = p.media && p.media.length ? p.media : [{ image: p.cover }];
  const bts = p.bts || [];
  app.innerHTML = `<section class="detail">
    <div class="info">
      <div class="col"><h1>${esc(p.title)}</h1>${paras(p.description)}</div>
      <div class="col">${p.function ? `<h4>Function</h4><p>${esc(p.function)}</p>` : ''}
        ${(p.team || []).length ? `<h4>Team</h4><p>${p.team.map(esc).join('<br>')}</p>` : ''}</div>
    </div>
    <div class="stage" id="stage"></div>
    ${bts.length ? `<div class="bts" id="bts"><span></span><div class="btsmedia"></div></div>` : ''}
  </section><div class="pager" id="pager"></div>`;
  let i = 0, b = 0;
  const show = () => {
    const m = media[i];
    $('#stage').innerHTML = m.video
      ? `<video src="${esc(m.video)}" autoplay muted loop playsinline controls></video>`
      : `<img src="${esc(m.image)}" alt="${esc(m.alt || p.title)}">`;
    $('#pager').textContent = media.length > 1 ? `${i + 1} · ${media.length}` : '';
  };
  const step = d => { i = (i + d + media.length) % media.length; show(); };
  $('#stage').addEventListener('click', e => {
    if (e.target.tagName === 'VIDEO') return;
    const r = $('#stage').getBoundingClientRect(); step(e.clientX < r.left + r.width / 2 ? -1 : 1);
  });
  const key = e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); };
  addEventListener('keydown', key); cleanup = () => removeEventListener('keydown', key);
  show();
  if (bts.length) {
    const draw = () => {
      const it = bts[b], src = typeof it === 'string' ? { image: it } : it;
      $('#bts span').textContent = `BTS ${b + 1}/${bts.length}`;
      $('#bts .btsmedia').innerHTML = src.video
        ? `<video src="${esc(src.video)}" autoplay muted loop playsinline></video>`
        : `<img src="${esc(src.image)}" alt="${esc(src.alt || 'Behind the scenes')}">`;
    };
    $('#bts').addEventListener('click', () => { b = (b + 1) % bts.length; draw(); }); draw();
  }
}

function info() {
  const i = data.i;
  app.innerHTML = `<section class="infopage">
    ${i.portrait ? `<img class="portrait" src="${esc(i.portrait)}" alt="${esc(i.name)}">` : ''}
    <div class="b1">${paras(i.bio)}</div>
    <div class="b2"><h4>Contact</h4><p>${[i.email && `<a href="mailto:${esc(i.email)}">${esc(i.email)}</a>`, esc(i.phone),
      i.instagram && `<a href="https://instagram.com/${esc(i.instagram.replace('@',''))}" target="_blank" rel="noopener">${esc(i.instagram)}</a>`,
      esc(i.location)].filter(Boolean).join('<br>')}</p></div>
    ${(i.clients || []).length ? `<div class="b3"><h4>Selected clients</h4><p>${i.clients.map(esc).join('<br>')}</p></div>` : ''}
  </section>`;
}
load();
