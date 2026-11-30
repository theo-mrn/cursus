// Animations de la charte, exécutées dans Chrome. Déterministe : window.renderAt(t) pose
// l'état exact de la scène à l'instant t (secondes), sans horloge ni transition CSS.
// window.TIMELINE = { events, fade, titleFade, captionFade } est calculé par render.ts à partir
// du video.yaml (minutage au temps de lecture). Repères disponibles (voir README.md) :
//   title  show  hide  focus  flow  set  cls  type, et caption (la phrase du bas, une par réplique)

(() => {
  // Les durées viennent de render.ts, qui s'en sert aussi pour savoir quand l'image bouge.
  const { events, fade: FADE, titleFade: TITLE_FADE, captionFade: CAPTION_FADE } = window.TIMELINE;
  const easeOut = (p) => 1 - Math.pow(1 - p, 3);
  const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const byId = (id) => {
    const el = document.getElementById(id);
    if (!el) throw new Error(`élément introuvable dans le schéma : #${id}`);
    return el;
  };
  const offset = (key) => events.flatMap((e) => (e[key] ?? []).map((x) => ({ ...x, t: e.t + (x.at ?? 0) }))).sort((a, b) => a.t - b.t);

  // Une piste : suite de cibles dans le temps, la valeur glisse vers chaque nouvelle cible.
  function trackValue(initial, keys, t) {
    let seg = { from: initial, to: initial, t0: -Infinity };
    const at = (s, time) => s.from + (s.to - s.from) * easeOut(clamp01((time - s.t0) / FADE));
    for (const k of keys) {
      if (k.t > t) break;
      seg = { from: at(seg, k.t), to: k.v, t0: k.t };
    }
    return at(seg, t);
  }

  // show / hide : un élément dont le premier repère est « show » démarre caché.
  const visKeys = new Map();
  for (const e of events) {
    for (const id of e.show ?? []) push(visKeys, id, { t: e.t, v: 1 });
    for (const id of e.hide ?? []) push(visKeys, id, { t: e.t, v: 0 });
  }
  const visInitial = new Map([...visKeys].map(([id, keys]) => [id, keys[0].v === 1 ? 0 : 1]));
  // Emplacements des schémas réutilisables (data-slot) : invisibles tant qu'on ne les montre pas.
  document.querySelectorAll("[data-slot]").forEach((el) => {
    if (!visKeys.has(el.id)) el.style.visibility = "hidden";
  });

  // focus : chaque repère remplace l'ensemble mis en avant ; le reste des briques s'atténue.
  const focusEvents = events.filter((e) => e.focus);
  const focusable = new Set(focusEvents.flatMap((e) => e.focus));
  document.querySelectorAll(".c, .panel, .pod, .term").forEach((el) => el.id && focusable.add(el.id));
  const focusKeys = new Map([...focusable].map((id) => [id, focusEvents.map((e) => ({ t: e.t, v: e.focus.includes(id) ? 1 : 0 }))]));
  const anyFocusKeys = focusEvents.map((e) => ({ t: e.t, v: e.focus.length ? 1 : 0 }));

  // set (contenu), cls (classes), type (texte tapé) : instantanés ou progressifs.
  const sets = offset("set");
  const initialHtml = new Map(sets.map((s) => [s.id, byId(s.id).innerHTML]));
  const classes = offset("cls");
  const initialCls = new Map(classes.map((c) => [c.id, byId(c.id).className]));
  const typings = offset("type");
  for (const ty of typings) if (!initialHtml.has(ty.id)) initialHtml.set(ty.id, byId(ty.id).innerHTML);

  const titles = events.filter((e) => e.title).map((e) => ({ t: e.t, text: e.title }));
  const captions = events.filter((e) => e.caption !== undefined).map((e) => ({ t: e.t, html: e.caption }));

  // flow : un paquet parcourt une liaison du calque SVG.
  const svg = byId("links");
  const NS = "http://www.w3.org/2000/svg";
  const flows = offset("flow").map((f) => {
    const path = byId(f.path);
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("class", "packet");
    dot.setAttribute("r", "9");
    svg.append(dot);
    return { path, length: path.getTotalLength(), t0: f.t, dur: f.dur, reverse: !!f.reverse, dot };
  });

  window.renderAt = (t) => {
    for (const [id, keys] of visKeys) {
      const el = byId(id);
      const v = trackValue(visInitial.get(id), keys, t);
      el.dataset.vis = String(v);
      el.style.visibility = v < 0.005 ? "hidden" : "visible";
      if (!(el instanceof SVGElement)) el.style.translate = `0 ${((1 - v) * 14).toFixed(2)}px`;
    }

    const anyFocus = trackValue(0, anyFocusKeys, t);
    for (const [id, keys] of focusKeys) {
      const el = byId(id);
      const f = trackValue(0, keys, t);
      // Mise en avant nette, sans lueur : contour ambre épaissi (bordure + outline) et fond légèrement teinté.
      const on = f > 0.01;
      const tint = `rgba(255,178,36,${(0.07 * f).toFixed(3)})`;
      el.style.borderColor = on ? `color-mix(in srgb, var(--amber) ${Math.round(f * 100)}%, var(--line))` : "";
      el.style.outline = on ? `1.5px solid rgba(255,178,36,${f.toFixed(3)})` : "";
      el.style.backgroundImage = on && !el.classList.contains("panel") ? `linear-gradient(${tint}, ${tint})` : "";
      el.dataset.dim = String(el.classList.contains("panel") ? 0 : anyFocus * (1 - f));
    }
    document.querySelectorAll("[data-vis], [data-dim]").forEach((el) => {
      const vis = el.dataset.vis === undefined ? 1 : Number(el.dataset.vis);
      const dim = el.dataset.dim === undefined ? 0 : Number(el.dataset.dim);
      el.style.opacity = String(vis * (1 - 0.6 * dim));
    });

    for (const [id, html] of initialHtml) byId(id).innerHTML = html;
    for (const s of sets) if (s.t <= t) byId(s.id).innerHTML = s.text;
    for (const ty of typings) {
      if (ty.t > t) continue;
      const n = Math.floor((t - ty.t) * ty.cps);
      byId(ty.id).innerHTML = (ty.before ?? "") + escape(ty.text.slice(0, n)) + (n < ty.text.length ? '<span class="p">▍</span>' : "");
    }
    for (const [id, cls] of initialCls) byId(id).className = cls;
    for (const c of classes) {
      if (c.t > t) continue;
      const el = byId(c.id);
      if (c.add) el.classList.add(...c.add.split(" "));
      if (c.remove) el.classList.remove(...c.remove.split(" "));
    }

    const title = byId("title");
    const current = titles.filter((x) => x.t <= t).at(-1);
    title.textContent = current?.text ?? "";
    title.style.opacity = current ? String(easeOut(clamp01((t - current.t) / TITLE_FADE))) : "0";

    const caption = byId("caption");
    const line = captions.filter((x) => x.t <= t).at(-1);
    caption.innerHTML = line?.html ?? "";
    caption.style.visibility = line ? "visible" : "hidden";
    const p = line ? easeOut(clamp01((t - line.t) / CAPTION_FADE)) : 0;
    caption.style.opacity = String(p);
    caption.style.transform = `translate(-50%, ${((1 - p) * 10).toFixed(2)}px)`;

    for (const f of flows) {
      const p = (t - f.t0) / f.dur;
      const visible = p >= 0 && p <= 1.15;
      f.dot.style.display = visible ? "" : "none";
      if (!visible) continue;
      const along = easeInOut(clamp01(p));
      const pt = f.path.getPointAtLength(f.length * (f.reverse ? 1 - along : along));
      const fade = p > 1 ? 1 - (p - 1) / 0.15 : Math.min(1, p / 0.08);
      f.dot.setAttribute("cx", pt.x.toFixed(2));
      f.dot.setAttribute("cy", pt.y.toFixed(2));
      f.dot.style.opacity = String(fade);
    }
  };

  function push(map, key, value) {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(value);
  }
  function escape(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  }
})();
