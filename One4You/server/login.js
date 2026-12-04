const forms = {
  password: document.querySelector('#password-form'),
  setup: document.querySelector('#setup-form'),
  totp: document.querySelector('#totp-form'),
};
const status = document.querySelector('#login-status');

function show(step) {
  for (const [name, form] of Object.entries(forms)) form.hidden = name !== step;
  document.querySelector('#restart-login').hidden = step === 'password';
  forms[step].querySelector('input').focus();
}

for (const [step, route] of Object.entries({ password:'login', setup:'enroll', totp:'verify' })) {
  const form = forms[step];
  form.addEventListener('submit',async event => {
    event.preventDefault();
    const submit = form.querySelector('button');
    submit.disabled = true;
    status.textContent = 'Verificando…';
    const payload = Object.fromEntries(new FormData(form));
    form.querySelector('input[type="password"], input[name="code"]').value = '';
    try {
      const response = await fetch('/api/auth/' + route, {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body:JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      status.textContent = '';
      if (result.ok) {
        location.replace('/admin');
        return;
      }
      if (result.qr) {
        document.querySelector('#setup-instructions').hidden = false;
        document.querySelector('#setup-qr').src = result.qr;
        document.querySelector('#setup-manual').textContent = result.secret;
      }
      show(result.step);
    } catch (error) {
      status.textContent = error.message || 'Não foi possível conectar. Tente novamente.';
    } finally {
      submit.disabled = false;
    }
  });
}
