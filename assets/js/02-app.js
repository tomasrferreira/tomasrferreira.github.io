/* APP
   O painel em C (língua e tema), a barra e o menu, os vídeos dos
   projetos, os casos de estudo e copiar o email. As peças que funcionam (planta, rondas, voos, SVG) estão em
   03-brinquedos.js. */

(function(){
  "use strict";

  var raiz = document.documentElement;
  var semMovimento = matchMedia("(prefers-reduced-motion: reduce)");
  var comRato = matchMedia("(hover: hover) and (pointer: fine)");
  var ligacao = navigator.connection || {};
  var poupar = !!ligacao.saveData || /2g/.test(ligacao.effectiveType || "");

  var TEXTOS = {
    pt: {
      menuAbrir: "Abrir o menu", menuFechar: "Fechar o menu",
      copiado: "Email copiado", copiarFalhou: "Não foi possível copiar. O email é tomas.r.ferreira@hotmail.com",
      claro: "CLARO", escuro: "ESCURO",
      paraEscuro: "Mudar a página para o tema escuro", paraClaro: "Mudar a página para o tema claro",
      paraOutraLingua: "Mudar a página para inglês"
    },
    en: {
      menuAbrir: "Open menu", menuFechar: "Close menu",
      copiado: "Email copied", copiarFalhou: "Couldn't copy the address. The email is tomas.r.ferreira@hotmail.com",
      claro: "LIGHT", escuro: "DARK",
      paraEscuro: "Switch this page to the dark theme", paraClaro: "Switch this page to the light theme",
      paraOutraLingua: "Switch this page to Portuguese"
    }
  };
  function lingua(){ return window.idioma ? window.idioma.atual() : "pt"; }
  function t(chave){ return TEXTOS[lingua()][chave]; }
  function tocarSemErro(v){ var p = v.play(); if (p && p.catch) p.catch(function(){}); }


  /* ---------- O PAINEL EM C ----------
     Os valores a laranja são botões: .lingua muda a língua do site
     e .tema muda o tema. Há uma versão do código em cada língua
     (data-so-idioma); os botões das duas estão sempre certos. */
  var metasCor = document.querySelectorAll('meta[name="theme-color"]');

  function rotularPainel(){
    var escuro = raiz.getAttribute("data-tema") === "escuro";
    document.querySelectorAll('[data-mexe="tema"]').forEach(function(b){
      var en = b.closest('[data-so-idioma="en"]') !== null;
      var txt = TEXTOS[en ? "en" : "pt"];
      b.textContent = escuro ? txt.escuro : txt.claro;
      b.setAttribute("aria-label", (escuro ? txt.paraClaro : txt.paraEscuro));
    });
    document.querySelectorAll('[data-mexe="lingua"]').forEach(function(b){
      var en = b.closest('[data-so-idioma="en"]') !== null;
      b.setAttribute("aria-label", TEXTOS[en ? "en" : "pt"].paraOutraLingua);
    });
  }
  function aplicarTema(tema, guardar){
    raiz.setAttribute("data-tema", tema);
    if (guardar){ try { localStorage.setItem("tf-tema", tema); } catch(e){} }
    var fundo = getComputedStyle(raiz).getPropertyValue("--fundo").trim();
    metasCor.forEach(function(m){ m.setAttribute("content", fundo); });
    rotularPainel();
  }
  /* o tema troca de uma vez, como a atribuição que o painel mostra */
  function mudarTema(){
    aplicarTema(raiz.getAttribute("data-tema") === "escuro" ? "claro" : "escuro", true);
  }
  function mudarLingua(nova, origem){
    var tinhaFoco = origem && document.activeElement === origem;
    if (window.idioma) window.idioma.mudar(nova, true);
    /* quem usa o teclado continua no mesmo sítio, na outra versão do código */
    if (tinhaFoco && origem.hasAttribute("data-mexe")){
      var igual = document.querySelector('[data-so-idioma]:not([hidden]) [data-mexe="' + origem.getAttribute("data-mexe") + '"]');
      if (igual) igual.focus();
    }
  }
  document.querySelectorAll("[data-mexe]").forEach(function(b){
    b.addEventListener("click", function(){
      b.classList.remove("valor--convite");
      if (b.getAttribute("data-mexe") === "tema") mudarTema();
      else mudarLingua(lingua() === "en" ? "pt" : "en", b);
    });
  });
  document.querySelectorAll("button[data-idioma]").forEach(function(b){
    b.addEventListener("click", function(){ mudarLingua(b.getAttribute("data-idioma"), b); });
  });
  /* sem escolha guardada, acompanha o sistema */
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function(e){
    var guardado = null;
    try { guardado = localStorage.getItem("tf-tema"); } catch(err){}
    if (!guardado) aplicarTema(e.matches ? "escuro" : "claro", false);
  });
  document.addEventListener("idioma", function(){ rotularPainel(); rotularMenu(); });


  /* ---------- BARRA DO TOPO E MENU ---------- */
  var barra = document.querySelector("[data-topo]");
  var botaoMenu = document.querySelector("[data-menu]");
  var nav = document.getElementById("nav");

  function aoScroll(){ barra.classList.toggle("barra--fundo", window.scrollY > 8); }
  addEventListener("scroll", aoScroll, { passive: true });
  aoScroll();

  function menuAberto(){ return barra.classList.contains("barra--menu"); }
  function rotularMenu(){ botaoMenu.setAttribute("aria-label", t(menuAberto() ? "menuFechar" : "menuAbrir")); }
  function menu(abrir){
    barra.classList.toggle("barra--menu", abrir);
    botaoMenu.setAttribute("aria-expanded", String(abrir));
    rotularMenu();
  }
  botaoMenu.addEventListener("click", function(){ menu(!menuAberto()); });
  nav.addEventListener("click", function(e){ if (e.target.closest("a")) menu(false); });
  document.addEventListener("click", function(e){ if (menuAberto() && !e.target.closest("[data-topo]")) menu(false); });
  document.addEventListener("keydown", function(e){
    if (e.key === "Escape" && menuAberto()){ menu(false); botaoMenu.focus(); }
  });

  /* ---------- ENDEREÇO SEM «#» ----------
     As ligações da própria página (barra, menu, «Saltar para o conteúdo»)
     levam à secção sem pôr «#projetos» no endereço, e os casos de estudo
     abrem sem «#caso-plastic»: o endereço fica sempre o do site (pedido do
     Tomás a 2026-12-17). Os links antigos com «#» continuam a funcionar e
     o «#» sai depois de a página carregar. Sem JavaScript, as ligações
     funcionam com o «#» de sempre. */
  function enderecoLimpo(){
    if (!location.hash) return;
    try { history.replaceState(history.state, "", location.pathname + location.search); } catch(e){}
  }
  document.addEventListener("click", function(e){
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = decodeURIComponent(a.getAttribute("href").slice(1));
    var alvo = id && document.getElementById(id);
    if (!alvo) return;
    e.preventDefault();
    var modo = semMovimento.matches ? "auto" : "smooth";
    if (id === "inicio") window.scrollTo({ top: 0, behavior: modo });
    else alvo.scrollIntoView({ block: "start", behavior: modo });
    /* o próximo Tab continua a partir da secção, como com o «#» */
    if (!alvo.hasAttribute("tabindex")) alvo.setAttribute("tabindex", "-1");
    alvo.focus({ preventScroll: true });
    enderecoLimpo();
  });

  /* secção atual realçada na navegação */
  var ligacoesNav = Array.prototype.slice.call(nav.querySelectorAll("a"));
  if ("IntersectionObserver" in window){
    var espiao = new IntersectionObserver(function(entradas){
      entradas.forEach(function(e){
        if (!e.isIntersecting) return;
        ligacoesNav.forEach(function(a){
          a.setAttribute("aria-current", String(a.getAttribute("href") === "#" + e.target.id));
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["inicio", "projetos", "sobre", "contacto"].forEach(function(id){
      var s = document.getElementById(id);
      if (s) espiao.observe(s);
    });
  }


  /* ---------- VÍDEOS DOS PROJETOS ----------
     Com rato: tocam ao passar o cursor (ou com o foco do teclado) e
     param ao sair. Em ecrãs táteis: tocam quando estão à vista. Só se
     descarregam quando fazem falta. */
  function carregar(v){
    if (!v.getAttribute("src") && v.getAttribute("data-src")) v.src = v.getAttribute("data-src");
  }
  var grupos = Array.prototype.slice.call(document.querySelectorAll("[data-video-grupo]")).map(function(g){
    var videos = Array.prototype.slice.call(g.querySelectorAll("video[data-src]"));
    var principal = videos[0], barraP = g.querySelector(".media__progresso");
    var aTocar = false, pedido = null;

    function progresso(){
      pedido = null;
      if (!aTocar) return;
      if (principal.duration && barraP) barraP.style.setProperty("--p", (principal.currentTime / principal.duration).toFixed(4));
      pedido = requestAnimationFrame(progresso);
    }
    principal.addEventListener("playing", function(){ if (aTocar) g.classList.add("com-imagem"); });
    function tocar(){
      if (aTocar) return;
      aTocar = true;
      g.classList.add("a-tocar");
      videos.forEach(function(v){ v.preload = "auto"; carregar(v); tocarSemErro(v); });
      if (!principal.paused && principal.readyState > 2) g.classList.add("com-imagem");
      if (!pedido) pedido = requestAnimationFrame(progresso);
    }
    function parar(){
      if (!aTocar) return;
      aTocar = false;
      g.classList.remove("a-tocar", "com-imagem");
      videos.forEach(function(v){ v.pause(); });
    }

    if (comRato.matches){
      g.addEventListener("pointerenter", function(e){ if (e.pointerType === "mouse") tocar(); });
      g.addEventListener("pointerleave", parar);
      g.addEventListener("focus", tocar);
      g.addEventListener("blur", parar);
    } else if (!semMovimento.matches && !poupar && "IntersectionObserver" in window){
      new IntersectionObserver(function(e){
        if (e[0].isIntersecting) tocar(); else parar();
      }, { threshold: .6 }).observe(g);
    }
    return { el: g, videos: videos, parar: parar };
  });

  /* quando o projeto se aproxima, pede-se só o início dos vídeos */
  if (comRato.matches && !poupar && "IntersectionObserver" in window){
    var aquecer = new IntersectionObserver(function(entradas){
      entradas.forEach(function(e){
        if (!e.isIntersecting) return;
        grupos.forEach(function(gr){
          if (gr.el !== e.target) return;
          gr.videos.forEach(function(v){ if (v.preload === "none") v.preload = "metadata"; carregar(v); });
        });
        aquecer.unobserve(e.target);
      });
    }, { rootMargin: "300px 0px" });
    grupos.forEach(function(gr){ aquecer.observe(gr.el); });
  }
  document.addEventListener("visibilitychange", function(){
    if (document.hidden) grupos.forEach(function(gr){ gr.parar(); });
  });


  /* ---------- CASOS DE ESTUDO (<dialog>) ---------- */
  var IDS_CASOS = ["caso-plastic", "caso-pvz"];

  function abrirCaso(id, opcoes){
    var d = document.getElementById(id);
    opcoes = opcoes || {};
    if (!d || d.open) return;
    grupos.forEach(function(gr){ gr.parar(); });
    document.dispatchEvent(new CustomEvent("caso-aberto"));
    var videos = d.querySelectorAll("video[data-src]");
    videos.forEach(function(v){ if (v.preload === "none") v.preload = "metadata"; carregar(v); });
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
    d.querySelector(".caso__in").scrollTop = 0;

    if (opcoes.tocar && videos[0]) tocarSemErro(videos[0]);
    else if (id === "caso-plastic" && !semMovimento.matches && !poupar) videos.forEach(tocarSemErro);

    if (opcoes.foco){
      var alvo = document.getElementById(opcoes.foco);
      if (alvo) setTimeout(function(){
        alvo.scrollIntoView({ block: "start", behavior: semMovimento.matches ? "auto" : "smooth" });
        alvo.focus({ preventScroll: true });
      }, 60);
    }
  }

  document.querySelectorAll("[data-abrir]").forEach(function(b){
    b.addEventListener("click", function(){
      abrirCaso(b.getAttribute("data-abrir"), { tocar: b.hasAttribute("data-tocar"), foco: b.getAttribute("data-foco") });
    });
  });
  document.querySelectorAll("dialog.caso").forEach(function(d){
    d.addEventListener("click", function(e){ if (e.target === d) d.close(); });
    d.querySelectorAll("[data-fechar]").forEach(function(b){ b.addEventListener("click", function(){ d.close(); }); });
    d.addEventListener("close", function(){
      d.querySelectorAll("video").forEach(function(v){ v.pause(); });
    });
  });
  /* links antigos: …/#caso-pvz abre o caso; …/#sobre vai à secção (o
     browser trata disso). Depois, o «#» sai do endereço. */
  function casoDoEndereco(){
    var id = location.hash.slice(1);
    if (IDS_CASOS.indexOf(id) !== -1) abrirCaso(id);
  }
  addEventListener("hashchange", function(){ casoDoEndereco(); enderecoLimpo(); });
  casoDoEndereco();
  if (document.readyState === "complete") setTimeout(enderecoLimpo, 0);
  else addEventListener("load", function(){ setTimeout(enderecoLimpo, 0); });

  /* capítulos da demo completa */
  document.querySelectorAll("video[data-capitulos]").forEach(function(v){
    var lista = document.getElementById(v.getAttribute("data-capitulos"));
    if (!lista) return;
    var botoes = Array.prototype.slice.call(lista.querySelectorAll("button[data-t]"));
    botoes.forEach(function(b){
      b.addEventListener("click", function(){
        var tempo = parseFloat(b.getAttribute("data-t"));
        carregar(v);
        function ir(){ v.currentTime = tempo; tocarSemErro(v); }
        if (v.readyState >= 1) ir();
        else { v.preload = "metadata"; v.addEventListener("loadedmetadata", ir, { once: true }); v.load(); }
      });
    });
    v.addEventListener("timeupdate", function(){
      var atual = null;
      botoes.forEach(function(b){ if (v.currentTime + .3 >= parseFloat(b.getAttribute("data-t"))) atual = b; });
      botoes.forEach(function(b){ b.setAttribute("aria-current", String(b === atual)); });
    });
  });


  /* ---------- COPIAR O EMAIL ---------- */
  var aviso = document.querySelector(".aviso"), esperaAviso;
  function avisar(msg){
    aviso.textContent = msg;
    aviso.classList.add("aviso--visivel");
    clearTimeout(esperaAviso);
    esperaAviso = setTimeout(function(){ aviso.classList.remove("aviso--visivel"); }, 2400);
  }
  function copiarAntigo(texto){
    var campo = document.createElement("textarea");
    campo.value = texto; campo.setAttribute("readonly", "");
    campo.style.position = "fixed"; campo.style.opacity = "0";
    document.body.appendChild(campo); campo.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch(e){}
    campo.remove();
    return ok;
  }
  document.querySelectorAll("[data-copiar]").forEach(function(b){
    b.addEventListener("click", function(){
      var texto = b.getAttribute("data-copiar");
      function ok(){
        b.classList.add("email__copiar--feito");
        avisar(t("copiado"));
        setTimeout(function(){ b.classList.remove("email__copiar--feito"); }, 2000);
      }
      function falhou(){ if (copiarAntigo(texto)) ok(); else avisar(t("copiarFalhou")); }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(ok, falhou);
      else falhou();
    });
  });




  /* ---------- arranque ---------- */
  aplicarTema(raiz.getAttribute("data-tema") === "escuro" ? "escuro" : "claro", false);
  rotularMenu();

  /* para quem abre a consola */
  try {
    var en = lingua() === "en";
    console.log("%c" + (en ? "Hi there." : "Olá."), "font:800 22px system-ui;color:#C2410C");
    console.log(en
      ? "This site is plain HTML, CSS and JavaScript, with no frameworks and no build step. The code is at github.com/tomasrferreira/tomasrferreira.github.io, and the waves game is in assets/js/03-brinquedos.js.\n→ tomas.r.ferreira@hotmail.com"
      : "Este site é HTML, CSS e JavaScript, sem frameworks nem compilação. O código está em github.com/tomasrferreira/tomasrferreira.github.io, e o jogo das rondas em assets/js/03-brinquedos.js.\n→ tomas.r.ferreira@hotmail.com");
  } catch(e){}
})();
