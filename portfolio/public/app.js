const $ = s => document.querySelector(s), app = $('#app');
const TYPES = [['all','All'],['art-direction','Art Direction'],['photography','Photography'],['creative-production','Creative / Community Production']];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const paras = s => esc(s).split(/\n{2,}/).map(t => `<p>${t.replace(/\n/g,'<br>')}</p>`).join('');
// Every project gets its own hand-drawn dot, generated from its slug so it stays the same on each visit
const seeded = str => { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
const blob = seed => {
  const r = seeded(seed), turns = 1.55 + r() * .35, dir = r() < .5 ? 1 : -1, jit = (r() - .5) * .25, a0 = (dir === 1 ? Math.PI * 1.25 : -Math.PI * .25) + jit - dir * turns * Math.PI * 2;
  const p1 = r() * 6.28, p2 = r() * 6.28, amp = .25 + r() * .25, cx = (r() - .5) * .5, cy = (r() - .5) * .5, N = 90, f = v => v.toFixed(2);
  const wob = (r() - .5) * .5, pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = a0 + dir * turns * Math.PI * 2 * t;
    const rad = .45 + 4.0 * t + Math.sin(t * 8 + p1) * amp + Math.sin(t * 15 + p2) * amp * .5;
    const w = (.45 + .85 * Math.sin(Math.min(1, t * 1.15) * Math.PI * .62) ** .8) * (t > .82 ? 1 - ((t - .82) / .18) ** 1.4 * .9 : 1) * (1 + Math.sin(t * 23 + p2) * .12 + wob * t);
    pts.push([5 + cx + Math.cos(a) * rad, 5 + cy + Math.sin(a) * rad, w]);
  }
  const L = [], R = [];
  for (let i = 0; i <= N; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
    L.push([pts[i][0] - dy * pts[i][2] / 2, pts[i][1] + dx * pts[i][2] / 2]);
    R.push([pts[i][0] + dy * pts[i][2] / 2, pts[i][1] - dx * pts[i][2] / 2]);
  }
  const all = L.concat(R.reverse());
  const d = 'M' + all.map(q => f(q[0]) + ' ' + f(q[1])).join('L') + 'Z';
  return { d, size: 1.4 + r() * .2 };
};
const dot = slug => { const b = blob(String(slug)); return `<svg class="dot" viewBox="0 0 10 10" aria-hidden="true" style="width:${b.size.toFixed(2)}em;height:${b.size.toFixed(2)}em"><path d="${b.d}"/></svg>`; };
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
