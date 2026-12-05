/*
 * jello-power-card
 * Card Home Assistant fără dependențe: afișează consumul (W) pe siguranțe,
 * cu culoare continuă verde -> roșu după încărcare, animații proporționale cu
 * consumul și un indicator mare (ring) opțional pentru consumul total.
 *
 * Instalare: copiază în /config/www/jello-power-card.js
 * Resursă:   /local/jello-power-card.js  (tip: JavaScript Module)
 */

const JPC_VERSION = '1.1.0';

const JPC_ICON_RULES = [
  [/evc|incarc|ev\b/i, 'mdi:car-electric'],
  [/ups/i, 'mdi:battery-charging'],
  [/poarta/i, 'mdi:gate'],
  [/sonerie/i, 'mdi:bell'],
  [/calorifer/i, 'mdi:radiator'],
  [/oglinda/i, 'mdi:mirror'],
  [/\btv\b/i, 'mdi:television'],
  [/\bac\b|clima/i, 'mdi:air-conditioner'],
  [/dressing/i, 'mdi:wardrobe'],
  [/pat\b/i, 'mdi:bed'],
  [/scara/i, 'mdi:stairs'],
  [/lumin|lumina|lumini/i, 'mdi:lightbulb'],
  [/priz/i, 'mdi:power-socket-eu'],
  [/diferential|casa|tablou/i, 'mdi:electric-switch'],
];

