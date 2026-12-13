/* Sutar Tech — talks to the Apps Script web app.
   Loaded as a plain script; everything hangs off window.API. */
(function () {
  var URL_EXEC = 'https://script.google.com/macros/s/AKfycbyKSBKoFabAXXxmt8RV-P0nE-gsYfuqKa1A6ZLi9EWidqbQ1XTUyijJOrDzxcI3An9n/exec';

  // Apps Script sends no CORS headers for application/json, so POST as
  // text/plain — the script still parses the body and no preflight happens.
  async function request(url, options) {
    var controller = new AbortController(), timer = setTimeout(function(){controller.abort();}, 25000);
    try { var res = await fetch(url, Object.assign({}, options || {}, {signal:controller.signal})); if (!res.ok) throw new Error('Server returned HTTP ' + res.status); return await res.json(); }
    catch(e) { if (e.name === 'AbortError') throw new Error('Request timed out. Check the connection before retrying.'); throw e; }
    finally { clearTimeout(timer); }
  }
  async function call(action, body) {
    var payload = Object.assign({}, body || {}, { action: action, token: action === 'login' ? '' : token() });
    var data = await request(URL_EXEC, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    if (!data || typeof data !== 'object') throw new Error('Invalid SutarTech service response. Check the authentication deployment.');
    if (!data.ok) { if (String(data.error||'').includes('Feedback could not be saved')) throw new Error('Incorrect backend: the feedback service answered a SutarTech request. Restore the authentication deployment.'); throw new Error(data.error || 'Request failed'); }
    return data;
  }

  function token() { return sessionStorage.getItem('st_token') || ''; }

  async function login(userId, password) {
    // Both the original member backend and V7 support a read-only ping.
    // Reject an unrelated service before sending credentials.
    var health;
    try { health = await request(URL_EXEC + '?ping=1', {cache:'no-store'}); }
    catch(e) { throw new Error('Cannot verify the SutarTech authentication service. Check the Apps Script deployment and connection. Your password was not sent.'); }
    if (!health || health.ok !== true || health.pong !== true) throw new Error('Incorrect SutarTech backend. Restore the authentication Apps Script deployment. Your password was not sent.');
    var d = await call('login', { userId: userId, password: password });
    if(typeof d.token !== 'string' || !d.token || !d.me || typeof d.me.slug !== 'string' || !d.page) throw new Error('Unexpected authentication response. No session was saved.');
    sessionStorage.setItem('st_token', d.token);
    sessionStorage.setItem('st_me', JSON.stringify(d.me));
    return d;
  }

  function me() {
    try { return JSON.parse(sessionStorage.getItem('st_me')); } catch (e) { return null; }
  }

  function logout() {
    sessionStorage.removeItem('st_token');
    sessionStorage.removeItem('st_me');
  }

  // Public read: GET, no token, served from the script's 5-minute cache.
  async function publicPage(slug) {
    var data = await request(URL_EXEC + '?slug=' + encodeURIComponent(slug), {cache:'no-store'});
    if (!data.ok) throw new Error(data.error || 'Page not found');
    return data.page;
  }

  // Fire-and-forget: never blocks paint, never throws into the UI.
  function track(action, body) {
    try {
      fetch(URL_EXEC, {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ action: action }, body))
      }).catch(function () {});
    } catch (e) {}
  }

  window.API = {
    URL: URL_EXEC, call: call, login: login, logout: logout, me: me,
    token: token, publicPage: publicPage, track: track
  };
})();
