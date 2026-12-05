export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/oauth/auth') return auth(url, env);
    if (url.pathname === '/oauth/callback') return callback(request, url, env);
    return env.ASSETS.fetch(request);
  },
};

function auth(url, env) {
  const state = crypto.randomUUID();
  const params = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    scope: 'repo,user',
    state,
    redirect_uri: `${url.origin}/oauth/callback`,
  });
  return new Response(null, {
    status: 302,
    headers: {
      Location: `https://github.com/login/oauth/authorize?${params}`,
      'Set-Cookie': `oauth_state=${state}; HttpOnly; Secure; Path=/; Max-Age=600; SameSite=Lax`,
    },
  });
}

async function callback(request, url, env) {
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookie = (request.headers.get('Cookie') || '').match(/oauth_state=([^;]+)/);
  let status = 'error', payload = { message: 'Login failed' };
  if (code && cookie && cookie[1] === state) {
    const r = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code }),
    });
    const d = await r.json();
    if (d.access_token) { status = 'success'; payload = { token: d.access_token, provider: 'github' }; }
  }
  const msg = `authorization:github:${status}:${JSON.stringify(payload)}`;
  const html = `<!doctype html><script>
(function(){
  var msg=${JSON.stringify(msg).replace(/</g, '\\u003c')};
  function recv(e){ window.opener.postMessage(msg, e.origin); }
  window.addEventListener('message', recv, false);
  window.opener.postMessage('authorizing:github', '*');
})();
</script>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html' } });
}
