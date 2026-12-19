// Camada espacial: céu com estrelas (estica na rolagem rápida, estrela cadente amarela/azul/rosa),
// carrossel das emissoras clientes empurrado pela rolagem,
// número de seção com satélite, sinal no orçamento e cursor com satélite.
// Um laço só de requestAnimationFrame, e cada parte só calcula quando está na tela.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const html = document.documentElement;
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;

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
  let ultCeu = "", planetaOn = true;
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
    // atrás da abertura ou já fora da tela, o planeta nem existe (a lua dele gira sem parar)
    const vePlaneta = sy > H * 0.5 && sy * 0.05 < H * 0.07 + 320;
    if (vePlaneta !== planetaOn) { planetaOn = vePlaneta; planeta.style.display = vePlaneta ? "" : "none"; }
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

  // ---------- Carrossel dos clientes: quem empurra é a rolagem ----------
  const secCli = $(".clientes"), fileiras = $$("#clientes ul");
  let cliNaTela = false, cliTopo = 0, cliH = 1, cliAnda = [];
  const medirClientes = () => {
    cliTopo = secCli.getBoundingClientRect().top + scrollY; cliH = secCli.offsetHeight;
    const passa = H + cliH;  // quanto se rola enquanto a seção cruza a tela
    cliAnda = fileiras.map((f) => {
      const lista = f.scrollWidth / 2;  // a segunda metade é a cópia
      // anda o bastante pra mostrar a lista inteira, sem disparar nem quase parar
      return Math.min(lista, Math.max(passa * 0.6, Math.min(passa * 1.4, lista - W + f.firstElementChild.offsetWidth)));
    });
  };
  const desenharClientes = () => {
    const p = Math.max(0, Math.min(1, (H - (cliTopo - sy)) / (H + cliH)));  // 0 entrando, 1 saindo
    fileiras.forEach((f, i) => { f.style.transform = `translate3d(${(-cliAnda[i] * (i % 2 ? 1 - p : p)).toFixed(1)}px,0,0)`; });
  };
  new IntersectionObserver(([e]) => { cliNaTela = e.isIntersecting; if (cliNaTela) acordar(); }).observe(secCli);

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
  // satélites dos números, anéis do sinal (regra no fim do orbita.css)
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
      mira.classList.toggle("alvo", !el.closest(".peca-video") && !!el.closest("a, button, summary, select, input, textarea, label, [role=tab], .clientes-fileiras li"));
      mira.classList.toggle("hero", !!el.closest(".abertura") || (!!el.closest(".topo") && sy < H * 0.7));  // na hero, sem satélite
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
    if (!parado) { dormindo = false; requestAnimationFrame(quadro); }
  });
  rotulo(); html.classList.toggle("parado", parado);
  $(".rodape-fim")?.before(pausar);

  // ---------- Laço ----------
  const quadro = (t) => {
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
    if (parado) { desenharCeu(0); if (cliNaTela) desenharClientes(); return; }
    desenharCeu(t);
    if (cliNaTela) desenharClientes();
    const roTop = orcTopo - sy;
    // rotate direto + camada própria: a variável --giro recalculava os filhos e repintava o círculo
    if (roTop < H && roTop > -orcAlt) sinal.style.rotate = `${((H - roTop) * 0.08).toFixed(1)}deg`;
    // Dorme quando nada pede quadro: sem rolar, sem mouse.
    // Rolagem, mouse ou a seção voltando pra tela acordam (acordar()).
    const ocupado = miraAndando || Math.abs(vel) > 0.05;
    if (!document.hidden && ocupado) requestAnimationFrame(quadro); else dormindo = true;
  };
  let dormindo = false, mouseMexeu = false;
  const acordar = () => { if (dormindo && !parado && !document.hidden) { dormindo = false; requestAnimationFrame(quadro); } };
  addEventListener("scroll", acordar, { passive: true });
  addEventListener("pointermove", () => { mouseMexeu = true; acordar(); }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !parado) { dormindo = false; requestAnimationFrame(quadro); } });

  const medirTopos = () => {
    medirClientes(); desenharClientes();
    orcTopo = secOrc.getBoundingClientRect().top + scrollY; orcAlt = secOrc.offsetHeight;
  };
  const medir = () => { W = innerWidth; H = innerHeight; criarCeu(); medirTopos(); };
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
