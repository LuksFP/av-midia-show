// Mídia Pronta v2 — base: o que o cupom.js da v1 espera (AV.linkWhats, AV.registrar, AV.sy,
// AV.lenis), topo, rolagem suave, abertura (tela do cinema) e a sala de projeção.
// Tudo que anda com a rolagem sai de UM laço, que lê a posição uma vez por quadro
// e só escreve onde precisa (o PC do Lucas é 2 núcleos + Radeon R5).
(() => {
  const AV = window.AV;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toque = matchMedia("(pointer: coarse)").matches;
  AV.$ = $; AV.$$ = $$;
  AV.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- WhatsApp e CRM (mesma API da v1: /api/evento e /api/inscrever) ----------
  AV.linkWhats = (texto) => `https://wa.me/${AV.whatsapp}?text=${encodeURIComponent(texto)}`;
  AV.registrar = (rota, dados) => {
    const corpo = new Blob([JSON.stringify(dados)], { type: "application/json" });
    if (navigator.sendBeacon?.(`/api/${rota}`, corpo)) return;
    fetch(`/api/${rota}`, { method: "POST", body: corpo, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  };
  $$("[data-wa]").forEach((a) => {
    a.href = AV.linkWhats("Olá! Vim pelo site da Mídia Pronta.");
    a.target = "_blank"; a.rel = "noopener";
  });

  // ---------- Rolagem suave (só mouse; no celular fica a nativa) ----------
  AV.sy = scrollY;
  if (window.Lenis && !toque) {
    const lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 1 });
    const loop = (t) => { lenis.raf(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    AV.lenis = lenis;
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute("href").length < 2) return;
    const alvo = document.querySelector(a.getAttribute("href"));
    if (!alvo) return;
    e.preventDefault();
    if (AV.lenis) AV.lenis.scrollTo(alvo, { offset: -60, duration: 1.4 });
    else alvo.scrollIntoView({ behavior: calmo ? "auto" : "smooth" });
  });

  // ---------- Topo ----------
  const topo = $("#topo"), botaoMenu = $("#abrir-menu");
  const fecharMenu = () => { topo.classList.remove("aberto"); botaoMenu.setAttribute("aria-expanded", "false"); botaoMenu.textContent = "Menu"; };
  botaoMenu.addEventListener("click", () => {
    const abrir = !topo.classList.contains("aberto");
    topo.classList.toggle("aberto", abrir);
    botaoMenu.setAttribute("aria-expanded", String(abrir));
    botaoMenu.textContent = abrir ? "Fechar" : "Menu";
  });
  $$("#menu a").forEach((a) => a.addEventListener("click", fecharMenu));
  addEventListener("keydown", (e) => { if (e.key === "Escape") fecharMenu(); });

  const links = new Map($$("#menu a").map((a) => [a.getAttribute("href").slice(1), a]));
  const vigiaMenu = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    links.forEach((a) => a.classList.remove("ativo"));
    links.get(e.target.id)?.classList.add("ativo");
  }), { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) vigiaMenu.observe(s); });

  // ---------- Abertura: a tela acende ----------
  const palco = $(".abertura-palco"), video = $("#video-abertura");
  const acender = () => palco.classList.add("ligou");
  // espera o vídeo ter quadro (ou 1,2 s, o que vier antes) pra não acender num preto
  if (video.readyState >= 2) setTimeout(acender, 250);
  else { video.addEventListener("loadeddata", () => setTimeout(acender, 150), { once: true }); setTimeout(acender, 1200); }
  // o arquivo termina com a logo antiga (Mídia Show): o laço volta antes dela
  const FIM_DO_TAKE = 13.2;
  video.addEventListener("timeupdate", () => { if (video.currentTime > FIM_DO_TAKE) video.currentTime = 0; });
  video.addEventListener("ended", () => { video.currentTime = 0; video.play().catch(() => {}); });
  new IntersectionObserver(([e]) => { e.isIntersecting ? video.play().catch(() => {}) : video.pause(); }).observe(palco);

  // ---------- Laço da rolagem ----------
  const abertura = $(".abertura"), creditos = $(".creditos"), rolo = $("#creditos-rolo"), tc = $("#timecode");
  let medidas = {};
  const medir = () => {
    const y = scrollY;
    medidas = {
      abTopo: abertura.getBoundingClientRect().top + y, abCurso: abertura.offsetHeight - innerHeight,
      crTopo: creditos.getBoundingClientRect().top + y, crCurso: creditos.offsetHeight - innerHeight,
      roloAlt: rolo.offsetHeight, max: document.documentElement.scrollHeight - innerHeight, alt: innerHeight,
    };
  };
  const dois = (n) => String(n).padStart(2, "0");
  let ultP = -1, ultR = null, ultTc = "", cheio = null, pedido = false;
  const quadro = () => {
    pedido = false;
    const y = AV.sy, m = medidas;
    const p = Math.min(1, Math.max(0, (y - m.abTopo) / m.abCurso));
    const pr = Math.round(p * 1000) / 1000;
    if (pr !== ultP) { ultP = pr; palco.style.setProperty("--p", pr); }
    // créditos: o rolo atravessa a tela de baixo pra cima enquanto a seção está presa
    const c = Math.min(1, Math.max(0, (y - m.crTopo) / m.crCurso));
    if (y > m.crTopo - m.alt) {
      // termina com "Sua produção é a próxima" parado no meio da tela (o rolo tem 30vh de folga embaixo)
      const r = Math.round(-c * (m.roloAlt + m.alt * 0.1));
      if (r !== ultR) { ultR = r; rolo.style.transform = `translate3d(0, ${r}px, 0)`; }
    }
    const ch = y > 40;
    if (ch !== cheio) { cheio = ch; topo.classList.toggle("cheio", ch); }
    // timecode do REC: a página inteira vale 3 minutos (25 quadros/s)
    const q = Math.round((m.max > 0 ? y / m.max : 0) * 180 * 25);
    const txt = `00:${dois(Math.floor(q / 1500))}:${dois(Math.floor(q / 25) % 60)}:${dois(q % 25)}`;
    if (txt !== ultTc) { ultTc = txt; tc.textContent = txt; }
  };
  const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(quadro); } };
  addEventListener("scroll", () => {
    const l = AV.lenis;
    AV.sy = l?.isScrolling === "smooth" ? l.animatedScroll : scrollY;
    pedir();
  }, { passive: true });
  const remedir = () => { medir(); pedir(); };
  addEventListener("resize", remedir);
  addEventListener("load", remedir);
  const ro = new ResizeObserver(remedir); ro.observe(document.body); ro.observe(rolo);
  medir(); quadro();

  // ---------- Sala de projeção ----------
  const sala = $("#sala"), sv = $("#sala-video"), som = $("#sala-som"), luz = $(".sala-luz");
  const ctx = luz.getContext("2d", { willReadFrequently: false });
  let salaNaTela = false, luzTimer = 0;
  // a luz da tela na sala: 5 quadros por segundo bastam e não pesam
  const pintarLuz = () => {
    if (salaNaTela && sv.readyState >= 2 && !sv.paused) { try { ctx.drawImage(sv, 0, 0, 32, 18); } catch { /* sem quadro */ } }
  };
  const tocar = () => { if (sv.muted && sv.currentTime < 1.5) sv.currentTime = 2; sv.play().catch(() => {}); };
  new IntersectionObserver(([e]) => {
    salaNaTela = e.isIntersecting;
    if (salaNaTela) {
      if (sv.preload === "none") sv.preload = "auto";
      tocar();
      clearInterval(luzTimer); luzTimer = setInterval(pintarLuz, 200);
    } else { sv.pause(); clearInterval(luzTimer); }
  }, { threshold: 0.35 }).observe(sala);

  const marcarSom = (ligado) => {
    som.setAttribute("aria-pressed", String(ligado));
    $("b", som).textContent = ligado ? "Tirar o som" : "Ouvir a chamada";
  };
  som.addEventListener("click", () => {
    const ligar = sv.muted;
    sv.muted = !ligar;
    if (ligar) { sv.currentTime = 0; sv.play().catch(() => {}); }
    marcarSom(ligar);
  });
  const botoesSessao = $$(".sala-trocar button");
  botoesSessao.forEach((b, i) => b.addEventListener("click", () => {
    if (b.getAttribute("aria-pressed") === "true") return;
    botoesSessao.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
    sala.classList.add("trocando");
    setTimeout(() => {
      const comSom = !sv.muted;
      sv.src = b.dataset.src; sv.poster = b.dataset.poster;
      $("#sala-titulo").textContent = b.dataset.titulo;
      $("#sala-sessao").textContent = `Sessão ${i + 1} de ${botoesSessao.length}`;
      sv.muted = !comSom;
      sv.addEventListener("loadeddata", () => sala.classList.remove("trocando"), { once: true });
      if (comSom) sv.play().catch(() => {}); else tocar();
    }, calmo ? 0 : 350);
  }));
})();
