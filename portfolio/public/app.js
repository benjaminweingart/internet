const $ = s => document.querySelector(s), app = $('#app');
const TYPES = [['all','All'],['art-direction','Art Direction'],['photography','Photography'],['creative-production','Creative / Community Production']];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const paras = s => esc(s).split(/\n{2,}/).map(t => `<p>${t.replace(/\n/g,'<br>')}</p>`).join('');
// Slightly uneven hand-drawn dots, cycled so no two neighbours match
const DOTS = [
  'M5.1 .6C7.6 .4 9.6 2.3 9.4 5S7.4 9.5 4.8 9.4 .5 7.3 .7 4.8 2.7 .8 5.1 .6Z',
  'M4.7 .5C7.3 .7 9.5 2.6 9.3 5.2S7.1 9.6 4.6 9.3.6 7.2 .8 4.6 2.4 .4 4.7 .5Z',
  'M5.3 .7C7.9 .9 9.3 3 9.5 5.3S7.5 9.4 5 9.5.7 7.6 .6 5.1 2.8 .5 5.3 .7Z'
];
const dot = i => `<svg class="dot" viewBox="0 0 10 10" aria-hidden="true" style="transform:rotate(${(i * 47) % 360}deg)"><path d="${DOTS[i % DOTS.length]}"/></svg>`;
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
       <p class="cap">${dot(n + k)} ${esc(p.title)}${p.role ? ' - ' + esc(p.role) : ''}</p></a>`));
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
    ${bts.length ? `<div class="bts" id="bts"><span></span><img alt="Behind the scenes"></div>` : ''}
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
    const draw = () => { $('#bts span').textContent = `BTS ${b + 1}/${bts.length}`; $('#bts img').src = bts[b]; };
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
