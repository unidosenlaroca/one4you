const dialog = document.querySelector('#privacy-dialog');
const preference = document.querySelector('#privacy-preferences');
const yes = document.querySelector('#privacy-yes');
const no = document.querySelector('#privacy-no');
const feedback = document.querySelector('#privacy-status');
let counted = false;

const privacySignal = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
yes.disabled = privacySignal;
if (privacySignal) feedback.textContent = 'O sinal de privacidade do seu navegador mantém as estatísticas desativadas.';

function countVisit() {
  if (counted || privacySignal) return;
  counted = true;
  fetch('/api/privacy/pageview', { method:'POST', keepalive:true }).catch(() => {});
}

async function choose(choice) {
  yes.disabled = true;
  no.disabled = true;
  try {
    const response = await fetch('/api/privacy/consent', {
      method:'POST',
      headers:{ 'Content-Type':'application/json' },
      body:JSON.stringify({ choice }),
      signal:AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error();
    const saved = await response.json();
    dialog.close();
    preference.focus({ preventScroll:true });
    if (saved.choice === 'accepted') countVisit();
  } catch {
    feedback.textContent = 'Não foi possível guardar a escolha. Tente novamente.';
  } finally {
    yes.disabled = privacySignal;
    no.disabled = false;
  }
}

preference.addEventListener('click',() => { if (!dialog.open) dialog.show(); });
yes.addEventListener('click',() => choose('accepted'));
no.addEventListener('click',() => choose('declined'));
fetch('/api/privacy/consent', { signal:AbortSignal.timeout(5000) }).then(response => {
  if (!response.ok) throw new Error();
  return response.json();
}).then(({ choice }) => {
  if (choice === 'accepted') countVisit();
  if (!choice && !dialog.open) dialog.show();
}).catch(() => {
  if (!dialog.open) dialog.show();
});
