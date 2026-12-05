// Runs on Cloudflare Pages: merges Decap's JSON entries into files the site can fetch.
const fs = require('fs'), path = require('path');
const dir = 'content/projects';
const projects = (fs.existsSync(dir) ? fs.readdirSync(dir) : [])
  .filter(f => f.endsWith('.json'))
  .map(f => ({ slug: f.replace(/\.json$/, ''), ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) }))
  .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
fs.mkdirSync('public/data', { recursive: true });
fs.writeFileSync('public/data/projects.json', JSON.stringify(projects));
fs.copyFileSync('content/info.json', 'public/data/info.json');
console.log(`Built ${projects.length} projects`);
