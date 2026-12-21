(() => {
  const dialog = document.querySelector('#privacy-dialog');
  const preference = document.querySelector('#privacy-preferences');
  const yes = document.querySelector('#privacy-yes');
  const no = document.querySelector('#privacy-no');
  const feedback = document.querySelector('#privacy-status');
  if (!dialog || !preference || !yes || !no || !feedback) return;

  const privacySignal = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  const endpoint = '/api/privacy/consent';
  const secure = location.protocol === 'https:';
  const key = (secure ? '__Host-' : '') + 'one4you_pending';
  const valid = choice => choice === 'accepted' || choice === 'declined';
  let version = 0;
  let counted = false;
  let queue = Promise.resolve();
  yes.disabled = privacySignal;

  // Retain the choice while the HttpOnly consent cookie is being saved.
  function pending() {
    try {
      const item = document.cookie.split(';').map(s => s.trim()).find(s => s.startsWith(key + '='));
      return item?.slice(key.length + 1);
    } catch { return null; }
  }
  function remember(value) {
    try {
      document.cookie = key + '=' + value + '; Path=/; SameSite=Lax; Max-Age=' +
        (value ? 15552000 : 0) + (secure ? '; Secure' : '');
    } catch { /* Cookies may be disabled. Keep this page usable. */ }
  }
  async function consent(choice) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const options = choice ? {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({choice}), keepalive: true
      } : {};
      const response = await fetch(endpoint, {...options, cache:'no-store', signal:controller.signal});
      if (!response.ok) throw new Error('Consent unavailable');
      return (await response.json()).choice;
    } finally { clearTimeout(timer); }
  }
  function countVisit(choice) {
    if (choice !== 'accepted' || counted || privacySignal || pending() === 'declined') return;
    counted = true;
    fetch('/api/privacy/pageview', {method:'POST', keepalive:true}).catch(() => {});
  }
  function show() {
    feedback.textContent = privacySignal ? 'O navegador mantém as estatísticas desativadas.' : '';
    if (!dialog.open) dialog.show();
  }
  function choose(choice, retrying = false) {
    const current = ++version;
    if (privacySignal) choice = 'declined';
    if (!retrying || pending() !== choice) remember(choice);
    if (dialog.open) dialog.close();
    // Serialize changes so an earlier response cannot overwrite a later refusal.
    queue = queue.then(async () => {
      if (current !== version) return;
      const saved = await consent(choice);
      if (current !== version || !valid(saved)) return;
      if (saved !== choice && saved !== 'declined') return;
      if (pending() === choice) remember('');
      countVisit(saved);
    }).catch(() => { /* Retry the pending choice on the next visit. */ });
  }

  preference.addEventListener('click', show);
  yes.addEventListener('click', () => choose('accepted'));
  no.addEventListener('click', () => choose('declined'));
  const retry = pending();
  if (valid(retry)) choose(retry, true);
  else consent().then(choice => {
    if (version) return;
    if (valid(choice)) countVisit(choice);
    else show();
  }).catch(() => { if (!version) show(); });
})();
