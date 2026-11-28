(function () {
  "use strict";

  var CLAVE_ABIERTOS = "adviento-abiertos";
  var ZONA = "Europe/Madrid";

  // Orden de las casillas en la rejilla: mezclado, como en los calendarios de verdad.
  // El 24 va al final, con estrella dorada.
  var ORDEN = [7, 15, 2, 20, 11, 4, 18, 9, 23, 1, 13, 6, 21, 16, 3, 10, 19, 5, 14, 22, 8, 12, 17, 24];

  var rejilla = document.getElementById("rejilla");
  var modal = document.getElementById("modal");
  var toast = document.getElementById("toast");

  // ---------- Fecha en España ----------
  // ?fecha=2026-12-05 simula ese día (para probar). ?todo=1 desbloquea todo.
  var params = new URLSearchParams(location.search);

  function hoyEnEspana() {
    var simulada = params.get("fecha");
    if (simulada && /^\d{4}-\d{2}-\d{2}$/.test(simulada)) {
      var p = simulada.split("-").map(Number);
      return { anio: p[0], mes: p[1], dia: p[2] };
    }
    var partes = new Intl.DateTimeFormat("en-CA", {
      timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date());
    var r = {};
    partes.forEach(function (x) { r[x.type] = Number(x.value); });
    return { anio: r.year, mes: r.month, dia: r.day };
  }

  // Devuelve hasta qué día (0–24) está desbloqueado.
  function diaDesbloqueado(anioCalendario) {
    if (params.get("todo") === "1") return 24;
    var h = hoyEnEspana();
    if (h.anio > anioCalendario) return 24;
    if (h.anio < anioCalendario || h.mes < 12) return 0;
    return Math.min(h.dia, 24);
  }

  // ---------- Días abiertos (se guardan en el navegador) ----------
  function leerAbiertos() {
    try { return JSON.parse(localStorage.getItem(CLAVE_ABIERTOS)) || []; }
    catch (e) { return []; }
  }
  function guardarAbierto(n) {
    var lista = leerAbiertos();
    if (lista.indexOf(n) === -1) lista.push(n);
    try { localStorage.setItem(CLAVE_ABIERTOS, JSON.stringify(lista)); } catch (e) {}
  }

  // ---------- Interfaz ----------
  var temporizadorToast;
  function avisar(texto) {
    toast.textContent = texto;
    toast.classList.add("visible");
    clearTimeout(temporizadorToast);
    temporizadorToast = setTimeout(function () { toast.classList.remove("visible"); }, 2600);
  }

  function diasQueFaltan(n, anio) {
    var h = hoyEnEspana();
    var hoy = Date.UTC(h.anio, h.mes - 1, h.dia);
    var objetivo = Date.UTC(anio, 11, n);
    return Math.round((objetivo - hoy) / 86400000);
  }

  function abrirCarta(n, info) {
    document.getElementById("carta-dia").textContent = "Día " + n;
    document.getElementById("carta-titulo").textContent = info.titulo || "Sorpresa";
    document.getElementById("carta-mensaje").textContent = info.mensaje || "";

    var img = document.getElementById("carta-imagen");
    if (info.imagen) { img.src = info.imagen; img.alt = info.titulo || ""; img.hidden = false; }
    else { img.hidden = true; img.removeAttribute("src"); }

    var enlace = document.getElementById("carta-enlace");
    if (info.enlace) {
      enlace.href = info.enlace;
      enlace.textContent = info.textoEnlace || "Abrir sorpresa";
      enlace.hidden = false;
    } else { enlace.hidden = true; }

    modal.hidden = false;
    modal.querySelector(".cerrar").focus();
  }

  function cerrarCarta() { modal.hidden = true; }

  modal.addEventListener("click", function (e) {
    if (e.target.hasAttribute("data-cerrar")) cerrarCarta();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !modal.hidden) cerrarCarta();
  });

  function pintar(datos) {
    var anio = Number(datos.anio) || hoyEnEspana().anio;
    var dias = datos.dias || {};
    if (datos.titulo) document.getElementById("titulo").textContent = datos.titulo;
    if (datos.subtitulo) document.getElementById("subtitulo").textContent = datos.subtitulo;
    if (datos.firma) document.getElementById("firma").textContent = datos.firma;

    var limite = diaDesbloqueado(anio);
    var abiertos = leerAbiertos();
    var aviso = document.getElementById("aviso");
    if (limite === 0) {
      var faltan = diasQueFaltan(1, anio);
      aviso.textContent = faltan === 1 ? "¡Mañana empieza! ✨" : "Faltan " + faltan + " días para la primera sorpresa ✨";
    } else if (limite < 24) {
      aviso.textContent = abiertos.indexOf(limite) === -1 ? "Hoy tienes una casilla nueva 🎁" : "Mañana habrá otra sorpresa 💌";
    } else {
      aviso.textContent = "¡Feliz Navidad! 🎄";
    }

    rejilla.innerHTML = "";
    ORDEN.forEach(function (n) {
      var boton = document.createElement("button");
      boton.type = "button";
      boton.className = "casilla";
      if (n === 24) boton.classList.add("grande");
      boton.innerHTML = '<span class="numero">' + n + '</span><span class="lazo" aria-hidden="true">🎀</span>';

      var bloqueada = n > limite;
      var abierta = abiertos.indexOf(n) !== -1 && !bloqueada;
      if (bloqueada) { boton.classList.add("bloqueada"); boton.setAttribute("aria-label", "Día " + n + ", todavía cerrado"); }
      else if (abierta) { boton.classList.add("abierta"); boton.setAttribute("aria-label", "Día " + n + ", ya abierto"); }
      else { boton.setAttribute("aria-label", "Día " + n + ", listo para abrir"); }
      if (n === limite && !abierta) boton.classList.add("hoy");

      boton.addEventListener("click", function () {
        if (n > diaDesbloqueado(anio)) {
          var f = diasQueFaltan(n, anio);
          avisar(f === 1 ? "Paciencia… se abre mañana 😘" : "Paciencia… faltan " + f + " días 😘");
          return;
        }
        guardarAbierto(n);
        boton.classList.remove("hoy");
        boton.classList.add("abierta");
        abrirCarta(n, dias[n] || dias[String(n)] || {});
      });

      rejilla.appendChild(boton);
    });
  }

  // ---------- Corazones de fondo ----------
  (function corazones() {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var capa = document.querySelector(".corazones");
    var simbolos = ["❤", "♡", "❄", "✦"];
    for (var i = 0; i < 18; i++) {
      var s = document.createElement("span");
      s.textContent = simbolos[i % simbolos.length];
      s.style.left = Math.random() * 100 + "%";
      s.style.fontSize = 10 + Math.random() * 16 + "px";
      s.style.animationDuration = 10 + Math.random() * 14 + "s";
      s.style.animationDelay = -Math.random() * 20 + "s";
      capa.appendChild(s);
    }
  })();

  // ---------- Cargar contenido ----------
  fetch("./dias.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(pintar)
    .catch(function () {
      document.getElementById("aviso").textContent =
        "No se pudo cargar dias.json. Si abriste el archivo con doble clic, usa la web publicada o un servidor local.";
      pintar({});
    });

  // Si la página se queda abierta y cambia el día, se actualiza sola.
  var ultimoDia = hoyEnEspana().dia;
  setInterval(function () {
    var d = hoyEnEspana().dia;
    if (d !== ultimoDia) { ultimoDia = d; location.reload(); }
  }, 60000);
})();
