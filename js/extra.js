// Claquete de entrada, rolagem suave (Lenis), portfólio preso, folha dos pacotes,
// prévia dos serviços e inclinação dos ingressos.
(() => {
  const AV = window.AV;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const html = document.documentElement;
  const toque = matchMedia("(hover: none)").matches;

  // ---------- Rolagem suave ----------
  let lenis = null;
  if (window.Lenis && !toque) {
    lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 1 });
    const loop = (t) => { lenis.raf(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    AV.lenis = lenis;
    // links internos passam pelo Lenis, descontando o topo fixo
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute("href").length < 2) return;
      const alvo = document.querySelector(a.getAttribute("href"));
      if (!alvo) return;
      e.preventDefault();
      lenis.scrollTo(alvo, { offset: -70, duration: 1.3 });
    });
  }

  // ---------- Claquete ----------
  if (html.classList.contains("intro")) {
    lenis?.stop();
    const claq = $("#claquete"), num = $("#claquete-num");
    const passos = [3, 2, 1];
    passos.forEach((n, i) => setTimeout(() => { num.textContent = n; }, 120 + i * 330));
    setTimeout(() => claq.classList.add("bate"), 1100);
    setTimeout(() => {
      claq.classList.add("sai");
      html.classList.remove("intro");      // solta as animações da abertura
      try { sessionStorage.setItem("ms-intro", "1"); } catch { /* anônimo */ }
      lenis?.start();
      document.dispatchEvent(new Event("av:pronto"));
    }, 1450);
    setTimeout(() => claq.remove(), 2500);
  } else {
    document.dispatchEvent(new Event("av:pronto"));
  }

  // ---------- Portfólio preso ----------
  const port = $("#portfolio"), rolo = $("#rolo"), barra = $(".portfolio-barra");
  const podePrender = () => innerWidth >= 900 && !toque && innerHeight >= 620;
  let distancia = 0;
  const medirPortfolio = () => {
    if (!podePrender()) {
      port.classList.remove("preso"); port.style.height = ""; rolo.style.transform = ""; return;
    }
    port.classList.add("preso");
    distancia = Math.max(0, rolo.scrollWidth - innerWidth);
    port.style.height = `${innerHeight + distancia * 1.1}px`;
  };

  // ---------- Pacotes: folha que abre ----------
  const pacotes = $("#pacotes");

  // a folha é um elemento próprio: mexer nela não recalcula a seção inteira
  const folha = document.createElement("div");
  folha.className = "pacotes-folha"; folha.setAttribute("aria-hidden", "true");
  pacotes.prepend(folha);
  // posições medidas fora da rolagem; no laço só entra scrollY (sem ler layout a cada quadro)
  let portTopo = 0, portTotal = 1, pacTopo = 0, ultLado = "", ultCanto = "";
  const medirTopos = () => {
    portTopo = port.getBoundingClientRect().top + scrollY;
    portTotal = Math.max(1, port.offsetHeight - innerHeight);
    pacTopo = pacotes.getBoundingClientRect().top + scrollY;
  };
  const quadro = () => {
    const y = AV.sy;
    if (port.classList.contains("preso")) {
      const p = Math.min(1, Math.max(0, (y - portTopo) / portTotal));
      rolo.style.transform = `translate3d(${-p * distancia}px,0,0)`;
      barra.style.setProperty("--p", p.toFixed(4));
    }
    const k = Math.min(1, Math.max(0, 1 - (pacTopo - y) / innerHeight)); // 0 entrando, 1 no topo
    const larg = innerWidth < 700 ? 12 : 48;
    const lado = `${((1 - k) * larg).toFixed(1)}px`, canto = `${((1 - k) * 56).toFixed(1)}px`;
    if (lado !== ultLado) { ultLado = lado; folha.style.left = folha.style.right = lado; }
    if (canto !== ultCanto) { ultCanto = canto; folha.style.borderRadius = `${canto} ${canto} 0 0`; }
  };
  let esperaTopos;
  new ResizeObserver(() => { clearTimeout(esperaTopos); esperaTopos = setTimeout(() => { medirTopos(); quadro(); }, 120); }).observe(document.body);
  let pedido = false;
  addEventListener("scroll", () => { if (!pedido) { pedido = true; requestAnimationFrame(() => { pedido = false; quadro(); }); } }, { passive: true });
  addEventListener("resize", () => { medirPortfolio(); medirTopos(); quadro(); });
  addEventListener("load", () => { medirPortfolio(); medirTopos(); quadro(); });
  medirPortfolio(); quadro();

  if (toque) return; // o resto é coisa de mouse

  // ---------- Prévia dos serviços ----------
  const previa = $("#previa"), img = previa.querySelector("img");
  const fotos = ["img/port-priscila-480.webp", "img/port-veraotamandare-480.webp", "img/port-saojoao-480.webp", "img/port-zk-480.webp", "img/port-pegavareta-480.webp"];
  let mx = 0, my = 0, x = 0, y = 0, rot = 0, escala = 0.6, ativo = false, rodando = false;
  const segue = () => {
    const dx = mx - x;
    x += dx * 0.16; y += (my - y) * 0.16;
    rot += ((Math.max(-14, Math.min(14, dx * 0.15))) - rot) * 0.12;
    escala += ((ativo ? 1 : 0.6) - escala) * 0.15;
    previa.style.transform = `translate3d(${x - 115}px,${y - 150}px,0) rotate(${rot}deg) scale(${escala})`;
    if (ativo || escala > 0.62) requestAnimationFrame(segue); else rodando = false;
  };
  $$(".servicos-lista li").forEach((li, i) => {
    li.addEventListener("pointerenter", (e) => {
      img.src = fotos[i % fotos.length];
      if (!ativo && !rodando) { x = mx = e.clientX; y = my = e.clientY; }
      ativo = true; previa.classList.add("on");
      if (!rodando) { rodando = true; requestAnimationFrame(segue); }
    });
    li.addEventListener("pointerleave", () => { ativo = false; previa.classList.remove("on"); });
  });
  addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });

  // ---------- Ingressos inclinam ----------
  $$(".ingresso").forEach((t) => {
    t.addEventListener("pointermove", (e) => {
      const r = t.getBoundingClientRect();
      t.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
      t.style.setProperty("--rx", `${-((e.clientY - r.top) / r.height - 0.5) * 8}deg`);
      t.style.setProperty("--ty", "-8px");
    });
    t.addEventListener("pointerleave", () => { ["--rx", "--ry", "--ty"].forEach((v) => t.style.removeProperty(v)); });
  });
})();
