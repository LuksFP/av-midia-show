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

  $$("[data-wa]").forEach((a) => {
    // data-wa="texto" troca a mensagem; montado no clique também, pra levar o cupom se a pessoa pegou um
    const atualizar = () => {
      const cupom = (a.dataset.wa && AV.textoVoucher?.()) || "";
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
  // A ordem aqui não importa: a cada visita as logos são sorteadas entre as duas fileiras.
  const clientes = [
    ["hits", "Hits FM 103.1"], ["globo", "TV Globo"], ["classichall", "Classic Hall"], ["jpfm", "Jovem Pan FM Recife"],
    ["sbt", "SBT"], ["alx", "ALX Entretenimento"], ["novabrasil", "Nova Brasil FM"], ["aloha", "Aloha Influencer"],
    ["clube", "Clube FM 99.1"], ["tvjornal", "TV Jornal"], ["esproducoes", "ES Produções"],
    ["tvasabranca", "Tvasa Branca"], ["recife975", "Recife FM 97.5"], ["zezo", "Bodega do Zezo"], ["guararapes", "TV Guararapes"],
    ["evenyx", "Evenyx"], ["maranata", "Maranata FM"], ["conexaok", "Conexão K"], ["playhits", "Play Hits TV"],
    ["dlp", "DLP Vinhos e Destilados"], ["topgospel", "Top Gospel FM"], ["bg", "BG"],
  ];
  const escuros = new Set(["bg", "zezo", "classichall"]);
  // duas fileiras que passam sozinhas, uma pra cada lado (secoes.css). Cada uma repete a
  // lista uma vez pra nunca sobrar buraco na ponta; a cópia fica fora do leitor de tela.
  const logo = ([id, nome], copia) =>
    `<li${copia ? ' aria-hidden="true"' : ""}><img src="img/cli-${id}.webp" alt="${copia ? "" : nome}"${escuros.has(id) ? ' class="escuro"' : ""}></li>`;
  const radios = new Set(["hits", "jpfm", "novabrasil", "clube", "recife975", "maranata", "topgospel"]);
  const tvs = new Set(["globo", "sbt", "tvjornal", "tvasabranca", "guararapes", "playhits"]);
  const meio = Math.ceil(clientes.length / 2);
  // sorteia de novo se cair rádio com rádio ou TV com TV lado a lado (inclusive na emenda da fileira)
  const colou = (f) => f.some(([id], i) => {
    const [vizinho] = f[(i + 1) % f.length];
    return [radios, tvs].some((g) => g.has(id) && g.has(vizinho));
  });
  let fileiras, voltas = 0;
  do {
    for (let i = clientes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [clientes[i], clientes[j]] = [clientes[j], clientes[i]];
    }
    fileiras = [clientes.slice(0, meio), clientes.slice(meio)];
  } while (fileiras.some(colou) && ++voltas < 3000);
  $("#clientes").innerHTML = fileiras.map((f) =>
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
