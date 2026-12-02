/* Efecte: sunete sintetizate (fără fișiere), vibrație, confetti. */
(function () {
  let ctx = null;
  let mut = false;
  try { mut = localStorage.getItem('volan.mut') === '1'; } catch (e) { }
  const ac = () => {
    if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  function ton(f, dur, tip = 'sine', vol = .18, la = 0, f2 = null) {
    const c = ac(); if (!c || mut) return;
    const t = c.currentTime + la, o = c.createOscillator(), g = c.createGain();
    o.type = tip; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02);
  }
  function zgomot(dur = .18, vol = .08, frec = 1800) {
    const c = ac(); if (!c || mut) return;
    const b = c.createBuffer(1, c.sampleRate * dur, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    fl.type = 'bandpass'; fl.frequency.value = frec; fl.Q.value = .8; g.gain.value = vol;
    s.buffer = b; s.connect(fl).connect(g).connect(ac().destination); s.start();
  }
  const vib = p => { try { if (!mut && navigator.vibrate) navigator.vibrate(p); } catch (e) { } };

  window.SUNET = {
    get mut() { return mut; },
    comuta() { mut = !mut; try { localStorage.setItem('volan.mut', mut ? '1' : '0'); } catch (e) { } if (!mut) this.tap(); return mut; },
    tap() { ton(1400, .05, 'triangle', .06); },
    flip() { zgomot(.16, .06, 2600); ton(520, .08, 'sine', .05, .02, 760); },
    corect(serie = 1) { const b = 523.25 * Math.pow(1.0595, Math.min(serie - 1, 10)); ton(b, .13, 'sine', .16); ton(b * 1.5, .22, 'sine', .16, .09); vib(18); },
    gresit() { ton(220, .22, 'square', .07, 0, 140); ton(160, .25, 'sawtooth', .04, .05, 110); vib([40, 40, 60]); },
    potrivire() { ton(880, .09, 'sine', .12); ton(1320, .14, 'sine', .1, .06); },
    claxon() { ton(415, .16, 'square', .06); ton(523, .16, 'square', .05); },
    victorie() { [523, 659, 784, 1047].forEach((f, i) => ton(f, .32, 'triangle', .14, i * .11)); ton(1568, .5, 'sine', .08, .46); vib([30, 50, 30, 50, 80]); },
    esec() { [392, 349, 294].forEach((f, i) => ton(f, .3, 'triangle', .1, i * .16)); },
    motor() { const c = ac(); if (!c || mut) return; ton(70, .7, 'sawtooth', .05, 0, 140); ton(90, .7, 'square', .03, .05, 180); },
  };

  // ---- confetti pe canvas ----
  window.confetti = function (n = 140) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = document.createElement('canvas'); cv.className = 'confetti';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; document.body.appendChild(cv);
    const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const culori = ['#ffc61a', '#d7261e', '#1f5fbf', '#1d9a57', '#ffffff', '#16181d'];
    const p = Array.from({ length: n }, () => ({
      x: innerWidth / 2 + (Math.random() - .5) * 120, y: innerHeight * .38,
      vx: (Math.random() - .5) * 13, vy: -Math.random() * 15 - 5, r: Math.random() * Math.PI,
      vr: (Math.random() - .5) * .35, w: 6 + Math.random() * 7, h: 4 + Math.random() * 5,
      c: culori[Math.random() * culori.length | 0], forma: Math.random() < .25,
    }));
    let t0 = performance.now();
    (function cadru(t) {
      const dt = Math.min(2, (t - t0) / 16.7); t0 = t;
      g.clearRect(0, 0, innerWidth, innerHeight);
      let vii = 0;
      p.forEach(q => {
        q.vy += .42 * dt; q.vx *= .992; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt;
        if (q.y < innerHeight + 30) vii++;
        g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.fillStyle = q.c;
        if (q.forma) { g.beginPath(); g.arc(0, 0, q.w / 2, 0, 7); g.fill(); } else g.fillRect(-q.w / 2, -q.h / 2, q.w, q.h);
        g.restore();
      });
      if (vii) requestAnimationFrame(cadru); else cv.remove();
    })(t0);
  };
})();