const JPC_STYLE = `
  :host { display: block; }
  ha-card {
    padding: 16px;
    overflow: hidden;
    background:
      radial-gradient(120% 80% at 0% 0%, rgba(120,140,255,0.07), transparent 60%),
      var(--ha-card-background, var(--card-background-color));
  }
  .head {
    display: flex; align-items: center; justify-content: space-between;
    margin: 0 2px 14px;
  }
  .title { font-size: 1.15rem; font-weight: 600; letter-spacing: .01em; color: var(--primary-text-color); }
  .sub { font-size: .8rem; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }

  /* ---------- hero ---------- */
  .hero {
    --c: #888; --c-glow: rgba(136,136,136,.35);
    display: flex; align-items: center; gap: 18px;
    padding: 14px 18px; margin-bottom: 16px;
    border-radius: 22px;
    background: linear-gradient(135deg, var(--c-soft, rgba(136,136,136,.12)), rgba(127,127,127,.04));
    border: 1px solid var(--divider-color, rgba(127,127,127,.25));
    cursor: pointer; position: relative; overflow: hidden;
  }
  .hero::after {
    content: ''; position: absolute; inset: 0; pointer-events: none;
    background: linear-gradient(110deg, transparent 30%, rgba(255,255,255,.07) 50%, transparent 70%);
    background-size: 250% 100%; animation: sweep var(--sweep, 6s) linear infinite;
  }
  .hero.idle::after { animation: none; }
  .ring { position: relative; width: 112px; height: 112px; flex: none; }
  .ring svg { width: 100%; height: 100%; transform: rotate(-90deg); }
  .ring .track { fill: none; stroke: rgba(127,127,127,.22); stroke-width: 9; }
  .ring .arc {
    fill: none; stroke: var(--c); stroke-width: 9; stroke-linecap: round;
    transition: stroke-dashoffset .9s cubic-bezier(.2,.8,.2,1), stroke .6s;
    filter: drop-shadow(0 0 6px var(--c-glow));
  }
  .ring .inner {
    position: absolute; inset: 0; display: flex; flex-direction: column;
    align-items: center; justify-content: center; line-height: 1.05;
  }
  .ring .pct { font-size: 1.5rem; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--primary-text-color); }
  .ring .pct small { font-size: .7rem; font-weight: 500; opacity: .7; }
  .hero-text { min-width: 0; z-index: 1; }
  .hero-name { font-size: .95rem; color: var(--secondary-text-color); }
  .hero-value {
    font-size: 2.3rem; font-weight: 700; line-height: 1.1;
    font-variant-numeric: tabular-nums; color: var(--c); transition: color .6s;
  }
  .hero-meta { font-size: .8rem; color: var(--secondary-text-color); margin-top: 2px; }

  /* ---------- sections + tiles ---------- */
  .group-title {
    margin: 18px 4px 8px; font-size: .85rem; font-weight: 600;
    color: var(--secondary-text-color); letter-spacing: .02em;
  }
  .group-title:first-child { margin-top: 0; }
  .grid { display: grid; gap: 10px; grid-template-columns: repeat(var(--cols, 3), minmax(0, 1fr)); }
  @media (max-width: 700px) { .grid { grid-template-columns: repeat(min(var(--cols, 3), 2), minmax(0, 1fr)); } }
  @media (max-width: 380px) { .grid { grid-template-columns: 1fr; } }

  .tile {
    --c: #7c8a93; --c-soft: rgba(124,138,147,.12); --c-glow: rgba(124,138,147,.35);
    --pulse: 3s; --fill: 0%;
    position: relative; overflow: hidden; cursor: pointer;
    display: grid; grid-template-columns: 40px 1fr; grid-template-rows: auto auto;
    column-gap: 10px; align-items: center;
    padding: 12px 12px 16px;
    border-radius: 18px;
    background: linear-gradient(145deg, var(--c-soft), rgba(127,127,127,.05) 70%);
    border: 1px solid var(--divider-color, rgba(127,127,127,.25));
    transition: background .6s, border-color .6s, transform .15s, opacity .4s;
  }
  .tile:hover { transform: translateY(-1px); border-color: var(--c); }
  .tile:active { transform: scale(.98); }
  .tile:focus-visible, .hero:focus-visible { outline: 2px solid var(--c); outline-offset: 2px; }

  .ico {
    grid-row: 1 / span 2; width: 40px; height: 40px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: var(--c-soft); color: var(--c);
    transition: color .6s, background .6s;
    --mdc-icon-size: 22px;
  }
  .tile.on .ico { animation: pulse var(--pulse) ease-in-out infinite; }
  .name {
    font-size: .8rem; color: var(--secondary-text-color);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .val {
    font-size: 1.2rem; font-weight: 700; line-height: 1.2;
    font-variant-numeric: tabular-nums; color: var(--primary-text-color);
  }
  .val small { font-size: .75rem; font-weight: 500; color: var(--secondary-text-color); margin-left: 2px; }

  .bar {
    position: absolute; left: 12px; right: 12px; bottom: 7px; height: 4px;
    border-radius: 4px; background: rgba(127,127,127,.2); overflow: hidden;
  }
  .bar i {
    display: block; height: 100%; width: var(--fill); border-radius: inherit;
    background: linear-gradient(90deg, var(--c-soft-strong, var(--c)), var(--c), var(--c-soft-strong, var(--c)));
    background-size: 200% 100%;
    transition: width .9s cubic-bezier(.2,.8,.2,1), background-color .6s;
  }
  .tile.on .bar i { animation: flow 2.4s linear infinite; }

  .tile.hot { animation: hot 1.1s ease-in-out infinite; }
  .tile.off { opacity: .55; }
  .tile.unavailable { opacity: .4; }
  .tile.unavailable .val { font-size: .95rem; color: var(--secondary-text-color); }

  @keyframes pulse {
    0%, 100% { box-shadow: 0 0 0 0 transparent; }
    50% { box-shadow: 0 0 16px 3px var(--c-glow); }
  }
  @keyframes flow { from { background-position: 0 0; } to { background-position: -200% 0; } }
  @keyframes sweep { from { background-position: 150% 0; } to { background-position: -150% 0; } }
  @keyframes hot {
    0%, 100% { box-shadow: 0 0 0 0 transparent; }
    50% { box-shadow: 0 0 22px 2px var(--c-glow); border-color: var(--c); }
  }

  /* ---------- chips V / A ---------- */
  .chips { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 6px; margin-top: 9px; }
  .hero-text .chips { margin-top: 8px; }
  .chip {
    --cc: var(--c);
    position: relative; overflow: hidden;
    display: inline-flex; align-items: center; gap: 4px;
    padding: 2px 9px 3px 6px; border-radius: 999px;
    font-size: .7rem; line-height: 1.4; font-variant-numeric: tabular-nums;
    color: var(--primary-text-color);
    background: rgba(127,127,127,.12); border: 1px solid var(--divider-color, rgba(127,127,127,.25));
    transition: opacity .4s, border-color .6s;
  }
  .chip ha-icon { --mdc-icon-size: 13px; color: var(--cc); transition: color .6s; }
  .chip.v.warn { --cc: #ffb300; border-color: rgba(255,179,0,.5); }
  .chip.v.bad { --cc: #ef5350; border-color: rgba(239,83,80,.6); animation: blink 1s ease-in-out infinite; }
  .chip.v.zero, .chip.unavailable { opacity: .45; }
  .chip.v:not(.zero):not(.unavailable) ha-icon { animation: wave 2.2s ease-in-out infinite; }
  .chip.a::after {
    content: ''; position: absolute; left: 0; bottom: 0; height: 2px;
    width: var(--af, 0%); background: var(--cc); border-radius: 2px;
    transition: width .9s cubic-bezier(.2,.8,.2,1), background .6s;
  }
  .chip.a.on ha-icon { animation: zap var(--zap, 1.6s) ease-in-out infinite; }
  @keyframes zap { 0%, 100% { opacity: .55; transform: scale(1); } 50% { opacity: 1; transform: scale(1.25); } }
  @keyframes wave { 0%, 100% { transform: translateX(-1px); } 50% { transform: translateX(1px); } }
  @keyframes blink { 50% { opacity: .5; } }

  .no-anim * , .no-anim { animation: none !important; }
  @media (prefers-reduced-motion: reduce) {
    * { animation: none !important; transition: none !important; }
  }
`;

const JPC_I18N = {
  en: {
    title: 'Power per breaker',
    sum: 'sum of breakers',
    active: (a, n) => `${a} of ${n} breakers active`,
    unavailable: 'unavailable',
    missing: 'missing',
    empty: 'Add power sensors from the card editor.',
    voltage: 'Voltage',
    current: 'Current',
  },
  ro: {
    title: 'Consum pe siguranțe',
    sum: 'suma siguranțelor',
    active: (a, n) => `${a} din ${n} siguranțe active`,
    unavailable: 'indisponibil',
    missing: 'lipsă',
    empty: 'Adaugă entități (senzori de putere) din editorul cardului.',
    voltage: 'Tensiune',
    current: 'Curent',
  },
};

class JelloPowerCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._tiles = new Map();
    this._built = false;
    this._raf = new WeakMap();
  }

  static getConfigElement() {
    return document.createElement('jello-power-card-editor');
  }

  static getStubConfig(hass) {
    const ids = Object.keys((hass && hass.states) || {})
      .filter((id) => id.startsWith('sensor.') && hass.states[id].attributes.device_class === 'power')
      .slice(0, 6);
    return { sort: true, entities: ids };
  }

  setConfig(config) {
    if (!config || (config.entities !== undefined && !Array.isArray(config.entities))) {
      throw new Error('"entities" trebuie să fie o listă.');
    }
    this._config = {
      columns: 3,
      max: 2000,          // W la care tile-ul e complet roșu
      min_active: 5,      // sub această valoare tile-ul e considerat inactiv
      hot_at: 0.85,       // raport max de la care tile-ul clipește
      sort: false,        // true = descrescător după consum, în fiecare grup
      show_bar: true,
      animations: true,
      strip: 'siguranta', // cuvânt scos din numele automate
      main_max: 6000,
      show_extras: true,  // arată chip-urile V / A
      voltage_nominal: 230,
      current_max: 16,    // A la care bara chip-ului de curent e plină
      main_current_max: 32,
      ...config,
    };
    this._config.entities = (config.entities || [])
      .map((e) => (typeof e === 'string' ? { entity: e } : { ...e }))
      .filter((e) => e.entity);
    this._built = false;
    if (this._hass) this._build();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    if (!this._built) this._build();
    this._update();
  }

  getCardSize() {
    const n = this._config ? this._config.entities.length : 3;
    return 2 + Math.ceil(n / (this._config?.columns || 3)) * 1.2;
  }

  /* ---------- helpers ---------- */
  _name(cfg, stateObj) {
    if (cfg.name) return cfg.name;
    let n = stateObj?.attributes?.friendly_name || cfg.entity;
    if (this._config.strip) {
      n = n.replace(new RegExp(this._config.strip, 'ig'), '');
    }
    n = n.replace(/\bpower\b/ig, '').replace(/\s+/g, ' ').trim();
    return n ? n.charAt(0).toUpperCase() + n.slice(1) : cfg.entity;
  }

  _icon(cfg, name) {
    if (cfg.icon) return cfg.icon;
    for (const [re, icon] of JPC_ICON_RULES) if (re.test(name + ' ' + cfg.entity)) return icon;
    return 'mdi:flash';
  }

  _watts(stateObj) {
    if (!stateObj) return null;
    const v = parseFloat(stateObj.state);
    if (Number.isNaN(v)) return null;
    const u = (stateObj.attributes.unit_of_measurement || 'W').toLowerCase();
    return u === 'kw' ? v * 1000 : u === 'mw' ? v * 1e6 : v;
  }

  _fmt(w) {
    if (w >= 1000) return { n: (w / 1000).toFixed(2), u: 'kW' };
    return { n: String(Math.round(w)), u: 'W' };
  }

  _colors(ratio, active) {
    if (!active) {
      return { c: '#7c8a93', soft: 'rgba(124,138,147,.12)', glow: 'rgba(124,138,147,.30)', strong: 'rgba(124,138,147,.6)' };
    }
    const hue = Math.round(140 - 140 * Math.pow(Math.min(Math.max(ratio, 0), 1), 0.55));
    return {
      c: `hsl(${hue}, 88%, 56%)`,
      soft: `hsla(${hue}, 88%, 56%, 0.20)`,
      glow: `hsla(${hue}, 88%, 56%, 0.55)`,
      strong: `hsla(${hue}, 88%, 56%, 0.55)`,
    };
  }

  _moreInfo(entity) {
    this.dispatchEvent(new CustomEvent('hass-more-info', {
      bubbles: true, composed: true, detail: { entityId: entity },
    }));
  }

  _countTo(el, from, to) {
    if (!this._config.animations || from === to || from == null) {
      el.textContent = this._fmtText(to);
      return;
    }
    cancelAnimationFrame(this._raf.get(el));
    const start = performance.now(), dur = 700;
    const step = (t) => {
      const p = Math.min((t - start) / dur, 1);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = this._fmtText(from + (to - from) * e);
      if (p < 1) this._raf.set(el, requestAnimationFrame(step));
    };
    this._raf.set(el, requestAnimationFrame(step));
  }

  _fmtText(w) {
    const f = this._fmt(w);
    return f.n;
  }

  _t(key, ...args) {
    const lang = String((this._hass && (this._hass.language || (this._hass.locale && this._hass.locale.language))) || 'en').toLowerCase();
    const table = JPC_I18N[lang.slice(0, 2)] || JPC_I18N.en;
    const v = table[key] !== undefined ? table[key] : JPC_I18N.en[key];
    return typeof v === 'function' ? v(...args) : v;
  }

  _makeChips(voltageId, currentId) {
    const cfg = this._config;
    if (!cfg.show_extras || (!voltageId && !currentId)) return null;
    const wrap = document.createElement('div');
    wrap.className = 'chips';
    const mk = (cls, icon, title, entity) => {
      const el = document.createElement('div');
      el.className = `chip ${cls}`;
      el.title = title;
      el.innerHTML = `<ha-icon icon="${icon}"></ha-icon><span class="t">–</span>`;
      el.addEventListener('click', (ev) => { ev.stopPropagation(); this._moreInfo(entity); });
      wrap.appendChild(el);
      return { el, t: el.querySelector('.t') };
    };
    return {
      wrap,
      v: voltageId ? mk('v', 'mdi:sine-wave', this._t('voltage'), voltageId) : null,
      a: currentId ? mk('a', 'mdi:current-ac', this._t('current'), currentId) : null,
    };
  }

  _updateChips(ch, voltageId, currentId, aMax) {
    if (!ch) return;
    const hass = this._hass, cfg = this._config;
    if (ch.v) {
      const st = hass.states[voltageId];
      const v = st ? parseFloat(st.state) : NaN;
      const el = ch.v.el;
      el.classList.remove('warn', 'bad', 'zero');
      if (Number.isNaN(v)) {
        el.classList.add('unavailable'); ch.v.t.textContent = '–';
      } else {
        el.classList.remove('unavailable');
        const unit = ((st.attributes && st.attributes.unit_of_measurement) || 'V').toLowerCase();
        const volts = unit === 'mv' ? v / 1000 : unit === 'kv' ? v * 1000 : v;
        if (volts < 5) el.classList.add('zero');
        else {
          const dev = Math.abs(volts - cfg.voltage_nominal) / cfg.voltage_nominal;
          if (dev > 0.15) el.classList.add('bad');
          else if (dev > 0.10) el.classList.add('warn');
        }
        ch.v.t.textContent = `${volts.toFixed(volts >= 100 ? 0 : 1)} V`;
      }
    }
    if (ch.a) {
      const st = hass.states[currentId];
      const a0 = st ? parseFloat(st.state) : NaN;
      const el = ch.a.el;
      if (Number.isNaN(a0)) {
        el.classList.add('unavailable'); el.classList.remove('on');
        ch.a.t.textContent = '–'; el.style.setProperty('--af', '0%');
      } else {
        el.classList.remove('unavailable');
        const unit = ((st.attributes && st.attributes.unit_of_measurement) || 'A').toLowerCase();
        const amps = unit === 'ma' ? a0 / 1000 : a0;
        const ratio = Math.min(Math.max(amps / (aMax || cfg.current_max), 0), 1);
        el.classList.toggle('on', amps >= 0.02);
        el.style.setProperty('--af', `${amps >= 0.02 ? Math.max(ratio * 100, 4) : 0}%`);
        el.style.setProperty('--zap', `${(1.9 - 1.5 * ratio).toFixed(2)}s`);
        ch.a.t.textContent = `${amps.toFixed(amps >= 10 ? 1 : 2)} A`;
      }
    }
  }

  /* ---------- build (o singură dată) ---------- */
  _build() {
    const cfg = this._config;
    this._tiles.clear();
    const root = this.shadowRoot;
    root.innerHTML = '';

    const style = document.createElement('style');
    style.textContent = JPC_STYLE;
    const card = document.createElement('ha-card');
    if (!cfg.animations) card.classList.add('no-anim');

    // header
    const head = document.createElement('div');
    head.className = 'head';
    head.innerHTML = `<div class="title"></div><div class="sub"></div>`;
    const title = cfg.title !== undefined ? cfg.title : this._t('title');
    head.querySelector('.title').textContent = title;
    this._subEl = head.querySelector('.sub');
    if (title !== false && title !== '') card.appendChild(head);

    // hero
    this._hero = null;
    if (cfg.main_entity) {
      const R = 48, C = 2 * Math.PI * R;
      const hero = document.createElement('div');
      hero.className = 'hero idle';
      hero.tabIndex = 0;
      hero.innerHTML = `
        <div class="ring">
          <svg viewBox="0 0 112 112">
            <circle class="track" cx="56" cy="56" r="${R}"></circle>
            <circle class="arc" cx="56" cy="56" r="${R}"
              stroke-dasharray="${C}" stroke-dashoffset="${C}"></circle>
          </svg>
          <div class="inner"><div class="pct"><span class="p">0</span><small>%</small></div></div>
        </div>
        <div class="hero-text">
          <div class="hero-name"></div>
          <div class="hero-value"><span class="n">0</span> <span class="u">W</span></div>
          <div class="hero-meta"></div>
        </div>`;
      hero.addEventListener('click', () => this._moreInfo(cfg.main_entity));
      hero.addEventListener('keydown', (e) => { if (e.key === 'Enter') this._moreInfo(cfg.main_entity); });
      const heroChips = this._makeChips(cfg.main_voltage_entity, cfg.main_current_entity);
      if (heroChips) hero.querySelector('.hero-text').appendChild(heroChips.wrap);
      card.appendChild(hero);
      this._hero = {
        chips: heroChips,
        el: hero, C,
        arc: hero.querySelector('.arc'),
        pct: hero.querySelector('.p'),
        n: hero.querySelector('.n'),
        u: hero.querySelector('.u'),
        name: hero.querySelector('.hero-name'),
        meta: hero.querySelector('.hero-meta'),
        last: null,
      };
    }

    // groups
    const groups = [];
    const byName = new Map();
    for (const e of cfg.entities) {
      const g = e.group || '';
      if (!byName.has(g)) { const o = { name: g, items: [] }; byName.set(g, o); groups.push(o); }
      byName.get(g).items.push(e);
    }

    for (const g of groups) {
      if (g.name) {
        const t = document.createElement('div');
        t.className = 'group-title';
        t.textContent = g.name;
        card.appendChild(t);
      }
      const grid = document.createElement('div');
      grid.className = 'grid';
      grid.style.setProperty('--cols', g.cols || cfg.columns);
      for (const e of g.items) {
        const tile = document.createElement('div');
        tile.className = 'tile off';
        tile.tabIndex = 0;
        tile.innerHTML = `
          <div class="ico"><ha-icon></ha-icon></div>
          <div class="name"></div>
          <div class="val"><span class="n">–</span><small class="u">W</small></div>
          ${cfg.show_bar ? '<div class="bar"><i></i></div>' : ''}`;
        const chips = this._makeChips(e.voltage_entity, e.current_entity);
        if (chips) tile.appendChild(chips.wrap);
        tile.addEventListener('click', () => this._moreInfo(e.entity));
        tile.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') this._moreInfo(e.entity); });
        grid.appendChild(tile);
        this._tiles.set(this._tiles.size, {
          cfg: e, el: tile, last: null, group: grid,
          nEl: tile.querySelector('.n'), uEl: tile.querySelector('.u'),
          nameEl: tile.querySelector('.name'), icon: tile.querySelector('ha-icon'),
          iconSet: false, chips,
        });
      }
      card.appendChild(grid);
    }

    if (this._tiles.size === 0) {
      const empty = document.createElement('div');
      empty.className = 'sub';
      empty.style.padding = '8px 4px';
      empty.textContent = this._t('empty');
      card.appendChild(empty);
    }

    root.append(style, card);
    this._built = true;
  }

  /* ---------- update (la fiecare schimbare de stare) ---------- */
  _update() {
    const hass = this._hass, cfg = this._config;
    let sum = 0;
    const live = [];

    for (const t of this._tiles.values()) {
      const stateObj = hass.states[t.cfg.entity];
      const w = this._watts(stateObj);
      const name = this._name(t.cfg, stateObj);

      if (t.nameEl.textContent !== name) t.nameEl.textContent = name;
      if (!t.iconSet) { t.icon.setAttribute('icon', this._icon(t.cfg, name)); t.iconSet = true; }
      if (t.chips) this._updateChips(t.chips, t.cfg.voltage_entity, t.cfg.current_entity, t.cfg.current_max);

      if (w === null) {
        t.el.classList.remove('on', 'off', 'hot');
        t.el.classList.add('unavailable');
        t.nEl.textContent = stateObj ? this._t('unavailable') : this._t('missing');
        t.uEl.textContent = '';
        t.last = null;
        continue;
      }
      t.el.classList.remove('unavailable');

      const max = t.cfg.max || cfg.max;
      const minA = t.cfg.min_active ?? cfg.min_active;
      const active = w >= minA;
      const ratio = Math.min(w / max, 1);
      const col = this._colors(ratio, active);

      t.el.style.setProperty('--c', col.c);
      t.el.style.setProperty('--c-soft', col.soft);
      t.el.style.setProperty('--c-glow', col.glow);
      t.el.style.setProperty('--c-soft-strong', col.strong);
      t.el.style.setProperty('--fill', `${active ? Math.max(ratio * 100, 3) : 0}%`);
      t.el.style.setProperty('--pulse', `${(3.4 - 2.7 * ratio).toFixed(2)}s`);
      t.el.classList.toggle('on', active);
      t.el.classList.toggle('off', !active);
      t.el.classList.toggle('hot', active && ratio >= cfg.hot_at);

      const f = this._fmt(w);
      t.uEl.textContent = f.u;
      this._countTo(t.nEl, t.last, w);
      if (f.u === 'kW') t.nEl.textContent = f.n; // evită salturi la schimbarea unității
      t.last = w;
      t.w = w;

      if (t.cfg.exclude_from_sum !== true && t.cfg.entity !== cfg.main_entity) sum += w;
      live.push(t);
    }

    // sortare prin CSS order (nu mută nodurile -> animațiile nu se resetează)
    if (cfg.sort) {
      const byGroup = new Map();
      for (const t of this._tiles.values()) {
        if (!byGroup.has(t.group)) byGroup.set(t.group, []);
        byGroup.get(t.group).push(t);
      }
      for (const arr of byGroup.values()) {
        arr.sort((a, b) => (b.w ?? -1) - (a.w ?? -1)).forEach((t, i) => (t.el.style.order = i));
      }
    }

    // hero
    if (this._hero) {
      const h = this._hero;
      const stateObj = hass.states[cfg.main_entity];
      const w = this._watts(stateObj);
      h.name.textContent = cfg.main_name || this._name({ entity: cfg.main_entity }, stateObj);
      if (h.chips) this._updateChips(h.chips, cfg.main_voltage_entity, cfg.main_current_entity, cfg.main_current_max);
      if (w === null) {
        h.n.textContent = '–'; h.u.textContent = '';
      } else {
        const ratio = Math.min(w / cfg.main_max, 1);
        const active = w >= cfg.min_active;
        const col = this._colors(ratio, active);
        h.el.style.setProperty('--c', col.c);
        h.el.style.setProperty('--c-soft', col.soft);
        h.el.style.setProperty('--c-glow', col.glow);
        h.el.style.setProperty('--sweep', `${(7 - 5 * ratio).toFixed(1)}s`);
        h.el.classList.toggle('idle', !active);
        h.arc.style.strokeDashoffset = h.C * (1 - ratio);
        const f = this._fmt(w);
        h.u.textContent = f.u;
        this._countTo(h.n, h.last, w);
        if (f.u === 'kW') h.n.textContent = f.n;
        h.pct.textContent = Math.round(ratio * 100);
        const act = live.filter((t) => t.w >= (t.cfg.min_active ?? cfg.min_active)).length;
        h.meta.textContent = this._t('active', act, this._tiles.size);
        h.last = w;
      }
    }

    if (this._subEl) {
      const f = this._fmt(sum);
      this._subEl.textContent = `${this._t('sum')}: ${f.n} ${f.u}`;
    }
  }
}


