/* Indicatoare desenate în SVG (viewBox 100×100). Simplificate, dar fidele formei și culorilor. */
(function () {
  const R = '#d7261e', B = '#1f5fbf', Y = '#f6c21c', K = '#17181c', W = '#fff';
  const svg = (inner, label) => `<svg viewBox="0 0 100 100" role="img" aria-label="${label}">${inner}</svg>`;
  const tri = i => `<path d="M50 7 L94 87 H6 Z" fill="${W}" stroke="${R}" stroke-width="8" stroke-linejoin="round"/>${i}`;
  const ring = (i, fill = W) => `<circle cx="50" cy="50" r="43" fill="${fill}" stroke="${R}" stroke-width="9"/>${i}`;
  const blue = i => `<circle cx="50" cy="50" r="45" fill="${B}" stroke="${W}" stroke-width="3"/>${i}`;
  const sq = i => `<rect x="7" y="7" width="86" height="86" rx="8" fill="${B}" stroke="${W}" stroke-width="3"/>${i}`;
  const txt = (t, size = 34, fill = K, y = 62) => `<text x="50" y="${y}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="${size}" fill="${fill}">${t}</text>`;
  const sageata = (rot = 0, fill = W, s = 1) => `<g transform="rotate(${rot} 50 50) translate(50 50) scale(${s}) translate(-50 -50)"><path d="M50 18 L70 42 H57 V80 H43 V42 H30 Z" fill="${fill}"/></g>`;
  const masina = (x, y, c) => `<rect x="${x}" y="${y}" width="17" height="27" rx="5" fill="${c}"/><rect x="${x + 3}" y="${y + 5}" width="11" height="6" rx="2" fill="${W}"/>`;
  const slash = `<line x1="22" y1="22" x2="78" y2="78" stroke="${R}" stroke-width="9"/>`;
  const borna = c => `<rect x="30" y="30" width="40" height="62" rx="4" fill="${W}" stroke="#bbb" stroke-width="2"/><path d="M30 42 Q30 10 50 10 Q70 10 70 42 Z" fill="${c}"/>${txt('km', 16, K, 72)}`;
  const strada = inner => `<rect x="0" y="0" width="100" height="100" rx="10" fill="#3a3d44"/>${inner}`;

  const S = {
    'avertizare': tri(txt('!', 46, K, 76)),
    'curba-stanga': tri(`<path d="M58 78 V58 Q58 44 44 44 H38" fill="none" stroke="${K}" stroke-width="7"/><path d="M28 44 L40 34 V54 Z" fill="${K}"/>`),
    'curba-dreapta': tri(`<path d="M42 78 V58 Q42 44 56 44 H62" fill="none" stroke="${K}" stroke-width="7"/><path d="M72 44 L60 34 V54 Z" fill="${K}"/>`),
    'coborare': tri(`<path d="M22 78 L78 78 L22 46 Z" fill="${K}"/>${txt('10%', 15, W, 74)}`),
    'punct-negru': tri(`<circle cx="50" cy="62" r="14" fill="${K}"/>`),
    'drum-ingustat': tri(`<path d="M38 80 V62 L44 46 V34 M62 80 V62 L56 46 V34" fill="none" stroke="${K}" stroke-width="6"/>`),
    'copii': tri(`<circle cx="40" cy="44" r="6" fill="${K}"/><path d="M40 51 L34 70 M40 51 L46 70 M40 56 L48 62" stroke="${K}" stroke-width="5" fill="none"/><circle cx="60" cy="50" r="5" fill="${K}"/><path d="M60 56 L56 72 M60 56 L64 72 M60 60 L52 62" stroke="${K}" stroke-width="5" fill="none"/>`),
    'vant': tri(`<line x1="32" y1="44" x2="32" y2="80" stroke="${K}" stroke-width="4"/><path d="M33 44 L66 50 L66 60 L33 62 Z" fill="${R}" stroke="${K}" stroke-width="2"/>`),
    'interse-prioritate': tri(`<path d="M50 34 V80" stroke="${K}" stroke-width="10"/><path d="M28 60 H72" stroke="${K}" stroke-width="5"/>`),
    'interse-x': tri(`<path d="M34 46 L66 80 M66 46 L34 80" stroke="${K}" stroke-width="7"/>`),
    'panouri': `<g>${[0, 1, 2].map(i => `<rect x="${12 + i * 28}" y="18" width="20" height="66" fill="${W}" stroke="#999" stroke-width="2"/>` + Array.from({ length: 3 - i }, (_, j) => `<path d="M${12 + i * 28} ${30 + j * 18} l20 -10 v8 l-20 10 Z" fill="${R}"/>`).join('')).join('')}</g>`,
    'cf-fara-bariere': tri(`<rect x="30" y="54" width="30" height="20" fill="${K}"/><rect x="56" y="44" width="14" height="30" fill="${K}"/><rect x="34" y="46" width="8" height="10" fill="${K}"/><circle cx="38" cy="78" r="4" fill="${K}"/><circle cx="62" cy="78" r="4" fill="${K}"/>`),
    'cf-bariere': tri(`<path d="M28 76 V52 M72 76 V52 M24 58 H76 M24 68 H76" stroke="${K}" stroke-width="5"/>`),
    'limita-50': ring(txt('50', 38)),
    'acces-interzis': `<circle cx="50" cy="50" r="45" fill="${R}"/><rect x="18" y="42" width="64" height="16" fill="${W}"/>`,
    'intoarcere-interzisa': ring(`<path d="M60 78 V44 Q60 30 48 30 Q36 30 36 44 V52" fill="none" stroke="${K}" stroke-width="7"/><path d="M26 50 L46 50 L36 64 Z" fill="${K}"/>${slash}`),
    'depasire-interzisa': ring(masina(28, 36, R) + masina(55, 36, K)),
    'depasire-camioane': ring(`<rect x="24" y="30" width="22" height="38" rx="3" fill="${R}"/>` + masina(56, 38, K)),
    'claxon-interzis': ring(`<path d="M30 44 H44 L62 32 V68 L44 56 H30 Z" fill="${K}"/>${slash}`),
    'vama': ring(txt('VAMĂ', 19, K, 57)),
    'sfarsit-restrictii': `<circle cx="50" cy="50" r="44" fill="${W}" stroke="#9aa0a8" stroke-width="3"/>${[-12, 0, 12].map(d => `<line x1="${24 + d}" y1="${76 + d}" x2="${76 + d}" y2="${24 + d}" stroke="#6b7078" stroke-width="4"/>`).join('')}`,
    'oprire-interzisa': ring(`<path d="M24 24 L76 76 M76 24 L24 76" stroke="${R}" stroke-width="9"/>`, B),
    'stationare-interzisa': ring(slash, B),
    'stationare-impar': ring(`<line x1="50" y1="14" x2="50" y2="86" stroke="${W}" stroke-width="5"/>${slash}`, B),
    'drum-prioritate': `<rect x="20" y="20" width="60" height="60" transform="rotate(45 50 50)" fill="${W}" stroke="#555" stroke-width="2"/><rect x="29" y="29" width="42" height="42" transform="rotate(45 50 50)" fill="${Y}"/>`,
    'sfarsit-prioritate': `<rect x="20" y="20" width="60" height="60" transform="rotate(45 50 50)" fill="${W}" stroke="#555" stroke-width="2"/><rect x="29" y="29" width="42" height="42" transform="rotate(45 50 50)" fill="${Y}"/><path d="M26 74 L74 26 M32 80 L80 32 M20 68 L68 20" stroke="${K}" stroke-width="4"/>`,
    'cedeaza': `<path d="M6 13 H94 L50 92 Z" fill="${W}" stroke="${R}" stroke-width="9" stroke-linejoin="round"/>`,
    'stop': `<path d="M32 5 H68 L95 32 V68 L68 95 H32 L5 68 V32 Z" fill="${R}" stroke="${W}" stroke-width="3"/>${txt('STOP', 25, W, 59)}`,
    'prio-fata': sq(`<g transform="translate(-14 0)">${sageata(180, R, .8)}</g><g transform="translate(14 0)">${sageata(0, W, .8)}</g>`),
    'prio-pentru': ring(`<g transform="translate(-13 0)">${sageata(180, K, .7)}</g><g transform="translate(13 0)">${sageata(0, R, .7)}</g>`),
    'cruce-cf': `<g transform="rotate(35 50 50)"><rect x="8" y="42" width="84" height="16" fill="${W}" stroke="${R}" stroke-width="3"/><rect x="20" y="42" width="12" height="16" fill="${R}"/><rect x="68" y="42" width="12" height="16" fill="${R}"/></g><g transform="rotate(-35 50 50)"><rect x="8" y="42" width="84" height="16" fill="${W}" stroke="${R}" stroke-width="3"/><rect x="20" y="42" width="12" height="16" fill="${R}"/><rect x="68" y="42" width="12" height="16" fill="${R}"/></g>`,
    'inainte': blue(sageata(0)),
    'la-dreapta': blue(sageata(90)),
    'dupa-dreapta': blue(`<path d="M42 82 V50 Q42 42 50 42 H58 V32 L78 47 L58 62 V54 H54 V82 Z" fill="${W}"/>`),
    'inainte-dreapta': blue(`<path d="M44 82 V40 H34 L50 18 L66 40 H56 V52 H64 V44 L80 58 L64 72 V64 H56 V82 Z" fill="${W}"/>`),
    'ocolire': blue(sageata(135)),
    'giratoriu': blue([0, 120, 240].map(r => `<g transform="rotate(${r} 50 50)"><path d="M50 20 A30 30 0 0 1 76 35" fill="none" stroke="${W}" stroke-width="8"/><path d="M84 28 L80 46 L66 36 Z" fill="${W}"/></g>`).join('')),
    'lanturi': blue(`<rect x="34" y="20" width="32" height="60" rx="12" fill="none" stroke="${W}" stroke-width="6"/><path d="M34 34 H66 M34 50 H66 M34 66 H66" stroke="${W}" stroke-width="4"/>`),
    'viteza-minima': blue(txt('40', 38, W)),
    'sfarsit-viteza-minima': blue(txt('40', 38, W) + slash),
    'sens-unic': sq(sageata(0)),
    'trecere-pietoni': sq(`<path d="M50 16 L86 82 H14 Z" fill="${W}"/><circle cx="52" cy="44" r="5" fill="${K}"/><path d="M51 50 L47 64 L40 76 M47 64 L56 76 M50 54 L58 60" stroke="${K}" stroke-width="5" fill="none"/>`),
    'parcare': sq(txt('P', 62, W, 74)),
    'orientare': `<rect x="4" y="16" width="92" height="68" rx="6" fill="${B}" stroke="${W}" stroke-width="3"/>${txt('↑ București', 14, W, 40)}${txt('Craiova →', 14, W, 66)}`,
    'linie-discontinua': strada(`<path d="M50 4 V96" stroke="${W}" stroke-width="5" stroke-dasharray="14 10"/>`),
    'linie-continua': strada(`<path d="M44 4 V96 M56 4 V96" stroke="${W}" stroke-width="4"/>`),
    'linie-mixta': strada(`<path d="M44 4 V96" stroke="${W}" stroke-width="4"/><path d="M56 4 V96" stroke="${W}" stroke-width="4" stroke-dasharray="12 9"/>`),
    'borna-verde': borna('#1f9d55'), 'borna-rosie': borna(R), 'borna-albastra': borna(B), 'borna-galbena': borna(Y),
  };
  window.SEMNE_NUME = {"avertizare": "Indicator de avertizare", "curba-stanga": "Curbă la stânga", "curba-dreapta": "Curbă la dreapta", "coborare": "Coborâre periculoasă", "punct-negru": "Punct negru", "drum-ingustat": "Drum îngustat", "copii": "Copii", "vant": "Vânt lateral", "interse-prioritate": "Intersecție cu un drum fără prioritate", "interse-x": "Intersecție de drumuri", "panouri": "Panouri suplimentare la calea ferată", "cf-fara-bariere": "Trecere la nivel cu cale ferată fără bariere", "cf-bariere": "Trecere la nivel cu cale ferată cu bariere", "limita-50": "Limitare de viteză", "acces-interzis": "Accesul interzis", "intoarcere-interzisa": "Întoarcerea interzisă", "depasire-interzisa": "Depășirea interzisă", "depasire-camioane": "Depășirea interzisă pentru camioane", "claxon-interzis": "Claxonarea interzisă", "vama": "Vamă", "sfarsit-restrictii": "Sfârșitul tuturor restricțiilor", "oprire-interzisa": "Oprirea interzisă", "stationare-interzisa": "Staționarea interzisă", "stationare-impar": "Staționare alternantă (zile impare)", "drum-prioritate": "Drum cu prioritate", "sfarsit-prioritate": "Sfârșit de prioritate", "cedeaza": "Cedează trecerea", "stop": "Oprire (STOP)", "prio-fata": "Prioritate față de circulația din sens invers", "prio-pentru": "Prioritate pentru circulația din sens invers", "cruce-cf": "Crucea Sf. Andrei (cale ferată)", "inainte": "Înainte", "la-dreapta": "La dreapta", "dupa-dreapta": "La dreapta după indicator", "inainte-dreapta": "Înainte și la dreapta", "ocolire": "Ocolire", "giratoriu": "Sens giratoriu", "lanturi": "Lanțuri pentru zăpadă", "viteza-minima": "Viteză minimă obligatorie", "sfarsit-viteza-minima": "Sfârșitul vitezei minime obligatorii", "sens-unic": "Sens unic", "trecere-pietoni": "Trecere pentru pietoni", "parcare": "Parcare", "orientare": "Indicator de orientare", "linie-discontinua": "Linie discontinuă", "linie-continua": "Linie continuă dublă", "linie-mixta": "Linie continuă + discontinuă", "borna-verde": "Bornă de autostradă / drum E", "borna-rosie": "Bornă de drum național", "borna-albastra": "Bornă de drum județean", "borna-galbena": "Bornă de drum comunal"};
  const desenat = id => (S[id] ? svg(S[id], 'indicator') : '');
  window.semnDesenat = desenat;
  // Cod oficial (Wikimedia Commons, SVG-urile indicatoarelor din România) pentru fiecare semn din joc.
  // Dacă fișierul lipsește, imaginea cade automat pe desenul de rezervă (onerror).
  const OFICIAL = window.SEMNE_OFICIAL = {"curba-stanga": "drpciv-curbalastanga", "curba-dreapta": "drpciv-curbaladreapta", "coborare": "drpciv-coborarepericuloasa", "drum-ingustat": "drpciv-drumingustatambele", "copii": "drpciv-copii", "vant": "drpciv-vantlateral", "interse-prioritate": "drpciv-drumfaraprioritate", "interse-x": "drpciv-intersectiedrumuri", "panouri": "drpciv-panourisuplimentare", "cf-fara-bariere": "drpciv-trecerelanivel1", "cf-bariere": "drpciv-trecerelanivel", "limita-50": "limitareviteza", "acces-interzis": "accesulinterzis", "intoarcere-interzisa": "intoarcereainterzisa", "depasire-interzisa": "depasireainterzisa1", "depasire-camioane": "depasireainterzisa2", "claxon-interzis": "claxoninterzis", "vama": "vama", "sfarsit-restrictii": "sfarsitrestrictii", "oprire-interzisa": "oprireainterzisa", "stationare-interzisa": "stationareainterzisa", "stationare-impar": "stationarealternanta", "drum-prioritate": "drpciv-prioritate", "sfarsit-prioritate": "drpciv-sfarsitprioritate", "cedeaza": "drpciv-cedeazatrecerea", "stop": "drpciv-indicatoroprire", "prio-fata": "drpciv-prioritatefatade", "prio-pentru": "drpciv-prioritatepentru", "inainte": "inainte", "la-dreapta": "dreapta", "dupa-dreapta": "dreapta1", "inainte-dreapta": "inaintesaudreapta", "ocolire": "ocolire", "giratoriu": "sensgiratoriu1", "lanturi": "lanturizapada", "viteza-minima": "vitezaminimaobligatorie", "sfarsit-viteza-minima": "sfarsitvitezaminima"};
  window.semn = id => {
    const f = OFICIAL[id];
    if (!f) return desenat(id);
    return `<img class="indicator" src="${(window.SEMNE_DATA || {})[f] || ''}" alt="" decoding="async" onerror="this.outerHTML=window.semnDesenat('${id}')">`;
  };
})();
