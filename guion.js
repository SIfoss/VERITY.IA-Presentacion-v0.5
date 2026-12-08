// VERITY.IA · presentación web
// Sin librerías ni servidor: funciona abriendo index.html con doble clic.
(() => {
  "use strict";
  const $ = (s, en = document) => en.querySelector(s);
  const $$ = (s, en = document) => [...en.querySelectorAll(s)];
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const el = (etiqueta, clase, texto) => {
    const n = document.createElement(etiqueta);
    if (clase) n.className = clase;
    if (texto != null) n.textContent = texto;
    return n;
  };

  // ---------- 1 · La caja se abre por la mitad ----------
  const caja = $("#caja"), tapa = $(".tapa-izq"), abrir = $(".abrir");
  {
    // La otra solapa es una copia de lo impreso (los lectores de pantalla no la ven).
    const otra = tapa.cloneNode(true);
    otra.className = "tapa tapa-der";
    otra.setAttribute("aria-hidden", "true");
    const titulo = $("h1", otra), falso = el("p", "h1", titulo.textContent);
    titulo.replaceWith(falso);
    tapa.after(otra);
    caja.classList.add("se-abre");
  }

  // ---------- Pasar de página: solo con los botones (o las flechas del teclado) ----------
  const raiz = document.documentElement, pasos = $$("[data-paso]");
  const FIN = pasos.length - 1;
  const atras = $(".vuelve"), sigue = $(".sigue"), avance = $(".avance"), completa = $(".completa");
  let actual = 0, rematar = null, abriendo = 0;

  function colocar(n) {
    actual = n;
    pasos.forEach((p, i) => { p.classList.toggle("actual", i === n); p.inert = i !== n; });
  }
  function pintarMando() {
    document.body.dataset.en = pasos[actual].id;
    avance.style.setProperty("--av", `${((actual + 1) / pasos.length) * 100}%`);
    $(".cuenta .oculto").textContent = `${pasos[actual].dataset.paso}. `;
    $(".cuenta .numero").textContent = `${actual + 1} de ${pasos.length}`;
    $("span", sigue).textContent = actual === FIN ? "Volver a empezar" : "Siguiente";
    $("use", sigue).setAttribute("href", actual === FIN ? "#i-repetir" : "#i-derecha");
  }

  // Cada cambio de página tiene su movimiento. Devuelven las animaciones en marcha.
  const CURVA = "cubic-bezier(.3, .75, .2, 1)";
  const centro = (n) => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, l: r.left, t: r.top }; };
  // la cara de dentro de la caja viaja hasta su sitio en «¿Qué pasa hoy?»
  function viajaLaCara(sale, entra) {
    const a = centro($(".dentro .ojo", sale)), cara = $(".cara", entra), b = centro($(".ojo", cara)), c = centro(cara);
    const origen = `${b.x - c.l}px ${b.y - c.t}px`;
    return [
      cara.animate([{ transformOrigin: origen, transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${a.w / b.w})` }, { transformOrigin: origen, transform: "none" }], { duration: 750, easing: CURVA }),
      ...$$("h2", entra).map((n) => n.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], { duration: 900 })),
    ];
  }
  // nos metemos por la pantalla del monitor y dentro está la app
  function entraEnElMonitor(sale, entra) {
    const p = centro($(".pantalla", sale)), k = innerWidth / p.w, mx = innerWidth / 2, my = innerHeight / 2;
    const op = { duration: 950, easing: "cubic-bezier(.6, 0, .2, 1)", fill: "both" };
    entra.style.zIndex = 4;
    return [
      sale.animate([{ transformOrigin: "0 0", transform: "none" }, { transformOrigin: "0 0", transform: `translate(${mx - p.x * k}px, ${my - p.y * k}px) scale(${k})` }], op),
      entra.animate([{ transformOrigin: "0 0", transform: `translate(${p.x - mx / k}px, ${p.y - my / k}px) scale(${1 / k})` }, { transformOrigin: "0 0", transform: "none" }], op),
      entra.animate([{ opacity: 0 }, { opacity: 1, offset: 0.55 }, { opacity: 1 }], op),
    ];
  }
  function deslizar(sale, entra, dir) {
    const op = { duration: 520, easing: CURVA, fill: "both" };
    const [arriba, abajo] = dir > 0 ? [entra, sale] : [sale, entra];
    arriba.style.zIndex = 4;
    const fuera = [{ transform: "translateX(100%)" }, { transform: "none" }], poco = [{ transform: "translateX(-22%)" }, { transform: "none" }];
    return dir > 0 ? [arriba.animate(fuera, op), abajo.animate([...poco].reverse(), op)] : [arriba.animate([...fuera].reverse(), op), abajo.animate(poco, op)];
  }

  function ir(n) {
    rematar?.();
    clearTimeout(abriendo);
    abriendo = 0;
    if (n === actual || !pasos[n]) return;
    const de = actual, sale = pasos[de], entra = pasos[n];
    apagar();
    ajustar();
    sale.classList.add("sale");
    colocar(n);
    pintarMando();
    if (de === 0) sigue.focus({ preventScroll: true });
    const anima = quieto.matches ? [] : n === 0 ? [entra.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 })]
      : de === 0 && n === 1 ? viajaLaCara(sale, entra) : sale.id === "funciona" && n > de ? entraEnElMonitor(sale, entra) : deslizar(sale, entra, n - de);
    if (n === 0) requestAnimationFrame(() => caja.classList.remove("abierta"));
    const aparece = setTimeout(() => entra.classList.add("visto"), anima.length ? 330 : 0);
    const acabar = () => {
      if (rematar !== acabar) return;
      rematar = null;
      clearTimeout(aparece);
      entra.classList.add("visto");
      anima.forEach((a) => a.cancel());
      sale.classList.remove("sale", "visto");
      sale.style.zIndex = entra.style.zIndex = "";
    };
    rematar = acabar;
    Promise.all(anima.map((a) => a.finished)).then(acabar, () => {});
  }

  function abrirCaja() {
    if (abriendo || quieto.matches) return ir(1);   // otra pulsación: sin esperar
    rematar?.();
    caja.classList.add("abierta");
    abriendo = setTimeout(ir, 2500, 1);
  }
  function siguiente() {
    if (actual === 0) abrirCaja();
    else if (actual === FIN) { ir(0); abrir.focus({ preventScroll: true }); }
    else ir(actual + 1);
  }
  function anterior() {
    if (actual === 1) { ir(0); abrir.focus({ preventScroll: true }); }
    else if (actual > 0) ir(actual - 1);
    else if (abriendo) { clearTimeout(abriendo); abriendo = 0; caja.classList.remove("abierta"); }
  }
  abrir.addEventListener("click", siguiente);
  sigue.addEventListener("click", siguiente);
  atras.addEventListener("click", anterior);

  const pantallaCompleta = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else raiz.requestFullscreen?.().catch(() => {});
  };
  if (!document.fullscreenEnabled) completa.hidden = true;
  completa.addEventListener("click", pantallaCompleta);

  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const k = e.key;
    if (k === "ArrowRight" || k === "PageDown") { e.preventDefault(); if (actual !== FIN) siguiente(); }
    else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); anterior(); }
    else if (k === "f" || k === "F") pantallaCompleta();
  });

  // ---------- Todo cabe en la pantalla ----------
  // Como no se puede deslizar, si algo no cabe (pantalla rara, otra letra) se encoge todo lo justo.
  const vertical = matchMedia("(max-aspect-ratio: 1/1)");
  function loQuePide(p) {
    if (p === caja) return 0;
    const piezas = p.id === "impacto" ? [$(".panel", p), ...(vertical.matches ? [$(".lado", p)] : [])] : [$(".lamina", p)];
    return piezas.reduce((a, n) => a + n.offsetHeight + parseFloat(getComputedStyle(n).marginBottom), 0) / p.clientHeight;
  }
  function ajustar() {
    raiz.style.fontSize = "";
    for (let v = 0; v < 5; v++) {
      const k = Math.max(...pasos.map(loQuePide));
      if (k <= 1.002) break;
      raiz.style.fontSize = `${(parseFloat(getComputedStyle(raiz).fontSize) / k * 0.998).toFixed(3)}px`;
    }
  }
  let pedido = 0;
  addEventListener("resize", () => { pedido = pedido || requestAnimationFrame(() => { pedido = 0; ajustar(); }); });

  // Orden de aparición de las notas, las fichas y los bocadillos.
  for (const g of $$(".bocadillos, .fichas, .listas, .notas")) [...g.children].forEach((n, i) => n.style.setProperty("--i", i));

  // ---------- Los ojos siguen al ratón ----------
  const ojos = $$(".mira .ojo");
  let raton = null;
  function mirar() {
    for (const o of ojos) {
      const r = o.getBoundingClientRect();
      if (!r.width || !o.closest(".actual")) continue;
      const dx = raton.x - (r.left + r.width / 2), dy = raton.y - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / 260), k = r.width / 93;
      o.style.setProperty("--mx", (dx / d * f * 1.1 * k).toFixed(2));
      o.style.setProperty("--my", (dy / d * f * 1.3 * k).toFixed(2));
    }
    raton = null;
  }
  addEventListener("pointermove", (e) => {
    if (!raton) requestAnimationFrame(mirar);
    raton = { x: e.clientX, y: e.clientY };
  }, { passive: true });

  // ---------- 4 · El esquema: se señala cada parte al explicarla ----------
  const funciona = $("#funciona"), impacto = $("#impacto");
  const RECORRIDO = ["pide", "central", "experto", "trabajo", "respuesta"], DURA = 1100;
  let relojes = [];
  function iluminar(momento, experto) {
    funciona.classList.add("con-luz");
    for (const n of $$("[data-luz]", funciona)) {
      const otro = experto && n !== experto && n.matches(".postit");
      n.classList.toggle("luz", !otro && n.dataset.luz.split(" ").includes(momento));
    }
  }
  function apagar() {
    relojes.forEach(clearTimeout);
    relojes = [];
    for (const p of [funciona, impacto]) {
      p.classList.remove("con-luz");
      $$(".luz", p).forEach((n) => n.classList.remove("luz"));
      $$("[aria-pressed]", p).forEach((b) => b.setAttribute("aria-pressed", "false"));
    }
  }
  // pulsar otra vez lo mismo lo apaga
  const alPulsar = (b, hacer) => b.addEventListener("click", () => {
    const estaba = b.getAttribute("aria-pressed") === "true";
    apagar();
    if (estaba) return;
    b.setAttribute("aria-pressed", "true");
    hacer();
  });
  $$("[data-momento]", funciona).forEach((b) => alPulsar(b, () => iluminar(b.dataset.momento)));
  // un post-it hace el recorrido entero con ese experto
  $$(".postit", funciona).forEach((b) => alPulsar(b, () => {
    relojes = RECORRIDO.map((m, i) => setTimeout(iluminar, i * DURA, m, b));
    relojes.push(setTimeout(apagar, RECORRIDO.length * DURA + 400));
  }));

  // ---------- 5 · El resumen señala sus notas ----------
  $$("[data-notas]", impacto).forEach((b) => alPulsar(b, () => {
    impacto.classList.add("con-luz");
    $$("[data-nota]", impacto).forEach((n) => n.classList.toggle("luz", b.dataset.notas.includes(n.dataset.nota)));
  }));

  // teclas del teclado, en perspectiva
  const teclas = $(".teclado g");
  for (let f = 0; f < 4; f++) {
    const y = 16 + f * 21, izq = 54 - f * 7.5, ancho = (612 + f * 15) / 14;
    for (let k = 0; k < 14; k++) {
      const espacio = f === 3 && k === 4;
      if (f === 3 && k > 4 && k < 10) continue;
      const r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      const medidas = { x: izq + k * ancho + 3, y, width: ancho * (espacio ? 6 : 1) - 6, height: 16, rx: 3 };
      for (const [a, v] of Object.entries(medidas)) r.setAttribute(a, v);
      teclas.append(r);
    }
  }

  // ---------- 6 · Confeti ----------
  const confeti = $(".confeti"), COLORES = ["var(--papel)", "var(--rojo)", "var(--tinta)", "var(--amber-claro)"];
  for (let i = 0; i < 22; i++) {
    const c = el("i", i % 3 ? "" : "bola"), al = (n) => (Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1;
    const r = (n) => Math.abs(al(n)), lado = 0.8 + r(1) * 0.7;
    // en el hueco entre la cara y la tarjeta, y por los bordes: nunca encima del texto
    const x = i % 4 ? 47 + r(2) * 13 : i % 8 ? 96.5 + r(2) * 2 : 0.2 + r(2);
    if (i % 4 === 0) c.classList.add("borde");
    if (i % 8 === 0) c.classList.add("izq");
    c.style.cssText = `left:${x.toFixed(1)}%;top:${(i % 4 ? (i % 3 ? 34 + r(3) * 20 : r(3) * 4) : r(3) * 76).toFixed(1)}%;width:${(i % 3 ? lado * 1.6 : lado).toFixed(2)}rem;height:${(i % 3 ? lado * 0.7 : lado).toFixed(2)}rem;`
      + `background:${COLORES[i % 4]};--r:${Math.round(r(4) * 180)}deg;--t:${(1.1 + r(5) * 1.4).toFixed(2)}s;--d:${(r(6) * 0.5).toFixed(2)}s`;
    confeti.append(c);
  }

  colocar(0);
  pintarMando();
  ajustar();
  document.fonts?.ready.then(ajustar);
})();
