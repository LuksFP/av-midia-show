// Micro-interações (ver css/micro.css). Roda depois de site.js, pacotes.js e cupom.js,
// porque usa os botões e cartões que eles montam.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const html = document.documentElement;
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const parado = () => html.classList.contains("parado");

  // ---------- Botões: texto que rola ----------
  // Só embrulha botão de texto puro; quem troca o texto depois (cupom, envio) perde o efeito sem quebrar.
  const embrulhar = (b) => {
    if (b.dataset.rola || b.children.length || !b.textContent.trim()) return;
    const t = b.textContent.trim();
    b.dataset.rola = "1";
    b.innerHTML = `<span class="rola" data-t="${t.replace(/"/g, "&quot;")}"><span>${t.replace(/</g, "&lt;")}</span></span>`;
  };
  $$(".botao").forEach(embrulhar);
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
    if (n.nodeType !== 1) return;
    if (n.matches?.(".botao")) embrulhar(n);
    n.querySelectorAll?.(".botao").forEach(embrulhar);
  }))).observe(document.body, { childList: true, subtree: true });

  // ---------- Onda sonora no clique ----------
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest(".botao, .abas button, .rolo-setas button, .cupom-codigo");
    if (!b || parado()) return;
    const r = b.getBoundingClientRect();
    const escala = (Math.hypot(r.width, r.height) / 10) * 1.2;
    for (let i = 0; i < 2; i++) {
      const o = document.createElement("span");
      o.className = "onda";
      o.style.cssText = `--x:${e.clientX - r.left}px;--y:${e.clientY - r.top}px;--s:${escala}`;
      if (getComputedStyle(b).position === "static") b.style.position = "relative";
      b.append(o);
      o.addEventListener("animationend", () => o.remove(), { once: true });
    }
  });

  // ---------- Ímã nos botões principais ----------
  if (mouse) {
    $$(".botao-rosa, .botao-linha").forEach((b) => {
      b.classList.add("ima");
      b.addEventListener("pointermove", (e) => {
        if (parado()) return;
        const r = b.getBoundingClientRect();
        b.style.setProperty("--ima-x", `${((e.clientX - r.left) / r.width - 0.5) * 10}px`);
        b.style.setProperty("--ima-y", `${((e.clientY - r.top) / r.height - 0.5) * 8}px`);
      });
      b.addEventListener("pointerleave", () => { b.style.removeProperty("--ima-x"); b.style.removeProperty("--ima-y"); });
    });
  }

  // ---------- Menu: letras embaralham como sintonia ----------
  if (mouse) {
    const SINAIS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&";
    $$(".topo-nav a").forEach((a) => {
      const original = a.textContent;
      let laco = 0;
      a.addEventListener("pointerenter", () => {
        if (parado()) return;
        cancelAnimationFrame(laco);
        const t0 = performance.now();
        a.classList.add("embaralha");
        const passo = (agora) => {
          const fixas = Math.floor(((agora - t0) / 340) * original.length);
          a.textContent = [...original].map((c, i) => (i < fixas || c === " " ? c : SINAIS[(Math.random() * SINAIS.length) | 0])).join("");
          if (fixas < original.length) laco = requestAnimationFrame(passo);
          else { a.textContent = original; a.classList.remove("embaralha"); }
        };
        laco = requestAnimationFrame(passo);
      });
    });
  }

  // ---------- Abas: pílula que desliza ----------
  $$(".abas").forEach((abas) => {
    const pilula = document.createElement("span");
    pilula.className = "abas-pilula";
    abas.prepend(pilula);
    abas.classList.add("com-pilula");
    const mover = () => {
      const sel = $('[aria-selected="true"]', abas);
      if (!sel) return;
      pilula.style.width = `${sel.offsetWidth}px`;
      pilula.style.transform = `translateX(${sel.offsetLeft}px)`;
    };
    new MutationObserver(mover).observe(abas, { attributes: true, subtree: true, attributeFilter: ["aria-selected"] });
    addEventListener("resize", mover);
    document.fonts?.ready.then(mover);
    mover();
  });

  // ---------- Ingressos: carimbo ao pedir ----------
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-quero]");
    if (!a || parado()) return;
    const cartao = a.closest(".ingresso, .plano");
    if (!cartao) return;
    $(".carimbo", cartao)?.remove();
    const c = document.createElement("span");
    c.className = "carimbo";
    c.textContent = cartao.classList.contains("plano") ? "Pedido!" : "Admitido";
    if (getComputedStyle(cartao).position === "static") cartao.style.position = "relative";
    cartao.append(c);
    cartao.classList.remove("tremor"); void cartao.offsetWidth; cartao.classList.add("tremor");
    c.addEventListener("animationend", () => c.remove(), { once: true });
  });

  // ---------- Luz que segue o mouse ----------
  if (mouse) {
    document.addEventListener("pointermove", (e) => {
      const alvo = e.target.closest?.(".plano");
      if (!alvo) return;
      const r = alvo.getBoundingClientRect();
      alvo.style.setProperty("--lx", `${e.clientX - r.left}px`);
      alvo.style.setProperty("--ly", `${e.clientY - r.top}px`);
    }, { passive: true });
  }

  // ---------- "+ itens": novos itens entram em fila ----------
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".mais-itens");
    if (!b) return;
    requestAnimationFrame(() => {
      if (b.getAttribute("aria-expanded") !== "true") return;
      $$("li:not(.base)", b.previousElementSibling).slice(6).forEach((li, i) => {
        li.classList.remove("entra"); void li.offsetWidth;
        li.style.setProperty("--i", i); li.classList.add("entra");
      });
    });
  });

  // ---------- Dúvidas e serviços: abrem e fecham com altura ----------
  $$(".duvidas details, .servicos-lista details").forEach((d) => {
    const s = $("summary", d);
    let anim = null;
    s.addEventListener("click", (e) => {
      if (parado() || !d.animate) return;
      e.preventDefault();
      anim?.cancel();
      const de = d.offsetHeight;
      if (d.open) {
        const para = s.offsetHeight + 1;
        d.classList.remove("abrindo");
        anim = d.animate({ height: [`${de}px`, `${para}px`] }, { duration: 320, easing: "cubic-bezier(.6,0,.2,1)" });
        anim.onfinish = () => { d.open = false; anim = null; };
      } else {
        d.open = true; d.classList.add("abrindo");
        const para = d.offsetHeight;
        anim = d.animate({ height: [`${de}px`, `${para}px`] }, { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
        const p = $("p", d);
        p?.animate({ opacity: [0, 1], transform: ["translateY(-8px)", "none"] }, { duration: 420, delay: 80, easing: "ease-out", fill: "backwards" });
        anim.onfinish = () => { anim = null; };
      }
    });
  });

  // ---------- Formulário: certinho, contador, máscara, enviado ----------
  const form = $("#form");
  if (form) {
    const certo = '<span class="certo" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M2 6.5 5 9l5-6"/></svg></span>';
    const regras = {
      nome: (v) => v.trim().length > 1,
      whatsapp: (v) => { const d = v.replace(/\D/g, ""); return d.length >= 10 && d.length <= 11; },
      tipo: (v) => Boolean(v),
      pacote: (v) => Boolean(v),
      tema: (v) => v.trim().length > 1,
      data: (v) => Boolean(v),
    };
    const campos = Object.keys(regras).map((n) => form[n]).filter(Boolean);
    const posicionar = () => campos.forEach((c) => {
      const marca = c.parentElement.querySelector(".certo");
      if (marca) marca.style.top = `${c.offsetTop + (c.offsetHeight - 22) / 2}px`;
    });
    campos.forEach((c) => {
      if (c.type === "date") return; // o ícone de calendário já ocupa o canto
      c.insertAdjacentHTML("afterend", certo);
      const conferir = () => c.closest(".campo").classList.toggle("ok", regras[c.name](c.value));
      c.addEventListener("input", conferir); c.addEventListener("change", conferir);
    });
    posicionar(); addEventListener("resize", posicionar); document.fonts?.ready.then(posicionar);

    form.whatsapp?.addEventListener("input", (e) => {
      const d = e.target.value.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "").slice(0, 11);
      e.target.value = d.length <= 2 ? d : d.length <= 6 ? `(${d.slice(0, 2)}) ${d.slice(2)}`
        : d.length <= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
        : `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
    }, true);

    const det = form.detalhes;
    if (det) {
      const cont = document.createElement("span");
      cont.className = "contador";
      det.parentElement.append(cont);
      const max = Number(det.maxLength) || 1200;
      const contar = () => { cont.textContent = `${det.value.length}/${max}`; cont.classList.toggle("perto", det.value.length > max * 0.9); };
      det.addEventListener("input", contar); contar();
    }

    const enviar = $(".form-enviar", form);
    form.addEventListener("submit", () => {
      // site.js valida e abre o WhatsApp; aqui só o retorno visual quando passou
      setTimeout(() => {
        if ($(".campo.invalido", form)) return;
        const rola = $(".rola > span", enviar);
        const antes = rola?.textContent;
        enviar.classList.add("enviado");
        if (rola) rola.textContent = "Abrindo o WhatsApp ✓";
        setTimeout(() => { enviar.classList.remove("enviado"); if (rola) rola.textContent = antes; }, 2600);
      }, 0);
    });
  }

  // ---------- Cupom: confete de canhoto ----------
  const CORES = ["#fc1176", "#f3efe8", "#ffffff", "#c70a5b", "#ffb547"];
  const confete = (el, n = 34) => {
    if (parado() || !el || !document.body.animate) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < n; i++) {
      const c = document.createElement("i");
      c.className = "confete";
      c.style.setProperty("--c", CORES[i % CORES.length]);
      document.body.append(c);
      const ang = (Math.random() * Math.PI) + Math.PI, vel = 120 + Math.random() * 220;
      const dx = Math.cos(ang) * vel, dy = Math.sin(ang) * vel;
      const giro = (Math.random() - 0.5) * 900;
      c.animate([
        { transform: `translate(${cx}px, ${cy}px) rotate(0deg)`, opacity: 1 },
        { transform: `translate(${cx + dx}px, ${cy + dy}px) rotate(${giro / 2}deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${cx + dx * 1.3}px, ${cy + dy + 260}px) rotate(${giro}deg)`, opacity: 0 },
      ], { duration: 1100 + Math.random() * 600, easing: "cubic-bezier(.2,.6,.4,1)" }).onfinish = () => c.remove();
    }
  };
  $("#cupom-copiar")?.addEventListener("click", (e) => confete(e.currentTarget));
  // festa só na hora em que a pessoa acabou de liberar (não toda vez que reabre o popup)
  const liberado = $("#cupom-liberado");
  let acabouDeEnviar = false;
  $("#cupom-form")?.addEventListener("submit", () => { acabouDeEnviar = true; });
  if (liberado) new MutationObserver(() => {
    if (liberado.hidden || !acabouDeEnviar) return;
    acabouDeEnviar = false;
    setTimeout(() => confete($("#cupom-copiar"), 46), 60);
  }).observe(liberado, { attributes: true, attributeFilter: ["hidden"] });
  // ---------- Portfólio: satélite contorna só a arte e as peças pendem com a rolagem ----------
  const rolo = $("#rolo");
  if (rolo) {
    $$(".peca", rolo).forEach((p) => p.addEventListener("pointerenter", () => {
      const m = p.querySelector("img, video");
      if (m) p.style.setProperty("--cap", `${p.offsetHeight - m.offsetHeight}px`);
    }));
    let ultY = scrollY, arrasto = 0, rodando = false, ultTxt = "";
    const laco = () => {
      arrasto *= 0.88;  // volta pro prumo sozinho
      const txt = Math.abs(arrasto) < 0.05 ? "0" : arrasto.toFixed(2);
      if (txt !== ultTxt) { ultTxt = txt; rolo.style.setProperty("--arrasto", txt); }
      if (txt === "0") { rodando = false; return; }
      requestAnimationFrame(laco);
    };
    addEventListener("scroll", () => {
      const y = window.AV?.sy ?? scrollY, dy = y - ultY; ultY = y;
      if (parado() || !document.getElementById("portfolio").classList.contains("preso")) return;
      arrasto = Math.max(-5, Math.min(5, arrasto - dy * 0.06));  // rolo anda pra esquerda: peça pende pra trás
      if (!rodando) { rodando = true; requestAnimationFrame(laco); }
    }, { passive: true });
  }
  // ---------- "Para empresas...": cada palavra vira um span que acende em onda ----------
  const para = $(".servicos-para");
  if (para) {
    const cores = ["#ffc93c", "#8fb4ff", "#fc1176"];
    let i = 0;
    [...para.childNodes].forEach((n) => {
      if (n.nodeType !== 3 || !n.textContent.trim()) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((pedaco) => {
        if (!pedaco.trim()) { frag.append(pedaco); return; }
        const s = document.createElement("span");
        s.className = "para-p"; s.textContent = pedaco;
        s.style.setProperty("--i", i); s.style.setProperty("--c", cores[i++ % 3]);
        frag.append(s);
      });
      n.replaceWith(frag);
    });
    new IntersectionObserver(([e], io) => {
      if (!e.isIntersecting) return;
      para.classList.add("acende"); io.disconnect();
    }, { threshold: 0.6 }).observe(para);
  }

  // ---------- Clique solta estrelinhas (fora de campos e do popup) ----------
  const coresFaisca = ["#ffc93c", "#8fb4ff", "#fc1176", "#ffffff"];
  let faiscasNoAr = 0;
  document.addEventListener("click", (e) => {
    if (parado() || faiscasNoAr > 2 || e.detail === 0) return;  // detail 0 = teclado
    if (e.target.closest("input, textarea, select, label, .cupom, dialog, [role=dialog], #crm")) return;
    faiscasNoAr++;
    const n = 7;
    for (let k = 0; k < n; k++) {
      const f = document.createElement("i");
      const ang = (k / n) * Math.PI * 2 + Math.random() * 0.6, dist = 34 + Math.random() * 30;
      f.className = "faisca"; f.setAttribute("aria-hidden", "true");
      f.style.cssText = `--x:${e.clientX}px;--y:${e.clientY}px;--dx:${(Math.cos(ang) * dist).toFixed(1)}px;--dy:${(Math.sin(ang) * dist).toFixed(1)}px;--c:${coresFaisca[k % 4]}`;
      document.body.append(f);
      setTimeout(() => f.remove(), 750);
    }
    setTimeout(() => faiscasNoAr--, 750);
  });

  // ---------- Foguete do rodapé: decola e leva a página pro topo ----------
  const foguete = $(".foguete");
  if (foguete) foguete.addEventListener("click", () => {
    if (foguete.classList.contains("decola")) return;
    foguete.classList.add("decola");
    setTimeout(() => {
      if (window.AV?.lenis) AV.lenis.scrollTo(0, { duration: 1.6 });
      else scrollTo({ top: 0, behavior: "smooth" });
    }, parado() ? 0 : 350);
    setTimeout(() => {
      foguete.classList.remove("decola"); foguete.classList.add("volta");
      requestAnimationFrame(() => requestAnimationFrame(() => foguete.classList.remove("volta")));
    }, 1900);
  });
})();
