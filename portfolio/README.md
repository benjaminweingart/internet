# Portfolio: Cloudflare Pages + Decap CMS

## Deploy
1. Push this folder to a GitHub repo.
2. Cloudflare Pages > Create project > connect repo. Build command: `node build.js`. Output directory: `public`.
3. GitHub > Settings > Developer settings > OAuth Apps > New. Homepage URL: your site. Callback URL: `https://YOUR-SITE/oauth/callback`.
4. Cloudflare Pages > Settings > Environment variables: add `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.
5. Edit `public/admin/config.yml`: set `repo` and `base_url`. Commit.
6. Open `https://YOUR-SITE/admin` and log in with GitHub. Each save commits to the repo and Cloudflare redeploys (about a minute).

## Local editing
Uncomment `local_backend: true` in config.yml, run `npx decap-server`, then `node build.js && npx serve public` and open `/admin`.

## Tweaks
Fonts, spacing and colors are variables at the top of `public/style.css`. Sample content and placeholder images are included; delete them in the CMS.
