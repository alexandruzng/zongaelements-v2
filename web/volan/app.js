/* Volan — motorul aplicației de studiu. Totul în română. */
(function () {
  const MODULE = [
    { id: 'L1', titlu: 'Modulul 1', sub: 'Noțiuni de bază, indicatoare și marcaje', pagini: '1–12' },
    { id: 'L2', titlu: 'Modulul 2', sub: 'Semnale, obligații, accident și viteză', pagini: '13–21' },
    { id: 'L3', titlu: 'Modulul 3', sub: 'Calea ferată, intersecții, prioritate, depășire', pagini: '22–30' },
    { id: 'L4', titlu: 'Modulul 4', sub: 'Oprire, staționare, sancțiuni și puncte', pagini: '31–40' },
    { id: 'L5', titlu: 'Modulul final', sub: 'Ecologie, prim ajutor și mecanică', pagini: '41–48' },
  ];
  const VERIFICA_N = 3, VERIFICA_MIN = 2, CONTROL_N = 15, CONTROL_MIN = 13;
  const IMG = id => `img/${id}.webp`;

  // ---------- date ----------
  // opririle lungi (peste 18 cartonașe) se împart în bucăți de cel mult ~14, ca o lecție să rămână scurtă
  const STOPS = [];
  V._s.forEach(s => {
    const n = s.f.length;
    if (n <= 18) { STOPS.push(s); return; }
    const k = Math.ceil(n / 14), m = Math.ceil(n / k);
    for (let j = 0; j < k; j++) STOPS.push({ ...s, id: j ? `${s.id}-${j + 1}` : s.id, img: s.id, nume: `${s.nume} ${j + 1}/${k}`, f: s.f.slice(j * m, (j + 1) * m) });
  });
  const FAPTE = {};
  STOPS.forEach(s => {
    s.ids = s.f.map((f, i) => {
      const id = `${s.id}-${i + 1}`;
      FAPTE[id] = { id, stop: s.id, mod: s.mod, p: f[0], t: f[2], q: f[3], o: f[4], s: f[5] || '' };
      return id;
    });
  });
  const stopsMod = m => STOPS.filter(s => s.mod === m);
  const stopById = id => STOPS.find(s => s.id === id);

  // ---------- stare ----------
  const CHEIE = 'volan.v2';
  const gol = () => ({ done: {}, gres: {}, ctrl: {}, zi: '', serie: 0, st: { corecte: 0, total: 0, repar: 0 } });
  let S;
  const incarca = () => { const d = gol(); try { const j = JSON.parse(localStorage.getItem(CHEIE) || '{}'); return Object.assign(d, j, { st: Object.assign(d.st, j.st || {}) }); } catch (e) { return d; } };
  S = incarca();
  const salveaza = () => { try { localStorage.setItem(CHEIE, JSON.stringify(S)); } catch (e) { } };
  const ziLocala = t => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  function bifeazaZi() {
    const a = ziLocala(Date.now()); if (S.zi === a) return;
    S.serie = S.zi === ziLocala(Date.now() - 864e5) ? S.serie + 1 : 1; S.zi = a;
  }
  const serieActiva = () => S.zi === ziLocala(Date.now()) || S.zi === ziLocala(Date.now() - 864e5) ? S.serie : 0;

  // ---------- utilitare ----------
  const amesteca = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const app = document.getElementById('app');
  let ses = null;
  let ecran = 'curs';

  const ico = (d, w = 22) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICO = {
    curs: ico('<path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z"/><path d="M4 20.5A2.5 2.5 0 006.5 23H20v-5"/>'),
    semne: ico('<path d="M12 4l9.5 16h-19z"/><path d="M12 10v4M12 17v.01"/>'),
    greseli: ico('<path d="M20 12a8 8 0 11-2.4-5.7"/><path d="M20 4v4.5h-4.5"/>'),
    progres: ico('<path d="M4 20h16M7 16v-5M12 16V5M17 16v-8"/>'),
    lacat: ico('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', 16),
    bifa: ico('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 16),
    sageata: ico('<path d="M9 5l7 7-7 7"/>', 18),
    jos: ico('<path d="M6 9l6 6 6-6"/>', 20),
    inapoi: ico('<path d="M15 5l-7 7 7 7"/>'),
    x: ico('<path d="M6 6l12 12M18 6L6 18"/>'),
    sunet: m => ico(m ? '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>' : '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>'),
  };

  const nav = a => {
    const n = Object.keys(S.gres).filter(id => FAPTE[id]).length;
    return `<nav class="nav">${[['curs', 'Curs'], ['semne', 'Indicatoare'], ['greseli', 'Greșeli'], ['progres', 'Progres']].map(([k, t]) =>
      `<button class="nav-b ${a === k ? 'activ' : ''}" data-act="nav" data-k="${k}" ${a === k ? 'aria-current="page"' : ''}><span class="nav-i">${ICO[k]}${k === 'greseli' && n ? `<i>${n}</i>` : ''}</span>${t}</button>`).join('')}</nav>`;
  };
  const antet = (titlu, sub) => `<header class="antet"><h1>${titlu}</h1>${sub ? `<p>${sub}</p>` : ''}</header>`;
  const bara = p => `<div class="progres"><span style="width:${p}%"></span></div>`;
  const trecutMod = m => S.ctrl[m] >= CONTROL_MIN;
  const gataMod = m => stopsMod(m).filter(s => S.done[s.id]).length;

  // ---------- CURS ----------
  function structura() {
    let deschis = true, urmator = null;
    const mods = MODULE.map((m, nr) => {
      const accesibil = deschis;
      const lectii = stopsMod(m.id).map(s => {
        const stare = S.done[s.id] ? 'gata' : deschis ? 'curent' : 'blocat';
        if (stare === 'curent') { urmator = { tip: 'stop', id: s.id, titlu: s.nume, sub: s.sub, meta: `${s.ids.length} cartonașe`, mod: m }; deschis = false; }
        return { s, stare };
      });
      const toate = lectii.every(l => l.stare === 'gata');
      const test = !toate ? 'blocat' : trecutMod(m.id) ? 'gata' : 'curent';
      if (test === 'curent' && deschis) urmator = { tip: 'control', id: m.id, titlu: 'Test de modul', sub: m.sub, meta: `${CONTROL_N} întrebări · minim ${CONTROL_MIN} corecte`, mod: m };
      if (!trecutMod(m.id)) deschis = false;
      return { m, nr, lectii, test, accesibil };
    });
    return { mods, urmator };
  }

  const extinse = new Set();
  let modAfisat = '';
  function curs() {
    ses = null; ecran = 'curs';
    const { mods, urmator } = structura();
    const done = STOPS.filter(s => S.done[s.id]).length, pct = Math.round(100 * done / STOPS.length);
    const cur = urmator ? urmator.mod.id : '';
    if (cur !== modAfisat) { modAfisat = cur; if (cur) extinse.add(cur); }
    const serie = serieActiva();
    app.innerHTML = `
      <div class="pagina">
        <header class="marca"><span class="logo">VOLAN</span><span class="marca-sub">Categoria B · România</span>${serie ? `<span class="serie">${serie} ${serie === 1 ? 'zi' : 'zile'} la rând</span>` : ''}</header>
        <section class="sumar">
          <div class="sumar-rand"><span class="eticheta">Progresul cursului</span><b>${pct}%</b></div>
          ${bara(100 * done / STOPS.length)}
          <p>${done} din ${STOPS.length} lecții · ${MODULE.filter(m => trecutMod(m.id)).length} din ${MODULE.length} teste de modul</p>
          ${urmator ? `<div class="urmeaza">
            <span class="eticheta">${done ? 'Continuă' : 'Începe'} · ${esc(urmator.mod.titlu)}</span>
            <h2>${esc(urmator.titlu)}</h2>
            <p>${esc(urmator.sub)} · ${urmator.meta}</p>
            <button class="btn" data-act="${urmator.tip}" data-id="${urmator.id}">${urmator.tip === 'control' ? 'Începe testul' : 'Începe lecția'}</button>
          </div>` : `<div class="urmeaza"><h2>Curs finalizat</h2><p>Poți repeta orice lecție sau test.</p></div>`}
        </section>
        ${mods.map(({ m, nr, lectii, test, accesibil }) => {
          const e = extinse.has(m.id), g = gataMod(m.id);
          return `<section class="modul ${accesibil ? '' : 'inchis'}">
            <button class="modul-cap" data-act="modul" data-id="${m.id}" aria-expanded="${e}">
              <span class="modul-nr">${String(nr + 1).padStart(2, '0')}</span>
              <span class="modul-t"><b>${esc(m.titlu)}</b><span>${esc(m.sub)}</span><small>pag. ${m.pagini} · ${g}/${lectii.length} lecții</small></span>
              <span class="modul-s">${ICO.jos}</span>
            </button>
            ${bara(100 * g / lectii.length)}
            ${e ? `<ol class="lista">
              ${lectii.map(({ s, stare }, i) => `<li><button class="rand ${stare}" data-act="stop" data-id="${s.id}" ${stare === 'blocat' ? 'disabled' : ''}>
                <span class="rand-nr">${stare === 'gata' ? ICO.bifa : i + 1}</span>
                <span class="rand-t"><b>${esc(s.nume)}</b><span>${esc(s.sub)}</span></span>
                <span class="rand-f">${stare === 'blocat' ? ICO.lacat : ICO.sageata}</span></button></li>`).join('')}
              <li><button class="rand test ${test}" data-act="control" data-id="${m.id}" ${test === 'blocat' ? 'disabled' : ''}>
                <span class="rand-nr">${test === 'gata' ? ICO.bifa : 'T'}</span>
                <span class="rand-t"><b>Test de modul</b><span>${S.ctrl[m.id] !== undefined ? `Cel mai bun rezultat: ${S.ctrl[m.id]}/${CONTROL_N}` : `${CONTROL_N} întrebări · minim ${CONTROL_MIN} corecte`}</span></span>
                <span class="rand-f">${test === 'blocat' ? ICO.lacat : ICO.sageata}</span></button></li>
            </ol>` : ''}
          </section>`;
        }).join('')}
      </div>
      ${nav('curs')}`;
  }

  // ---------- INDICATOARE ----------
  function semneEcran() {
    ses = { tip: 'galerie' }; ecran = 'semne';
    const ids = Object.keys(SEMNE_NUME).filter(i => semn(i));
    app.innerHTML = `
      <div class="pagina">
        ${antet('Indicatoare', `${ids.length} indicatoare și marcaje din curs. Atinge unul pentru a-l mări.`)}
        <div class="galerie">${ids.map(i => `<button class="gal" data-act="gal" data-id="${i}"><span class="gal-s">${semn(i)}</span><span class="gal-n">${esc(SEMNE_NUME[i])}</span></button>`).join('')}</div>
      </div>
      ${nav('semne')}`;
  }

  // ---------- GREȘELI ----------
  function greseli() {
    ses = null; ecran = 'greseli';
    const ids = Object.keys(S.gres).filter(id => FAPTE[id]).sort((a, b) => S.gres[b] - S.gres[a]);
    app.innerHTML = `
      <div class="pagina">
        ${antet('Greșeli', ids.length ? `${ids.length} ${ids.length === 1 ? 'întrebare' : 'întrebări'} de recapitulat. Dispar după un răspuns corect.` : '')}
        ${ids.length ? `<button class="btn larg" data-act="repara">Recapitulează greșelile</button>
          <div class="de-retinut">${ids.map(id => `<article><p>${esc(FAPTE[id].t)}</p><span class="pag">pag. ${FAPTE[id].p} · greșit de ${S.gres[id]} ${S.gres[id] === 1 ? 'dată' : 'ori'}</span></article>`).join('')}</div>`
          : `<div class="card gol"><h2>Nicio greșeală de recapitulat</h2><p>Întrebările la care răspunzi greșit apar aici.</p></div>`}
      </div>
      ${nav('greseli')}`;
  }

  // ---------- PROGRES ----------
  function progres() {
    ses = null; ecran = 'progres';
    const done = STOPS.filter(s => S.done[s.id]).length;
    const pct = S.st.total ? Math.round(100 * S.st.corecte / S.st.total) + '%' : '—';
    const acop = window.ACOPERIRE;
    app.innerHTML = `
      <div class="pagina">
        ${antet('Progres')}
        <div class="stat-grila">
          <div class="stat-c"><b>${done}<small>/${STOPS.length}</small></b><span>Lecții terminate</span></div>
          <div class="stat-c"><b>${pct}</b><span>Răspunsuri corecte</span></div>
          <div class="stat-c"><b>${S.st.total}</b><span>Întrebări rezolvate</span></div>
          <div class="stat-c"><b>${serieActiva()}</b><span>Zile la rând</span></div>
        </div>
        <h3 class="titlu-sec">Module</h3>
        <div class="card tabel">${MODULE.map(m => { const g = gataMod(m.id), t = stopsMod(m.id).length; return `<div class="tabel-r"><div><b>${esc(m.titlu)}</b><span>${g}/${t} lecții</span>${bara(100 * g / t)}</div><div class="nota ${trecutMod(m.id) ? 'ok' : ''}"><b>${S.ctrl[m.id] !== undefined ? `${S.ctrl[m.id]}/${CONTROL_N}` : '—'}</b><span>test</span></div></div>`; }).join('')}</div>
        <h3 class="titlu-sec">Setări</h3>
        <div class="card tabel">
          ${acop ? `<div class="tabel-r"><div><b>Acoperirea cursului</b><span>Fiecare rând din carte are cartonaș și întrebare</span></div><div class="nota ok"><b>${Math.min(...acop.module.map(m => m.procent))}%</b></div></div>` : ''}
          <div class="tabel-r"><div><b>Sunet</b><span>Efecte și vibrație</span></div><button class="comutator ${SUNET.mut ? '' : 'pornit'}" data-act="sunet-p" role="switch" aria-checked="${!SUNET.mut}" aria-label="Sunet"><i></i></button></div>
        </div>
        <p class="centru"><button class="link" data-act="reset">Șterge tot progresul</button></p>
      </div>
      ${nav('progres')}`;
  }

  // ---------- LECȚIE ----------
  function startStop(id) {
    const s = stopById(id);
    ses = { tip: 'lectie', s, faza: 'invata', i: 0 };
    ecran = 'lectie'; SUNET.tap(); lectie();
  }

  function cadru(continut, pas, prog, actiuni) {
    const pasi = ['Teorie', 'Exersare', 'Verificare'];
    app.innerHTML = `
      <div class="lectie">
        <div class="lectie-cap">
          <button class="ic" data-act="iesi" aria-label="Închide">${ICO.x}</button>
          ${bara(prog)}
          <button class="ic" data-act="sunet" aria-label="Sunet">${ICO.sunet(SUNET.mut)}</button>
        </div>
        ${pas ? `<div class="pasi">${pasi.map((p, i) => `<span class="${i + 1 === pas ? 'activ' : i + 1 < pas ? 'trecut' : ''}">${p}</span>`).join('')}</div>` : ''}
        ${continut}
      </div>
      ${actiuni ? `<div class="actiuni">${actiuni}</div>` : ''}`;
  }

  function lectie() {
    const s = ses.s;
    if (ses.faza === 'invata') {
      const f = FAPTE[s.ids[ses.i]];
      const n = s.ids.length, prima = ses.i === 0;
      cadru(`
        <p class="eticheta">Cartonașul ${ses.i + 1} din ${n}</p>
        <h1 class="titlu-lectie">${esc(s.nume)}</h1>
        ${prima ? `<img class="hero-img intra" src="${IMG(s.img || s.id)}" alt="" onerror="this.remove()">` : ''}
        <article class="cartonas intra ${ses.dir || ''}">
          ${f.s ? `<div class="semn">${semn(f.s)}</div>${SEMNE_NUME[f.s] ? `<p class="semn-nume">${esc(SEMNE_NUME[f.s])}</p>` : ''}` : ''}
          <p class="cartonas-txt">${esc(f.t)}</p>
          <span class="pag">pag. ${f.p} din curs</span>
        </article>`, 1, 100 * (ses.i + 1) / n,
        `<button class="btn btn-sec" data-act="inapoi" ${ses.i ? '' : 'disabled'} aria-label="Înapoi">${ICO.inapoi}</button><button class="btn" data-act="urmator">${ses.i + 1 < n ? 'Mai departe' : 'Treci la exerciții'}</button>`);
      return;
    }
    if (ses.faza === 'potriveste') return potriveste();
    if (ses.faza === 'exerseaza' || ses.faza === 'verifica') return intrebare();
  }

  // ---- minijoc: potrivește indicatoarele cu numele ----
  function perechiStop(s) {
    const vazute = new Set(), perechi = [];
    s.ids.forEach(id => { const g = FAPTE[id].s; if (g && SEMNE_NUME[g] && !vazute.has(g) && !vazute.has('n:' + SEMNE_NUME[g])) { vazute.add(g); vazute.add('n:' + SEMNE_NUME[g]); perechi.push({ id: g, nume: SEMNE_NUME[g] }); } });
    return perechi;
  }
  function dupaInvata() {
    const p = perechiStop(ses.s);
    if (p.length >= 4) { ses.pot = { perechi: amesteca(p).slice(0, 4), gata: new Set(), sel: null, ordN: null }; ses.pot.ordN = amesteca(ses.pot.perechi.map(x => x.id)); ses.faza = 'potriveste'; potriveste(); }
    else incepeExercitii();
  }
  function potriveste() {
    const P = ses.pot;
    cadru(`
      <p class="eticheta">Asociere</p>
      <h1 class="titlu-lectie">Atinge un indicator, apoi numele lui</h1>
      <div class="potriveste">
        <div class="col-semne">${P.perechi.map(x => `<button class="pot-s ${P.gata.has(x.id) ? 'gata' : ''} ${P.sel === x.id ? 'sel' : ''}" data-act="pot-semn" data-id="${x.id}" ${P.gata.has(x.id) ? 'disabled' : ''} aria-label="Indicator">${semn(x.id)}</button>`).join('')}</div>
        <div class="col-nume">${P.ordN.map(id => `<button class="pot-n ${P.gata.has(id) ? 'gata' : ''}" data-act="pot-nume" data-id="${id}" ${P.gata.has(id) ? 'disabled' : ''}>${esc(SEMNE_NUME[id])}</button>`).join('')}</div>
      </div>`, 2, 100 * P.gata.size / 4,
      P.gata.size === 4 ? `<button class="btn" data-act="pot-gata">Continuă</button>` : '');
  }
  function potSemn(id) { const P = ses.pot; if (P.gata.has(id)) return; P.sel = id; SUNET.tap(); potriveste(); }
  function potNume(id) {
    const P = ses.pot; if (!P.sel) return;
    if (P.sel === id) {
      P.gata.add(id); P.sel = null; SUNET.potrivire(); potriveste();
      if (P.gata.size === 4) {
        SUNET.corect();
      }
    } else {
      SUNET.gresit();
      const b = app.querySelector(`.pot-n[data-id="${id}"]`); if (b) { b.classList.add('scuturat'); setTimeout(() => b.classList.remove('scuturat'), 400); }
    }
  }

  function incepeExercitii() {
    const s = ses.s;
    Object.assign(ses, { faza: 'exerseaza', coada: amesteca(s.ids), corecte: new Set(), raspuns: null });
    pregatesteIntrebare(); lectie();
  }
  function incepeVerifica() {
    const s = ses.s;
    Object.assign(ses, { faza: 'verifica', coada: amesteca(s.ids).slice(0, VERIFICA_N), scor: 0, nr: 0, raspuns: null, gresite: [] });
    pregatesteIntrebare(); lectie();
  }
  function pregatesteIntrebare() { ses.ord = amesteca([0, 1, 2].slice(0, FAPTE[ses.coada[0]].o.length)); ses.raspuns = null; }

  function intrebare() {
    const f = FAPTE[ses.coada[0]];
    let prog, pas = null, et = '';
    if (ses.tip === 'lectie' && ses.faza === 'exerseaza') { pas = 2; prog = 100 * ses.corecte.size / ses.s.ids.length; et = `Exersare · ${ses.corecte.size}/${ses.s.ids.length} corecte`; }
    else if (ses.tip === 'lectie') { pas = 3; prog = 100 * ses.nr / VERIFICA_N; et = `Verificare · întrebarea ${ses.nr + 1} din ${VERIFICA_N}`; }
    else if (ses.tip === 'control') { prog = 100 * ses.nr / CONTROL_N; et = `Test de modul · întrebarea ${ses.nr + 1} din ${CONTROL_N}`; }
    else { prog = 100 * (ses.total - ses.coada.length) / ses.total; et = `Recapitulare · ${ses.coada.length} rămase`; }
    const r = ses.raspuns, examen = ses.tip === 'control';
    
    cadru(`
      <p class="eticheta">${et}</p>
      <div class="intrebare intra">
        ${f.s ? `<div class="semn mic">${semn(f.s)}</div>` : ''}
        <h2>${esc(f.q)}</h2>
      </div>
      <div class="optiuni">
        ${ses.ord.map((oi, k) => {
          let cls = '';
          if (r) { if (oi === 0 && !examen) cls = 'corect'; if (k === r.k && oi !== 0) cls = 'gresit'; if (examen && k === r.k) cls = 'ales'; }
          return `<button class="opt ${cls}" data-act="alege" data-k="${k}" ${r ? 'disabled' : ''}><span class="lit">${'ABC'[k]}</span>${esc(f.o[oi])}</button>`;
        }).join('')}
      </div>
      ${r && !examen ? `
        <div class="feedback ${r.ok ? 'ok' : 'nu'}">
          <b>${r.ok ? 'Corect' : 'Greșit'}</b>
          <p>${esc(f.t)}</p><span class="pag">pag. ${f.p}</span>
        </div>` : ''}`, pas, prog,
      r ? `<button class="btn" data-act="continua">Continuă</button>` : '');
    const b = app.querySelector('.actiuni .btn'); if (r && b) b.focus({ preventScroll: true });
  }

  function alege(k) {
    const id = ses.coada[0];
    const ok = ses.ord[k] === 0;
    ses.raspuns = { k, ok };
    S.st.total++; if (ok) S.st.corecte++;
    if (ses.tip === 'control') SUNET.tap(); else if (ok) SUNET.corect(); else SUNET.gresit();
    if (!ok) S.gres[id] = (S.gres[id] || 0) + 1;
    if (ses.tip === 'lectie' && ses.faza === 'exerseaza') { if (ok) ses.corecte.add(id); else ses.coada.push(id); }
    else if (ses.tip === 'lectie' || ses.tip === 'control') { ses.nr++; if (ok) ses.scor++; else ses.gresite.push(id); }
    else if (ses.tip === 'greseli') { if (ok) { delete S.gres[id]; S.st.repar++; } else ses.coada.push(id); }
    salveaza();
    if (ses.tip === 'control') return continua();
    intrebare();
  }

  function continua() {
    ses.coada.shift();
    if (ses.coada.length) { pregatesteIntrebare(); return intrebare(); }
    if (ses.tip === 'lectie' && ses.faza === 'exerseaza') return incepeVerifica();
    if (ses.tip === 'lectie') return rezultatStop();
    if (ses.tip === 'control') return rezultatControl();
    return rezultatGreseli();
  }

  function ecranRezultat({ ok, titlu, scor, total, text, extra, butoane }) {
    cadru(`
      <section class="rezultat ${ok ? 'ok' : 'nu'} intra">
        ${total ? `<div class="inel" style="--p:${100 * scor / total}"><span><b>${scor}</b><small>din ${total}</small></span></div>` : `<div class="inel" style="--p:100"><span>${ico('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 44)}</span></div>`}
        <h1>${titlu}</h1>
        <p>${text}</p>
      </section>
      ${extra || ''}`, null, 100, butoane);
    if (ok) SUNET.victorie(); else SUNET.esec();
  }

  function rezultatStop() {
    const s = ses.s, trecut = ses.scor >= VERIFICA_MIN;
    bifeazaZi();
    const prima = trecut && !S.done[s.id];
    if (trecut) S.done[s.id] = true;
    salveaza();
    ecranRezultat({
      ok: trecut, titlu: trecut ? 'Lecție finalizată' : 'Lecție nefinalizată', scor: ses.scor, total: VERIFICA_N,
      text: trecut ? (prima ? 'Următoarea lecție este deblocată.' : 'Recapitulare reușită.') : `Ai nevoie de cel puțin ${VERIFICA_MIN} răspunsuri corecte.`,
      extra: lista(ses.gresite),
      butoane: trecut ? `<button class="btn" data-act="curs">Înapoi la curs</button>` : `<button class="btn btn-sec" data-act="reia">Reia teoria</button><button class="btn" data-act="reverifica">Verifică din nou</button>`,
    });
  }

  function lista(ids) {
    if (!ids || !ids.length) return '';
    return `<div class="de-retinut"><h3 class="titlu-sec">De reținut</h3>${ids.map(id => `<article><p>${esc(FAPTE[id].t)}</p><span class="pag">pag. ${FAPTE[id].p}</span></article>`).join('')}</div>`;
  }

  // ---------- TEST DE MODUL ----------
  function startControl(mod) {
    const ids = amesteca(stopsMod(mod).flatMap(s => s.ids)).slice(0, CONTROL_N);
    ses = { tip: 'control', mod, coada: ids, scor: 0, nr: 0, gresite: [] }; ecran = 'lectie';
    SUNET.tap(); pregatesteIntrebare(); intrebare();
  }
  function rezultatControl() {
    const trecut = ses.scor >= CONTROL_MIN;
    bifeazaZi();
    S.ctrl[ses.mod] = Math.max(S.ctrl[ses.mod] || 0, ses.scor);
    salveaza();
    ecranRezultat({
      ok: trecut, titlu: trecut ? 'Test promovat' : 'Test nepromovat', scor: ses.scor, total: CONTROL_N,
      text: trecut ? 'Modulul este finalizat.' : `Ai nevoie de minim ${CONTROL_MIN}. Recapitulează greșelile și reîncearcă.`,
      extra: lista(ses.gresite),
      butoane: `<button class="btn btn-sec" data-act="curs">La curs</button><button class="btn" data-act="control" data-id="${ses.mod}">Reia testul</button>`,
    });
  }

  // ---------- RECAPITULARE ----------
  function startGreseli() {
    const ids = amesteca(Object.keys(S.gres).filter(id => FAPTE[id]));
    if (!ids.length) return greseli();
    ses = { tip: 'greseli', coada: ids, total: ids.length }; ecran = 'lectie';
    pregatesteIntrebare(); intrebare();
  }
  function rezultatGreseli() {
    bifeazaZi(); salveaza();
    ecranRezultat({ ok: true, titlu: 'Recapitulare încheiată', text: 'Ai corectat toate greșelile.', butoane: `<button class="btn" data-act="curs">Înapoi la curs</button>` });
  }

  // ---------- evenimente ----------
  app.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const a = b.dataset.act;
    if (!['gal', 'sunet', 'sunet-p', 'pot-nume', 'pot-semn', 'modul'].includes(a)) window.scrollTo({ top: 0, behavior: 'instant' });
    if (a === 'stop') startStop(b.dataset.id);
    else if (a === 'urmator') { SUNET.flip(); if (ses.i + 1 < ses.s.ids.length) { ses.i++; ses.dir = 'dr'; lectie(); } else dupaInvata(); }
    else if (a === 'inapoi') { SUNET.flip(); ses.i = Math.max(0, ses.i - 1); ses.dir = 'st'; lectie(); }
    else if (a === 'alege') alege(+b.dataset.k);
    else if (a === 'continua') continua();
    else if (a === 'reia') startStop(ses.s.id);
    else if (a === 'reverifica') incepeVerifica();
    else if (a === 'control') startControl(b.dataset.id);
    else if (a === 'repara') startGreseli();
    else if (a === 'curs') curs();
    else if (a === 'nav') { SUNET.tap(); ({ curs, semne: semneEcran, greseli, progres })[b.dataset.k](); }
    else if (a === 'modul') { const id = b.dataset.id; extinse.has(id) ? extinse.delete(id) : extinse.add(id); SUNET.tap(); curs(); app.querySelector(`.modul-cap[data-id="${id}"]`).focus({ preventScroll: true }); }
    else if (a === 'gal') { SUNET.tap(); b.classList.toggle('mare'); }
    else if (a === 'pot-semn') potSemn(b.dataset.id);
    else if (a === 'pot-nume') potNume(b.dataset.id);
    else if (a === 'pot-gata') incepeExercitii();
    else if (a === 'sunet') { SUNET.comuta(); b.innerHTML = ICO.sunet(SUNET.mut); }
    else if (a === 'sunet-p') { SUNET.comuta(); progres(); }
    else if (a === 'iesi') { if (ses && ses.tip !== 'greseli' && !confirm('Ieși? Progresul din această sesiune se pierde.')) return; curs(); }
    else if (a === 'reset') { if (confirm('Ștergi tot progresul?')) { S = gol(); salveaza(); extinse.clear(); modAfisat = ''; curs(); } }
  });
  document.addEventListener('keydown', e => {
    if (!ses) return;
    if (ses.raspuns === null && /^[1-3]$/.test(e.key)) { const btn = app.querySelector(`[data-act="alege"][data-k="${+e.key - 1}"]`); if (btn) btn.click(); }
    else if (e.key === 'Enter') { const btn = app.querySelector('.actiuni .btn:not([disabled]):last-child'); if (btn && document.activeElement === document.body) btn.click(); }
  });

  curs();
})();