/* =====================================================================
 *  Editor vizual
 * ===================================================================== */

const JPC_DEFAULTS = {
  title: '',
  columns: 3,
  max: 2000,
  min_active: 5,
  sort: false,
  show_bar: true,
  animations: true,
  main_max: 6000,
  show_extras: true,
  voltage_nominal: 230,
  current_max: 16,
  main_current_max: 32,
};

const JPC_LABELS = {
  title: 'Titlu',
  main_entity: 'Entitate totală (inel mare, opțional)',
  main_name: 'Nume pentru total',
  main_max: 'Maxim total (W)',
  columns: 'Coloane',
  max: 'Roșu complet la (W)',
  min_active: 'Inactiv sub (W)',
  sort: 'Sortare după consum',
  show_bar: 'Bară de încărcare',
  animations: 'Animații',
  bulk: 'Adaugă mai multe entități deodată',
  entity: 'Entitate',
  name: 'Nume',
  group: 'Grup',
  icon: 'Iconiță',
  exclude_from_sum: 'Exclude din suma afișată',
  show_extras: 'Arată tensiune / curent',
  voltage_nominal: 'Tensiune nominală (V)',
  current_max: 'Curent maxim (A)',
  main_current_max: 'Curent maxim total (A)',
  main_voltage_entity: 'Senzor tensiune total (opțional)',
  main_current_entity: 'Senzor curent total (opțional)',
  voltage_entity: 'Senzor tensiune (opțional)',
  current_entity: 'Senzor curent (opțional)',
};

