// Mídia Pronta v2 — cenas: cartazes, roteiro datilografado, bilheteria, elenco, dúvidas,
// claquete (formulário → WhatsApp) e créditos finais. Textos e pacotes vêm do mesmo
// js/dados.js da v1: mudou lá, muda nas duas versões.
(() => {
  const AV = window.AV, { $, $$, esc } = AV;
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Entrada única quando aparece (sem "fade-up em tudo": cada cena tem a sua no CSS)
  const vigiaUmaVez = (alvos, aoVer, opcoes = { rootMargin: "0px 0px -18% 0px" }) => {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target); aoVer(e.target);
    }), opcoes);
    alvos.forEach((a) => io.observe(a));
  };

  // ---------- Cartazes ----------
  const cartazes = $("#cartazes");
  $$(".cartazes-setas button").forEach((b) => b.addEventListener("click", () => {
    const passo = cartazes.querySelector("li").offsetWidth + 30;
    cartazes.scrollBy({ left: passo * Number(b.dataset.dir), behavior: calmo ? "auto" : "smooth" });
  }));

  // ---------- Roteiro: a folha sobe e cada cena é datilografada ----------
  vigiaUmaVez([$(".folha")], (f) => f.classList.add("vista"), { rootMargin: "0px 0px -25% 0px" });
  const datilografar = (li) => {
    const slug = $(".slug", li), texto = slug.dataset.texto;
    slug.classList.add("digitando");
    let i = 0;
    const passo = calmo ? 12 : 38;
    const t = setInterval(() => {
      i += 1; slug.textContent = texto.slice(0, i);
      if (i >= texto.length) { clearInterval(t); slug.classList.remove("digitando"); li.classList.add("vista"); }
    }, passo);
  };
  const cenas = $$(".cenas li");
  cenas.forEach((li) => { const s = $(".slug", li); s.dataset.texto = s.textContent; s.textContent = ""; });
  let fila = Promise.resolve();
  vigiaUmaVez(cenas, (li) => {
    // uma de cada vez, como numa máquina só
    fila = fila.then(() => new Promise((ok) => { datilografar(li); setTimeout(ok, (calmo ? 12 : 38) * $(".slug", li).dataset.texto.length + 120); }));
  }, { rootMargin: "0px 0px -12% 0px" });

  // ---------- Bilheteria ----------
  const VISIVEIS = 6;
  const lista = (p) => {
    const itens = p.itens.map((t, i) => `<li${i >= VISIVEIS ? ' class="oculto"' : ""}>${esc(t)}</li>`).join("");
    const base = p.base ? `<li class="base">Tudo do ${esc(p.base)}, mais:</li>` : "";
    const resto = p.itens.length - VISIVEIS;
    return `<ul class="itens">${base}${itens}</ul>` +
      (resto > 0 ? `<button class="mais-itens" type="button" aria-expanded="false">+ ${resto} itens</button>` : "");
  };
  const grupoNome = { shows: "Shows & entretenimento", publicidade: "Publicidade & marketing" };
  const msg = (p, grupo) => {
    const valor = p.preco ? ` (R$ ${p.preco})` : "";
    const cupom = AV.cupomAtivo?.() ? `\nTenho o cupom ${AV.cupom.codigo}.` : "";
    return `Olá! Quero o pacote ${p.nome}${valor} de ${grupo}.${cupom}`;
  };
  const bilhete = (p, i) => `
    <article class="bilhete${p.selo ? " destaque" : ""}">
      ${p.selo ? `<span class="selo">${esc(p.selo)}</span>` : ""}
      <div class="bilhete-topo">
        <p class="bilhete-setor"><span>Setor 0${i + 1}</span><span>Nº ${String(397 + i * 211).padStart(5, "0")}</span></p>
        <h3>${esc(p.nome)}</h3>
        <p class="bilhete-preco"><small>R$</small>${p.preco}</p>
      </div>
      <div class="bilhete-corpo">
        <p class="bilhete-frase">${esc(p.frase)}</p>
        ${lista(p)}
        <a class="quero" data-quero="shows:${i}" href="#" target="_blank" rel="noopener">Quero esse pacote</a>
      </div>
    </article>`;
  const linhaPlano = (p, i) => `
    <article class="linha-plano">
      <div><h3>${esc(p.nome)}</h3>${p.selo ? `<span class="selo-plano">✦ ${esc(p.selo)}</span>` : ""}</div>
      <div>
        <p class="bilhete-frase">${esc(p.frase)} <span class="itens-corridos">Sob consulta.</span></p>
        <p class="itens-corridos">${p.base ? `Tudo do ${esc(p.base)}, mais: ` : ""}${p.itens.map(esc).join(" · ")}</p>
      </div>
      <a class="quero" data-quero="publicidade:${i}" href="#" target="_blank" rel="noopener">Pedir valor</a>
    </article>`;
  $("#painel-shows").innerHTML = AV.pacotes.shows.map(bilhete).join("");
  $("#painel-publicidade").innerHTML = AV.pacotes.publicidade.map(linhaPlano).join("");
  $$("[data-quero]").forEach((a) => {
    const [g, i] = a.dataset.quero.split(":");
    const p = AV.pacotes[g][Number(i)];
    const atualizar = () => { a.href = AV.linkWhats(msg(p, grupoNome[g])); };
    atualizar();
    a.addEventListener("pointerenter", atualizar); a.addEventListener("focus", atualizar);
    a.addEventListener("click", () => { atualizar(); AV.registrar("evento", { tipo: "clique_pacote", pacote: p.nome }); });
  });
  $$(".mais-itens").forEach((b) => b.addEventListener("click", () => {
    const aberto = b.getAttribute("aria-expanded") === "true";
    const itens = $$("li:not(.base)", b.previousElementSibling);
    itens.forEach((li, i) => li.classList.toggle("oculto", aberto && i >= VISIVEIS));
    b.setAttribute("aria-expanded", String(!aberto));
    b.textContent = aberto ? `+ ${itens.length - VISIVEIS} itens` : "mostrar menos";
  }));
  const abas = $$('.abas [role="tab"]');
  const escolherAba = (aba) => abas.forEach((a) => {
    const sel = a === aba;
    a.setAttribute("aria-selected", String(sel)); a.tabIndex = sel ? 0 : -1;
    document.getElementById(a.getAttribute("aria-controls")).hidden = !sel;
  });
  abas.forEach((a, i) => {
    a.addEventListener("click", () => escolherAba(a));
    a.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      const prox = abas[(i + d + abas.length) % abas.length];
      escolherAba(prox); prox.focus();
    });
  });

  // ---------- Elenco ----------
  vigiaUmaVez($$(".ator"), (a) => a.classList.add("vista"));
  $$(".equipe li").forEach((li, i) => { li.dataset.quadro = `MÍDIA PRONTA 5207  ▸ ${14 + i}A`; });

  // ---------- Dúvidas ----------
  $("#duvidas-lista").innerHTML = AV.duvidas.map(([p, r], i) =>
    `<details${i === 0 ? " open" : ""}><summary>${esc(p)}</summary><p>${esc(r)}</p></details>`).join("");

  // ---------- Claquete → WhatsApp ----------
  const form = $("#form"), campoPacote = $("#campo-pacote");
  const grupos = [["Shows & entretenimento", AV.pacotes.shows], ["Publicidade & marketing", AV.pacotes.publicidade]];
  campoPacote.insertAdjacentHTML("beforeend", grupos.map(([g, l]) =>
    `<optgroup label="${esc(g)}">${l.map((p) => {
      const rotulo = p.preco ? `${p.nome} (R$ ${p.preco})` : p.nome;
      return `<option value="${esc(rotulo)}">${esc(rotulo)}</option>`;
    }).join("")}</optgroup>`).join("") + '<option value="Produção avulsa (sob medida)">Produção avulsa (sob medida)</option>');
  $$("[data-pacote]").forEach((a) => a.addEventListener("click", () => {
    if ([...campoPacote.options].some((o) => o.value === a.dataset.pacote)) campoPacote.value = a.dataset.pacote;
  }));
  // número da produção na claquete: muda por dia, só enfeite
  const hoje = new Date();
  $("#claquete-num").textContent = String((hoje.getMonth() + 1) * 100 + hoje.getDate()).padStart(4, "0");

  // chip do cupom (o cupom.js da v1 preenche #form-cupom)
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
  form.whatsapp.addEventListener("input", (e) => {
    const caixa = e.target.closest(".campo");
    caixa.classList.remove("invalido"); $(".erro", caixa).textContent = "";
  });

  // estalo da claquete: um ruído de 60 ms, só depois do clique (nunca sozinho)
  const estalo = () => {
    if (calmo) return;
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const n = ac.sampleRate * 0.06, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
      const src = ac.createBufferSource(), g = ac.createGain();
      g.gain.value = 0.35; src.buffer = buf; src.connect(g).connect(ac.destination); src.start();
      setTimeout(() => ac.close(), 300);
    } catch { /* sem áudio, segue */ }
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const okTipo = validar(form.tipo), okNome = validar(form.nome);
    if (!okNome || !okTipo) { (okTipo ? form.nome : form.tipo).focus(); return; }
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
    // abre já no clique (senão o navegador bloqueia a janela); a claquete bate junto
    window.open(AV.linkWhats(linhas.join("\n")), "_blank", "noopener");
    form.classList.add("bateu"); estalo();
    setTimeout(() => form.classList.remove("bateu"), 650);
  });

  // ---------- Créditos ----------
  const equipe = [
    ["Apresentação, direção artística e locução", "André Welker"],
    ["Direção de produção e comercial", "JR Vilarim"],
    ["Filmmaker · Storymaker", "O Mago"],
    ["Edição de vídeo e fotografia", "Panda"],
    ["Jornalismo e assessoria de imprensa", "Christiane Hugguins"],
    ["Design e social media", "Yaly"],
    ["Edição de vídeo", "PH"],
  ];
  $("#creditos-equipe").innerHTML = equipe.map(([f, n]) => `<dt>${esc(f)}</dt><dd>${esc(n)}</dd>`).join("");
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
  $("#creditos-clientes").innerHTML = clientes.map(([, n]) => `<li>${esc(n)}</li>`).join("");
  $("#creditos-clientes").insertAdjacentHTML("afterend", `<div class="creditos-logos" aria-hidden="true">${clientes.map(([id]) =>
    `<img src="/img/cli-${id}.webp" alt="" loading="lazy"${escuros.has(id) ? ' class="escuro"' : ""}>`).join("")}</div>`);
})();
