export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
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
