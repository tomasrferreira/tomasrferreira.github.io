/* BRINQUEDOS
   As peças que funcionam dentro da página:
     1. a planta dos camarotes do Plastic Dining Club;
     2. as rondas do Plants vs. Zombies, com os números do wave.c;
     3. a pesquisa em largura da rede de voos;
     4. o conversor de SVG, que pinta píxel a píxel.
   Os textos destas peças são criados ou mudados aqui, por isso têm as
   duas línguas aqui mesmo (o resto do site usa data-en, no HTML). */

(function(){
  "use strict";

  var raiz = document.documentElement;
  function lingua(){ return window.idioma ? window.idioma.atual() : "pt"; }

  var TEXTOS = {
    pt: {
      plantaEscolha: "Escolha um camarote",
      plantaNota: "No site, a planta fica ao lado do botão do WhatsApp.",

      comecar: "Começar a ronda 1",
      decorrer: "Ronda {n} a decorrer",
      pausa: "Em pausa",
      outraVez: "Jogar outra vez",
      faixaRonda: "Ronda {n}",
      faixaEnorme: "Aí vem uma ronda enorme",
      faixaFinal: "Ronda final",
      ganhou: "Aguentou as cinco rondas!",
      perdeu: "Perdeu: a linha {n} já não tinha corta-relva",

      voosInicio: "Escolha o aeroporto de partida.",
      voosDestino: "Partida: {nome}. Agora escolha o destino.",
      voosAProcurar: "À procura do caminho de {de} para {para}…",
      voosDireto: "Voo direto.",
      voosEscalas: "{v} voos, {e} {escalas}.",
      escala: "escala", escalas: "escalas",
      voosVisitados: " A pesquisa visitou {n} aeroportos.",
      voosNota: "rotas de exemplo",

      svgValor: "{n} por {n} píxeis"
    },
    en: {
      plantaEscolha: "Pick a booth",
      plantaNota: "On the site, the plan sits next to the WhatsApp button.",

      comecar: "Start wave 1",
      decorrer: "Wave {n} in progress",
      pausa: "Paused",
      outraVez: "Play again",
      faixaRonda: "Wave {n}",
      faixaEnorme: "A huge wave is coming",
      faixaFinal: "Final wave",
      ganhou: "You survived all five waves!",
      perdeu: "Game over: lane {n} had no lawnmower left",

      voosInicio: "Pick the departure airport.",
      voosDestino: "Departing from {nome}. Now pick the destination.",
      voosAProcurar: "Searching for a path from {de} to {para}…",
      voosDireto: "Direct flight.",
      voosEscalas: "{v} flights, {e} {escalas}.",
      escala: "stop", escalas: "stops",
      voosVisitados: " The search visited {n} airports.",
      voosNota: "example routes",

      svgValor: "{n} by {n} pixels"
    }
  };
  function t(chave, valores){
    var s = TEXTOS[lingua()][chave];
    if (valores) Object.keys(valores).forEach(function(k){ s = s.split("{" + k + "}").join(valores[k]); });
    return s;
  }
  var aoMudarLingua = [];
  document.addEventListener("idioma", function(){ aoMudarLingua.forEach(function(f){ f(); }); });
  function lista(sel, el){ return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }


  /* ============ 1. PLANTA DOS CAMAROTES ============
     Os dados de cada camarote estão no próprio botão (data-nome,
     data-cap, data-min e as versões data-en-…), como no site do Plastic. */
  (function(){
    var sala = document.querySelector(".planta__sala");
    if (!sala) return;
    var nome = document.querySelector(".planta__nome");
    var cap = document.querySelector(".planta__cap");
    var min = document.querySelector(".planta__min");
    var botoes = lista(".cam", sala);
    var escolhido = null;

    function mostrar(){
      botoes.forEach(function(b){ b.setAttribute("aria-pressed", String(b === escolhido)); });
      if (!escolhido){
        nome.textContent = t("plantaEscolha");
        cap.textContent = t("plantaNota");
        min.textContent = "";
        return;
      }
      nome.textContent = escolhido.getAttribute("data-nome");
      cap.textContent = escolhido.getAttribute("data-cap");
      min.textContent = escolhido.getAttribute("data-min");
    }
    botoes.forEach(function(b){
      b.addEventListener("click", function(){ escolhido = escolhido === b ? null : b; mostrar(); });
    });
    aoMudarLingua.push(mostrar);
    mostrar();
  })();


  /* ============ 2. AS RONDAS ============
     Os números são os do src/entities/wave.c do jogo em C (ticks de
     60 Hz): quantos zombies, ticks entre zombies, probabilidade de cone
     e de vara, espera antes do primeiro zombie e pausa depois da ronda.
     O tipo sorteia-se como lá: primeiro a vara, depois o cone. Aqui o
     tempo corre ACELERA vezes mais depressa, para caber numa página. */
  (function(){
    var relvado = document.getElementById("relvado");
    if (!relvado) return;

    var RONDAS = [
      { zombies: 4,  intervalo: 150, cone: 5,  vara: 0,  atraso: 360, pausa: 180, faixa: "" },
      { zombies: 7,  intervalo: 110, cone: 15, vara: 8,  atraso: 120, pausa: 300, faixa: "" },
      { zombies: 12, intervalo: 75,  cone: 50, vara: 16, atraso: 360, pausa: 180, faixa: "faixaEnorme" },
      { zombies: 9,  intervalo: 95,  cone: 25, vara: 12, atraso: 120, pausa: 420, faixa: "" },
      { zombies: 18, intervalo: 60,  cone: 80, vara: 24, atraso: 360, pausa: 180, faixa: "faixaFinal" }
    ];
    var ACELERA = 2.6;
    var VEL_ZOMBIE = 68 / 800;               /* fração do relvado por segundo */
    var VEL_VARA = VEL_ZOMBIE * 22 / 18;     /* POLE_VAULTING_ZOMBIE_SPEED / ZOMBIE_SPEED */
    var VEL_CORTA = 300 / 800;               /* LAWNMOWER_SPEED, num ecrã de 800 px */

    var linhas = lista(".relvado__linha", relvado);
    var cortas = linhas.map(function(l){ return l.querySelector(".corta"); });
    var faixa = relvado.querySelector(".faixa");
    var faixaTxt = faixa.querySelector("span");
    var botao = document.getElementById("rondas-comecar");
    var nRonda = document.getElementById("rondas-n");
    var nTravados = document.getElementById("rondas-travados");
    var linhasTabela = lista("#rondas-tabela .l[data-r]");

    var estado = "parado";                   /* parado, a-jogar, pausa, fim */
    var ronda = 0, porLancar = 0, espera = 0, entreRondas = false;
    var zombies = [], emMarcha = [], usados = [], travados = 0;
    var ultimo = 0, pedido = null, esperaFaixa = null;
    var foraDeVista = false;

    function largura(){ return relvado.clientWidth; }
    function casa(){ return linhas[0].querySelector(".casa").offsetWidth; }

    function textoBotao(){
      if (estado === "parado") botao.textContent = t("comecar");
      else if (estado === "fim") botao.textContent = t("outraVez");
      else if (estado === "pausa") botao.textContent = t("pausa");
      else botao.textContent = t("decorrer", { n: ronda });
      botao.disabled = estado === "a-jogar" || estado === "pausa";
    }
    function mostrarFaixa(texto, ms){
      faixaTxt.textContent = texto;
      faixa.classList.add("faixa--ve");
      clearTimeout(esperaFaixa);
      esperaFaixa = setTimeout(function(){ faixa.classList.remove("faixa--ve"); }, ms || 1600);
    }
    function acender(r){
      linhasTabela.forEach(function(l){ l.classList.toggle("l--agora", Number(l.getAttribute("data-r")) === r); });
      nRonda.textContent = r;
    }

    function comecarRonda(n){
      var cfg = RONDAS[n - 1];
      ronda = n;
      porLancar = cfg.zombies;
      espera = cfg.atraso;
      entreRondas = false;
      acender(n);
      mostrarFaixa(cfg.faixa ? t(cfg.faixa) : t("faixaRonda", { n: n }));
      textoBotao();
    }

    function lancar(cfg){
      var sorte = Math.floor(Math.random() * 100);
      var tipo = sorte < cfg.vara ? "vara" : (sorte < cfg.vara + cfg.cone ? "cone" : "normal");
      var linha = Math.floor(Math.random() * linhas.length);
      var el = document.createElement("span");
      el.className = "zombie" + (tipo === "normal" ? "" : " zombie--" + tipo);
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = '<span class="zombie__corpo"></span><span class="zombie__cabeca"></span>';
      var z = { el: el, linha: linha, p: 1 + 12 / largura(), vel: tipo === "vara" ? VEL_VARA : VEL_ZOMBIE, vida: tipo === "cone" ? 2 : 1 };
      el.style.transform = "translateX(" + (z.p * largura()).toFixed(1) + "px)";
      linhas[linha].appendChild(el);
      zombies.push(z);
    }

    function cair(z, contar){
      if (z.morto) return;
      z.morto = true;
      if (contar){ travados++; nTravados.textContent = travados; }
      z.el.classList.add("zombie--caido");
      setTimeout(function(){ z.el.remove(); }, 400);
    }
    function bater(z){
      if (!z || z.morto || estado !== "a-jogar") return;
      z.vida--;
      if (z.vida > 0){ z.el.classList.remove("zombie--cone"); return; }
      cair(z, true);
    }

    /* um zombie chegou à casa: arranca o corta-relva da linha ou acaba o jogo */
    function chegou(z){
      var l = z.linha;
      var aAndar = emMarcha.some(function(c){ return c.linha === l; });
      if (!usados[l]){
        usados[l] = true;
        emMarcha.push({ linha: l, el: cortas[l], x0: cortas[l].offsetLeft, w: cortas[l].offsetWidth, d: 0 });
        cair(z, false);
      } else if (aAndar){
        cair(z, false);                      /* chegou ao mesmo tempo que outro: o corta-relva ainda lá está */
      } else {
        fim(false, l + 1);
      }
    }

    function fim(ganhou, linhaPerdida){
      estado = "fim";
      if (pedido) cancelAnimationFrame(pedido);
      pedido = null;
      zombies.forEach(function(z){ cair(z, false); });
      mostrarFaixa(ganhou ? t("ganhou") : t("perdeu", { n: linhaPerdida }), 3200);
      textoBotao();
    }

    function limpar(){
      zombies.forEach(function(z){ z.el.remove(); });
      zombies = []; emMarcha = []; usados = linhas.map(function(){ return false; });
      travados = 0; nTravados.textContent = 0;
      cortas.forEach(function(c){ c.classList.remove("corta--usado"); c.style.transform = ""; });
      acender(0);
    }

    function passo(agora){
      pedido = null;
      if (estado !== "a-jogar") return;
      var dt = Math.min(.05, (agora - ultimo) / 1000);
      ultimo = agora;
      var ticks = dt * 60 * ACELERA;
      var L = largura(), C = casa();

      if (entreRondas){
        espera -= ticks;
        if (espera <= 0){
          if (ronda >= RONDAS.length){ fim(true); return; }
          comecarRonda(ronda + 1);
        }
      } else if (porLancar > 0){
        espera -= ticks;
        if (espera <= 0){ lancar(RONDAS[ronda - 1]); porLancar--; espera = RONDAS[ronda - 1].intervalo; }
      } else if (!zombies.some(function(z){ return !z.morto; })){
        entreRondas = true;
        espera = RONDAS[ronda - 1].pausa;
      }

      for (var i = 0; i < zombies.length && estado === "a-jogar"; i++){
        var z = zombies[i];
        if (z.morto) continue;
        z.p -= z.vel * dt;
        z.el.style.transform = "translateX(" + (z.p * L).toFixed(1) + "px)";
        if (z.p * L < C - 10) chegou(z);
      }
      if (estado !== "a-jogar") return;

      /* os corta-relvas em andamento levam tudo o que apanham na linha */
      emMarcha.forEach(function(c){
        c.d += VEL_CORTA * dt;
        var frente = c.x0 + c.d * L + c.w;
        c.el.style.transform = "translateX(" + (c.d * L).toFixed(1) + "px)";
        zombies.forEach(function(z){ if (!z.morto && z.linha === c.linha && z.p * L <= frente) cair(z, false); });
        if (frente > L + 20){ c.el.classList.add("corta--usado"); c.fora = true; }
      });
      emMarcha = emMarcha.filter(function(c){ return !c.fora; });
      zombies = zombies.filter(function(z){ return !z.morto; });

      pedido = requestAnimationFrame(passo);
    }

    function andar(){
      ultimo = performance.now();
      if (!pedido) pedido = requestAnimationFrame(passo);
    }
    function comecar(){
      limpar();
      estado = "a-jogar";
      comecarRonda(1);
      andar();
    }
    botao.addEventListener("click", function(){ if (estado === "parado" || estado === "fim") comecar(); });

    /* toque ou clique: trava o zombie dessa linha mais perto do sítio tocado */
    relvado.addEventListener("pointerdown", function(e){
      if (estado !== "a-jogar") return;
      var r = relvado.getBoundingClientRect();
      var linha = Math.floor((e.clientY - r.top) / (r.height / linhas.length));
      var x = e.clientX - r.left, L = largura(), melhor = null, dist = 38;
      zombies.forEach(function(z){
        if (z.morto || z.linha !== linha) return;
        var d = Math.abs(z.p * L + 15 - x);
        if (d < dist){ dist = d; melhor = z; }
      });
      bater(melhor);
    });
    /* teclado: Enter ou espaço trava o zombie mais perto da casa */
    relvado.addEventListener("keydown", function(e){
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (estado === "parado" || estado === "fim"){ comecar(); return; }
      var alvo = null;
      zombies.forEach(function(z){ if (!z.morto && (!alvo || z.p < alvo.p)) alvo = z; });
      bater(alvo);
    });

    /* pausa quando sai de vista, quando a página fica escondida ou se abre um caso */
    function podeAndar(){ return !foraDeVista && !document.hidden && !document.querySelector("dialog[open]"); }
    function rever(){
      if (estado === "a-jogar" && !podeAndar()){
        estado = "pausa";
        if (pedido) cancelAnimationFrame(pedido);
        pedido = null;
        textoBotao();
      } else if (estado === "pausa" && podeAndar()){
        estado = "a-jogar";
        textoBotao();
        andar();
      }
    }
    if ("IntersectionObserver" in window){
      new IntersectionObserver(function(e){ foraDeVista = !e[0].isIntersecting; rever(); }, { threshold: .35 }).observe(relvado);
    }
    document.addEventListener("visibilitychange", rever);
    document.addEventListener("caso-aberto", function(){ setTimeout(rever, 0); });
    lista("dialog").forEach(function(d){ d.addEventListener("close", rever); });

    aoMudarLingua.push(textoBotao);
    usados = linhas.map(function(){ return false; });
    textoBotao();
  })();


  /* ============ 3. A REDE DE VOOS ============
     Oito aeroportos e rotas de exemplo. A pesquisa é a da função
     bestTravel do projeto de AED (src/Graph.cpp), a pesquisa em largura,
     feita passo a passo: cada passo acende as linhas do excerto ao lado
     que estão a correr. Como lá, marca cada aeroporto como visitado ao
     pô-lo na fila e para assim que vê o destino entre os voos do
     aeroporto que tirou da fila. */
  (function(){
    var caixa = document.getElementById("voos");
    if (!caixa) return;
    var svg = caixa.querySelector("svg");
    var fila = caixa.querySelector(".voos__fila");
    var resposta = caixa.querySelector(".voos__resposta");
    var linhasCodigo = lista("#voos-codigo .l[data-p]");
    var calmo = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
    var NS = "http://www.w3.org/2000/svg";

    var AEROPORTOS = {
      JFK: { x: 40,  y: 70,  pt: "Nova Iorque", en: "New York" },
      LHR: { x: 238, y: 30,  pt: "Londres",     en: "London" },
      CDG: { x: 300, y: 72,  pt: "Paris",       en: "Paris" },
      FRA: { x: 362, y: 38,  pt: "Frankfurt",   en: "Frankfurt" },
      OPO: { x: 190, y: 96,  pt: "Porto",       en: "Porto" },
      MAD: { x: 266, y: 146, pt: "Madrid",      en: "Madrid" },
      LIS: { x: 172, y: 152, pt: "Lisboa",      en: "Lisbon" },
      GRU: { x: 92,  y: 192, pt: "São Paulo",   en: "São Paulo" }
    };
    var ROTAS = [["OPO","LIS"],["OPO","LHR"],["OPO","MAD"],["LIS","JFK"],["LIS","GRU"],
                 ["LHR","JFK"],["LHR","CDG"],["MAD","CDG"],["CDG","FRA"]];
    var vizinhos = {};
    Object.keys(AEROPORTOS).forEach(function(id){ vizinhos[id] = []; });
    ROTAS.forEach(function(r){ vizinhos[r[0]].push(r[1]); vizinhos[r[1]].push(r[0]); });

    function criar(tag, attrs){
      var el = document.createElementNS(NS, tag);
      Object.keys(attrs).forEach(function(k){ el.setAttribute(k, attrs[k]); });
      return el;
    }
    var linhas = ROTAS.map(function(r){
      var a = AEROPORTOS[r[0]], b = AEROPORTOS[r[1]];
      var l = criar("line", { "class": "voos__rota", x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      l.dataset.a = r[0]; l.dataset.b = r[1];
      svg.appendChild(l);
      return l;
    });
    var nos = {};
    Object.keys(AEROPORTOS).forEach(function(id){
      var a = AEROPORTOS[id];
      var g = criar("g", { "class": "voos__aero", transform: "translate(" + a.x + " " + a.y + ")", tabindex: "0", role: "button" });
      g.appendChild(criar("circle", { "class": "voos__alvo", r: 22 }));
      g.appendChild(criar("circle", { "class": "voos__ponto", r: 15 }));
      var txt = criar("text", { "text-anchor": "middle", dy: "4" });
      txt.textContent = id;
      g.appendChild(txt);
      g.addEventListener("click", function(){ escolher(id); });
      g.addEventListener("keydown", function(e){
        if (e.key === "Enter" || e.key === " "){ e.preventDefault(); escolher(id); }
      });
      svg.appendChild(g);
      nos[id] = g;
    });
    var nota = criar("text", { "class": "voos__nota", x: 398, y: 216, "text-anchor": "end" });
    svg.appendChild(nota);

    var origem = null, destino = null;
    var passos = [], mostrados = 0, relogio = null, ritmo = 200;

    function nomeDe(id){ return AEROPORTOS[id][lingua()] + " (" + id + ")"; }
    function liga(l, a, b){ return (l.dataset.a === a && l.dataset.b === b) || (l.dataset.a === b && l.dataset.b === a); }

    /* Graph::bestTravel, passo a passo. Cada passo guarda as linhas do
       excerto que correram (data-p), a fila q, os visitados, o aeroporto
       u que saiu da fila e o voo para w que está a ver. */
    function pesquisar(de, para){
      var visto = {}, anterior = {}, q = [], registo = [];
      function passo(p, u, w, rota){
        var v = {};
        Object.keys(visto).forEach(function(k){ v[k] = true; });
        registo.push({ p: p, q: q.slice(), visto: v, u: u, w: w, rota: rota || null });
      }
      q.push(de); visto[de] = true;                          /* q.push(origin); origin->setVisited(true); */
      passo(["inicio"]);
      while (q.length){                                      /* while (!q.empty()) */
        var u = q.shift();                                   /* u = q.front(); q.pop(); */
        passo(["tirar"], u);
        for (var i = 0; i < vizinhos[u].length; i++){        /* for (auto e: u->getFlights()) */
          var w = vizinhos[u][i];
          if (!visto[w]){                                    /* if (!w->isVisited()) */
            q.push(w); visto[w] = true; anterior[w] = u;
            passo(["voo", "novo"], u, w);
          } else {
            passo(["voo"], u, w);
          }
          if (w === para){                                   /* if (w == destination) return w; */
            var rota = [para];
            while (rota[0] !== de) rota.unshift(anterior[rota[0]]);
            passo(["fim"], u, w, rota);
            return registo;
          }
        }
      }
      return registo;
    }

    function desenhar(){
      var p = mostrados ? passos[mostrados - 1] : null;
      var rota = p && p.rota;
      Object.keys(nos).forEach(function(id){
        var g = nos[id];
        g.classList.toggle("voos__aero--origem", id === origem);
        g.classList.toggle("voos__aero--destino", id === destino);
        g.classList.toggle("voos__aero--visitado", !!(p && p.visto[id]));
        g.classList.toggle("voos__aero--atual", !!(p && !rota && p.u === id));
        g.classList.toggle("voos__aero--no-caminho", !!rota && rota.indexOf(id) !== -1);
        g.setAttribute("aria-label", nomeDe(id));
        g.setAttribute("aria-pressed", String(id === origem || id === destino));
      });
      linhas.forEach(function(l){
        var i = -1;
        if (rota) for (var k = 0; k < rota.length - 1; k++) if (liga(l, rota[k], rota[k + 1])) i = k;
        l.style.transitionDelay = i >= 0 ? (i * 110) + "ms" : "0ms";
        l.classList.toggle("voos__rota--no-caminho", i >= 0);
        l.classList.toggle("voos__rota--a-ver", !!(p && !rota && p.w && liga(l, p.u, p.w)));
      });
      linhasCodigo.forEach(function(l){
        l.classList.toggle("l--agora", !!p && p.p.indexOf(l.getAttribute("data-p")) !== -1);
      });
      fila.textContent = p ? (p.u ? "u = " + p.u + "   " : "") + "q = [" + p.q.join(", ") + "]" : "";
      nota.textContent = t("voosNota");

      if (!origem){ resposta.textContent = t("voosInicio"); return; }
      if (!destino){ resposta.textContent = t("voosDestino", { nome: nomeDe(origem) }); return; }
      if (!rota){ resposta.textContent = t("voosAProcurar", { de: origem, para: destino }); return; }
      var voos = rota.length - 1, escalas = voos - 1;
      var resumo = voos === 1 ? t("voosDireto")
        : t("voosEscalas", { v: voos, e: escalas, escalas: escalas === 1 ? t("escala") : t("escalas") });
      resposta.innerHTML = "";
      var b = document.createElement("b");
      b.textContent = rota.join(" → ");
      resposta.appendChild(b);
      resposta.appendChild(document.createElement("br"));
      resposta.appendChild(document.createTextNode(resumo + t("voosVisitados", { n: Object.keys(p.visto).length })));
    }

    function parar(){ clearTimeout(relogio); relogio = null; }
    function avancar(){
      mostrados++;
      desenhar();
      relogio = mostrados < passos.length ? setTimeout(avancar, ritmo) : null;
    }

    function escolher(id){
      parar();
      if (!origem || destino){ origem = id; destino = null; passos = []; mostrados = 0; }
      else if (id === origem){ origem = null; passos = []; mostrados = 0; }
      else {
        destino = id;
        passos = pesquisar(origem, destino);
        if (calmo.matches){ mostrados = passos.length; desenhar(); return; }
        /* a pesquisa mais comprida (GRU para FRA, 26 passos) leva 4 segundos */
        ritmo = Math.max(130, Math.min(280, 4000 / passos.length));
        mostrados = 0;
        avancar();
        return;
      }
      desenhar();
    }
    aoMudarLingua.push(desenhar);
    desenhar();
  })();


  /* ============ 4. O CONVERSOR DE SVG ============
     Lê as formas do desenho da esquerda (o SVG verdadeiro, no HTML) e
     pinta-as na tela da direita píxel a píxel: para o centro de cada
     píxel, a última forma que o contém dá a cor. Sem suavização, como
     num conversor feito à mão. */
  (function(){
    var caixa = document.getElementById("svg");
    if (!caixa) return;
    var original = caixa.querySelector(".svg__original");
    var tela = caixa.querySelector("canvas");
    var ctx = tela.getContext("2d");
    var cursor = caixa.querySelector("input[type=range]");
    var saida = caixa.querySelector("output");
    var TAMANHOS = [6, 8, 12, 16, 24, 32, 48, 64, 128];
    var LADO = 64;                                     /* viewBox 0 0 64 64 */
    cursor.max = TAMANHOS.length - 1;

    function num(el, a){ return parseFloat(el.getAttribute(a)) || 0; }
    function pontos(el){
      var n = el.getAttribute("points").trim().split(/[\s,]+/).map(Number), p = [];
      for (var i = 0; i + 1 < n.length; i += 2) p.push([n[i], n[i + 1]]);
      return p;
    }
    function cor(texto){
      var m = (texto || "").match(/[\d.]+/g);
      return m && m.length >= 3 ? [+m[0], +m[1], +m[2], m.length > 3 ? Math.round(+m[3] * 255) : 255] : null;
    }
    function pertoDoSegmento(x, y, a, b, raio){
      var dx = b[0] - a[0], dy = b[1] - a[1];
      var k = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1);
      k = Math.max(0, Math.min(1, k));
      var px = a[0] + k * dx - x, py = a[1] + k * dy - y;
      return px * px + py * py <= raio * raio;
    }
    function dentroDoPoligono(x, y, p){
      var dentro = false;
      for (var i = 0, j = p.length - 1; i < p.length; j = i++){
        if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) dentro = !dentro;
      }
      return dentro;
    }

    /* cada forma do SVG passa a uma cor e a um teste «este ponto está dentro?» */
    function ler(){
      return lista("*", original).map(function(el){
        var estilo = getComputedStyle(el), tag = el.tagName.toLowerCase();
        var traco = parseFloat(el.getAttribute("stroke-width")) || 1;
        if (tag === "rect"){
          var x = num(el, "x"), y = num(el, "y"), w = num(el, "width"), h = num(el, "height");
          return { cor: cor(estilo.fill), dentro: function(px, py){ return px >= x && px <= x + w && py >= y && py <= y + h; } };
        }
        if (tag === "circle"){
          var cx = num(el, "cx"), cy = num(el, "cy"), r = num(el, "r");
          return { cor: cor(estilo.fill), dentro: function(px, py){ return (px - cx) * (px - cx) + (py - cy) * (py - cy) <= r * r; } };
        }
        if (tag === "ellipse"){
          var ex = num(el, "cx"), ey = num(el, "cy"), rx = num(el, "rx"), ry = num(el, "ry");
          return { cor: cor(estilo.fill), dentro: function(px, py){ var a = (px - ex) / rx, b = (py - ey) / ry; return a * a + b * b <= 1; } };
        }
        if (tag === "polygon"){
          var pg = pontos(el);
          return { cor: cor(estilo.fill), dentro: function(px, py){ return dentroDoPoligono(px, py, pg); } };
        }
        if (tag === "line" || tag === "polyline"){
          var pl = tag === "line" ? [[num(el, "x1"), num(el, "y1")], [num(el, "x2"), num(el, "y2")]] : pontos(el);
          return { cor: cor(estilo.stroke), dentro: function(px, py){
            for (var i = 0; i + 1 < pl.length; i++) if (pertoDoSegmento(px, py, pl[i], pl[i + 1], traco / 2)) return true;
            return false;
          } };
        }
        return null;
      }).filter(function(f){ return f && f.cor; });
    }

    function pintar(){
      var n = TAMANHOS[cursor.value] || 16;
      var formas = ler();
      tela.width = n; tela.height = n;
      var imagem = ctx.createImageData(n, n), d = imagem.data;
      for (var j = 0; j < n; j++){
        for (var i = 0; i < n; i++){
          var x = (i + .5) * LADO / n, y = (j + .5) * LADO / n;
          for (var k = formas.length - 1; k >= 0; k--){
            if (!formas[k].dentro(x, y)) continue;
            var o = (j * n + i) * 4, c = formas[k].cor;
            d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = c[3];
            break;
          }
        }
      }
      ctx.putImageData(imagem, 0, 0);
      saida.textContent = n + " × " + n;
      cursor.setAttribute("aria-valuetext", t("svgValor", { n: n }));
    }
    cursor.addEventListener("input", pintar);
    aoMudarLingua.push(pintar);
    /* as cores vêm do tema: ao trocar de tema, pinta-se outra vez */
    new MutationObserver(function(){ setTimeout(pintar, 30); }).observe(raiz, { attributes: true, attributeFilter: ["data-tema"] });
    pintar();
  })();
})();
