(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const storageKey = 'st_testing_deployment_v1';
  let verifiedUrl = '', requestNumber = 0, ownerToken = '';

  function deployment(value) {
    try {
      const u = new URL(value);
      if (u.protocol !== 'https:' || u.hostname !== 'script.google.com' || u.port ||
          !/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(u.pathname) || u.username || u.password || u.hash) return '';
      if ([...u.searchParams].some(([k, v]) => k !== 'app' || v !== 'testing')) return '';
      return u.origin + u.pathname;
    } catch { return ''; }
  }

  function hideRegister() {
    verifiedUrl = '';
    $('open').hidden = true;
    $('open').removeAttribute('href');
  }

  function currentOwner() {
    return ownerToken && API.token() === ownerToken && API.me()?.role === 'owner';
  }

  async function verify(save) {
    const sequence = ++requestNumber;
    hideRegister();
    if (!currentOwner()) {
      $('state').textContent = 'Your owner session changed. Return to the owner console and sign in again.';
      return;
    }
    const url = deployment($('url').value.trim());
    if (!url) {
      $('state').textContent = 'Use the permanent https://script.google.com/macros/s/…/exec URL from Manage deployments, not a script.googleusercontent.com address.';
      return;
    }
    $('verify').disabled = true;
    $('state').textContent = 'Checking the Testing Manager connection…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(url + '?health=testingManager', {cache: 'no-store', signal: controller.signal});
      if (!response.ok) throw new Error('The deployment returned HTTP ' + response.status + '. Check its web-app access settings.');
      const text = await response.text();
      let data;
      try { data = JSON.parse(text); } catch {
        throw new Error('This deployment cannot verify the Testing Manager. Publish the updated backend as a new version, then check again.');
      }
      if (!data || data.ok !== true || data.service !== 'sutartechTestingManager') {
        if (data?.error === 'slug required' || data?.pong === true) {
          throw new Error('This URL is running the SutarTech member backend without the Testing Manager. Deploy the combined SutarTech + Testing Manager backend V11.3 at the existing URL, or enter a separate verified Testing Manager deployment. Your existing data does not need to be recreated.');
        }
        throw new Error('This is a different service, not the Testing Manager. Check the deployment URL and publish the updated Testing Manager backend.');
      }
      if (sequence !== requestNumber || !currentOwner() || deployment($('url').value.trim()) !== url) return;
      if (save) {
        try { localStorage.setItem(storageKey, url); } catch {
          $('state').textContent = 'Connection verified, but this browser cannot save the URL. You can still open the register now.';
        }
      }
      verifiedUrl = url;
      $('url').value = url;
      const shared = url === API.URL && data.ownerRegister === true;
      $('open').target = shared ? '_self' : '_blank';
      $('open').href = shared ? '/admin/testing/register.html' : url + '?app=testing';
      $('open').hidden = false;
      $('state').textContent = shared ? 'Owner verified. Open the register with your current sign-in.' : 'Testing Manager verified' + (data.version ? ' · backend ' + data.version : '') + '. Open the register and use your existing testing admin passphrase.';
    } catch (error) {
      if (sequence !== requestNumber || !currentOwner()) return;
      hideRegister();
      $('state').textContent = error.name === 'AbortError'
        ? 'Connection check timed out. Your saved URL and records were retained. Check the deployment and try again.'
        : error.message;
    } finally {
      clearTimeout(timer);
      if (sequence === requestNumber) $('verify').disabled = false;
    }
  }

  $('url').addEventListener('input', () => {
    ++requestNumber;
    hideRegister();
    $('verify').disabled = false;
    $('state').textContent = 'Check this deployment before opening the register.';
  });
  $('config').addEventListener('submit', event => { event.preventDefault(); verify(true); });
  $('open').addEventListener('click', event => {
    if (!currentOwner() || !verifiedUrl || verifiedUrl !== deployment($('url').value.trim())) {
      event.preventDefault();
      hideRegister();
      $('state').textContent = 'Check the deployment again before opening the register.';
    }
  });

  (async () => {
    try {
      ownerToken = API.token();
      if (!ownerToken || API.me()?.role !== 'owner') throw new Error('Owner sign-in required.');
      await API.call('listMembers', {});
      if (!currentOwner()) throw new Error('Owner session changed.');
      $('gate').hidden = true;
      $('panel').hidden = false;
      let saved = '';
      try { saved = localStorage.getItem(storageKey) || ''; } catch { /* Verify without browser storage. */ }
      $('url').value = saved || API.URL;
      await verify(false);
    } catch {
      hideRegister();
      $('gate').textContent = 'Owner verification unavailable. Return to the owner console and sign in. ';
      const a = document.createElement('a');
      a.href = '/admin/'; a.textContent = 'Go to owner console'; $('gate').append(a);
    }
  })();
})();
