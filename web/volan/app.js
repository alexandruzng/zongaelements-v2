/* Volan v2 — motorul jocului. Totul în română. */
(function () {
  const MODULE = [
    { id: 'L1', titlu: 'Lecția 1', sub: 'Noțiuni de bază, indicatoare și marcaje', pagini: '1–12' },
    { id: 'L2', titlu: 'Lecția 2', sub: 'Semnale, obligații, accident și viteză', pagini: '13–21' },
    { id: 'L3', titlu: 'Lecția 3', sub: 'Calea ferată, intersecții, prioritate, depășire', pagini: '22–30' },
    { id: 'L4', titlu: 'Lecția 4', sub: 'Oprire, staționare, sancțiuni și puncte', pagini: '31–40' },
    { id: 'L5', titlu: 'Modulul final', sub: 'Ecologie, prim ajutor și mecanică', pagini: '41–48' },
  ];
  const KM_OPRIRE = 25, VERIFICA_N = 3, VERIFICA_MIN = 2, CONTROL_N = 15, CONTROL_MIN = 13;
  const CONEL = p => `<img class="conel" src="img/conel-${p}.webp" alt="" width="120" height="120" decoding="async">`;
  const IMG = id => `img/${id}.webp`;
  const MASINI = [
    { id: 'gri', nume: 'Gri metalizat', pret: 0, hex: 'radial-gradient(circle at 35% 30%, #eef1f6, #8b94a3)' },
    { id: 'alb', nume: 'Alb perlat', pret: 100, hex: 'radial-gradient(circle at 35% 30%, #fff, #cfd5df)' },
    { id: 'rosu', nume: 'Roșu rubin', pret: 120, hex: 'radial-gradient(circle at 35% 30%, #ff8a80, #c4281c)' },
    { id: 'albastru', nume: 'Albastru Dunăre', pret: 120, hex: 'radial-gradient(circle at 35% 30%, #8fc0ff, #1957c2)' },
    { id: 'galben', nume: 'Galben floarea-soarelui', pret: 150, hex: 'radial-gradient(circle at 35% 30%, #fff0a0, #e0a400)' },
    { id: 'verde', nume: 'Verde brad', pret: 150, hex: 'radial-gradient(circle at 35% 30%, #8be3a0, #1c7a3a)' },
  ];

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
  const gol = () => ({ done: {}, km: 0, lei: 80, castigat: 0, gres: {}, ctrl: {}, zi: '', serie: 0, car: '', masina: 'gri', masini: { gri: 1 }, st: { corecte: 0, total: 0, perf3: 0, potPerf: 0, repar: 0, ctrlOk: 0 } });
  let S;
  const incarca = () => { const d = gol(); try { const j = JSON.parse(localStorage.getItem(CHEIE) || '{}'); return Object.assign(d, j, { st: Object.assign(d.st, j.st || {}) }); } catch (e) { return d; } };
  S = incarca();
  const salveaza = () => { try { localStorage.setItem(CHEIE, JSON.stringify(S)); } catch (e) { } };
  const azi = () => new Date().toISOString().slice(0, 10);
  function bifeazaZi() {
    const a = azi(); if (S.zi === a) return;
    const ieri = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    S.serie = S.zi === ieri ? S.serie + 1 : 1; S.zi = a;
  }
  const castiga = n => { S.lei += n; S.castigat += n; };

  // ---------- utilitare ----------
  const amesteca = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const app = document.getElementById('app');
  let ses = null;
  let ecran = 'harta';

  const ICO = {
    flacara: `<svg viewBox="0 0 24 24"><path d="M12 2c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" fill="#ff8a1f"/><path d="M12 22a3 3 0 003-3c0-2-2-3-3-5-1 2-3 3-3 5a3 3 0 003 3z" fill="#ffd23f"/></svg>`,
    drum: `<svg viewBox="0 0 24 24"><path d="M9 2h6l4 20H5z" fill="#3b4256"/><path d="M12 4v3M12 10v3M12 16v4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    lacat: `<svg viewBox="0 0 24 24" width="16" height="16"><rect x="5" y="10" width="14" height="11" rx="3" fill="#ffc928" stroke="#b27a00" stroke-width="1.5"/><path d="M8 10V7a4 4 0 018 0v3" fill="none" stroke="#fff" stroke-width="2"/></svg>`,
    scut: `<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" fill="#2f7bf0" stroke="#fff" stroke-width="1.5"/><path d="M12 7l1.5 3 3.3.4-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.4z" fill="#fff"/></svg>`,
    harta: `<svg viewBox="0 0 48 48"><path d="M6 12l12-4 12 4 12-4v28l-12 4-12-4-12 4z" fill="#ffe27a" stroke="#fff" stroke-width="2"/><path d="M18 8v28M30 12v28" stroke="#e0a400" stroke-width="1.5"/><path d="M33 4a7 7 0 00-7 7c0 6 7 12 7 12s7-6 7-12a7 7 0 00-7-7z" fill="#ec4a3d" stroke="#fff" stroke-width="2"/><circle cx="33" cy="11" r="2.6" fill="#fff"/></svg>`,
    garaj: `<svg viewBox="0 0 48 48"><path d="M7 28l4-10c1-2 3-3 5-3h16c2 0 4 1 5 3l4 10v8H7z" fill="#ff7bb0" stroke="#fff" stroke-width="2"/><rect x="14" y="19" width="20" height="8" rx="2" fill="#bfe3ff"/><circle cx="15" cy="36" r="5" fill="#3b4256" stroke="#fff" stroke-width="2"/><circle cx="33" cy="36" r="5" fill="#3b4256" stroke="#fff" stroke-width="2"/></svg>`,
    trofee: `<svg viewBox="0 0 48 48"><path d="M14 6h20v12a10 10 0 01-20 0z" fill="#ffc928" stroke="#fff" stroke-width="2"/><path d="M14 10H6c0 8 4 11 9 11M34 10h8c0 8-4 11-9 11" fill="none" stroke="#ffc928" stroke-width="3"/><rect x="21" y="27" width="6" height="8" fill="#e0a400"/><rect x="14" y="35" width="20" height="7" rx="2" fill="#b87638" stroke="#fff" stroke-width="2"/><path d="M24 11l2 4 4.4.6-3.2 3 .8 4.4-4-2.1-4 2.1.8-4.4-3.2-3 4.4-.6z" fill="#fff"/></svg>`,
    profil: `<svg viewBox="0 0 48 48"><circle cx="24" cy="16" r="9" fill="#ffd0a0" stroke="#fff" stroke-width="2"/><path d="M12 14c0-7 24-7 24 0-3-3-7-4-12-4s-9 1-12 4z" fill="#7a4a1f"/><path d="M6 44c0-11 8-16 18-16s18 5 18 16z" fill="#3aa357" stroke="#fff" stroke-width="2"/></svg>`,
    reparat: `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#ff9f2f" stroke="#fff" stroke-width="3"/><path d="M30 12a8 8 0 00-7 11l-9 9a3 3 0 004 4l9-9a8 8 0 0011-7l-5 3-3-3 3-5z" fill="#fff"/></svg>`,
    semn: `<svg viewBox="0 0 48 48"><path d="M24 5L45 41H3z" fill="#fff" stroke="#ec4a3d" stroke-width="5" stroke-linejoin="round"/><path d="M24 17v13" stroke="#1a2b4c" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="35" r="2.6" fill="#1a2b4c"/></svg>`,
    sunet: m => m
      ? `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
      : `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  };

  const pastile = () => `
    <div class="pastile">
      <div class="pil">${ICO.flacara}<span>${S.serie}</span></div>
      <div class="pil km">${ICO.drum}<span>${S.km} km</span></div>
      <div class="pil lei"><span class="moneda">L</span><span>${S.lei} lei</span></div>
      <div class="steag" aria-hidden="true"></div>
    </div>`;
  const nav = a => `
    <nav class="nav">
      ${[['harta', 'Hartă'], ['garaj', 'Garaj'], ['trofee', 'Trofee'], ['profil', 'Profil']].map(([k, n]) =>
        `<button class="nav-b ${a === k ? 'activ' : ''}" data-act="nav" data-k="${k}">${ICO[k]}<span>${n}</span></button>`).join('')}
    </nav>`;

  // ---------- HARTĂ ----------
  function noduri() {
    const out = [];
    let deschis = true;
    MODULE.forEach(m => {
      const st = stopsMod(m.id);
      st.forEach((s, k) => {
        const gata = !!S.done[s.id];
        const stare = gata ? 'gata' : deschis ? 'curent' : 'blocat';
        out.push({ id: s.id, tip: 'stop', nume: s.nume, stare, mod: m.id, start: k === 0 ? m : null });
        if (!gata) deschis = false;
      });
      const toate = st.every(s => S.done[s.id]);
      const best = S.ctrl[m.id];
      out.push({ id: 'CTRL-' + m.id, tip: 'control', nume: 'Control de poliție', stare: !toate ? 'blocat' : best >= CONTROL_MIN ? 'gata' : 'curent', mod: m.id });
      if (!(best >= CONTROL_MIN)) deschis = false;
    });
    return out;
  }

  function rng(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; }; }

  function harta() {
    ses = null; ecran = 'harta';
    const N = noduri();
    const curent = N.find(n => n.stare === 'curent') || N[N.length - 1];
    const bulina = Object.keys(S.gres).length;
    const mesaj = bulina ? 'Avem de reparat!' : (Object.keys(S.done).length ? 'Mergem mai departe!' : 'Hai la drum!');
    const STEP = 158, PADTOP = 200, PADBOT = 430;
    const W = Math.min(520, document.documentElement.clientWidth);
    let acc = 0; const ys = N.map((n, i) => { if (i > 0 && n.start) acc += 120; return acc + i * STEP; });
    const H = PADTOP + ys[ys.length - 1] + PADBOT;
    app.innerHTML = `
      <div class="harta-ecran">
        ${pastile()}
        <div class="harta" id="harta" style="height:${H}px"></div>
      </div>
      <div class="lateral">
        <button class="lat-b" data-act="galerie"><span class="lat-i">${ICO.semn}</span>Indicatoare</button>
        <button class="lat-b" data-act="greseli" ${bulina ? '' : 'disabled style="opacity:.6"'}><span class="lat-i">${ICO.reparat}${bulina ? `<i class="lat-bulina">${bulina}</i>` : ''}</span>Service</button>
      </div>
      <div class="conel-h">${CONEL('salut')}<span class="balon">${mesaj}</span></div>
      <button class="btn start" data-act="${curent.tip === 'control' ? 'control' : 'stop'}" data-id="${curent.tip === 'control' ? curent.mod : curent.id}">START</button>
      ${nav('harta')}`;

    const el = document.getElementById('harta');
    const pt = N.map((n, i) => ({ x: W / 2 + W * .24 * Math.sin(i * 1.3 + .5), y: H - PADBOT - ys[i] }));
    const cu = [{ x: pt[0].x, y: H + 40 }, ...pt, { x: pt[pt.length - 1].x, y: -60 }];
    let d = `M ${cu[0].x} ${cu[0].y}`;
    for (let i = 0; i < cu.length - 1; i++) {
      const p0 = cu[Math.max(0, i - 1)], p1 = cu[i], p2 = cu[i + 1], p3 = cu[Math.min(cu.length - 1, i + 2)];
      d += ` C ${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6}, ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6}, ${p2.x} ${p2.y}`;
    }
    const coline = Array.from({ length: Math.ceil(H / 260) }, (_, i) => `<ellipse cx="${(i * 197 + 60) % W}" cy="${i * 260 + 90}" rx="${150 + (i % 3) * 40}" ry="70" fill="#8bdc66" opacity=".45"/>`).join('');
    el.innerHTML = `<svg class="drum" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
        ${coline}
        <path d="${d}" fill="none" stroke="#fff" stroke-width="54" stroke-linecap="round" stroke-linejoin="round"/>
        <path id="traseu" d="${d}" fill="none" stroke="#565d6b" stroke-width="42" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${d}" fill="none" stroke="#fff" stroke-width="3.5" stroke-dasharray="14 16" stroke-linecap="round"/>
      </svg>`;
    // eșantioane pe traseu
    const tr = document.getElementById('traseu'), LT = tr.getTotalLength(), esant = [];
    for (let l = 0; l <= LT; l += 5) { const p = tr.getPointAtLength(l); esant.push({ x: p.x, y: p.y, l }); }
    const centruLa = y => { let b = esant[0], bd = 1e9; for (const s of esant) { const dd = Math.abs(s.y - y); if (dd < bd) { bd = dd; b = s; } } return b; };
    const idxPunct = p => { let bi = 0, bd = 1e9; esant.forEach((s, i) => { const dd = (s.x - p.x) ** 2 + (s.y - p.y) ** 2; if (dd < bd) { bd = dd; bi = i; } }); return bi; };

    // decor
    const R = rng(7), tipuri = [['copac-rotund', 80, 5], ['brad', 78, 3], ['copac-roz', 74, 1.4], ['casa-rosie', 90, 2], ['casa-galbena', 90, 2], ['tufis', 46, 4], ['biserica', 96, .7]];
    const total = tipuri.reduce((a, t) => a + t[2], 0);
    let dec = '';
    const bucati = [];
    for (let k = 0; k < H / 48; k++) {
      const y = 30 + k * 48 + R() * 26; const c = centruLa(y);
      let side = R() < .5 ? -1 : 1; let off = 78 + R() * 96;
      let x = c.x + side * off; if (x < 30 || x > W - 30) { side = -side; x = c.x + side * off; }
      if (x < 22 || x > W - 22) continue;
      if (pt.some(p => Math.abs(p.y - y) < 70 && Math.abs(p.x - x) < 110)) continue;
      let r = R() * total, t = tipuri[0]; for (const tt of tipuri) { if ((r -= tt[2]) <= 0) { t = tt; break; } }
      bucati.push({ y, x, t });
    }
    bucati.sort((a, b) => a.y - b.y).forEach(b => { dec += `<img class="decor-i" src="img/decor/${b.t[0]}.webp" alt="" style="left:${b.x}px;top:${b.y}px;width:${b.t[1]}px" loading="lazy">`; });
    el.insertAdjacentHTML('beforeend', `<div class="decor">${dec}</div>`);

    // ceață peste partea încă blocată
    const idxC = N.indexOf(curent), yC = pt[idxC].y;
    if (yC > 120) el.insertAdjacentHTML('beforeend', `<div class="ceata" style="height:${Math.max(0, yC - 36)}px"></div>`);

    // opriri
    N.forEach((n, i) => {
      const p = pt[i], px = Math.min(Math.max(p.x, 96), W - 96);
      const icon = n.stare === 'blocat' ? ICO.lacat : n.tip === 'control' ? ICO.scut : n.stare === 'gata' ? '<span class="semn-mic">✓</span>' : '';
      if (n.start) el.insertAdjacentHTML('beforeend', `<div class="panou-mod ${n.stare === 'blocat' ? 'blocat' : ''}" style="top:${p.y + 112}px"><b>${esc(n.start.titlu)}</b><span>${esc(n.start.sub)}</span></div>`);
      el.insertAdjacentHTML('beforeend', `
        <div class="opr ${n.stare} ${n.tip}" style="left:${px}px;top:${p.y}px">
          <button data-act="${n.tip === 'control' ? 'control' : 'stop'}" data-id="${n.tip === 'control' ? n.mod : n.id}" ${n.stare === 'blocat' ? 'disabled' : ''} aria-label="${esc(n.nume)}">
            <span class="opr-pil">${icon}<span>${esc(n.nume)}</span></span>
            <span class="opr-cerc" style="margin-left:${p.x - px}px"></span>
          </button>
        </div>`);
    });

    // mașina
    const car = document.createElement('img');
    car.className = 'masina-h'; car.alt = ''; car.src = `img/masini/${S.masina}.webp`;
    el.appendChild(car);
    const lung = i => esant[idxPunct(pt[i])];
    const plaseaza = s => { car.style.left = s.x + 'px'; car.style.top = (s.y + 62) + 'px'; };
    const iVechi = S.car ? N.findIndex(n => n.id === S.car) : -1;
    const scrollLa = y => window.scrollTo({ top: Math.max(0, y - window.innerHeight * .42), behavior: 'instant' });
    if (iVechi >= 0 && iVechi !== idxC) {
      const a = idxPunct(pt[iVechi]), b = idxPunct(pt[idxC]);
      plaseaza(esant[a]); scrollLa(esant[a].y);
      const dir = b > a ? 1 : -1, n = Math.abs(b - a), dur = Math.min(2400, 700 + n * 14);
      setTimeout(() => {
        SUNET.motor(); car.classList.add('merge'); const t0 = performance.now();
        (function pas(t) {
          const k = Math.min(1, (t - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          const s = esant[Math.round(a + dir * n * e)]; plaseaza(s);
          window.scrollTo({ top: Math.max(0, s.y - window.innerHeight * .42), behavior: 'instant' });
          if (k < 1) requestAnimationFrame(pas); else car.classList.remove('merge');
        })(t0);
      }, 500);
    } else { const s = lung(idxC); plaseaza(s); scrollLa(s.y); }
    S.car = curent.id; salveaza();
  }

  // ---------- GARAJ ----------
  function garaj() {
    ses = null; ecran = 'garaj';
    const m = MASINI.find(x => x.id === S.masina) || MASINI[0];
    app.innerHTML = `
      ${pastile()}
      <div class="pagina intra">
        <h1>Garaj</h1>
        <div class="scena-masina"><img src="img/masini/${m.id}.webp" alt="Mașina ${esc(m.nume)}"></div>
        <div class="tab-rand"><span class="tab activ">Culoare</span></div>
        <div class="culori">
          ${MASINI.map(c => {
            const are = !!S.masini[c.id], mont = S.masina === c.id;
            return `<button class="cul ${mont ? 'montata' : ''} ${!are && S.lei < c.pret ? 'fara-bani' : ''}" data-act="masina" data-id="${c.id}">
              <div class="cul-bila" style="background:${c.hex}"></div>${esc(c.nume)}
              ${mont ? '<small class="mont">Montat</small>' : are ? '<small class="mont">Ai</small>' : `<small>${c.pret} lei</small>`}
            </button>`;
          }).join('')}
        </div>
      </div>
      ${nav('garaj')}`;
  }
  function alegeMasina(id) {
    const c = MASINI.find(x => x.id === id); if (!c) return;
    if (S.masini[id]) { S.masina = id; SUNET.motor(); }
    else if (S.lei >= c.pret) { S.lei -= c.pret; S.masini[id] = 1; S.masina = id; SUNET.victorie(); confetti(70); }
    else { SUNET.gresit(); const b = app.querySelector(`[data-id="${id}"]`); if (b) { b.style.animation = 'scutura .35s'; setTimeout(() => b.style.animation = '', 400); } return; }
    S.car = S.car; salveaza(); garaj();
  }

  // ---------- TROFEE ----------
  function insigne() {
    const done = Object.keys(S.done).length;
    const gataMod = m => stopsMod(m).filter(s => S.done[s.id]).length;
    return [
      { t: 'Primul kilometru', d: 'Termină prima oprire.', l: '1', v: done, c: 1 },
      { t: 'Zero puncte', d: 'Răspunde corect la toate cele 3 întrebări ale unei opriri.', l: '0', v: S.st.perf3, c: 1 },
      { t: 'Ochi de vultur', d: 'Potrivește toate semnele fără nicio greșeală.', l: '★', v: S.st.potPerf, c: 1 },
      { t: 'Polițist de onoare', d: 'Treci primul control de poliție.', l: 'P', v: S.st.ctrlOk, c: 1 },
      { t: 'Cinci opriri', d: 'Termină 5 opriri.', l: '5', v: done, c: 5 },
      { t: 'O săptămână la volan', d: 'Ajungi la o serie de 7 zile.', l: '7', v: S.serie, c: 7 },
      { t: 'Mecanic de service', d: 'Repară 10 întrebări în Service.', l: 'S', v: S.st.repar, c: 10 },
      { t: 'Colecționar', d: 'Ai 3 mașini în garaj.', l: 'G', v: Object.keys(S.masini).length, c: 3 },
      { t: 'Buzunar plin', d: 'Câștigă 300 de lei.', l: 'L', v: S.castigat, c: 300 },
      ...MODULE.map(m => ({ t: `${m.titlu} completă`, d: `Termină toate opririle din ${m.titlu} (pag. ${m.pagini}).`, l: m.id, v: gataMod(m.id), c: stopsMod(m.id).length })),
      { t: 'Polițist de carieră', d: 'Treci controlul de poliție al tuturor modulelor.', l: 'PP', v: MODULE.filter(m => S.ctrl[m.id] >= CONTROL_MIN).length, c: MODULE.length },
      { t: 'Gata de examen', d: 'Termină toate opririle din tot cursul.', l: '★★', v: done, c: STOPS.length },
    ];
  }
  function trofee() {
    ses = null; ecran = 'trofee';
    const I = insigne();
    app.innerHTML = `
      ${pastile()}
      <div class="pagina intra">
        <h1>Trofee</h1>
        <div class="tab-rand"><span class="tab activ">Insigne ${I.filter(i => i.v >= i.c).length}/${I.length}</span></div>
        <div class="insigne">
          ${I.map(i => { const lu = i.v >= i.c; return `<div class="ins ${lu ? 'luata' : ''}"><div class="ins-medalie"><span class="cerc">${i.l}</span></div><b>${esc(i.t)}</b><span>${esc(i.d)}</span>${!lu && i.c > 1 ? `<div class="bara-p"><i style="width:${Math.min(100, 100 * i.v / i.c)}%"></i></div>` : ''}</div>`; }).join('')}
        </div>
      </div>
      ${nav('trofee')}`;
  }

  // ---------- PROFIL ----------
  function profil() {
    ses = null; ecran = 'profil';
    const done = Object.keys(S.done).length, total = STOPS.length;
    const modCur = MODULE.find(m => !(S.ctrl[m.id] >= CONTROL_MIN)) || MODULE[MODULE.length - 1];
    const pct = S.st.total ? Math.round(100 * S.st.corecte / S.st.total) : 0;
    const acop = window.ACOPERIRE;
    app.innerHTML = `
      ${pastile()}
      <div class="pagina intra">
        <h1>Profil</h1>
        <div class="card profil-cap">${CONEL('profesor')}<div><h2>Șofer începător</h2><p>Categoria B · ${esc(modCur.titlu)}</p></div></div>
        <div class="stat-grila">
          <div class="card stat-c"><b>${done}/${total}</b><span>Opriri</span></div>
          <div class="card stat-c"><b>${S.km}</b><span>Kilometri</span></div>
          <div class="card stat-c"><b>${pct}%</b><span>Răspunsuri corecte</span></div>
          <div class="card stat-c"><b>${S.serie}</b><span>Zile la rând</span></div>
        </div>
        ${acop ? `<div class="card rand-set"><div>Acoperirea cursului<small>Fiecare rând din carte are cartonaș și întrebare</small></div><b>${Math.min(...acop.module.map(m => m.procent))}%</b></div>` : ''}
        <div class="card rand-set"><div>Sunet<small>Efecte și vibrație</small></div><button class="btn btn-mic ${SUNET.mut ? 'btn-sec' : ''}" data-act="sunet-p">${SUNET.mut ? 'Oprit' : 'Pornit'}</button></div>
        <p style="text-align:center;margin-top:24px"><button class="link" data-act="reset">Șterge tot progresul</button></p>
      </div>
      ${nav('profil')}`;
  }

  // ---------- GALERIE INDICATOARE ----------
  function galerie() {
    ses = { tip: 'galerie' }; ecran = 'galerie';
    const ids = Object.keys(SEMNE_NUME).filter(i => semn(i));
    app.innerHTML = `
      ${pastile()}
      <div class="pagina intra">
        <div class="lectie-cap" style="padding-top:0"><button class="x" data-act="harta" aria-label="Înapoi">‹</button><h1 style="margin:0">Indicatoare</h1></div>
        <p class="eticheta">${ids.length} indicatoare și marcaje din curs · atinge un semn pentru a-l mări</p>
        <div class="galerie">${ids.map(i => `<button class="gal" data-act="gal" data-id="${i}"><span class="gal-s">${semn(i)}</span><span class="gal-n">${esc(SEMNE_NUME[i])}</span></button>`).join('')}</div>
      </div>
      ${nav('harta')}`;
  }

  // ---------- LECȚIE ----------
  function startStop(id) {
    const s = stopById(id);
    ses = { tip: 'lectie', s, faza: 'invata', i: 0, combo: 0, scorMini: 0 };
    ecran = 'lectie'; SUNET.tap(); lectie();
  }

  function cadru(continut, pas, prog, actiuni) {
    const pasi = ['Învață', 'Exersează', 'Verifică'];
    app.innerHTML = `
      <div class="lectie">
        <div class="lectie-cap">
          <button class="x" data-act="iesi" aria-label="Închide">✕</button>
          <div class="progres"><span style="width:${prog}%"></span></div>
          <button class="ic" data-act="sunet" aria-label="Sunet">${ICO.sunet(SUNET.mut)}</button>
        </div>
        ${pas ? `<div class="pasi">${pasi.map((p, i) => `<span class="${i + 1 === pas ? 'activ' : i + 1 < pas ? 'trecut' : ''}">${i + 1} · ${p}</span>`).join('')}</div>` : ''}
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
        ${prima ? `<img class="hero-img intra" src="${IMG(s.img || s.id)}" alt="" onerror="this.remove()">` : ''}
        <div class="profesor">${CONEL('profesor')}<div class="balon">${prima ? `Hai să învățăm: ${esc(s.nume)}!<br><small style="font-weight:700">${n} cartonașe, apoi exersăm.</small>` : 'Citește fiecare cartonaș în ritmul tău.'}</div></div>
        <p class="eticheta">${esc(s.nume)} · ${ses.i + 1} din ${n}</p>
        <article class="cartonas intra ${ses.dir || ''}">
          ${f.s ? `<div class="semn">${semn(f.s)}</div>${SEMNE_NUME[f.s] ? `<p class="semn-nume">${esc(SEMNE_NUME[f.s])}</p>` : ''}` : ''}
          <p class="cartonas-txt">${esc(f.t)}</p>
          <span class="pag">pag. ${f.p} din curs</span>
        </article>`, 1, 100 * (ses.i + 1) / n,
        `<button class="btn btn-sec" data-act="inapoi" ${ses.i ? '' : 'disabled'} aria-label="Înapoi">‹</button><button class="btn" data-act="urmator">${ses.i + 1 < n ? 'Mai departe' : 'Hai să exersăm'}</button>`);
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
    if (p.length >= 4) { ses.pot = { perechi: amesteca(p).slice(0, 4), gata: new Set(), sel: null, ordN: null, gres: 0 }; ses.pot.ordN = amesteca(ses.pot.perechi.map(x => x.id)); ses.faza = 'potriveste'; potriveste(); }
    else incepeExercitii();
  }
  function potriveste() {
    const P = ses.pot;
    cadru(`
      <div class="profesor">${CONEL('gandeste')}<div class="balon">Atinge un semn, apoi numele lui.</div></div>
      <div class="potriveste">
        <div class="col-semne">${P.perechi.map(x => `<button class="pot-s ${P.gata.has(x.id) ? 'gata' : ''} ${P.sel === x.id ? 'sel' : ''}" data-act="pot-semn" data-id="${x.id}" ${P.gata.has(x.id) ? 'disabled' : ''} aria-label="Indicator">${semn(x.id)}</button>`).join('')}</div>
        <div class="col-nume">${P.ordN.map(id => `<button class="pot-n ${P.gata.has(id) ? 'gata' : ''}" data-act="pot-nume" data-id="${id}" ${P.gata.has(id) ? 'disabled' : ''}>${esc(SEMNE_NUME[id])}</button>`).join('')}</div>
      </div>`, 2, 100 * P.gata.size / 4,
      P.gata.size === 4 ? `<button class="btn btn-verde" data-act="pot-gata">Continuă</button>` : '');
  }
  function potSemn(id) { const P = ses.pot; if (P.gata.has(id)) return; P.sel = id; SUNET.tap(); potriveste(); }
  function potNume(id) {
    const P = ses.pot; if (!P.sel) return;
    if (P.sel === id) {
      P.gata.add(id); P.sel = null; SUNET.potrivire(); potriveste();
      if (P.gata.size === 4) {
        SUNET.corect(5); confetti(60);
        if (P.gres === 0) { S.st.potPerf++; castiga(3); salveaza(); }
      }
    } else {
      P.gres++; SUNET.gresit();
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
    Object.assign(ses, { faza: 'verifica', coada: amesteca(s.ids).slice(0, VERIFICA_N), scor: 0, nr: 0, raspuns: null, gresite: [], combo: 0 });
    pregatesteIntrebare(); lectie();
  }
  function pregatesteIntrebare() { ses.ord = amesteca([0, 1, 2].slice(0, FAPTE[ses.coada[0]].o.length)); ses.raspuns = null; }

  function intrebare() {
    const f = FAPTE[ses.coada[0]];
    let prog, pas = null, et = '';
    if (ses.tip === 'lectie' && ses.faza === 'exerseaza') { pas = 2; prog = 100 * ses.corecte.size / ses.s.ids.length; et = `Exersează · ${ses.corecte.size}/${ses.s.ids.length} corecte`; }
    else if (ses.tip === 'lectie') { pas = 3; prog = 100 * ses.nr / VERIFICA_N; et = `Verifică · întrebarea ${ses.nr + 1} din ${VERIFICA_N}`; }
    else if (ses.tip === 'control') { prog = 100 * ses.nr / CONTROL_N; et = `Control de poliție · ${ses.nr + 1} din ${CONTROL_N}`; }
    else { prog = 100 * (ses.total - ses.coada.length) / ses.total; et = `Service · mai ai ${ses.coada.length}`; }
    const r = ses.raspuns, examen = ses.tip === 'control';
    const combo = ses.combo >= 3 && !examen ? `<span class="combo" title="Răspunsuri corecte la rând">×${ses.combo}</span>` : '';
    cadru(`
      <p class="eticheta">${et} ${combo}</p>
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
          <div class="fb-conel">${CONEL(r.ok ? 'sare' : 'trist')}</div>
          <div class="fb-txt"><b>${r.ok ? ['Corect!', 'Exact!', 'Bravo!', 'Perfect!'][ses.combo % 4] : 'Nu chiar.'}</b>
          <p>${esc(f.t)}</p><span class="pag">pag. ${f.p}</span></div>
        </div>` : ''}`, pas, prog,
      r ? `<button class="btn ${r.ok ? 'btn-verde' : ''}" data-act="continua">Continuă</button>` : '');
    const b = app.querySelector('.actiuni .btn'); if (r && b) b.focus({ preventScroll: true });
  }

  function alege(k) {
    const id = ses.coada[0];
    const ok = ses.ord[k] === 0;
    ses.raspuns = { k, ok };
    ses.combo = ok ? (ses.combo || 0) + 1 : 0;
    S.st.total++; if (ok) S.st.corecte++;
    if (ses.tip === 'control') SUNET.tap(); else if (ok) { SUNET.corect(ses.combo); if (ses.tip === 'lectie') castiga(1); } else SUNET.gresit();
    if (!ok) S.gres[id] = (S.gres[id] || 0) + 1;
    if (ses.tip === 'lectie' && ses.faza === 'exerseaza') { if (ok) ses.corecte.add(id); else ses.coada.push(id); }
    else if (ses.tip === 'lectie' || ses.tip === 'control') { ses.nr++; if (ok) ses.scor++; else ses.gresite.push(id); }
    else if (ses.tip === 'greseli') { if (ok) { delete S.gres[id]; S.st.repar++; castiga(2); } else ses.coada.push(id); }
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

  function ecranRezultat({ ok, titlu, scor, text, recompense, extra, butoane }) {
    cadru(`
      <section class="rezultat ${ok ? 'ok' : 'nu'} intra">
        <div class="rez-conel">${CONEL(ok ? 'sare' : 'trist')}</div>
        <h1>${titlu}</h1>
        ${scor ? `<p class="scor">${scor}</p>` : ''}
        <p style="font-weight:700">${text}</p>
        ${recompense ? `<div class="recompense">${recompense}</div>` : ''}
        ${extra || ''}
      </section>`, null, 100, butoane);
    if (ok) { SUNET.victorie(); confetti(150); } else SUNET.esec();
  }
  const rec = (n, u, ic) => n ? `<div class="recompensa">${ic}<span>+${n} ${u}</span></div>` : '';
  const moneda = '<span class="moneda" style="width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe68a,#f0a800 70%);border:2px solid #c98400;display:grid;place-items:center;font-size:13px;color:#8a5600">L</span>';

  function rezultatStop() {
    const s = ses.s, trecut = ses.scor >= VERIFICA_MIN;
    bifeazaZi();
    let km = 0, lei = 0;
    if (trecut) { if (ses.scor === VERIFICA_N) S.st.perf3++; if (!S.done[s.id]) { S.done[s.id] = true; S.km += KM_OPRIRE; km = KM_OPRIRE; lei = 10; } else lei = 2; castiga(lei); }
    salveaza();
    ecranRezultat({
      ok: trecut, titlu: trecut ? 'Oprire bifată!' : 'Mai încearcă o dată',
      scor: `${ses.scor} din ${VERIFICA_N} corecte`,
      text: trecut ? (km ? 'Ai avansat pe drumul spre permis.' : 'Ai repetat oprirea. Perfect pentru memorie.') : `Ai nevoie de cel puțin ${VERIFICA_MIN} răspunsuri corecte.`,
      recompense: rec(km, 'km', ICO.drum) + rec(lei, 'lei', moneda), extra: lista(ses.gresite),
      butoane: trecut ? `<button class="btn btn-verde" data-act="harta">Înapoi pe hartă</button>` : `<button class="btn btn-sec" data-act="reia">Reia lecția</button><button class="btn" data-act="reverifica">Verifică din nou</button>`,
    });
  }

  function lista(ids) {
    if (!ids || !ids.length) return '';
    return `<div class="de-retinut"><h3>De reținut</h3>${ids.map(id => `<p>${esc(FAPTE[id].t)} <span class="pag">pag. ${FAPTE[id].p}</span></p>`).join('')}</div>`;
  }

  // ---------- CONTROL ----------
  function startControl(mod) {
    const ids = amesteca(stopsMod(mod).flatMap(s => s.ids)).slice(0, CONTROL_N);
    ses = { tip: 'control', mod, coada: ids, scor: 0, nr: 0, gresite: [], combo: 0 }; ecran = 'lectie';
    SUNET.claxon(); pregatesteIntrebare(); intrebare();
  }
  function rezultatControl() {
    const trecut = ses.scor >= CONTROL_MIN;
    bifeazaZi();
    const prima = !(S.ctrl[ses.mod] >= CONTROL_MIN);
    S.ctrl[ses.mod] = Math.max(S.ctrl[ses.mod] || 0, ses.scor);
    let km = 0, lei = 0;
    if (trecut) { S.st.ctrlOk++; km = prima ? 50 : 0; lei = prima ? 30 : 10; S.km += km; castiga(lei); }
    salveaza();
    ecranRezultat({
      ok: trecut, titlu: trecut ? 'Ai trecut de control!' : 'Polițistul te-a oprit',
      scor: `${ses.scor} din ${CONTROL_N} corecte`,
      text: trecut ? 'Modulul este stăpânit.' : `Trebuie minim ${CONTROL_MIN}. Repară greșelile în Service și reîncearcă.`,
      recompense: rec(km, 'km', ICO.drum) + rec(lei, 'lei', moneda), extra: lista(ses.gresite),
      butoane: `<button class="btn btn-sec" data-act="harta">Hartă</button><button class="btn" data-act="control" data-id="${ses.mod}">Încă un control</button>`,
    });
  }

  // ---------- SERVICE ----------
  function startGreseli() {
    const ids = amesteca(Object.keys(S.gres).filter(id => FAPTE[id]));
    if (!ids.length) return harta();
    ses = { tip: 'greseli', coada: ids, total: ids.length, combo: 0 }; ecran = 'lectie';
    pregatesteIntrebare(); intrebare();
  }
  function rezultatGreseli() {
    bifeazaZi(); salveaza();
    ecranRezultat({ ok: true, titlu: 'Mașina e reparată!', text: 'Toate greșelile au fost corectate.', butoane: `<button class="btn btn-verde" data-act="harta">Înapoi pe hartă</button>` });
  }

  // ---------- evenimente ----------
  app.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const a = b.dataset.act;
    if (a !== 'gal' && a !== 'sunet' && a !== 'pot-nume') window.scrollTo({ top: 0, behavior: 'instant' });
    if (a === 'stop') startStop(b.dataset.id);
    else if (a === 'urmator') { SUNET.flip(); if (ses.i + 1 < ses.s.ids.length) { ses.i++; ses.dir = 'dr'; lectie(); } else dupaInvata(); }
    else if (a === 'inapoi') { SUNET.flip(); ses.i = Math.max(0, ses.i - 1); ses.dir = 'st'; lectie(); }
    else if (a === 'alege') alege(+b.dataset.k);
    else if (a === 'continua') continua();
    else if (a === 'reia') startStop(ses.s.id);
    else if (a === 'reverifica') incepeVerifica();
    else if (a === 'control') startControl(b.dataset.id);
    else if (a === 'greseli') startGreseli();
    else if (a === 'harta') harta();
    else if (a === 'nav') { SUNET.tap(); ({ harta, garaj, trofee, profil })[b.dataset.k](); }
    else if (a === 'masina') alegeMasina(b.dataset.id);
    else if (a === 'galerie') { SUNET.tap(); galerie(); }
    else if (a === 'gal') { SUNET.tap(); b.classList.toggle('mare'); }
    else if (a === 'pot-semn') potSemn(b.dataset.id);
    else if (a === 'pot-nume') potNume(b.dataset.id);
    else if (a === 'pot-gata') incepeExercitii();
    else if (a === 'sunet') { SUNET.comuta(); b.innerHTML = ICO.sunet(SUNET.mut); }
    else if (a === 'sunet-p') { SUNET.comuta(); profil(); }
    else if (a === 'iesi') { if (ses && ses.tip !== 'greseli' && !confirm('Ieși? Progresul din această lecție se pierde.')) return; harta(); }
    else if (a === 'reset') { if (confirm('Ștergi tot progresul?')) { S = gol(); salveaza(); harta(); } }
  });
  document.addEventListener('keydown', e => {
    if (!ses) return;
    if (ses.raspuns === null && /^[1-3]$/.test(e.key)) { const btn = app.querySelector(`[data-act="alege"][data-k="${+e.key - 1}"]`); if (btn) btn.click(); }
    else if (e.key === 'Enter') { const btn = app.querySelector('.actiuni .btn:not([disabled]):last-child'); if (btn && document.activeElement === document.body) btn.click(); }
  });

  harta();
})();
