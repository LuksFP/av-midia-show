// Pacotes: monta ingressos (shows) e folha de planos (publicidade) a partir de dados.js.
// Cada botão abre o WhatsApp com o nome do pacote certo (no Framer todos mandavam "Frontstage").
(() => {
  const AV = window.AV;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const VISIVEIS = 6; // acima disso a lista dobra em "ver mais", pra os ingressos não virarem rolo de papel

  const lista = (p) => {
    const itens = p.itens.map((t, i) => `<li${i >= VISIVEIS ? ' class="oculto"' : ""}>${esc(t)}</li>`).join("");
    const base = p.base ? `<li class="base">Tudo do ${esc(p.base)}, mais:</li>` : "";
    const resto = p.itens.length - VISIVEIS;
    return `<ul class="lista-itens">${base}${itens}</ul>` +
      (resto > 0 ? `<button class="mais-itens" type="button" aria-expanded="false">+ ${resto} itens</button>` : "");
  };

  const msg = (p, grupo) => {
    const valor = p.preco ? ` (R$ ${p.preco})` : "";
    const cupom = AV.cupomAtivo?.() ? `\nTenho o cupom ${AV.cupom.codigo}.` : "";
    return `Olá! Quero o pacote ${p.nome}${valor} de ${grupo}.${cupom}`;
  };

  const ingresso = (p, i) => `
    <article class="ingresso${p.selo ? " destaque" : ""}">
      ${p.selo ? `<span class="selo">${esc(p.selo)}</span>` : ""}
      <div class="ingresso-topo">
        <span class="ingresso-setor"><span>Setor 0${i + 1}</span><span>Nº ${String(397 + i * 211).padStart(5, "0")}</span></span>
        <h3>${esc(p.nome)}</h3>
        <p class="ingresso-preco"><small>R$</small>${p.preco}</p>
      </div>
      <div class="ingresso-corpo">
        <p class="ingresso-frase">${esc(p.frase)}</p>
        ${lista(p)}
        <a class="botao botao-rosa" data-quero="shows:${i}" href="#" target="_blank" rel="noopener">Quero esse pacote</a>
      </div>
    </article>`;

  const plano = (p, i) => `
    <article class="plano${p.selo === "Mais contratado" ? " destaque" : ""}">
      ${p.selo ? `<span class="selo-plano">${esc(p.selo)}</span>` : ""}
      <h3>${esc(p.nome)}</h3>
      <p class="ingresso-frase">${esc(p.frase)}</p>
      <p class="plano-preco">Sob consulta</p>
      ${lista(p)}
      <a class="botao botao-rosa" data-quero="publicidade:${i}" href="#" target="_blank" rel="noopener">Pedir valor</a>
    </article>`;

  const painelShows = document.getElementById("painel-shows");
  const painelPub = document.getElementById("painel-publicidade");
  painelShows.innerHTML = AV.pacotes.shows.map(ingresso).join("");
  painelPub.innerHTML = AV.pacotes.publicidade.map(plano).join("");

  const grupoNome = { shows: "Shows & Entretenimento", publicidade: "Publicidade & Marketing" };
  // O link é montado na hora do clique: assim já leva o cupom se a pessoa pegou um.
  document.querySelectorAll("[data-quero]").forEach((a) => {
    const [g, i] = a.dataset.quero.split(":");
    const p = AV.pacotes[g][Number(i)];
    const atualizar = () => { a.href = AV.linkWhats(msg(p, grupoNome[g])); };
    atualizar();
    a.addEventListener("pointerdown", atualizar);
    a.addEventListener("focus", atualizar);
    a.addEventListener("click", () => AV.registrar?.("evento", { tipo: "clique_pacote", pacote: p.nome }));
  });

  document.querySelectorAll(".mais-itens").forEach((b) => b.addEventListener("click", () => {
    const aberto = b.getAttribute("aria-expanded") === "true";
    b.previousElementSibling.querySelectorAll("li:not(.base)").forEach((li, i) => li.classList.toggle("oculto", aberto && i >= VISIVEIS));
    b.setAttribute("aria-expanded", String(!aberto));
    const resto = b.previousElementSibling.querySelectorAll("li:not(.base)").length - VISIVEIS;
    b.textContent = aberto ? `+ ${resto} itens` : "Mostrar menos";
  }));

  // Comanda do avulso: marca serviço e quantidade, sai tudo escrito no WhatsApp
  const listaAvulsa = document.getElementById("comanda-lista");
  const conta = document.getElementById("comanda-conta"), pedir = document.getElementById("comanda-pedir");
  const qtd = AV.avulsos.map(() => 0), MAX = 99;
  listaAvulsa.innerHTML = AV.avulsos.map((nome, i) => `
    <li data-i="${i}"><span>${esc(nome)}</span>
      <span class="qtd"><button type="button" data-soma="-1" aria-label="Tirar ${esc(nome)}" disabled>−</button><output>0</output><button type="button" data-soma="1" aria-label="Pôr ${esc(nome)}">+</button></span></li>`).join("");
  const linkAvulso = () => {
    const itens = AV.avulsos.flatMap((nome, i) => (qtd[i] ? [`• ${qtd[i]}x ${nome}`] : []));
    const cupom = AV.cupomAtivo?.() ? `\nTenho o cupom ${AV.cupom.codigo}.` : "";
    pedir.href = AV.linkWhats((itens.length
      ? `Olá! Quero o preço destes serviços avulsos, sem pacote:\n${itens.join("\n")}`
      : "Olá! Quero contratar um serviço avulso, sem pacote. Como fica o valor?") + cupom);
  };
  listaAvulsa.addEventListener("click", (e) => {
    const b = e.target.closest("[data-soma]");
    if (!b) return;
    const li = b.closest("li"), i = Number(li.dataset.i);
    qtd[i] = Math.min(MAX, Math.max(0, qtd[i] + Number(b.dataset.soma)));
    li.querySelector("output").textContent = qtd[i];
    li.classList.toggle("marcado", qtd[i] > 0);
    const menos = li.querySelector('[data-soma="-1"]');
    menos.disabled = qtd[i] === 0;
    if (menos.disabled && b === menos) li.querySelector('[data-soma="1"]').focus({ preventScroll: true });
    const total = qtd.reduce((a, n) => a + n, 0);
    conta.textContent = total ? `${total} ${total === 1 ? "item marcado" : "itens marcados"}` : "Nada marcado ainda";
    linkAvulso();
  });
  linkAvulso();
  pedir.addEventListener("pointerdown", linkAvulso);
  pedir.addEventListener("focus", linkAvulso);

  // Abas com teclado (setas)
  const abas = [...document.querySelectorAll('.abas [role="tab"]')];
  const ativar = (aba) => {
    abas.forEach((a) => {
      const sel = a === aba;
      a.setAttribute("aria-selected", String(sel));
      a.tabIndex = sel ? 0 : -1;
      document.getElementById(a.getAttribute("aria-controls")).hidden = !sel;
    });
  };
  abas.forEach((a, i) => {
    a.addEventListener("click", () => ativar(a));
    a.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const prox = abas[(i + (e.key === "ArrowRight" ? 1 : -1) + abas.length) % abas.length];
      ativar(prox); prox.focus();
    });
  });
})();
