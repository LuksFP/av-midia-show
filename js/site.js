// Mídia Show — comportamento geral: topo, timecode, clientes, portfólio com som,
// dúvidas e os links que abrem o WhatsApp.
(() => {
  const AV = window.AV;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Posição da rolagem lida UMA vez por evento, no primeiro ouvinte da página. Os laços
  // (topo, órbitas, portfólio, cupom) usam AV.sy: ler scrollY depois que outro script
  // já escreveu estilo obriga o Chrome a recalcular a página inteira, e no PC fraco
  // isso somava 4 a 5 recálculos por quadro.
  AV.sy = scrollY;
  // no meio da rolagem suave o Lenis já sabe a posição: ler scrollY forçaria um recálculo a mais
  addEventListener("scroll", () => { const l = AV.lenis; AV.sy = l?.isScrolling === "smooth" ? l.animatedScroll : scrollY; }, { passive: true });

  // ---------- WhatsApp ----------
  AV.linkWhats = (texto) => `https://wa.me/${AV.whatsapp}?text=${encodeURIComponent(texto)}`;

  // Manda pro painel /crm sem segurar a pessoa: sendBeacon sobrevive à troca de aba pro WhatsApp.
  AV.registrar = (rota, dados) => {
    const corpo = new Blob([JSON.stringify(dados)], { type: "application/json" });
    if (navigator.sendBeacon?.(`/api/${rota}`, corpo)) return;
    fetch(`/api/${rota}`, { method: "POST", body: corpo, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  };
  $$("[data-wa]").forEach((a) => {
    // data-wa="texto" troca a mensagem; montado no clique também, pra levar o cupom se a pessoa pegou um
    const atualizar = () => {
      const cupom = a.dataset.wa && AV.cupomAtivo?.() ? `\nTenho o cupom ${AV.cupom.codigo}.` : "";
      a.href = AV.linkWhats((a.dataset.wa || "Olá! Vim pelo site da Mídia Pronta.") + cupom);
    };
    atualizar();
    a.addEventListener("pointerdown", atualizar); a.addEventListener("focus", atualizar);
    a.target = "_blank"; a.rel = "noopener";
  });

  // ---------- Topo ----------
  const topo = $("#topo");
  const botaoMenu = $("#abrir-menu");
  const fecharMenu = () => { topo.classList.remove("aberto"); botaoMenu.setAttribute("aria-expanded", "false"); botaoMenu.textContent = "Menu"; };
  botaoMenu.addEventListener("click", () => {
    const abrir = !topo.classList.contains("aberto");
    topo.classList.toggle("aberto", abrir);
    botaoMenu.setAttribute("aria-expanded", String(abrir));
    botaoMenu.textContent = abrir ? "Fechar" : "Menu";
  });
  $$("#menu a").forEach((a) => a.addEventListener("click", fecharMenu));
  addEventListener("keydown", (e) => { if (e.key === "Escape") fecharMenu(); });

  // Timecode do REC: a página inteira vale 3 minutos de gravação (25 quadros/s).
  const tc = $("#timecode");
  const visor = $(".visor");
  const doisDig = (n) => String(n).padStart(2, "0");
  let pedido = false, maxRolagem = 0, ultTc = "";
  const medirMax = () => { maxRolagem = document.documentElement.scrollHeight - innerHeight; };
  new ResizeObserver(medirMax).observe(document.body);
  addEventListener("resize", medirMax);
  medirMax();
  const aoRolar = () => {
    pedido = false;
    const y = AV.sy;
    topo.classList.toggle("cheio", y > 40);
    const max = maxRolagem;
    const q = Math.round((max > 0 ? y / max : 0) * 180 * 25);
    const txt = `00:${doisDig(Math.floor(q / 1500))}:${doisDig(Math.floor(q / 25) % 60)}:${doisDig(q % 25)}`;
    if (txt !== ultTc) { ultTc = txt; tc.textContent = txt; }
    if (!calmo && visor && y < innerHeight) visor.style.transform = `translateY(${y * 0.12}px)`;
  };
  addEventListener("scroll", () => { if (!pedido) { pedido = true; requestAnimationFrame(aoRolar); } }, { passive: true });
  aoRolar();

  // Link do menu acende conforme a seção na tela
  const links = new Map($$("#menu a").map((a) => [a.getAttribute("href").slice(1), a]));
  const vigia = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.remove("ativo"));
      links.get(e.target.id)?.classList.add("ativo");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) vigia.observe(s); });

  // Vídeo do topo para quando sai da tela
  const videoAbertura = $("#video-abertura");
  new IntersectionObserver(([e]) => { e.isIntersecting ? videoAbertura.play().catch(() => {}) : videoAbertura.pause(); }).observe(videoAbertura);

  // ---------- Clientes ----------
  const clientes = [
    ["hits", "Hits FM 103.1"], ["globo", "TV Globo"], ["sbt", "SBT"], ["tvjornal", "TV Jornal"],
    ["jpfm", "Jovem Pan FM Recife"], ["novabrasil", "Nova Brasil FM"], ["recife975", "Recife FM 97.5"],
    ["clube", "Clube FM 99.1"], ["maranata", "Maranata FM"], ["topgospel", "Top Gospel FM"],
    ["guararapes", "TV Guararapes"], ["playhits", "Play Hits TV"], ["classichall", "Classic Hall"],
    ["zezo", "Bodega do Zezo"], ["tvasabranca", "Tvasa Branca"], ["alx", "ALX Entretenimento"],
    ["evenyx", "Evenyx"], ["aloha", "Aloha Influencer"], ["esproducoes", "ES Produções"],
    ["conexaok", "Conexão K"], ["dlp", "DLP Vinhos e Destilados"], ["bg", "BG"],
  ];
  const escuros = new Set(["bg", "zezo", "classichall"]);
  // duas fileiras que passam sozinhas, uma pra cada lado (secoes.css). Cada uma repete a
  // lista uma vez pra nunca sobrar buraco na ponta; a cópia fica fora do leitor de tela.
  const logo = ([id, nome], copia) =>
    `<li${copia ? ' aria-hidden="true"' : ""}><img src="img/cli-${id}.webp" alt="${copia ? "" : nome}"${escuros.has(id) ? ' class="escuro"' : ""}></li>`;
  const meio = Math.ceil(clientes.length / 2);
  $("#clientes").innerHTML = [clientes.slice(0, meio), clientes.slice(meio)].map((f) =>
    `<ul>${f.map((c) => logo(c, false)).join("")}${f.map((c) => logo(c, true)).join("")}</ul>`).join("");

  // ---------- Portfólio ----------
  const rolo = $("#rolo");
  $$(".rolo-setas button").forEach((b) => b.addEventListener("click", () => {
    const passo = rolo.querySelector(".peca").offsetWidth + 24;
    rolo.scrollBy({ left: passo * Number(b.dataset.dir), behavior: calmo ? "auto" : "smooth" });
  }));

  // Vídeos tocam mudos quando aparecem; "Ouvir a chamada" liga o som (e cala os outros).
  const pecasVideo = $$(".peca-video");
  // Um por vez (dois juntos pesam no PC fraco): o que está com som, senão o do mouse, senão o primeiro na tela.
  const naTela = new Set();
  let noMouse = null;
  const tocarUm = () => {
    const vs = pecasVideo.map((p) => $("video", p)).filter((v) => naTela.has(v));
    const vez = vs.find((v) => !v.muted) ?? vs.find((v) => v === noMouse) ?? vs[0];
    pecasVideo.forEach((p) => {
      const v = $("video", p);
      if (v !== vez) { v.pause(); return; }
      // os dois vídeos abrem com fade do preto: pula os 2 primeiros segundos no modo mudo
      if (v.muted && v.currentTime < 1.5) v.currentTime = 2;
      if (v.paused) v.play().catch(() => {});
    });
  };
  const vigiaVideo = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => { e.isIntersecting ? naTela.add(e.target) : naTela.delete(e.target); });
    tocarUm();
  }, { threshold: 0.5 });
  pecasVideo.forEach((p) => {
    const v = $("video", p), b = $(".som", p);
    vigiaVideo.observe(v);
    p.addEventListener("pointerenter", () => { noMouse = v; tocarUm(); });
    b.addEventListener("click", () => {
      const ligar = v.muted;
      pecasVideo.forEach((o) => { $("video", o).muted = true; $(".som", o).setAttribute("aria-pressed", "false"); $(".som b", o).textContent = "Ouvir a chamada"; });
      if (ligar) {
        v.muted = false; v.currentTime = 0; v.play().catch(() => {});
        b.setAttribute("aria-pressed", "true"); $("b", b).textContent = "Tirar o som";
      }
      tocarUm();
    });
  });

  // ---------- Dúvidas ----------
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  $("#duvidas-lista").innerHTML = AV.duvidas.map(([p, r], i) =>
    `<details${i === 0 ? " open" : ""}><summary>${esc(p)}</summary><p>${esc(r)}</p></details>`).join("");
})();
