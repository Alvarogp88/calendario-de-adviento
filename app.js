(function () {
  "use strict";

  var CLAVE_ABIERTOS = "adviento-abiertos";
  var ZONA = "Europe/Madrid";

  // Orden de las casillas en la rejilla: mezclado, como en los calendarios de verdad.
  // El 24 va al final, con estrella dorada.
  var ORDEN = [7, 15, 2, 20, 11, 4, 18, 9, 23, 1, 13, 6, 21, 16, 3, 10, 19, 5, 14, 22, 8, 12, 17, 24];

  var rejilla = document.getElementById("rejilla");
  var modal = document.getElementById("modal");
  var cartaModal = modal.querySelector(".carta");
  var toast = document.getElementById("toast");
  var galeria = document.getElementById("carta-galeria");
  var galeriaVisor = galeria.querySelector(".galeria-visor");
  var cartaImagen = document.getElementById("carta-imagen");
  var btnAnt = document.getElementById("galeria-ant");
  var btnSig = document.getElementById("galeria-sig");
  var galeriaPie = document.getElementById("galeria-pie");
  var galeriaPuntos = document.getElementById("galeria-puntos");
  var galeriaContador = document.getElementById("galeria-contador");
  var cartaQuiz = document.getElementById("carta-quiz");
  var cartaPapel = document.getElementById("carta-papel");

  var galeriaLista = [];
  var galeriaIndice = 0;
  var galeriaTitulo = "";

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

  function mostrarImagen(indice) {
    if (!galeriaLista.length) return;
    galeriaIndice = (indice + galeriaLista.length) % galeriaLista.length;
    cartaImagen.onerror = function () {
      if (galeriaLista.length <= 1) galeria.hidden = true;
    };
    cartaImagen.src = encodeURI(galeriaLista[galeriaIndice]);
    cartaImagen.alt = galeriaLista.length > 1
      ? galeriaTitulo + " (" + (galeriaIndice + 1) + " de " + galeriaLista.length + ")"
      : galeriaTitulo;

    if (galeriaLista.length > 1) {
      galeriaContador.textContent = (galeriaIndice + 1) + " / " + galeriaLista.length;
      var puntos = galeriaPuntos.children;
      for (var i = 0; i < puntos.length; i++) {
        var activo = i === galeriaIndice;
        puntos[i].classList.toggle("activo", activo);
        if (activo) puntos[i].setAttribute("aria-current", "true");
        else puntos[i].removeAttribute("aria-current");
      }
      var siguiente = new Image();
      siguiente.src = encodeURI(galeriaLista[(galeriaIndice + 1) % galeriaLista.length]);
    }
  }

  function abrirCarta(n, info) {
    document.getElementById("carta-dia").textContent = "Día " + n;
    document.getElementById("carta-titulo").textContent = info.titulo || "Sorpresa";
    document.getElementById("carta-mensaje").textContent = info.mensaje || "";

    var origen = Array.isArray(info.imagenes)
      ? info.imagenes
      : (Array.isArray(info.imagen) ? info.imagen : (info.imagen ? [info.imagen] : []));
    galeriaLista = origen.filter(function (u) {
      return typeof u === "string" && u.trim() && u.indexOf("{{") === -1;
    });
    galeriaTitulo = info.titulo || "Sorpresa";
    galeriaIndice = 0;
    galeriaPuntos.innerHTML = "";

    if (galeriaLista.length > 0) {
      var multiple = galeriaLista.length > 1;
      galeria.classList.toggle("multiple", multiple);
      btnAnt.hidden = !multiple;
      btnSig.hidden = !multiple;
      galeriaPie.hidden = !multiple;
      if (multiple) {
        galeriaLista.forEach(function (_, i) {
          var punto = document.createElement("button");
          punto.type = "button";
          punto.className = "galeria-punto";
          punto.setAttribute("aria-label", "Ir a la foto " + (i + 1));
          punto.addEventListener("click", function () {
            mostrarImagen(i);
          });
          galeriaPuntos.appendChild(punto);
        });
      }
      galeria.hidden = false;
      mostrarImagen(0);
    } else {
      galeria.hidden = true;
      galeria.classList.remove("multiple");
      cartaImagen.removeAttribute("src");
    }

    var textoCarta = typeof info.carta === "string" ? info.carta.trim() : "";
    if (textoCarta && textoCarta.indexOf("{{") === -1) {
      cartaPapel.textContent = textoCarta;
      cartaPapel.hidden = false;
    } else {
      cartaPapel.textContent = "";
      cartaPapel.hidden = true;
    }

    cartaQuiz.innerHTML = "";
    cartaQuiz.hidden = true;
    if (info.cuestionario && Array.isArray(info.cuestionario.preguntas) && info.cuestionario.preguntas.length > 0) {
      montarCuestionario(info.cuestionario);
      cartaQuiz.hidden = false;
    }

    var enlace = document.getElementById("carta-enlace");
    var caja = document.getElementById("carta-medio");
    caja.innerHTML = "";
    caja.hidden = true;
    enlace.hidden = true;
    enlace.classList.remove("secundario");

    // Si el enlace todavía es un hueco {{ASÍ}}, no se muestra nada.
    var url = (info.audio || info.video || info.enlace || "").trim();
    if (url && url.indexOf("{{") === -1) {
      var medio = crearMedio(url, info);
      if (medio) {
        caja.appendChild(medio.elemento);
        caja.hidden = false;
        // Debajo de los reproductores de Drive/YouTube/Spotify, un enlace por si no carga.
        if (medio.externo) {
          enlace.href = url;
          enlace.textContent = "¿No se ve? Ábrelo aquí";
          enlace.classList.add("secundario");
          enlace.hidden = false;
        }
      } else {
        enlace.href = url;
        enlace.textContent = info.textoEnlace || "Abrir sorpresa";
        enlace.hidden = false;
      }
    }

    var modoGrande = Boolean(info.imagenGrande);
    modal.classList.toggle("imagen-grande", modoGrande);
    cartaModal.classList.toggle("imagen-grande", modoGrande);

    modal.hidden = false;
    cartaModal.scrollTop = 0;
    modal.querySelector(".cerrar").focus();
  }

  // ---------- Cuestionario interactivo ----------
  function montarCuestionario(quiz) {
    var preguntas = quiz.preguntas;
    var total = preguntas.length;
    var indice = 0;
    var aciertos = 0;

    function crearCabecera(etiquetaIzq, porcentaje) {
      var cabecera = document.createElement("div");
      cabecera.className = "quiz-cabecera";

      var progreso = document.createElement("span");
      progreso.textContent = etiquetaIzq;

      var marcador = document.createElement("span");
      marcador.textContent = "Aciertos: " + aciertos;

      cabecera.appendChild(progreso);
      cabecera.appendChild(marcador);

      var barra = document.createElement("div");
      barra.className = "quiz-barra";
      var relleno = document.createElement("div");
      relleno.className = "quiz-barra-relleno";
      relleno.style.width = porcentaje + "%";
      barra.appendChild(relleno);

      return { cabecera: cabecera, barra: barra, marcador: marcador, relleno: relleno };
    }

    function pintarPregunta() {
      var p = preguntas[indice];
      var respondida = false;
      cartaQuiz.innerHTML = "";

      var top = crearCabecera("Pregunta " + (indice + 1) + " de " + total, Math.round((indice / total) * 100));
      cartaQuiz.appendChild(top.cabecera);
      cartaQuiz.appendChild(top.barra);

      var titulo = document.createElement("p");
      titulo.className = "quiz-pregunta";
      titulo.textContent = p.pregunta || "";
      cartaQuiz.appendChild(titulo);

      var lista = document.createElement("div");
      lista.className = "quiz-opciones";
      var botones = [];
      var opciones = Array.isArray(p.opciones) ? p.opciones : [];

      opciones.forEach(function (texto, i) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "quiz-opcion";
        btn.textContent = texto;
        btn.addEventListener("click", function () {
          if (respondida) return;
          respondida = true;
          var esCorrecta = i === p.correcta;
          if (esCorrecta) aciertos += 1;

          botones.forEach(function (b, j) {
            b.disabled = true;
            if (j === p.correcta) b.classList.add("correcta");
          });
          if (!esCorrecta) btn.classList.add("incorrecta");

          top.marcador.textContent = "Aciertos: " + aciertos;
          top.relleno.style.width = Math.round(((indice + 1) / total) * 100) + "%";

          var feedback = document.createElement("p");
          feedback.className = "quiz-feedback";
          feedback.textContent = (esCorrecta ? "¡Correcto! " : "¡Casi! ") + (p.comentario || "");
          cartaQuiz.appendChild(feedback);

          var acciones = document.createElement("div");
          acciones.className = "quiz-acciones";
          var siguiente = document.createElement("button");
          siguiente.type = "button";
          siguiente.className = "boton";
          siguiente.textContent = indice + 1 < total ? "Siguiente pregunta →" : "Ver resultado ✨";
          siguiente.addEventListener("click", function () {
            if (indice + 1 < total) {
              indice += 1;
              pintarPregunta();
            } else {
              pintarResultado();
            }
          });
          acciones.appendChild(siguiente);
          cartaQuiz.appendChild(acciones);
        });
        botones.push(btn);
        lista.appendChild(btn);
      });

      cartaQuiz.appendChild(lista);
    }

    function pintarResultado() {
      cartaQuiz.innerHTML = "";
      var top = crearCabecera("¡Completado!", 100);
      cartaQuiz.appendChild(top.cabecera);
      cartaQuiz.appendChild(top.barra);

      var final = quiz.final || {};
      var emoji = "😘";
      var mensaje = final.bajo || "Da igual la nota: me encanta compartir cada día contigo. Mañana llega el gran final.";
      var proporcion = total > 0 ? aciertos / total : 0;
      if (proporcion >= 0.85) {
        emoji = "🏆";
        mensaje = final.alto || "¡Matrícula de honor! Te conoces nuestro diciembre de memoria. Mañana llega la gran sorpresa final.";
      } else if (proporcion >= 0.55) {
        emoji = "💖";
        mensaje = final.medio || "¡Muy bien! Se nota que prestas atención a cada detalle. Mañana te espera la última casilla.";
      }

      var caja = document.createElement("div");
      caja.className = "quiz-resultado";

      var elEmoji = document.createElement("p");
      elEmoji.className = "quiz-emoji";
      elEmoji.setAttribute("aria-hidden", "true");
      elEmoji.textContent = emoji;

      var nota = document.createElement("p");
      nota.className = "quiz-nota";
      nota.textContent = aciertos + " / " + total;

      var resumen = document.createElement("p");
      resumen.className = "quiz-resumen";
      resumen.textContent = mensaje;

      var acciones = document.createElement("div");
      acciones.className = "quiz-acciones";
      var reintentar = document.createElement("button");
      reintentar.type = "button";
      reintentar.className = "boton";
      reintentar.textContent = "Volver a jugar";
      reintentar.addEventListener("click", function () {
        indice = 0;
        aciertos = 0;
        pintarPregunta();
      });
      acciones.appendChild(reintentar);

      caja.appendChild(elEmoji);
      caja.appendChild(nota);
      caja.appendChild(resumen);
      caja.appendChild(acciones);
      cartaQuiz.appendChild(caja);
    }

    pintarPregunta();
  }

  // ---------- Audio y vídeo ----------
  // Devuelve { elemento, externo } o null si el enlace no se puede reproducir dentro.
  function crearMedio(url, info) {
    var limpia = url.split("#")[0].split("?")[0].toLowerCase();
    var tipo = info.tipo || (info.audio ? "audio" : info.video ? "video" : null);
    if (!tipo && /\.(mp3|m4a|aac|ogg|oga|opus|wav)$/.test(limpia)) tipo = "audio";
    if (!tipo && /\.(mp4|m4v|webm|mov)$/.test(limpia)) tipo = "video";

    var m;
    // YouTube: watch?v=, youtu.be/, shorts/, embed/
    if ((m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/))) {
      return { externo: true, elemento: marco("https://www.youtube-nocookie.com/embed/" + m[1] + "?rel=0&playsinline=1", "panoramico") };
    }
    // Google Drive: /file/d/ID/... o ?id=ID
    if (/drive\.google\.com/.test(url) && (m = url.match(/\/file\/d\/([\w-]+)/) || url.match(/[?&]id=([\w-]+)/))) {
      var marcoDrive = marco("https://drive.google.com/file/d/" + m[1] + "/preview", tipo === "audio" ? "" : "panoramico");
      if (tipo === "audio") marcoDrive.style.height = "120px";
      return { externo: true, elemento: marcoDrive };
    }
    // Spotify: canción, playlist, álbum, episodio
    if ((m = url.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|playlist|album|episode|show)\/([A-Za-z0-9]+)/))) {
      var marcoSpotify = marco("https://open.spotify.com/embed/" + m[1] + "/" + m[2], "spotify");
      marcoSpotify.style.height = (m[1] === "track" || m[1] === "episode") ? "152px" : "352px";
      return { externo: true, elemento: marcoSpotify };
    }
    // Archivos subidos al repositorio (por ejemplo ./media/dia5.mp3)
    if (tipo) {
      var el = document.createElement(tipo);
      el.controls = true;
      el.preload = "metadata";
      el.src = url;
      if (tipo === "video") {
        el.setAttribute("playsinline", "");
        if (info.portada) el.poster = info.portada;
      }
      return { externo: false, elemento: el };
    }
    return null;
  }

  function marco(src, clase) {
    var f = document.createElement("iframe");
    f.src = src;
    if (clase) f.className = clase;
    f.setAttribute("allow", "autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write");
    f.setAttribute("allowfullscreen", "");
    f.setAttribute("loading", "lazy");
    f.title = "Reproductor";
    return f;
  }

  // Al cerrar se vacía el reproductor para que deje de sonar.
  function cerrarCarta() {
    modal.hidden = true;
    modal.classList.remove("imagen-grande");
    cartaModal.classList.remove("imagen-grande");
    var caja = document.getElementById("carta-medio");
    caja.innerHTML = "";
    caja.hidden = true;
    cartaQuiz.innerHTML = "";
    cartaQuiz.hidden = true;
    cartaPapel.textContent = "";
    cartaPapel.hidden = true;
    galeriaLista = [];
    galeriaIndice = 0;
    galeria.hidden = true;
    cartaImagen.removeAttribute("src");
  }

  btnAnt.addEventListener("click", function () {
    if (galeriaLista.length > 1) mostrarImagen(galeriaIndice - 1);
  });
  btnSig.addEventListener("click", function () {
    if (galeriaLista.length > 1) mostrarImagen(galeriaIndice + 1);
  });

  var toqueX = 0;
  var toqueY = 0;
  galeriaVisor.addEventListener("touchstart", function (e) {
    if (e.touches.length) {
      toqueX = e.touches[0].clientX;
      toqueY = e.touches[0].clientY;
    }
  }, { passive: true });
  galeriaVisor.addEventListener("touchend", function (e) {
    if (galeriaLista.length > 1 && e.changedTouches.length) {
      var dx = e.changedTouches[0].clientX - toqueX;
      var dy = e.changedTouches[0].clientY - toqueY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        mostrarImagen(dx < 0 ? galeriaIndice + 1 : galeriaIndice - 1);
      }
    }
  }, { passive: true });

  modal.addEventListener("click", function (e) {
    if (e.target.hasAttribute("data-cerrar")) cerrarCarta();
  });
  document.addEventListener("keydown", function (e) {
    if (modal.hidden) return;
    if (e.key === "Escape") cerrarCarta();
    else if (e.key === "ArrowLeft" && galeriaLista.length > 1) mostrarImagen(galeriaIndice - 1);
    else if (e.key === "ArrowRight" && galeriaLista.length > 1) mostrarImagen(galeriaIndice + 1);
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
