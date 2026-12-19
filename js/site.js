// Mídia Show — comportamento geral: topo, timecode, clientes, portfólio com som,
// dúvidas e o formulário que monta a mensagem do WhatsApp.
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
    a.href = AV.linkWhats("Olá! Vim pelo site da Mídia Pronta.");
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
  // duas fileiras que a rolagem empurra, uma pra cada lado (orbita.js). Cada uma repete a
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

  // ---------- Formulário → WhatsApp ----------
  const form = $("#form");
  const campoPacote = $("#campo-pacote");
  const grupos = [["Shows & entretenimento", AV.pacotes.shows], ["Publicidade & marketing", AV.pacotes.publicidade]];
  campoPacote.insertAdjacentHTML("beforeend", grupos.map(([g, lista]) =>
    `<optgroup label="${esc(g)}">${lista.map((p) => {
      const rotulo = p.preco ? `${p.nome} (R$ ${p.preco})` : p.nome;
      return `<option value="${esc(rotulo)}">${esc(rotulo)}</option>`;
    }).join("")}</optgroup>`).join("") + '<option value="Produção avulsa (sob medida)">Produção avulsa (sob medida)</option>');

  // Links de "pedir avulso" etc. que preenchem o pacote e descem até o formulário
  AV.escolherPacote = (rotulo) => {
    if ([...campoPacote.options].some((o) => o.value === rotulo)) campoPacote.value = rotulo;
  };
  $$("[data-pacote]").forEach((a) => a.addEventListener("click", () => AV.escolherPacote(a.dataset.pacote)));

  const mensagens = { nome: "Diz seu nome pra gente saber com quem fala.", tipo: "Escolhe o que você precisa." };
  const validar = (campo) => {
    const ok = campo.value.trim().length > (campo.name === "nome" ? 1 : 0);
    const caixa = campo.closest(".campo");
    caixa.classList.toggle("invalido", !ok);
    $(".erro", caixa).textContent = ok ? "" : mensagens[campo.name];
    campo.setAttribute("aria-invalid", String(!ok));
    return ok;
  };
  ["nome", "tipo"].forEach((n) => form[n].addEventListener("change", () => validar(form[n])));
  form.nome.addEventListener("input", () => { if (form.nome.closest(".invalido")) validar(form.nome); });
  form.whatsapp.addEventListener("input", () => {
    const caixa = form.whatsapp.closest(".campo");
    caixa.classList.remove("invalido"); $(".erro", caixa).textContent = "";
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const okNome = validar(form.nome), okTipo = validar(form.tipo);
    if (!okNome || !okTipo) { (okNome ? form.tipo : form.nome).focus(); return; }
    const d = Object.fromEntries(new FormData(form));
    const zap = (d.whatsapp ?? "").replace(/\D/g, "");
    if (zap && (zap.length < 10 || zap.length > 13)) {
      const caixa = form.whatsapp.closest(".campo");
      caixa.classList.add("invalido"); $(".erro", caixa).textContent = "Confere o WhatsApp: DDD + número.";
      return form.whatsapp.focus();
    }
    const plano = d.pacote ? d.pacote.replace(/\s*\(R\$.*\)$/, "") : "";
    if (plano) AV.registrar("evento", { tipo: "orcamento", pacote: plano });
    if (zap) AV.registrar("inscrever", { origem: "orcamento", nome: d.nome.trim(), whatsapp: zap, plano, interesse: d.tipo,
      cupom: AV.cupomAtivo?.() ? AV.cupom.codigo : undefined });
    const data = d.data ? d.data.split("-").reverse().join("/") : "";
    const linhas = [
      `Olá! Sou ${d.nome.trim()} e quero um orçamento.`,
      `• Preciso de: ${d.tipo}`,
      d.pacote && `• Pacote: ${d.pacote}`,
      data && `• Data do evento: ${data}`,
      d.tema?.trim() && `• Atração/tema: ${d.tema.trim()}`,
      d.detalhes?.trim() && `• Detalhes: ${d.detalhes.trim()}`,
      AV.cupomAtivo?.() && `• Cupom: ${AV.cupom.codigo}`,
    ].filter(Boolean);
    window.open(AV.linkWhats(linhas.join("\n")), "_blank", "noopener");
  });
})();
