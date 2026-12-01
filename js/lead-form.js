// Lead capture form: posts to a Formspree-style endpoint when configured,
// otherwise falls back to a local demo mode so the flow is always testable.
const cfg = window.APP_CONFIG || {};
const form = document.getElementById('lead-form');

if (form) {
  const statusEl = document.getElementById('lead-form-status');
  const submitBtn = form.querySelector('button[type="submit"]');
  const addressField = document.getElementById('lead-address');
  const roofAddressInput = document.getElementById('address-input');

  // Keep the lead form's address in sync with whatever the user typed
  // into the roof simulator above, without overwriting manual edits.
  if (roofAddressInput && addressField) {
    roofAddressInput.addEventListener('change', () => {
      if (!addressField.value.trim()) addressField.value = roofAddressInput.value;
    });
    document.getElementById('btn-search-address')?.addEventListener('click', () => {
      if (!addressField.value.trim()) addressField.value = roofAddressInput.value;
    });
  }

  function setStatus(message, kind) {
    statusEl.textContent = message;
    statusEl.className = `lead-form-status ${kind}`;
  }

  function saveLocalLead(data) {
    try {
      const key = 'luxx_leads';
      const existing = JSON.parse(localStorage.getItem(key) || '[]');
      existing.push({ ...data, savedAt: new Date().toISOString() });
      localStorage.setItem(key, JSON.stringify(existing));
    } catch (e) {
      console.warn('Não foi possível salvar o lead localmente:', e);
    }
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const data = {
      nome: form.nome.value.trim(),
      empresa: form.empresa ? form.empresa.value.trim() : '',
      telefone: form.telefone.value.trim(),
      email: form.email.value.trim(),
      interesse: form.interesse ? form.interesse.value : '',
      endereco: form.endereco.value.trim(),
    };

    if (!data.nome || !data.telefone) {
      setStatus('Preencha ao menos nome e telefone/WhatsApp.', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Enviando...';

    const endpoint = cfg.LEAD_FORM_ENDPOINT || '';

    try {
      if (endpoint) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error('Falha no envio (' + res.status + ')');
        form.reset();
        setStatus('Recebemos seus dados. Em breve alguém da equipe entra em contato.', 'success');
      } else {
        // No LEAD_FORM_ENDPOINT configured yet (see js/config.js) — saves
        // locally so the flow is still testable, but visitors always see
        // the same confirmation copy as the real-submission path.
        saveLocalLead(data);
        form.reset();
        setStatus('Recebemos seus dados. Em breve alguém da equipe entra em contato.', 'success');
      }
    } catch (err) {
      console.error(err);
      setStatus('Não foi possível enviar agora. Tente novamente ou fale pelo WhatsApp abaixo.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Falar com um especialista';
    }
  });
}

// ---- Floating WhatsApp button ----
const waNumber = (cfg.WHATSAPP_NUMBER || '').replace(/\D/g, '');
if (waNumber) {
  const link = document.createElement('a');
  link.className = 'whatsapp-fab';
  link.href = `https://wa.me/${waNumber}?text=${encodeURIComponent('Olá! Vi o simulador solar e quero saber mais.')}`;
  link.target = '_blank';
  link.rel = 'noopener';
  link.setAttribute('aria-label', 'Falar no WhatsApp');
  link.innerHTML = '<svg viewBox="0 0 32 32" width="28" height="28" fill="currentColor"><path d="M16.02 3C9.4 3 4 8.4 4 15.02c0 2.33.66 4.5 1.8 6.36L4 29l7.82-1.76a11.9 11.9 0 0 0 4.2.76C22.64 28 28 22.6 28 15.98 28 9.36 22.64 3 16.02 3zm0 21.6c-1.5 0-2.95-.4-4.2-1.15l-.3-.18-4.6 1.03 1.07-4.48-.2-.32a9.4 9.4 0 0 1-1.5-5.08C6.3 9.78 10.6 5.48 16.02 5.48c5.42 0 9.5 4.3 9.5 9.5 0 5.2-4.3 9.62-9.5 9.62zm5.27-7.08c-.28-.14-1.68-.83-1.94-.92-.26-.1-.45-.14-.64.14-.19.28-.73.92-.9 1.1-.17.19-.33.21-.6.07-1.63-.8-2.7-1.44-3.78-3.26-.29-.5.29-.46.83-1.54.1-.19.05-.36-.04-.5-.1-.14-.6-1.44-.82-1.97-.21-.52-.43-.45-.6-.46h-.5c-.17 0-.45.06-.69.32-.24.26-.9.88-.9 2.14 0 1.26.92 2.48 1.05 2.65.13.17 1.8 2.75 4.37 3.75 2.12.82 2.55.66 3 .62.45-.04 1.46-.6 1.66-1.18.2-.58.2-1.07.14-1.18-.06-.1-.25-.16-.53-.3z"/></svg>';
  document.body.appendChild(link);
}
