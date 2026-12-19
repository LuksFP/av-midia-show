// Camada espacial: céu com estrelas (estica na rolagem rápida, estrela cadente amarela/azul/rosa),
// anéis em volta do visor com os serviços orbitando, emissoras clientes em órbita,
// número de seção com satélite, sinal no orçamento e cursor com satélite.
// Um laço só de requestAnimationFrame, e cada parte só calcula quando está na tela.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const html = document.documentElement;
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const TAU = Math.PI * 2;
  const NS = "http://www.w3.org/2000/svg";

  let W = innerWidth, H = innerHeight;
  let px = 0, py = 0;          // mouse normalizado, -1..1
  let mx = W / 2, my = H / 2;  // mouse em px
  let ultimoY = scrollY, vel = 0;
  let sy = scrollY;            // lido UMA vez por quadro, antes de escrever estilo (ler depois força o Chrome a recalcular a página)
  let parado = false;
  try { parado = localStorage.getItem("ms-parado") === "1"; } catch { /* anônimo */ }

  // ---------- Céu ----------
  // As estrelas são desenhadas UMA vez em 3 camadas (perto/meio/longe). Na rolagem só a
  // transform de cada camada muda (a placa de vídeo move), e o brilho pisca via CSS.
  // Antes era um canvas de tela inteira redesenhado a cada quadro: travava em tela larga.
  const ceu = document.createElement("div");
  ceu.className = "ceu"; ceu.setAttribute("aria-hidden", "true");
  document.body.prepend(ceu);
  const camadas = [0.25, 0.55, 1].map((z, i) => {
    const c = document.createElement("canvas");
    c.className = `ceu-camada ceu-c${i}`;
    ceu.append(c);
    return { c, z };
  });
  const planeta = document.createElement("div");
  planeta.className = "planeta";
  planeta.innerHTML = '<i class="planeta-anel tras"></i><i class="planeta-corpo"></i><i class="planeta-anel frente"></i><i class="planeta-lua"></i>';
  const estrelaAmarela = document.createElement("i");
  estrelaAmarela.className = "estrela-amarela";
  ceu.append(planeta, estrelaAmarela);
  const cadente = document.createElement("i");
  cadente.className = "cadente"; ceu.append(cadente);
  let proximaCadente = performance.now() + 4000;
  const criarCeu = () => {
    // meia resolução (o navegador amplia suave, então a estrela vira um ponto macio)
    // e cada camada ocupa 1/4 da memória da placa; em 2688 px eram ~7 Mpx por camada
    const esc = 0.5;
    const n = Math.round(Math.min(170, (W * H) / (W < 700 ? 8000 : 11000)));
    camadas.forEach(({ c, z }, i) => {
      // altura 2H+120 (a camada começa 60px acima): a mesma faixa de estrelas repetida,
      // pra rolar em loop sem emenda e sobrar margem pro mouse mexer
      const alt = H * 2 + 120;
      c.width = Math.ceil(W * esc); c.height = Math.ceil(alt * esc);
      c.style.width = W + "px"; c.style.height = alt + "px";
      const g = c.getContext("2d");
      g.setTransform(1, 0, 0, 1, 0, 0);
      const qtd = Math.round(n * [0.55, 0.3, 0.15][i]);
      const hh = Math.round(H * esc);
      for (let k = 0; k < qtd; k++) {
        const x = Math.round(Math.random() * W * esc), y = Math.round(Math.random() * H * esc), d = (0.4 + z * 1.5) * 1.6;
        g.globalAlpha = (0.3 + 0.6 * z) * (0.6 + Math.random() * 0.4);
        const sorte = Math.random();  // maioria branca; um pouco de rosa, azul e amarelo
        const cor = sorte < 0.06 ? "#fc1176" : sorte < 0.17 ? "#8fb4ff" : sorte < 0.25 ? "#ffd970" : "#ffffff";
        g.fillStyle = cor;
        // as coloridas saem maiores e com brilho, senão somem no meio das brancas
        const dd = Math.max(1, Math.round((cor === "#ffffff" ? d : d * 1.7) * esc));
        g.shadowBlur = cor === "#ffffff" ? 0 : 4; g.shadowColor = cor;
        g.fillRect(x, y, dd, dd); g.fillRect(x, y + hh, dd, dd); if (y < 60) g.fillRect(x, y + 2 * hh, dd, dd);
      }
    });
  };
  let ultCeu = "";
  const desenharCeu = (t) => {
    const estica = 1 + Math.min(0.35, Math.abs(vel) * 0.006);
    // parado (sem rolar nem mexer o mouse) não reescreve nada: o Chrome nem recompõe
    const chaveCeu = `${sy}|${px.toFixed(3)}|${py.toFixed(3)}|${estica.toFixed(3)}`;
    if (chaveCeu === ultCeu) { if (t && t > proximaCadente) soltarCadente(t); return; }
    ultCeu = chaveCeu;
    for (const { c, z } of camadas) {
      const y = -((sy * z * 0.18) % H) - py * z * 16;
      c.style.transform = `translate3d(${(-px * z * 26).toFixed(1)}px,${y.toFixed(1)}px,0) scaleY(${estica.toFixed(3)})`;
    }
    planeta.style.transform = `translate3d(${(-px * 14).toFixed(1)}px,${(-sy * 0.05 - py * 10).toFixed(1)}px,0)`;
    estrelaAmarela.style.transform = `translate3d(${(-px * 8).toFixed(1)}px,${(-sy * 0.025).toFixed(1)}px,0)`;
    if (t && t > proximaCadente) soltarCadente(t);
  };
  const soltarCadente = (t) => {
    {
      const daEsq = Math.random() < 0.5;
      cadente.style.setProperty("--x", `${daEsq ? -10 : 110}vw`);
      cadente.style.setProperty("--y", `${Math.random() * 45}vh`);
      cadente.style.setProperty("--dx", `${daEsq ? 70 : -70}vw`);
      cadente.style.setProperty("--ang", `${daEsq ? 18 : 162}deg`);
      cadente.style.setProperty("--cor-cadente", ["var(--amarelo)", "var(--azul-claro)", "var(--rosa)"][Math.floor(Math.random() * 3)]);
      cadente.classList.remove("vai"); void cadente.offsetWidth; cadente.classList.add("vai");
      proximaCadente = t + 6000 + Math.random() * 7000;
    }
  };

  // ---------- Anéis em volta do visor ----------
  const abertura = $(".abertura"), visor = $(".visor");
  const svgTras = document.createElementNS(NS, "svg"), svgFrente = document.createElementNS(NS, "svg");
  svgTras.setAttribute("class", "orb-svg orb-tras"); svgFrente.setAttribute("class", "orb-svg orb-frente");
  [svgTras, svgFrente].forEach((s) => { s.setAttribute("aria-hidden", "true"); abertura.append(s); });
  // cada anel: tamanho em relação ao visor, achatamento, inclinação
  const aneis = [
    { k: 0.66, ach: 0.26, inc: -16 },
    { k: 0.84, ach: 0.3, inc: -9 },
    { k: 1.02, ach: 0.22, inc: -22 },
  ];
  aneis.forEach((a) => {
    a.tras = document.createElementNS(NS, "path"); svgTras.append(a.tras);
    a.frente = document.createElementNS(NS, "path"); svgFrente.append(a.frente);
  });
  const nomes = [["Áudio", 0, 0.0], ["Vídeo", 1, 1.3], ["Locução", 2, 2.4], ["Design", 0, 3.4], ["Fotografia", 1, 4.4], ["Motion", 2, 5.4]];
  const astros = nomes.map(([nome, anel, ang], i) => {
    const el = document.createElement("span");
    el.className = "astro"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<i></i>${nome}`;
    abertura.append(el);
    return { el, anel, ang, vel: (anel === 1 ? -1 : 1) * (0.00016 + 0.00005 * (2 - anel)), movel: i > 3 };
  });
  // luas: só um ponto, mais rápidas
  [[0, 2.0], [2, 0.6], [1, 3.9]].forEach(([anel, ang]) => {
    const el = document.createElement("span");
    el.className = "astro lua"; el.setAttribute("aria-hidden", "true"); el.innerHTML = "<i></i>";
    abertura.append(el);
    astros.push({ el, anel, ang, vel: 0.0005 * (anel === 1 ? -1 : 1), movel: false });
  });
  let ultimoAlfa = "", cx = 0, cy = 0, base = 0, aberturaNaTela = true, tiltX = 0, tiltY = 0, aberturaTopo = 0, aberturaAlt = 1, ultimaChave = "";
  const medirVisor = () => {
    const ra = abertura.getBoundingClientRect(), rv = visor.getBoundingClientRect();
    aberturaTopo = ra.top + scrollY; aberturaAlt = ra.height;
    cx = rv.left - ra.left + rv.width / 2;
    cy = rv.top - ra.top + rv.height / 2;
    base = rv.width * (W < 900 ? 0.62 : 0.72);
    [svgTras, svgFrente].forEach((s) => { s.setAttribute("width", ra.width); s.setAttribute("height", ra.height); });
    astros.forEach((a) => { a.el.style.display = W < 600 && a.movel ? "none" : ""; });
  };
  const desenharAneis = (dt) => { return; // hero em tela cheia: anéis desligados
    const sai = Math.min(1, Math.max(0, (sy - aberturaTopo) / (aberturaAlt * 0.8)));  // 0 parado, 1 saiu
    tiltX += (px - tiltX) * 0.05; tiltY += (py - tiltY) * 0.05;
    const abre = 1 + sai * 0.6;
    const giro = 1 + sai * 5 + Math.min(4, Math.abs(vel) * 0.08);
    const alfa = 1 - sai * 0.85;
    const alfaTxt = alfa.toFixed(2);
    if (alfaTxt !== ultimoAlfa) { ultimoAlfa = alfaTxt; svgTras.style.opacity = svgFrente.style.opacity = alfaTxt; }
    // Os caminhos são desenhados UMA vez (tamanho de repouso). Abrir, girar com a rolagem e
    // inclinar com o mouse viram transform no SVG inteiro, que a placa aplica sem repintar.
    // Antes o "d" mudava a cada quadro e o SVG (até 4900x4800 px) era repintado inteiro.
    // Todos os anéis têm o mesmo centro, então girar/escalar o SVG em volta dele dá a mesma figura.
    if (ultimaChave !== `${base}|${cx}|${cy}`) {
      ultimaChave = `${base}|${cx}|${cy}`;
      aneis.forEach((a) => {
        a.rx0 = base * a.k; a.ry0 = a.rx0 * a.ach;
        const g = `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${a.inc})`;
        // y para baixo no SVG: sweep 1 passa por cima (metade de trás), 0 por baixo (frente)
        a.tras.setAttribute("d", `M${-a.rx0} 0A${a.rx0} ${a.ry0} 0 0 1 ${a.rx0} 0`);
        a.frente.setAttribute("d", `M${-a.rx0} 0A${a.rx0} ${a.ry0} 0 0 0 ${a.rx0} 0`);
        a.tras.setAttribute("transform", g); a.frente.setAttribute("transform", g);
      });
      [svgTras, svgFrente].forEach((s) => { s.style.transformOrigin = `${cx}px ${cy}px`; s.style.willChange = "transform"; });
    }
    const giroSvg = tiltX * 5 - sai * 10;
    const tf = `rotate(${giroSvg.toFixed(2)}deg) scale(${abre.toFixed(3)})`;
    if (tf !== svgTras.style.transform) svgTras.style.transform = svgFrente.style.transform = tf;
    aneis.forEach((a) => {
      a.rx = a.rx0 * abre; a.ry = a.ry0 * abre;
      a.rad = ((a.inc + giroSvg) * Math.PI) / 180;
    });
    astros.forEach((s) => {
      s.ang += s.vel * dt * giro;
      const a = aneis[s.anel];
      const ex = Math.cos(s.ang) * a.rx, ey = Math.sin(s.ang) * a.ry;
      const x = cx + ex * Math.cos(a.rad) - ey * Math.sin(a.rad);
      const y = cy + ex * Math.sin(a.rad) + ey * Math.cos(a.rad);
      const prof = Math.sin(s.ang);           // >0 na frente do visor
      const esc = 0.78 + 0.22 * (prof + 1) / 2;
      const z = prof > 0 ? 3 : 0, op = ((prof > 0 ? 1 : 0.5) * alfa).toFixed(2);
      if (s.z !== z) { s.z = z; s.el.style.zIndex = z; }
      if (s.op !== op) { s.op = op; s.el.style.opacity = op; }
      s.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) scale(${esc.toFixed(3)})`;
    });
  };
  new IntersectionObserver(([e]) => { aberturaNaTela = e.isIntersecting; if (aberturaNaTela) acordar(); }).observe(abertura);

  // ---------- Clientes em órbita (só tela larga) ----------
  const secCli = $(".clientes"), lista = $("#clientes");
  let itens = [], trilhas = null, nucleo = null, nomeCli = null, cliNaTela = false, emOrbita = false;
  const ordem = [5, 8, 9];   // quantos em cada trilha, de dentro pra fora
  const trilhaCfg = [{ k: 0.2, vel: 0.00009 }, { k: 0.31, vel: -0.00006 }, { k: 0.415, vel: 0.000045 }];
  const freio = [1, 1, 1];
  const montarOrbita = () => {
    const quer = W >= 900;
    if (quer === emOrbita) return;
    emOrbita = quer;
    if (!quer) {
      secCli.classList.remove("orbital");
      trilhas?.remove(); nucleo?.remove(); nomeCli?.remove(); trilhas = nucleo = nomeCli = null;
      itens.forEach(({ li }) => { li.style.transform = ""; li.style.zIndex = ""; li.style.opacity = ""; });
      itens = [];
      return;
    }
    secCli.classList.add("orbital");
    trilhas = document.createElementNS(NS, "svg"); trilhas.setAttribute("class", "clientes-trilhas"); trilhas.setAttribute("aria-hidden", "true");
    trilhaCfg.forEach(() => trilhas.append(document.createElementNS(NS, "ellipse")));
    secCli.prepend(trilhas);
    nucleo = document.createElement("div"); nucleo.className = "clientes-nucleo"; nucleo.setAttribute("aria-hidden", "true");
    nucleo.innerHTML = "<b>+500</b><span>clientes<br>no ar</span>";
    nomeCli = document.createElement("p"); nomeCli.className = "clientes-nome"; nomeCli.setAttribute("aria-hidden", "true");
    secCli.append(nucleo, nomeCli);
    vigiaVisivel.observe(nucleo);
    const lis = $$("li", lista);
    let i = 0;
    itens = [];
    ordem.forEach((n, t) => {
      for (let j = 0; j < n && i < lis.length; j++, i++) {
        const li = lis[i];
        li.removeAttribute("data-rev"); li.classList.add("visto");  // a órbita já é a entrada (sem transição de entrada brigando com o laço)
        itens.push({ li, t, ang: (j / n) * TAU + t * 0.7 });
        li.onpointerenter = () => { freio[t] = 0; nomeCli.textContent = li.querySelector("img").alt; nomeCli.classList.add("on"); };
        li.onpointerleave = () => { freio[t] = 1; nomeCli.classList.remove("on"); };
      }
    });
  };
  const vel_t = [0, 0, 0];
  let cliW = 0, cliH = 0, cliTopo = 0, ultimoAbre = -1;
  const medirClientes = () => { cliW = secCli.clientWidth; cliH = secCli.clientHeight; cliTopo = secCli.getBoundingClientRect().top + scrollY; trilhaCfg.forEach((c) => { c.rx1 = 0; }); ultimoAbre = -1; };
  const desenharClientes = (dt) => {
    const w = cliW, h = cliH;
    const ccx = w / 2, ccy = h / 2 + 30;
    const p = (H - (cliTopo - sy)) / (H + h);       // 0 entrando, 1 saindo
    const abre = Math.min(1, Math.max(0.35, p * 2.2));
    const ells = trilhas.children;
    // trilhas desenhadas abertas UMA vez; o "abrir" da entrada é scale no SVG (sem repintar)
    trilhaCfg.forEach((c, t) => {
      vel_t[t] += (c.vel * freio[t] - vel_t[t]) * 0.08;
      if (!c.rx1) {
        c.rx1 = w * c.k; c.ry1 = Math.min(c.rx1 * 0.5, (h - 150) / 2 * (t + 1) / 3 + 40);
        ells[t].setAttribute("cx", ccx); ells[t].setAttribute("cy", ccy);
        ells[t].setAttribute("rx", c.rx1); ells[t].setAttribute("ry", c.ry1);
        trilhas.style.transformOrigin = `${ccx}px ${ccy}px`; trilhas.style.willChange = "transform";
      }
      c.rx = c.rx1 * abre; c.ry = c.ry1 * abre;
    });
    if (Math.abs(abre - ultimoAbre) > 0.0005) { ultimoAbre = abre; trilhas.style.transform = `scale(${abre.toFixed(4)})`; }
    itens.forEach((it) => {
      it.ang += vel_t[it.t] * dt * (1 + Math.min(3, Math.abs(vel) * 0.05));
      const c = trilhaCfg[it.t];
      const x = ccx + Math.cos(it.ang) * c.rx, y = ccy + Math.sin(it.ang) * c.ry;
      const prof = Math.sin(it.ang);
      const esc = 0.82 + 0.18 * (prof + 1) / 2;
      const z = prof > 0 ? 5 : 2;
      if (it.z !== z) { it.z = z; it.li.style.zIndex = z; }
      const tf = `translate3d(${(x - 62).toFixed(1)}px,${(y - 37).toFixed(1)}px,0) scale(${esc.toFixed(3)})`;
      if (tf !== it.tf) { it.tf = tf; it.li.style.transform = tf; }
    });
  };
  new IntersectionObserver(([e]) => { cliNaTela = e.isIntersecting; if (cliNaTela) acordar(); }, { rootMargin: "0px" }).observe(secCli);  // margem 0: com 100px o laço girava no topo da página com a seção ainda fora da tela

  // ---------- Sinal no orçamento ----------
  const orc = $(".orcamento-texto");
  const sinal = document.createElement("div");
  sinal.className = "sinal"; sinal.setAttribute("aria-hidden", "true");
  sinal.innerHTML = "<span></span><span></span><span></span>";
  sinal.style.willChange = "rotate";
  orc.prepend(sinal);
  const secOrc = $(".orcamento");
  let orcTopo = 0, orcAlt = 1;

  // ---------- Animações infinitas só na tela ----------
  // satélites dos números, anéis do sinal e ondas do "+500" (regra no fim do orbita.css)
  const vigiaVisivel = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("orb-visivel", e.isIntersecting)), { rootMargin: "80px" });
  $$(".cabeca .num, .orcamento .num").forEach((el) => vigiaVisivel.observe(el));
  vigiaVisivel.observe(sinal);

  // ---------- Cursor com satélite ----------
  let mira = null, ponto = null, ax = mx, ay = my;
  if (mouse) {
    mira = document.createElement("div"); mira.className = "mira"; mira.setAttribute("aria-hidden", "true");
    mira.innerHTML = '<span class="mira-anel"></span><span class="mira-orbita"></span><span class="mira-txt">som</span>';
    ponto = document.createElement("div"); ponto.className = "mira-ponto"; ponto.setAttribute("aria-hidden", "true");
    document.body.append(mira, ponto);
    document.addEventListener("pointerover", (e) => {
      const el = e.target;
      mira.classList.toggle("som", !!el.closest(".peca-video"));
      mira.classList.toggle("alvo", !el.closest(".peca-video") && !!el.closest("a, button, summary, select, input, textarea, label, [role=tab], .clientes-grade li"));
      mira.classList.toggle("claro", !!el.closest(".pacotes, .form, .cupom-ingresso"));
    });
    document.addEventListener("pointerleave", () => { mira.classList.remove("on"); ponto.classList.remove("on"); });
  }
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    mx = e.clientX; my = e.clientY;
    px = (mx / W) * 2 - 1; py = (my / H) * 2 - 1;
    if (mira) { mira.classList.add("on"); ponto.classList.add("on"); }
  }, { passive: true });

  // ---------- Botão de pausar (rodapé) ----------
  const pausar = document.createElement("button");
  pausar.type = "button"; pausar.className = "pausar";
  const rotulo = () => { pausar.innerHTML = `<i></i>${parado ? "Animações pausadas · ligar" : "Pausar animações"}`; pausar.setAttribute("aria-pressed", String(parado)); };
  pausar.addEventListener("click", () => {
    parado = !parado; html.classList.toggle("parado", parado); rotulo();
    try { localStorage.setItem("ms-parado", parado ? "1" : "0"); } catch { /* anônimo */ }
    if (!parado) { dormindo = false; t0 = performance.now(); requestAnimationFrame(quadro); }
  });
  rotulo(); html.classList.toggle("parado", parado);
  $(".rodape-fim")?.before(pausar);

  // ---------- Laço ----------
  let t0 = performance.now();
  const quadro = (t) => {
    const dt = Math.min(50, t - t0); t0 = t;
    sy = window.AV?.sy ?? scrollY;
    const dy = sy - ultimoY; ultimoY = sy;
    vel += (dy - vel) * 0.2;
    let miraAndando = false;
    if (mira && (Math.abs(mx - ax) > 0.3 || Math.abs(my - ay) > 0.3 || mouseMexeu)) {
      ax += (mx - ax) * 0.18; ay += (my - ay) * 0.18;
      mira.style.transform = `translate3d(${ax.toFixed(1)}px,${ay.toFixed(1)}px,0)`;
      ponto.style.transform = `translate3d(${mx}px,${my}px,0)`;
      miraAndando = true;
    }
    mouseMexeu = false;
    if (parado) { desenharCeu(0); if (aberturaNaTela) desenharAneis(0); if (cliNaTela && emOrbita) desenharClientes(0); return; }
    desenharCeu(t);
    if (aberturaNaTela) desenharAneis(dt);
    if (cliNaTela && emOrbita) desenharClientes(dt);
    const roTop = orcTopo - sy;
    // rotate direto + camada própria: a variável --giro recalculava os filhos e repintava o círculo
    if (roTop < H && roTop > -orcAlt) sinal.style.rotate = `${((H - roTop) * 0.08).toFixed(1)}deg`;
    // Dorme quando nada pede quadro: visor e clientes fora da tela, sem rolar, sem mouse.
    // Rolagem, mouse ou uma das duas seções voltando pra tela acordam (acordar()).
    const ocupado = aberturaNaTela || (cliNaTela && emOrbita) || miraAndando || Math.abs(vel) > 0.05;
    if (!document.hidden && ocupado) requestAnimationFrame(quadro); else dormindo = true;
  };
  let dormindo = false, mouseMexeu = false;
  const acordar = () => { if (dormindo && !parado && !document.hidden) { dormindo = false; t0 = performance.now(); requestAnimationFrame(quadro); } };
  addEventListener("scroll", acordar, { passive: true });
  addEventListener("pointermove", () => { mouseMexeu = true; acordar(); }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !parado) { dormindo = false; t0 = performance.now(); requestAnimationFrame(quadro); } });

  const medirTopos = () => {
    medirVisor(); if (emOrbita) medirClientes();
    orcTopo = secOrc.getBoundingClientRect().top + scrollY; orcAlt = secOrc.offsetHeight;
  };
  const medir = () => { W = innerWidth; H = innerHeight; criarCeu(); montarOrbita(); medirTopos(); };
  // o portfólio preso muda a altura da página depois do load: remede de tempos em tempos
  new ResizeObserver(() => { clearTimeout(espera2); espera2 = setTimeout(medirTopos, 150); }).observe(document.body);
  let espera2;
  let espera;
  addEventListener("resize", () => { clearTimeout(espera); espera = setTimeout(medir, 120); });
  addEventListener("load", medirTopos);
  medir();
  requestAnimationFrame(quadro);
  // parado: redesenha só quando rola (o céu acompanha a rolagem mesmo sem animar)
  addEventListener("scroll", () => { if (parado) requestAnimationFrame(quadro); }, { passive: true });
})();
