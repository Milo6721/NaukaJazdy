/* ============================================================
   KOD DO AUTA MGS I DO RADIOWOZU — ekran z klawiaturą w stylu pada.
   Na środku stoi uśpione auto: z każdą cyfrą budzi się trochę bardziej,
   a po dobrym kodzie zapala się na zielono. Radiowóz włącza wtedy światła.
   Kod podaje się osobno do każdego z tych aut, raz na jedno zalogowanie
   administratora. W plikach
   gry jest tylko jego skrót.
   ============================================================ */
'use strict';
const mgsKod = {
  ILE: 4, w: '', zle: 0, stop: 0, stan: '', po: null, E: null, a: 'mgs', AUTA: { mgs: ['mgsKod', 'MGS Vision', 'Wpisz kod, żeby obudzić auto.'], radiowoz: ['radioKod', 'Radiowóz', 'Wpisz kod, żeby włączyć radiowóz.'] },
  /* a: 'mgs' albo 'radiowoz' */
  jest(a) { const k = zapis[this.AUTA[a || 'mgs'][0]]; return admin.jest() && !!k && k === zapis.admin.do; },
  zapomnij() { for (const a in this.AUTA) zapis[this.AUTA[a][0]] = 0; },
  async dobry(k) { const E = new TextEncoder(), q = await crypto.subtle.importKey('raw', E.encode('mgs\n' + k), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: E.encode('b35cfab95bc11a0a8bf0cd88'), iterations: 210000 }, q, 256); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') === 'fd2874f52411634d0acfdc305435ac45abea975367dbcb5f66e2e88186af50b0'; },
  zrob() {
    if (this.E) return this.E; const e = this.E = document.createElement('div'), kl = (n, t, k) => `<button type="button" data-mk="${n}"${k ? ` class="${k}"` : ''}${t[1] ? ` aria-label="${t[1]}"` : ''}>${t[0]}</button>`; e.id = 'mkod'; e.hidden = true;
    e.innerHTML = `<div class="mk-w" role="dialog" aria-modal="true" aria-labelledby="mk-t" aria-describedby="mk-o"><div class="mk-auto"><i class="mk-krag" aria-hidden="true"></i><i class="mk-krag dwa" aria-hidden="true"></i><img alt="" width="900" height="525"></div><div class="mk-kod"><h2 id="mk-t">MGS Vision</h2><p id="mk-o" role="status"></p><div class="mk-pola" aria-hidden="true">${'<i></i>'.repeat(this.ILE)}</div><div class="mk-kl">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => kl(n, [n])).join('')}${kl('x', ['Wróć'], 'mk-s')}${kl(0, [0])}${kl('c', ['<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5"/></svg>', 'Skasuj cyfrę'], 'mk-s')}</div></div></div>`;
    document.body.append(e); e.addEventListener('click', q => { const b = q.target.closest('[data-mk]'); if (b) this.klawisz(b.dataset.mk); });
    /* póki ekran jest otwarty, klawisze nie sterują grą */
    addEventListener('keydown', q => { if (e.hidden) return; q.stopImmediatePropagation(); if (q.key === 'Tab') { const B = [...e.querySelectorAll('button')], i = B.indexOf(document.activeElement); q.preventDefault(); B[(i + (q.shiftKey ? -1 : 1) + B.length) % B.length].focus(); return; } if (q.ctrlKey || q.metaKey || q.altKey || q.repeat) return; const c = /^\d$/.test(q.key) ? q.key : q.key === 'Backspace' || q.key === 'Delete' ? 'c' : q.key === 'Escape' ? 'x' : ''; if (!c) return; q.preventDefault(); const b = e.querySelector(`[data-mk="${c}"]`); b.classList.add('wcis'); setTimeout(() => b.classList.remove('wcis'), 130); this.klawisz(c); }, true); addEventListener('keyup', q => { if (!e.hidden) q.stopImmediatePropagation(); }, true); return e;
  },
  /* po: co zrobić, gdy kod jest dobry */
  otworz(po, a) {
    if (!admin.jest()) return; if (this.jest(a)) { po(); return; } const e = this.zrob(); this.a = e.dataset.a = a || 'mgs'; e.querySelector('#mk-t').textContent = this.AUTA[this.a][1]; this.po = po; this.skad = document.activeElement; this.w = ''; this.stan = ''; e.className = ''; e.hidden = false; this.rysuj(); this.napis(this.czeka() ? this.ileCzekac() : this.AUTA[this.a][2]); dzwiek.start(); [196, 294].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .5, .04), i * 120)); e.querySelector('[data-mk="1"]').focus({ preventScroll: true });
    const im = e.querySelector('img'), A = this.a; if (im.dataset.a !== A) { im.removeAttribute('src'); im.dataset.a = A; setTimeout(() => { if (im.dataset.a === A) try { im.src = kolekcja.zdjecie(A === 'mgs' ? 'mgs' : KOL_RADIO, 2.5); } catch (x) { /* zostaje samo świecące koło */ } }, 60); }
  },
  zamknij() { if (!this.E || this.E.hidden) return; this.E.hidden = true; this.po = null; this.w = ''; if (this.skad && this.skad.isConnected) this.skad.focus({ preventScroll: true }); },
  napis(t) { this.E.querySelector('#mk-o').textContent = t; },
  czeka() { return this.stop > Date.now(); }, ileCzekac() { return 'Za dużo prób. Poczekaj ' + Math.ceil((this.stop - Date.now()) / 1000) + ' s.'; },
  rysuj() { this.E.style.setProperty('--n', this.w.length); this.E.querySelectorAll('.mk-pola i').forEach((q, i) => { q.className = i < this.w.length ? 'jest' : i === this.w.length ? 'teraz' : ''; }); },
  klawisz(k) {
    if (k === 'x') { if (this.stan !== 'ok') this.zamknij(); return; } if (this.stan) return; if (this.czeka()) { this.napis(this.ileCzekac()); dzwiek.ton(210, .08, .05); return; } if (k === 'c') { if (this.w) { this.w = this.w.slice(0, -1); dzwiek.ton(330, .07, .05); this.rysuj(); } return; }
    if (this.w.length >= this.ILE) return; this.w += k; if (this.w.length === 1) this.napis(this.AUTA[this.a][2]); dzwiek.ton([523, 587, 659, 784][this.w.length - 1] || 784, .16, .06); this.rysuj(); if (this.w.length === this.ILE) this.sprawdz();
  },
  async sprawdz() {
    this.stan = 'czeka'; this.napis('Sprawdzam.'); let ok = false, bl = ''; const po = this.po; try { ok = await this.dobry(this.w); } catch (x) { bl = 'Ta przeglądarka nie umie sprawdzić kodu.'; } if (this.E.hidden || this.po !== po) { this.stan = ''; return; }
    if (ok) { this.stan = 'ok'; this.zle = 0; zapis[this.AUTA[this.a][0]] = zapis.admin.do; zapisz(); this.E.className = 'ok'; this.napis('Odblokowane. Miłej jazdy.'); [523, 659, 784, 1047, 1568].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .4, .06), i * 85)); setTimeout(() => { this.zamknij(); this.stan = ''; document.querySelectorAll(`.kolek [data-ka^="${this.a}"] .zamek`).forEach(q => q.remove()); po(); }, 1500); return; }
    this.stan = 'zle'; this.E.className = 'zle'; dzwiek.zle(); if (!bl && ++this.zle >= 5) { this.zle = 0; this.stop = Date.now() + 20000; } this.napis(bl || (this.czeka() ? this.ileCzekac() : 'Zły kod. Spróbuj jeszcze raz.')); setTimeout(() => { if (this.stan === 'ok') return; this.w = ''; this.stan = ''; this.E.className = ''; this.rysuj(); }, 620);
  }
};
