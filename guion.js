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
    $$("[id]", otra).forEach((n) => { n.id += "-2"; });
    $$("textPath", otra).forEach((n) => n.setAttribute("href", "#circulo-2"));
    const titulo = $("h1", otra), falso = el("p", "h1", titulo.textContent);
    titulo.replaceWith(falso);
    tapa.after(otra);
    caja.classList.add("se-abre");
  }

  // ---------- Pasar de página: solo con los botones (o las flechas del teclado) ----------
  const raiz = document.documentElement, pasos = $$("[data-paso]");
  const APP = pasos.findIndex((p) => p.id === "app"), PRUEBA = pasos.findIndex((p) => p.id === "prueba"), FIN = pasos.length - 1;
  const atras = $(".vuelve"), sigue = $(".sigue"), avance = $(".avance"), completa = $(".completa");
  const botones = $$(".lado button"), secciones = botones.map((b) => $(`#${b.dataset.ver}`)), vistas = new Set();
  let actual = 0, seccion = 0, rematar = null, abriendo = 0;
  const pendientes = () => secciones.map((_, i) => i).filter((i) => !vistas.has(i));

  function colocar(n) {
    actual = n;
    pasos.forEach((p, i) => { p.classList.toggle("actual", i === n); p.inert = i !== n; });
  }
  function pintarMando() {
    const faltan = actual === APP ? pendientes().length : 0, total = secciones.length;
    document.body.dataset.en = pasos[actual].id;
    avance.style.setProperty("--av", `${((actual + 1) / pasos.length) * 100}%`);
    $(".cuenta .oculto").textContent = `${actual === APP ? $("h2", secciones[seccion]).textContent : pasos[actual].dataset.paso}. `;
    $(".cuenta .numero").textContent = faltan ? `Pulsa los ${total} botones: ${total - faltan}/${total}` : `${actual + 1} de ${pasos.length}`;
    sigue.setAttribute("aria-disabled", String(faltan > 0));
    $("span", sigue).textContent = actual === FIN ? "Volver a empezar" : "Siguiente";
    $("use", sigue).setAttribute("href", actual === FIN ? "#i-repetir" : "#i-derecha");
    botones.forEach((b, i) => {
      b.toggleAttribute("data-visto", vistas.has(i));
      if (i === seccion) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
  }

  // Cada cambio de página tiene su movimiento. Devuelven las animaciones en marcha.
  const CURVA = "cubic-bezier(.3, .75, .2, 1)";
  const centro = (n) => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, l: r.left, t: r.top }; };
  // la cara de dentro de la caja viaja hasta su sitio en «¿Qué es VERITY?»
  function viajaLaCara(sale, entra) {
    const a = centro($(".dentro .ojo", sale)), cara = $(".cara", entra), b = centro($(".ojo", cara)), c = centro(cara);
    const origen = `${b.x - c.l}px ${b.y - c.t}px`;
    return [
      cara.animate([{ transformOrigin: origen, transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${a.w / b.w})` }, { transformOrigin: origen, transform: "none" }], { duration: 750, easing: CURVA }),
      ...$$("h2", entra).map((n) => n.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], { duration: 900 })),
    ];
  }
  // la app se hace pequeña y acaba dentro del monitor
  function salDelMonitor(sale, entra) {
    const p = centro($(".pantalla", entra)), k = innerWidth / p.w, mx = innerWidth / 2, my = innerHeight / 2;
    const op = { duration: 1050, easing: "cubic-bezier(.6, 0, .2, 1)", fill: "both" };
    sale.style.zIndex = 4;
    return [
      entra.animate([{ transformOrigin: "0 0", transform: `translate(${mx - p.x * k}px, ${my - p.y * k}px) scale(${k})` }, { transformOrigin: "0 0", transform: "none" }], op),
      sale.animate([{ transformOrigin: "0 0", transform: "none" }, { transformOrigin: "0 0", transform: `translate(${p.x - mx / k}px, ${p.y - my / k}px) scale(${1 / k})` }], op),
      sale.animate([{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }], op),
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
    callar();
    if (n === APP) vistas.add(seccion);
    ajustar();
    sale.classList.add("sale");
    colocar(n);
    pintarMando();
    if (de === 0) sigue.focus({ preventScroll: true });
    const anima = quieto.matches ? [] : n === 0 ? [entra.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 })]
      : de === 0 && n === 1 ? viajaLaCara(sale, entra) : de === APP && n === PRUEBA ? salDelMonitor(sale, entra) : deslizar(sale, entra, n - de);
    if (n === 0) requestAnimationFrame(() => caja.classList.remove("abierta"));
    const aparece = setTimeout(() => (n === APP ? secciones[seccion] : entra).classList.add("visto"), anima.length ? 330 : 0);
    const acabar = () => {
      if (rematar !== acabar) return;
      rematar = null;
      clearTimeout(aparece);
      (n === APP ? secciones[seccion] : entra).classList.add("visto");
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
  function verSeccion(i) {
    if (i !== seccion && !quieto.matches) secciones[i].animate([{ opacity: 0, transform: "translateY(1.2rem)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: CURVA });
    seccion = i;
    if (actual === APP) vistas.add(i);
    secciones.forEach((s, k) => { s.classList.toggle("activo", k === i); s.inert = k !== i; });
    if (actual === APP) requestAnimationFrame(() => secciones[i].classList.add("visto"));
    pintarMando();
  }
  // Falta algún botón del lateral: se señalan los que quedan.
  function avisar() {
    for (const i of pendientes()) {
      botones[i].animate([{ transform: "none" }, { transform: "translateX(.7rem)" }, { transform: "translateX(-.4rem)" }, { transform: "translateX(.5rem)" }, { transform: "none" }], { duration: quieto.matches ? 0 : 420 });
    }
    $(".cuenta").animate([{ color: "var(--rojo)" }, { color: "var(--rojo)", offset: 0.8 }, { color: "inherit" }], { duration: 1400 });
  }
  function siguiente() {
    if (actual === 0) abrirCaja();
    else if (actual === FIN) { reiniciar(); ir(0); abrir.focus({ preventScroll: true }); }
    else if (actual === APP && pendientes().length) avisar();
    else ir(actual + 1);
  }
  function anterior() {
    if (actual === 1) { ir(0); abrir.focus({ preventScroll: true }); }
    else if (actual > 0) ir(actual - 1);
    else if (abriendo) { clearTimeout(abriendo); abriendo = 0; caja.classList.remove("abierta"); }
  }
  // Con teclado o mando de presentaciones, las flechas también pasan por los cuatro botones.
  function conTeclas(dir) {
    if (actual === APP && dir > 0 && seccion < secciones.length - 1) verSeccion(seccion + 1);
    else if (actual === APP && dir > 0 && pendientes().length) verSeccion(pendientes()[0]);
    else if (actual === APP && dir < 0 && seccion > 0) verSeccion(seccion - 1);
    else if (dir > 0) { if (actual !== FIN) siguiente(); }
    else anterior();
  }
  abrir.addEventListener("click", siguiente);
  sigue.addEventListener("click", siguiente);
  atras.addEventListener("click", anterior);
  botones.forEach((b, i) => b.addEventListener("click", () => verSeccion(i)));

  const pantallaCompleta = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else raiz.requestFullscreen?.().catch(() => {});
  };
  if (!document.fullscreenEnabled) completa.hidden = true;
  completa.addEventListener("click", pantallaCompleta);

  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (e.target.closest?.("input[type=text], select, textarea")) return;
    const k = e.key;
    if (k === "ArrowRight" || k === "PageDown") { e.preventDefault(); conTeclas(1); }
    else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); conTeclas(-1); }
    else if (k === "f" || k === "F") pantallaCompleta();
  });

  // ---------- Todo cabe en la pantalla ----------
  // Como no se puede deslizar, si algo no cabe (pantalla rara, otra letra) se encoge todo lo justo.
  const paneles = $(".paneles"), vertical = matchMedia("(max-aspect-ratio: 1/1)");
  function loQuePide(p) {
    if (p === caja) return 0;
    if (p.id === "app") {
      return Math.max(...secciones.map((s) => {
        const c = $(".cuerpo", s);
        return Math.max(s.offsetHeight, c.offsetTop + c.offsetHeight + parseFloat(getComputedStyle(s).paddingBottom));
      })) / paneles.clientHeight;
    }
    return $$(":scope > .lamina, :scope > .letra", p).reduce((a, n) => a + n.offsetHeight + parseFloat(getComputedStyle(n).marginBottom), 0) / p.clientHeight;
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
  for (const g of $$(".bocadillos, .fichas, .publicos, .notas")) [...g.children].forEach((n, i) => n.style.setProperty("--i", i));

  // ---------- En vertical (móvil) ----------
  // Las cuatro notas se leen de una en una, con sus números.
  for (const lista of $$(".notas")) {
    const cuerpo = lista.parentElement, notas = [...lista.children], fila = el("div", "numeros");
    const elegir = (i) => {
      cuerpo.dataset.mira = i + 1;
      notas.forEach((n, k) => n.classList.toggle("elegida", k === i));
      [...fila.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    };
    notas.forEach((n, i) => {
      const b = el("button", "", i + 1);
      b.type = "button";
      b.setAttribute("aria-label", $("h3", n).textContent);
      b.addEventListener("click", () => elegir(i));
      fila.append(b);
    });
    lista.before(fila);
    cuerpo.reiniciar = () => elegir(cuerpo.closest("#permisos") ? 1 : 0);   // en permisos se empieza por los interruptores
    cuerpo.reiniciar();
  }
  // «Si estudias» y «Si tienes un negocio»: abierto uno u otro.
  const publicos = $$(".publicos article");
  const elegirPublico = (i) => publicos.forEach((a, k) => {
    a.classList.toggle("cerrado", k !== i);
    const b = $("button", a);
    b.disabled = !vertical.matches;
    if (vertical.matches) b.setAttribute("aria-expanded", String(k === i)); else b.removeAttribute("aria-expanded");
  });
  publicos.forEach((a, i) => $("button", a).addEventListener("click", () => elegirPublico(i)));
  vertical.addEventListener("change", () => elegirPublico(0));
  elegirPublico(0);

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

  // ---------- La voz (la del propio ordenador, como el modo Habla) ----------
  const sintesis = window.speechSynthesis;
  const pruebaVoz = $("#prueba-voz");
  let voz = null;
  function buscarVoz() {
    const es = sintesis.getVoices().filter((v) => /^es\b/i.test(v.lang));
    // mejor una voz instalada en el equipo que una que pase por internet
    voz = es.find((v) => v.localService && /^es.ES/i.test(v.lang)) || es.find((v) => v.localService) || null;
    pruebaVoz.hidden = !voz;
  }
  function callar() { sintesis?.cancel(); }
  if (sintesis) {
    buscarVoz();
    sintesis.addEventListener?.("voiceschanged", buscarVoz);
    addEventListener("pagehide", callar);
    pruebaVoz.addEventListener("click", () => {
      callar();
      const f = new SpeechSynthesisUtterance("¡Hola! Soy Verity. Pregúntame lo que quieras y te contesto en voz alta.");
      f.voice = voz;
      f.lang = voz.lang;
      sintesis.speak(f);
    });
  }

  // ---------- 4 · App: chat: ramas y modos ----------
  const charla = $(".charla"), ramas = $$(".cambia-rama button");
  // la charla empieza donde está la rama, para verla entera
  const verRama = () => { charla.scrollTop = $(".rama:not([hidden])", charla).offsetTop - charla.offsetTop - 12; };
  ramas.forEach((b) => b.addEventListener("click", () => {
    const n = b.dataset.ir;
    $$("[data-rama]").forEach((r) => { r.hidden = r.dataset.rama !== n; });
    $(".cambia-rama output").textContent = `${n}/2`;
    ramas.forEach((x) => { x.disabled = x.dataset.ir === n; });
    if (b.matches(":focus") || document.activeElement === document.body) ramas.find((x) => !x.disabled).focus({ preventScroll: true });
    verRama();
  }));
  const MODOS = {
    FAST: "Todo lo que cabe, en la gráfica: lo más rápido.",
    MEDIUM: "Reparte el trabajo entre la gráfica y el procesador.",
    LOW: "Usa poca memoria de la gráfica; va más lento.",
  };
  const modo = $("#modo");
  const pintarModo = () => { $(".modo output").textContent = MODOS[modo.value]; };
  modo.addEventListener("change", pintarModo);
  pintarModo();

  // ---------- 4 · App: usuario, nombre, foto, idioma y fondo ----------
  const nombre = $("#nombre");
  const pintarNombre = () => {
    const n = nombre.value.trim();
    $("[data-nombre]").textContent = n || "VERITY.IA";
    $("[data-nombre-coma]").textContent = n ? `, ${n}` : "";
  };
  nombre.addEventListener("input", pintarNombre);
  pintarNombre();
  const avatar = $(".avatar");
  $("#foto").addEventListener("click", () => { avatar.dataset.cara = (+avatar.dataset.cara + 1) % 3; });

  // Textos de la propia app en sus seis idiomas.
  const IDIOMAS = {
    es: ["USUARIO", "NOMBRE DEL USUARIO ACTUAL", "Cambiar foto de perfil", "CONTRASEÑA:", "Pedir contraseña cuando:", "Al iniciar", "Al entrar en Permisos de la IA", "Idioma", "Fondo del chat"],
    zh: ["用户", "当前用户名", "更改头像", "密码：", "在以下情况下要求输入密码：", "启动时", "进入 AI 权限时", "语言", "聊天背景"],
    fr: ["UTILISATEUR", "NOM D'UTILISATEUR ACTUEL", "Changer la photo de profil", "MOT DE PASSE :", "Demander le mot de passe quand :", "Au démarrage", "En entrant dans les autorisations de l'IA", "Langue", "Arrière-plan du chat"],
    ca: ["USUARI", "NOM DE L'USUARI ACTUAL", "Canvia la foto de perfil", "CONTRASENYA:", "Demana la contrasenya quan:", "En iniciar", "En entrar a Permisos de la IA", "Idioma", "Fons del xat"],
    ro: ["UTILIZATOR", "NUMELE UTILIZATORULUI ACTUAL", "Schimbă poza de profil", "PAROLĂ:", "Cere parola când:", "La pornire", "La intrarea în Permisiunile IA", "Limbă", "Fundalul chatului"],
    ar: ["المستخدم", "اسم المستخدم الحالي", "تغيير صورة الملف الشخصي", "كلمة المرور:", "اطلب كلمة المرور عند:", "عند البدء", "عند الدخول إلى أذونات الذكاء الاصطناعي", "اللغة", "خلفية المحادثة"],
  };
  const CLAVES = ["usuario", "nombre", "foto", "clave", "pedir", "inicio", "permisos", "idioma", "fondo"];
  const idioma = $("#idioma"), vUsuario = $(".v-usuario");
  const traducir = () => {
    const t = IDIOMAS[idioma.value];
    vUsuario.lang = idioma.value === "zh" ? "zh-Hans" : idioma.value;
    vUsuario.dir = idioma.value === "ar" ? "rtl" : "ltr";
    CLAVES.forEach((c, i) => { $(`[data-t="${c}"]`, vUsuario).textContent = t[i]; });
  };
  idioma.addEventListener("change", () => { traducir(); ajustar(); });
  traducir();

  const app = $("#app"), detras = el("div", "detras");
  detras.setAttribute("aria-hidden", "true");
  detras.append(el("div", "paisaje"));
  app.prepend(detras);
  const fondos = $$(".fondos button");
  fondos.forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.fondo) app.dataset.fondo = b.dataset.fondo; else delete app.dataset.fondo;
    fondos.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  }));

  // ---------- 4 · App: modelos, quién trabaja en cada petición ----------
  const diagrama = $(".diagrama"), vivo = $(".vivo output");
  const REPOSO = vivo.textContent;
  const CEREBROS = { central: "Cerebro central", potente: "Cerebro potente", busqueda: "Cerebro búsqueda", imagenes: "Cerebro imágenes", vision: "Cerebro visión" };
  const piezas = (id) => $$(`[data-nodo="${id}"], [data-de="${id}"]`, diagrama);
  let relojes = [];
  function encender(id, texto) {
    $$(".activo", diagrama).forEach((n) => n.classList.replace("activo", "usado"));
    piezas(id).forEach((n) => { n.classList.remove("usado"); n.classList.add("activo"); });
    vivo.textContent = `${CEREBROS[id]} · ${texto}`;
  }
  const pideModelos = $$("#pide-modelos button");
  function reposo() {
    relojes.forEach(clearTimeout);
    $$(".activo, .usado", diagrama).forEach((n) => n.classList.remove("activo", "usado"));
    pideModelos.forEach((x) => x.setAttribute("aria-pressed", "false"));
    diagrama.classList.remove("en-marcha");
    vivo.textContent = REPOSO;
  }
  pideModelos.forEach((b) => b.addEventListener("click", () => {
    reposo();
    b.setAttribute("aria-pressed", "true");
    diagrama.classList.add("en-marcha");
    const va = b.dataset.va, guion = [["central", "analizando…", 1300]];
    // la foto se mira antes de nada; lo demás lo reparte el central
    if (va === "vision") guion.unshift(["vision", "mirando la foto…", 2000]);
    else if (va) guion.push([va, "trabajando…", 2400]);
    guion.push(["central", "escribiendo…", 1500]);
    let t = 0;
    relojes = guion.map(([id, texto, dura]) => { const r = setTimeout(encender, t, id, texto); t += dura; return r; });
    relojes.push(setTimeout(() => {
      $$(".activo", diagrama).forEach((n) => n.classList.replace("activo", "usado"));
      diagrama.classList.remove("en-marcha");
      vivo.textContent = "Mensaje terminado: en negro, los cerebros que han trabajado.";
    }, t), setTimeout(reposo, t + 6000));
  }));

  // ---------- 4 · App: permisos, mismas decisiones que toma VERITY ----------
  const PEDIDOS = {
    guardar: { permiso: "guardar", archivo: true, herramienta: "escribir", resumen: "Escribir Documentos\\resumen.docx", motivo: "fuera de tu carpeta de trabajo", hecho: "Guardado en Documentos." },
    calculadora: { permiso: "ejecutar", herramienta: "ejecutar", resumen: "Ejecutar: calc.exe", motivo: "ejecuta un comando", hecho: "Calculadora abierta." },
    apagar: { permiso: "ejecutar", peligroso: true, resumen: "Ejecutar: shutdown /s /t 0", motivo: "comando peligroso: contiene «shutdown»", hecho: "En tu PC, se apagaría. Aquí es solo una demostración." },
    instalar: { permiso: "ejecutar", contrasena: true, resumen: "Ejecutar: winget install VideoLAN.VLC", motivo: "instala o configura software (pide tu contraseña)", hecho: "Con tu contraseña, se instalaría VLC." },
  };
  const NOMBRES = { guardar: "Guardar archivos en una máquina", ejecutar: "Ejecutar archivos en una máquina" };
  const permisos = Object.fromEntries($$("[data-permiso]").map((i) => [i.dataset.permiso, i]));
  const respuesta = $("#respuesta"), vacio = $(".vacio", respuesta), pidePermisos = $$("#pide-permisos button");
  function tarjeta({ titulo, resumen, motivo, peligroso, botones = [], fin }) {
    const c = el("div", `permiso entra${peligroso ? " peligroso" : ""}`);
    c.append(el("p", "p-titulo", titulo), el("p", "p-resumen", resumen));
    if (motivo) c.append(el("p", "", motivo));
    if (fin) c.append(el("p", "p-fin", fin));
    if (botones.length) {
      const fila = el("p", "p-botones");
      for (const [texto, clase, final] of botones) {
        const b = el("button", `boton chico ${clase}`, texto);
        b.type = "button";
        b.addEventListener("click", () => {
          const f = el("p", "p-fin", final);
          f.tabIndex = -1;
          fila.replaceWith(f);
          f.focus({ preventScroll: true });
        });
        fila.append(b);
      }
      c.append(fila);
    }
    respuesta.replaceChildren(c);
  }
  function pedir(cual) {
    const p = PEDIDOS[cual];
    if (!permisos[p.permiso].checked) {
      return tarjeta({ titulo: "No puedo: lo tienes bloqueado", resumen: p.resumen, motivo: `«${NOMBRES[p.permiso]}» está desactivado en Permisos de la IA.` });
    }
    if (p.archivo && permisos.espacio.checked) {
      return tarjeta({ titulo: "Cambios pendientes (1)", resumen: p.resumen, motivo: "Preparado aparte: no toca tu disco hasta que lo apruebes.",
        botones: [["Aprobar", "si", p.hecho], ["Descartar", "no", "Descartado: tu disco sigue igual."]] });
    }
    if (permisos.auto.checked && !p.peligroso && !p.contrasena) {
      return tarjeta({ titulo: "Hecho sin preguntar (modo automático)", resumen: p.resumen, fin: p.hecho });
    }
    const botones = [["Permitir", "si", p.hecho]];
    if (!p.peligroso && !p.contrasena) botones.push([`Permitir siempre «${p.herramienta}» en este chat`, "siempre", `${p.hecho} En este chat ya no volveré a preguntarlo.`]);
    botones.push(["Denegar", "no", "Denegado: no se ha hecho nada."]);
    tarjeta({ titulo: p.peligroso ? "Acción PELIGROSA: ¿la permites?" : "VERITY quiere hacer esto en tu PC", resumen: p.resumen, motivo: `Motivo: ${p.motivo}`, peligroso: p.peligroso, botones });
  }
  let ultimo = null;
  pidePermisos.forEach((b) => b.addEventListener("click", () => {
    ultimo = b.dataset.hace;
    pidePermisos.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    pedir(ultimo);
  }));
  // al cambiar un permiso se vuelve a ver qué pasaría con lo último que se pidió
  Object.values(permisos).forEach((i) => i.addEventListener("change", () => { if (ultimo) pedir(ultimo); }));

  // ---------- 5 · El ordenador ----------
  const postits = $$(".postit"), calc = $(".calculadora"), permisoCalc = $("#permiso-calc");
  function reiniciarCalc() {
    calc.hidden = true;
    $(".p-botones", permisoCalc).hidden = false;
    $(".p-fin", permisoCalc).hidden = true;
  }
  postits.forEach((b) => b.addEventListener("click", () => {
    callar();
    reiniciarCalc();
    postits.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    $$(".demo").forEach((d) => {
      d.hidden = d.id !== b.getAttribute("aria-controls");
      d.classList.toggle("entra", !d.hidden);
    });
  }));
  $$(".p-botones button", permisoCalc).forEach((b) => b.addEventListener("click", () => {
    const si = b.classList.contains("si"), fin = $(".p-fin", permisoCalc);
    $(".p-botones", permisoCalc).hidden = true;
    fin.textContent = si ? "Hecho, con tu permiso." : "Denegado: no se ha hecho nada.";
    fin.hidden = false;
    calc.hidden = !si;
    calc.classList.add("entra");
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
    const x = i % 4 ? 42 + r(2) * 18 : (i % 8 ? 96.5 : 0.8) + r(2) * 2;
    if (i % 4 === 0) c.classList.add("borde");
    c.style.cssText = `left:${x.toFixed(1)}%;top:${(r(3) * (i % 4 ? 50 : 76)).toFixed(1)}%;width:${(i % 3 ? lado * 1.6 : lado).toFixed(2)}rem;height:${(i % 3 ? lado * 0.7 : lado).toFixed(2)}rem;`
      + `background:${COLORES[i % 4]};--r:${Math.round(r(4) * 180)}deg;--t:${(1.1 + r(5) * 1.4).toFixed(2)}s;--d:${(r(6) * 0.5).toFixed(2)}s`;
    confeti.append(c);
  }

  // ---------- Volver a empezar: todo como al principio, para quien venga después ----------
  function reiniciar() {
    vistas.clear();
    secciones.forEach((s) => s.classList.remove("visto"));
    verSeccion(0);
    $$(".cuerpo").forEach((c) => c.reiniciar());
    elegirPublico(0);
    $$("input[type=checkbox]").forEach((i) => { i.checked = i.defaultChecked; });
    nombre.value = "";
    pintarNombre();
    avatar.dataset.cara = 0;
    idioma.value = "es";
    traducir();
    modo.value = "MEDIUM";
    pintarModo();
    fondos[0].click();
    ramas[1].disabled || ramas[1].click();
    reposo();
    ultimo = null;
    pidePermisos.forEach((x) => x.setAttribute("aria-pressed", "false"));
    respuesta.replaceChildren(vacio);
    postits[0].click();
  }

  colocar(0);
  verSeccion(0);
  ajustar();
  verRama();
  document.fonts?.ready.then(ajustar);
})();
