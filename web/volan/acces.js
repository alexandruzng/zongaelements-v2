/* Deblocare: descifrează cursul în browser, apoi pornește jocul. */
(async () => {
  const app = document.getElementById('app'), K = 'volan.cheie';
  const get = () => { try { return localStorage.getItem(K) || ''; } catch (e) { return ''; } };
  const incarca = src => new Promise((ok, nu) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = nu; document.body.appendChild(s); });
  async function deschide(parola) {
    const r = await fetch('curs.bin?v=mx6fb3dm'); if (!r.ok) throw new Error('retea');
    const b = new Uint8Array(await r.arrayBuffer());
    const baza = await crypto.subtle.importKey('raw', new TextEncoder().encode(parola), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b.slice(0, 16), iterations: 310000, hash: 'SHA-256' }, baza, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const clar = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(16, 28) }, key, b.slice(28))));
    try { localStorage.setItem(K, parola); } catch (e) { }
    window.SEMNE_DATA = clar.semne;
    const s = document.createElement('script'); s.textContent = clar.js; document.body.appendChild(s);
    app.innerHTML = '';
    for (const f of ['date/acoperire.js', 'semne.js', 'efecte.js', 'app.js']) await incarca(f + '?v=mx6fb3dm');
  }
  function formular(mesaj) {
    app.innerHTML = '<form class="pagina" style="padding-top:60px;text-align:center"><img src="img/conel-salut.webp" alt="" width="150"><h1>Volan</h1><p style="font-weight:800">Introdu parola</p><input id="p" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" style="width:100%;font:800 20px Nunito,sans-serif;padding:16px;border-radius:18px;border:3px solid #fff;box-shadow:0 6px 0 #cfdcf5;text-align:center;margin-bottom:16px"><button class="btn" style="width:100%">Intră</button><p style="color:#c4281c;font-weight:800">' + (mesaj || '') + '</p></form>';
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
