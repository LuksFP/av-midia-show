// Parallax e scrub ligados à rolagem, no estilo ScrollTrigger mas sem
// biblioteca: cada alvo tem um progresso 0→1 conforme atravessa a tela e o
// movimento persegue esse progresso com atraso (scrub suave). Só escreve
// variáveis CSS (translate/rotate/scale compõem com as entradas existentes).
// Medidas fora do laço, laço só com alvo perto da tela, e "Pausar animações"
// (.parado) desliga tudo.
//
// v2: caminho maior (no celular era metade e quase não lia), conserto do alvo
// só-horizontal que congelava na primeira posição (o "já aplicou?" só olhava
// Y e escala, então título de seção e serviço paravam de derivar), visor da
// abertura em contra-parallax com o texto, e scroll-reveal da demo.
(() => {
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const html = document.documentElement;
  const parado = () => html.classList.contains("parado");
  const fator = () => (innerWidth < 760 ? 0.8 : 1); // celular: caminho um pouco menor, mas visível
  const clamp = (v) => Math.max(0, Math.min(1, v));

  const itens = [];
  const registrar = (sel, cfg) => $$(sel).forEach((el, i) => {
    if (el.dataset.plx !== undefined) return; // um alvo, um parallax
    const c = typeof cfg === "function" ? cfg(i) : cfg;
    el.dataset.plx = "";
    itens.push({ el, ...c, cur: null, top: 0, alt: 1, ativo: false,
                 aplicadoX: 0, aplicadoY: 0, aplicadoR: 0, aplicadoS: 1 });
  });
  const alt = (i, v) => (i % 2 ? -v : v); // vizinhos em sentidos opostos = profundidade

  registrar(".visor video", { y: -56, s: 1.24 });                    // vídeo anda dentro da moldura
    registrar(".clientes-titulo", { x: -36 });
  registrar(".cabeca .num", { y: -34 });                       // número da seção flutua e gira
  registrar(".cabeca h2", { x: 56 });                                 // título deriva de lado
  registrar(".peca img, .peca video", (i) => ({ y: alt(i, 48), r: alt(i, 1.6) }));
  registrar(".clientes-grade img", (i) => ({ y: alt(i, 18) }));       // logos em duas velocidades
  registrar(".servicos-lista li h3", (i) => ({ x: alt(i, 34) }));
  registrar(".servicos-para", { y: -24 });
  registrar(".demo-cabeca h2", { x: -44 });
  registrar(".demo-ficha", { y: 20, r: -0.8, s: 1.05 });              // ficha e monitor em sentidos opostos
  registrar(".demo-monitor", { y: -28, r: 0.8, s: 1.05 });            // escala cobre a borda do overflow hidden
  registrar(".ingresso, .plano", (i) => ({ y: alt(i, 40), r: alt(i, 1.4) }));
  registrar(".socio img", { y: -64, s0: 1.08, s1: 1 });
  registrar(".equipe-titulo", { x: 48 });
  registrar(".equipe img", (i) => ({ y: alt(i, 44) }));
  registrar(".duvidas-lista details", (i) => ({ x: alt(i, 14) }));
  registrar(".orcamento-texto", { y: -48 });
  registrar(".final h2", { y: -52, s0: 0.9, s1: 1.06 });              // frase final cresce ao chegar
  registrar(".rodape .logo-pecas-rodape", { y: -26 });

  const hero = document.querySelector(".abertura-texto");
  if (hero) hero.dataset.plx = "";
  const visor = document.querySelector(".visor");
  if (visor) visor.dataset.plx = "";
  const secoes = $$("main > section").map((el) => ({ el, cab: el.querySelector(".cabeca"), top: 0, alt: 1, ativo: false }));
  // --vel vai só em quem usa: escrito no <html>, recalculava o estilo da página
  // inteira a cada quadro da rolagem (medido: dobrava o tempo de estilo)
  const inclinam = $$(".topo-logo, .faixa");
  let velAplicada = "";

  // ---------- scroll-reveal da demo (a única seção que entrava seca) ----------
  const revelaveis = $$(".demo-cabeca > *, .demo-mesa");
  revelaveis.forEach((el, i) => {
    el.classList.add("rev2");
    el.style.setProperty("--d2", `${(Math.min(i, 4) * 0.09).toFixed(2)}s`);
  });
  const vigiaRev = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("visto2");
    vigiaRev.unobserve(e.target);
  }), { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });
  revelaveis.forEach((el) => vigiaRev.observe(el));

  // ---------- medidas (fora do laço de rolagem) ----------
  const medir = () => {
    const y = window.AV?.sy ?? scrollY;
    itens.forEach((o) => {
      const r = o.el.getBoundingClientRect();
      o.top = r.top + y - o.aplicadoY;          // desconta o parallax já aplicado
      o.alt = Math.max(1, r.height / (o.aplicadoS || 1));
    });
    secoes.forEach((o) => {
      const r = o.el.getBoundingClientRect();
      o.top = r.top + y; o.alt = Math.max(1, r.height);
    });
  };

  // ---------- laço com scrub suave ----------
  let rodando = false, ultY = window.AV?.sy ?? scrollY, vel = 0;
  const aplicar = (o, p) => {
    const f = fator(), meio = p - 0.5;
    const y = (o.y || 0) * meio * 2 * f, x = (o.x || 0) * meio * 2 * f;
    const r = (o.r || 0) * meio * 2 * f;
    const s = o.s ?? ((o.s0 ?? 1) + ((o.s1 ?? 1) - (o.s0 ?? 1)) * p);
    if (o.cur !== null &&
        Math.abs(x - o.aplicadoX) < 0.05 && Math.abs(y - o.aplicadoY) < 0.05 &&
        Math.abs(r - o.aplicadoR) < 0.01 && Math.abs(s - o.aplicadoS) < 0.0005) return;
    o.aplicadoX = x; o.aplicadoY = y; o.aplicadoR = r; o.aplicadoS = s;
    o.el.style.setProperty("--plx-y", `${y.toFixed(1)}px`);
    o.el.style.setProperty("--plx-x", `${x.toFixed(1)}px`);
    o.el.style.setProperty("--plx-r", `${r.toFixed(2)}deg`);
    o.el.style.setProperty("--plx-s", s.toFixed(4));
  };
  const quadro = () => {
    const y = window.AV?.sy ?? scrollY, vh = innerHeight;
    let mexendo = false;
    if (!parado()) {
      itens.forEach((o) => {
        if (!o.ativo) return;
        const alvo = clamp((vh - (o.top - y)) / (vh + o.alt));
        o.cur = o.cur === null ? alvo : o.cur + (alvo - o.cur) * 0.12;
        if (Math.abs(alvo - o.cur) > 0.0008) mexendo = true; else o.cur = alvo;
        aplicar(o, o.cur);
      });
      secoes.forEach((o) => {
        if (!o.ativo) return;
        const p = clamp((y + vh * 0.85 - o.top) / o.alt);
        if (o.cab) o.cab.style.setProperty("--sec-p", p.toFixed(4)); // só a .cabeca, não a seção toda
        o.el.classList.toggle("sec-ativa", y + vh * 0.5 > o.top && y + vh * 0.5 < o.top + o.alt);
      });
      // abertura: texto fica pra trás e some, visor acelera pra cima (profundidade)
      const p = clamp(y / (vh * 0.9)), f = fator();
      if (hero) {
        hero.style.setProperty("--plx-y", `${(p * 130 * f).toFixed(1)}px`);
        hero.style.setProperty("--plx-s", (1 - p * 0.05).toFixed(4));
        hero.style.opacity = (1 - p * 0.9).toFixed(3);
      }
      if (visor) {
        // vídeo em tela cheia: aproxima devagar ao rolar, sem abrir buraco nas bordas
        visor.style.setProperty("--plx-y", `${(-p * 26 * f).toFixed(1)}px`);
        visor.style.setProperty("--plx-s", (1 + p * 0.07).toFixed(4));
        visor.style.opacity = "1";
      }
      // velocidade da rolagem (decai sozinha) inclina logo e faixas via --vel
      vel += (Math.max(-1, Math.min(1, (y - ultY) / 55)) - vel) * 0.18;
      if (Math.abs(vel) > 0.004) mexendo = true; else vel = 0;
      const v = vel.toFixed(3);
      if (v !== velAplicada) { velAplicada = v; inclinam.forEach((el) => el.style.setProperty("--vel", v)); }
    }
    ultY = y;
    rodando = mexendo;
    if (rodando) requestAnimationFrame(quadro);
  };
  const acordar = () => { if (!rodando && !parado()) { rodando = true; requestAnimationFrame(quadro); } };

  const vigia = new IntersectionObserver((es) => es.forEach((e) => {
    const o = itens.find((i) => i.el === e.target) || secoes.find((i) => i.el === e.target);
    if (!o) return;
    o.ativo = e.isIntersecting;
    e.target.classList.toggle("plx-ativo", e.isIntersecting);
    if (e.isIntersecting) acordar();
  }), { rootMargin: "25% 0px 25% 0px" });
  itens.forEach((o) => vigia.observe(o.el));
  secoes.forEach((o) => vigia.observe(o.el));

  let espera;
  new ResizeObserver(() => { clearTimeout(espera); espera = setTimeout(() => { medir(); acordar(); }, 140); }).observe(document.body);
  addEventListener("scroll", acordar, { passive: true });
  addEventListener("resize", () => { medir(); acordar(); });
  addEventListener("load", () => { medir(); acordar(); });
  // ligar/desligar "Pausar animações" no meio da rolagem
  new MutationObserver(() => { if (parado()) { velAplicada = "0"; inclinam.forEach((el) => el.style.setProperty("--vel", "0")); } else { medir(); acordar(); } })
    .observe(html, { attributes: true, attributeFilter: ["class"] });
  medir();
  acordar();
})();