async function jpcLoadHelpers() {
  if (customElements.get('ha-form') && customElements.get('ha-entity-picker')) return;
  try {
    const helpers = await window.loadCardHelpers();
    const c = await helpers.createCardElement({ type: 'entities', entities: [] });
    if (c && c.constructor && c.constructor.getConfigElement) await c.constructor.getConfigElement();
  } catch (e) {
    /* dacă nu merge, ha-form se încarcă oricum la nevoie */
  }
}

const jpcNum = (min, max, step, unit) => ({
  number: { min, max, step, mode: 'box', ...(unit ? { unit_of_measurement: unit } : {}) },
});

const JPC_MAIN_SCHEMA = [
  { name: 'title', selector: { text: {} } },
  { name: 'main_entity', selector: { entity: { domain: 'sensor' } } },
  {
    type: 'grid', name: '',
    schema: [
      { name: 'main_name', selector: { text: {} } },
      { name: 'main_max', selector: jpcNum(100, 100000, 100, 'W') },
      { name: 'main_current_max', selector: jpcNum(1, 1000, 1, 'A') },
    ],
  },
  {
    type: 'grid', name: '',
    schema: [
      { name: 'main_voltage_entity', selector: { entity: { domain: 'sensor', device_class: 'voltage' } } },
      { name: 'main_current_entity', selector: { entity: { domain: 'sensor', device_class: 'current' } } },
    ],
  },
  {
    type: 'grid', name: '',
    schema: [
      { name: 'columns', selector: jpcNum(1, 6, 1) },
      { name: 'max', selector: jpcNum(10, 100000, 10, 'W') },
      { name: 'min_active', selector: jpcNum(0, 1000, 1, 'W') },
    ],
  },
  {
    type: 'grid', name: '',
    schema: [
      { name: 'sort', selector: { boolean: {} } },
      { name: 'show_bar', selector: { boolean: {} } },
      { name: 'animations', selector: { boolean: {} } },
    ],
  },
  {
    type: 'grid', name: '',
    schema: [
      { name: 'show_extras', selector: { boolean: {} } },
      { name: 'voltage_nominal', selector: jpcNum(100, 500, 1, 'V') },
      { name: 'current_max', selector: jpcNum(1, 1000, 1, 'A') },
    ],
  },
];

