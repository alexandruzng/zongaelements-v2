/* Deblocare: descifrează cursul în browser, apoi pornește jocul. */
(async () => {
  const app = document.getElementById('app'), K = 'volan.cheie';
  const get = () => { try { return localStorage.getItem(K) || ''; } catch (e) { return ''; } };
  const incarca = src => new Promise((ok, nu) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = nu; document.body.appendChild(s); });
  async function deschide(parola) {
    const r = await fetch('curs.bin?v=mx6fy5cw'); if (!r.ok) throw new Error('retea');
    const b = new Uint8Array(await r.arrayBuffer());
    const baza = await crypto.subtle.importKey('raw', new TextEncoder().encode(parola), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b.slice(0, 16), iterations: 310000, hash: 'SHA-256' }, baza, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const clar = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(16, 28) }, key, b.slice(28))));
    try { localStorage.setItem(K, parola); } catch (e) { }
    window.SEMNE_DATA = clar.semne;
    const s = document.createElement('script'); s.textContent = clar.js; document.body.appendChild(s);
    app.innerHTML = '';
    for (const f of ['date/acoperire.js', 'semne.js', 'efecte.js', 'app.js']) await incarca(f + '?v=mx6fy5cw');
  }
  function formular(mesaj) {
    app.innerHTML = '<form class="pagina intrare"><span class="logo">VOLAN</span><h1>Acces la curs</h1><label for="p">Parola</label><input id="p" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off"><button class="btn larg">Intră</button><p class="eroare" role="alert">' + (mesaj || '') + '</p></form>';
    app.querySelector('form').onsubmit = async e => {
      e.preventDefault();
      const p = app.querySelector('#p').value.trim().toLowerCase(); app.querySelector('button').textContent = 'Se deschide…';
      try { await deschide(p); } catch (err) { formular(err.message === 'retea' ? 'Nu am conexiune. Încearcă din nou.' : 'Parolă greșită.'); }
    };
  }
  const dinLink = new URLSearchParams(location.hash.slice(1)).get('k');
  if (dinLink) history.replaceState(null, '', location.pathname);
  const p = dinLink || get();
  if (!p) return formular();
  try { await deschide(p); } catch (e) { formular(e.message === 'retea' ? 'Nu am conexiune. Încearcă din nou.' : 'Parolă greșită.'); }
})();
