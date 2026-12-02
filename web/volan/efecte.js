/* Efecte: sunete discrete sintetizate (fără fișiere) și vibrație. */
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
  const vib = p => { try { if (!mut && navigator.vibrate) navigator.vibrate(p); } catch (e) { } };

  window.SUNET = {
    get mut() { return mut; },
    comuta() { mut = !mut; try { localStorage.setItem('volan.mut', mut ? '1' : '0'); } catch (e) { } if (!mut) this.tap(); return mut; },
    tap() { ton(900, .04, 'sine', .04); },
    flip() { ton(620, .05, 'sine', .035); },
    corect() { ton(660, .1, 'sine', .1); ton(990, .16, 'sine', .08, .08); vib(15); },
    gresit() { ton(220, .2, 'sine', .12, 0, 170); vib([35, 40, 35]); },
    potrivire() { ton(880, .1, 'sine', .08); },
    victorie() { [523, 659, 784].forEach((f, i) => ton(f, .28, 'sine', .09, i * .1)); vib(40); },
    esec() { [330, 262].forEach((f, i) => ton(f, .3, 'sine', .09, i * .16)); },
  };
})();