const JPC_BULK_SCHEMA = [
  { name: 'bulk', selector: { entity: { multiple: true, domain: 'sensor', device_class: 'power' } } },
];

const JPC_ROW_SCHEMA = [
  { name: 'entity', required: true, selector: { entity: { domain: 'sensor' } } },
  {
    type: 'grid', name: '',
    schema: [
      { name: 'name', selector: { text: {} } },
      { name: 'group', selector: { text: {} } },
    ],
  },
  { name: 'icon', selector: { icon: {} } },
  {
    type: 'grid', name: '',
    schema: [
      { name: 'max', selector: jpcNum(10, 100000, 10, 'W') },
      { name: 'min_active', selector: jpcNum(0, 1000, 1, 'W') },
    ],
  },
  { name: 'voltage_entity', selector: { entity: { domain: 'sensor', device_class: 'voltage' } } },
  {
    type: 'grid', name: '',
    schema: [
      { name: 'current_entity', selector: { entity: { domain: 'sensor', device_class: 'current' } } },
      { name: 'current_max', selector: jpcNum(1, 1000, 1, 'A') },
    ],
  },
  { name: 'exclude_from_sum', selector: { boolean: {} } },
];

const JPC_EDITOR_STYLE = `
  :host { display: block; }
  .section { margin: 0 0 18px; }
  h3 { margin: 0 0 8px; font-size: 1rem; font-weight: 600; color: var(--primary-text-color); }
  .hint { font-size: .8rem; color: var(--secondary-text-color); margin: 0 0 8px; }
  details {
    border: 1px solid var(--divider-color); border-radius: 12px;
    margin-bottom: 8px; background: var(--card-background-color); overflow: hidden;
  }
  summary {
    display: flex; align-items: center; gap: 8px; padding: 8px 10px 8px 14px;
    cursor: pointer; list-style: none; min-height: 40px;
  }
  summary::-webkit-details-marker { display: none; }
  .sum-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--primary-text-color); }
  .sum-group { font-size: .75rem; color: var(--secondary-text-color); }
  .ib {
    border: none; background: transparent; color: var(--secondary-text-color);
    width: 32px; height: 32px; border-radius: 50%; cursor: pointer; padding: 0;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .ib:hover { background: var(--secondary-background-color); color: var(--primary-text-color); }
  .ib.del:hover { color: var(--error-color, #db4437); }
  .body { padding: 4px 14px 14px; border-top: 1px solid var(--divider-color); }
  .add {
    display: flex; align-items: center; justify-content: center; gap: 6px;
    width: 100%; padding: 10px; border-radius: 12px; cursor: pointer;
    border: 1px dashed var(--primary-color); background: transparent;
    color: var(--primary-color); font: inherit; font-weight: 500;
  }
  .add:hover { background: var(--secondary-background-color); }
`;

class JelloPowerCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = { entities: [] };
    this._hass = null;
    this._ready = false;
    this._open = new Set();
    this._last = null;
    this._init();
  }

  async _init() {
    await jpcLoadHelpers();
    this._ready = true;
    this._render();
  }

  setConfig(config) {
    // ecoul propriei modificări: nu reconstruim (altfel se pierde focusul)
    if (this._last !== null && JSON.stringify(config) === this._last) return;
    this._config = {
      ...config,
      entities: (config.entities || []).map((e) => (typeof e === 'string' ? { entity: e } : { ...e })),
    };
    if (this._ready) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this.shadowRoot.querySelectorAll('ha-form').forEach((f) => (f.hass = hass));
  }

  /* ---------- config ---------- */
  _clean(obj) {
    const o = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v === '' || v === undefined || v === null) continue;
      o[k] = v;
    }
    return o;
  }

  _emit() {
    const entities = this._config.entities.map((e) => {
      const c = this._clean(e);
      const keys = Object.keys(c);
      return keys.length === 1 && keys[0] === 'entity' ? c.entity : keys.length === 0 ? '' : c;
    });
    const out = { ...this._clean({ ...this._config, entities: undefined }), entities };
    this._last = JSON.stringify(out);
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail: { config: out }, bubbles: true, composed: true,
    }));
  }

  /* ---------- UI ---------- */
  _form(schema, data, onChange) {
    const f = document.createElement('ha-form');
    f.hass = this._hass;
    f.schema = schema;
    f.data = data;
    f.computeLabel = (s) => JPC_LABELS[s.name] || s.name;
    f.addEventListener('value-changed', (ev) => {
      ev.stopPropagation();
      const value = ev.detail.value;
      f.data = value;
      onChange(value);
    });
    return f;
  }

  _rowTitle(e) {
    if (e.name) return e.name;
    const st = this._hass && this._hass.states[e.entity];
    const fn = st && st.attributes.friendly_name;
    return fn || e.entity || 'Siguranță nouă';
  }

  _render() {
    const root = this.shadowRoot;
    root.innerHTML = '';
    const style = document.createElement('style');
    style.textContent = JPC_EDITOR_STYLE;
    root.appendChild(style);

    // --- setări generale
    const gen = document.createElement('div');
    gen.className = 'section';
    gen.innerHTML = '<h3>Setări generale</h3>';
    const { entities, ...rest } = this._config;
    gen.appendChild(this._form(JPC_MAIN_SCHEMA, { ...JPC_DEFAULTS, ...rest }, (value) => {
      this._config = { ...value, entities: this._config.entities };
      this._emit();
    }));
    root.appendChild(gen);

    // --- adăugare în masă
    const bulk = document.createElement('div');
    bulk.className = 'section';
    bulk.innerHTML = '<h3>Adaugă siguranțe</h3><p class="hint">Alege mai mulți senzori de putere deodată, apoi îi poți redenumi mai jos.</p>';
    bulk.appendChild(this._form(JPC_BULK_SCHEMA, { bulk: [] }, (value) => {
      const have = new Set(this._config.entities.map((e) => e.entity));
      const add = (value.bulk || []).filter((id) => id && !have.has(id));
      if (!add.length) return;
      this._config.entities = [...this._config.entities, ...add.map((id) => ({ entity: id }))];
      this._emit();
      this._render();
    }));
    root.appendChild(bulk);

    // --- lista de entități
    const list = document.createElement('div');
    list.className = 'section';
    list.innerHTML = `<h3>Entități (${this._config.entities.length})</h3>`;

    this._config.entities.forEach((e, i) => {
      const det = document.createElement('details');
      det.open = this._open.has(i);
      det.addEventListener('toggle', () => {
        if (det.open) this._open.add(i); else this._open.delete(i);
      });

      const sum = document.createElement('summary');
      const nameEl = document.createElement('span');
      nameEl.className = 'sum-name';
      nameEl.textContent = this._rowTitle(e);
      sum.appendChild(nameEl);
      if (e.group) {
        const g = document.createElement('span');
        g.className = 'sum-group';
        g.textContent = e.group;
        sum.appendChild(g);
      }

      const mkBtn = (icon, title, cls, fn, disabled) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ib ' + (cls || '');
        b.title = title;
        b.disabled = !!disabled;
        if (disabled) b.style.opacity = '.3';
        b.innerHTML = `<ha-icon icon="${icon}"></ha-icon>`;
        b.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); fn(); });
        return b;
      };
      const move = (d) => {
        const arr = this._config.entities;
        const j = i + d;
        [arr[i], arr[j]] = [arr[j], arr[i]];
        this._open = new Set([j]);
        this._emit();
        this._render();
      };
      sum.appendChild(mkBtn('mdi:arrow-up', 'Mută în sus', '', () => move(-1), i === 0));
      sum.appendChild(mkBtn('mdi:arrow-down', 'Mută în jos', '', () => move(1), i === this._config.entities.length - 1));
      sum.appendChild(mkBtn('mdi:delete-outline', 'Șterge', 'del', () => {
        this._config.entities.splice(i, 1);
        this._open = new Set();
        this._emit();
        this._render();
      }));
      det.appendChild(sum);

      const body = document.createElement('div');
      body.className = 'body';
      body.appendChild(this._form(JPC_ROW_SCHEMA, e, (value) => {
        this._config.entities[i] = this._clean(value);
        nameEl.textContent = this._rowTitle(this._config.entities[i]);
        this._emit();
      }));
      det.appendChild(body);
      list.appendChild(det);
    });

    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'add';
    add.innerHTML = '<ha-icon icon="mdi:plus"></ha-icon> Adaugă o siguranță';
    add.addEventListener('click', () => {
      this._config.entities = [...this._config.entities, { entity: '' }];
      this._open = new Set([this._config.entities.length - 1]);
      this._emit();
      this._render();
    });
    list.appendChild(add);
    root.appendChild(list);
  }
}

if (!customElements.get('jello-power-card-editor')) {
  customElements.define('jello-power-card-editor', JelloPowerCardEditor);
}

if (!customElements.get('jello-power-card')) {
  customElements.define('jello-power-card', JelloPowerCard);
}

// Compatibilitate: dashboard-urile vechi cu "custom:breaker-power-card" continuă să meargă.
// Poți șterge acest bloc după ce ai schimbat tipul în "custom:jello-power-card".
if (!customElements.get('breaker-power-card')) {
  customElements.define('breaker-power-card', class extends JelloPowerCard {});
}

window.customCards = window.customCards || [];
window.customCards.push({
  type: 'jello-power-card',
  name: 'Jello Power Card',
  description: 'Animated, color-coded power per breaker with optional voltage and current',
  preview: false,
});

console.info(
  `%c JELLO-POWER-CARD %c v${JPC_VERSION} `,
  'color:#fff;background:#e8590c;font-weight:700;border-radius:3px 0 0 3px;padding:2px 4px',
  'color:#e8590c;background:#222;border-radius:0 3px 3px 0;padding:2px 4px'
);
