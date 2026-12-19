// Rodada "faz tds" (2026-12-07): equalizador de verdade no "Ouvir a chamada", cursor que diz
// o que o clique faz, arte do portfólio em tela cheia, painel de lançamento no orçamento,
// resposta das dúvidas em teleprompter, estrelas que formam a frase final.
// Tudo por evento ou uma vez só: nenhum laço fica rodando com a tela parada.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const html = document.documentElement;
  const parado = () => html.classList.contains("parado");
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;

  // ---------- 1. Equalizador do "Ouvir a chamada" no ritmo do áudio ----------
  let ctxAudio = null;
  $$(".peca-video").forEach((peca) => {
    const v = $("video", peca), b = $(".som", peca), barras = $$(".ondas i", b);
    let analisador = null, dados = null, raf = 0;
    const desenhar = () => {
      analisador.getByteFrequencyData(dados);
      // 4 faixas: grave, médio-grave, médio, agudo
      [[1, 3], [3, 6], [6, 11], [11, 20]].forEach(([a, z], i) => {
        let s = 0; for (let k = a; k < z; k++) s += dados[k];
        barras[i].style.height = `${Math.max(18, Math.min(100, (s / (z - a)) / 2.2))}%`;
      });
      raf = requestAnimationFrame(desenhar);
    };
    const parar = () => { cancelAnimationFrame(raf); raf = 0; barras.forEach((i) => { i.style.height = ""; }); b.classList.remove("eq"); };
    b.addEventListener("click", () => {
      // site.js já trocou o aria-pressed neste mesmo clique (ouvinte dele vem antes)
      setTimeout(() => {
        if (b.getAttribute("aria-pressed") !== "true") return parar();
        try {
          ctxAudio ??= new (window.AudioContext || window.webkitAudioContext)();
          ctxAudio.resume();
          if (!analisador) {
            const fonte = ctxAudio.createMediaElementSource(v);
            analisador = ctxAudio.createAnalyser(); analisador.fftSize = 64; analisador.smoothingTimeConstant = 0.7;
            fonte.connect(analisador); analisador.connect(ctxAudio.destination);
            dados = new Uint8Array(analisador.frequencyBinCount);
          }
          b.classList.add("eq");
          if (!raf) raf = requestAnimationFrame(desenhar);
        } catch { /* sem Web Audio: fica a animação de CSS */ }
      }, 0);
    });
    // calou por outro botão (site.js cala os outros vídeos) ou o vídeo saiu da tela
    new MutationObserver(() => { if (b.getAttribute("aria-pressed") !== "true" && raf) parar(); })
      .observe(b, { attributes: true, attributeFilter: ["aria-pressed"] });
    v.addEventListener("pause", () => { if (raf) parar(); });
    // clicar no próprio vídeo faz o mesmo que o botão
    v.addEventListener("click", () => b.click());
  });

  // ---------- 2. Cursor diz o que o clique faz ----------
  if (mouse) {
    document.addEventListener("pointerover", (e) => {
      const mira = $(".mira"), txt = mira && $(".mira-txt", mira);
      if (!txt) return;
      const peca = e.target.closest(".peca");
      if (peca?.classList.contains("peca-video")) {
        txt.textContent = $(".som", peca).getAttribute("aria-pressed") === "true" ? "mudo" : "play";
        mira.classList.remove("ver");
      } else if (peca) {
        txt.textContent = "ver"; mira.classList.add("ver");
      } else mira.classList.remove("ver");
    });
    document.addEventListener("click", (e) => {
      const peca = e.target.closest(".peca-video"), txt = $(".mira-txt");
      if (peca && txt) setTimeout(() => { txt.textContent = $(".som", peca).getAttribute("aria-pressed") === "true" ? "mudo" : "play"; }, 0);
    });
  }

  // ---------- 3. Arte do portfólio em tela cheia ----------
  const artes = $$(".peca:not(.peca-video)").map((p) => ({ p, img: $("img", p), legenda: $("figcaption", p)?.textContent || "" }));
  if (artes.length) {
    const caixa = document.createElement("div");
    caixa.className = "tela-cheia"; caixa.hidden = true;
    caixa.setAttribute("role", "dialog"); caixa.setAttribute("aria-modal", "true"); caixa.setAttribute("aria-label", "Arte em tela cheia");
    caixa.innerHTML = `
      <div class="tc-fundo"></div>
      <figure class="tc-quadro"><img alt=""><figcaption><span class="tc-legenda"></span><span class="tc-conta"></span></figcaption></figure>
      <button class="tc-fechar" type="button" aria-label="Fechar">×</button>
      <button class="tc-seta tc-ant" type="button" aria-label="Arte anterior">←</button>
      <button class="tc-seta tc-prox" type="button" aria-label="Próxima arte">→</button>`;
    document.body.append(caixa);
    const img = $(".tc-quadro img", caixa), quadro = $(".tc-quadro", caixa);
    let atual = 0, voltarFoco = null;
    const mostrar = (i, dir = 0) => {
      atual = (i + artes.length) % artes.length;
      const a = artes[atual];
      img.src = a.img.currentSrc && !a.img.currentSrc.includes("-480") ? a.img.currentSrc : a.img.src;
      img.alt = a.img.alt;
      $(".tc-legenda", caixa).textContent = a.legenda;
      $(".tc-conta", caixa).textContent = `${String(atual + 1).padStart(2, "0")} / ${String(artes.length).padStart(2, "0")}`;
      if (dir && !parado()) quadro.animate({ opacity: [0, 1], transform: [`translateX(${dir * 60}px) rotate(${dir * 2}deg)`, "none"] }, { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" });
    };
    const abrir = (i) => {
      voltarFoco = document.activeElement;
      mostrar(i);
      caixa.hidden = false; html.classList.add("tc-aberta");
      window.AV?.lenis?.stop();
      const de = artes[atual].img.getBoundingClientRect();
      requestAnimationFrame(() => {
        caixa.classList.add("on");
        const para = img.getBoundingClientRect();
        if (!parado() && para.width) {
          // cresce do lugar onde a arte estava
          const s = de.width / para.width;
          img.animate({ transform: [`translate(${de.left - para.left}px,${de.top - para.top}px) scale(${s})`, "none"], borderRadius: ["18px", "14px"] },
            { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)" });
        }
        $(".tc-fechar", caixa).focus();
      });
    };
    const fechar = () => {
      caixa.classList.remove("on");
      setTimeout(() => { caixa.hidden = true; html.classList.remove("tc-aberta"); window.AV?.lenis?.start(); voltarFoco?.focus?.(); }, parado() ? 0 : 260);
    };
    artes.forEach((a, i) => {
      a.p.tabIndex = 0; a.p.setAttribute("role", "button"); a.p.setAttribute("aria-label", `Ver em tela cheia: ${a.legenda}`);
      a.p.addEventListener("click", () => abrir(i));
      a.p.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(i); } });
    });
    $(".tc-fechar", caixa).addEventListener("click", fechar);
    $(".tc-fundo", caixa).addEventListener("click", fechar);
    $(".tc-ant", caixa).addEventListener("click", () => mostrar(atual - 1, -1));
    $(".tc-prox", caixa).addEventListener("click", () => mostrar(atual + 1, 1));
    document.addEventListener("keydown", (e) => {
      if (caixa.hidden) return;
      if (e.key === "Escape") fechar();
      else if (e.key === "ArrowRight") mostrar(atual + 1, 1);
      else if (e.key === "ArrowLeft") mostrar(atual - 1, -1);
      else if (e.key === "Tab") {  // foco preso dentro da caixa
        const bts = $$("button", caixa), i = bts.indexOf(document.activeElement);
        e.preventDefault(); bts[(i + (e.shiftKey ? -1 : 1) + bts.length) % bts.length].focus();
      }
    });
    // arrastar pro lado no celular
    let x0 = null;
    quadro.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    quadro.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) mostrar(atual + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
  }

  // ---------- 4. Orçamento: painel de lançamento ----------
  const form = $("#form");
  if (form) {
    const luzes = [
      ["Nome", () => form.nome.value.trim().length > 1, true],
      ["Pedido", () => Boolean(form.tipo.value), true],
      ["Data ou tema", () => Boolean(form.data.value) || form.tema.value.trim().length > 1, false],
      ["Detalhes", () => form.detalhes.value.trim().length > 5, false],
    ];
    const painel = document.createElement("div");
    painel.className = "lancamento"; painel.setAttribute("aria-live", "polite");
    painel.innerHTML = `<p class="lanc-titulo"><span>Checklist de lançamento</span><b class="lanc-status">Aguardando</b></p>
      <ul>${luzes.map(([n, , obrig]) => `<li><i></i>${n}${obrig ? "" : " <small>extra</small>"}</li>`).join("")}</ul>`;
    const enviar = $(".form-enviar", form);
    enviar.before(painel);
    const lis = $$("li", painel), status = $(".lanc-status", painel);
    const conferir = () => {
      let obrigOk = true, total = 0;
      luzes.forEach(([, ok, obrig], i) => {
        const v = ok(); lis[i].classList.toggle("on", v);
        if (v) total++; else if (obrig) obrigOk = false;
      });
      status.textContent = obrigOk ? (total === luzes.length ? "Tudo pronto · T-0" : "Pronto pra lançar") : "Aguardando";
      painel.classList.toggle("pronto", obrigOk); enviar.classList.toggle("pronto", obrigOk);
    };
    form.addEventListener("input", conferir); form.addEventListener("change", conferir); conferir();
    form.addEventListener("submit", () => {
      setTimeout(() => {
        if ($(".campo.invalido", form) || parado()) return;
        const r = enviar.getBoundingClientRect();
        const f = document.createElement("div");
        f.className = "foguete-voo"; f.setAttribute("aria-hidden", "true");
        f.innerHTML = $(".foguete svg")?.outerHTML || "";
        f.style.left = `${r.left + r.width / 2}px`; f.style.top = `${r.top}px`;
        document.body.append(f);
        setTimeout(() => f.remove(), 1500);
      }, 0);
    });
  }

  // ---------- 8. Dúvidas: resposta aparece como teleprompter ----------
  const digitar = (p) => {
    if (parado() || p.dataset.digitado) return;
    p.dataset.digitado = "1";
    const palavras = p.textContent.split(/(\s+)/);
    const passo = Math.min(26, 1100 / Math.max(1, palavras.length / 2));
    let i = 0;
    p.innerHTML = palavras.map((w) => (w.trim() ? `<span class="tp" style="--d:${(i++ * passo).toFixed(0)}ms">${w.replace(/</g, "&lt;")}</span>` : w)).join("") + '<span class="tp-cursor" aria-hidden="true"></span>';
    p.classList.add("digitando");
    setTimeout(() => p.classList.remove("digitando"), i * passo + 900);
  };
  const lista = $("#duvidas-lista");
  if (lista) {
    lista.addEventListener("toggle", (e) => { if (e.target.open) { const p = $("p", e.target); if (p) digitar(p); } }, true);
    new IntersectionObserver(([e], io) => {
      if (!e.isIntersecting) return; io.disconnect();
      const p = $("details[open] p", lista); if (p) { p.dataset.digitado = ""; digitar(p); }
    }, { threshold: 0.3 }).observe(lista);
  }

  // ---------- 9. Final: estrelas que se juntam e formam a frase ----------
  const final = $(".final"), titulo = final && $(".final h2", final), tela = final && $("canvas", final);
  if (final && titulo && tela?.getContext) {
    const palavras = titulo.textContent.trim().split(/\s+/);
    titulo.innerHTML = palavras.map((w) => `<span>${w}</span>`).join(" ");
    const formar = () => {
      if (parado()) return final.classList.add("formou");
      const rf = final.getBoundingClientRect();
      tela.width = Math.round(rf.width); tela.height = Math.round(rf.height);
      const g = tela.getContext("2d");
      // desenha as palavras exatamente onde o CSS as colocou, numa tela fora da vista, e sorteia pontos
      const fora = document.createElement("canvas"); fora.width = tela.width; fora.height = tela.height;
      const go = fora.getContext("2d", { willReadFrequently: true });
      const cs = getComputedStyle(titulo);
      go.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; go.textBaseline = "alphabetic"; go.fillStyle = "#fff";
      const caixa = cs.textTransform === "uppercase";
      $$("span", titulo).forEach((s) => {
        const r = s.getBoundingClientRect();
        const m = go.measureText("H");
        go.fillText(caixa ? s.textContent.toUpperCase() : s.textContent, r.left - rf.left, r.top - rf.top + (r.height + m.actualBoundingBoxAscent) / 2);
      });
      const px = go.getImageData(0, 0, fora.width, fora.height).data;
      const passo = innerWidth < 700 ? 4 : 5, alvos = [];
      for (let y = 0; y < fora.height; y += passo) for (let x = 0; x < fora.width; x += passo) if (px[(y * fora.width + x) * 4 + 3] > 140) alvos.push([x, y]);
      const cores = ["#ffffff", "#ffffff", "#8fb4ff", "#ffc93c", "#fc1176"];
      const pts = alvos.map(([x, y]) => ({ x, y, sx: Math.random() * tela.width, sy: Math.random() * tela.height, c: cores[(Math.random() * cores.length) | 0], d: Math.random() * 0.35 }));
      const dur = 1700, t0 = performance.now();
      final.classList.add("formando");
      const quadro = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        g.clearRect(0, 0, tela.width, tela.height);
        for (const p of pts) {
          const kk = Math.max(0, Math.min(1, (k - p.d) / (1 - p.d)));
          const e = 1 - Math.pow(1 - kk, 3);
          g.fillStyle = p.c;
          g.fillRect(p.sx + (p.x - p.sx) * e, p.sy + (p.y - p.sy) * e, 2, 2);
        }
        if (k < 1) requestAnimationFrame(quadro);
        else { final.classList.add("formou"); setTimeout(() => g.clearRect(0, 0, tela.width, tela.height), 900); }
      };
      requestAnimationFrame(quadro);
    };
    new IntersectionObserver(([e], io) => {
      if (!e.isIntersecting) return; io.disconnect();
      (document.fonts?.ready || Promise.resolve()).then(formar);
    }, { threshold: 0.55 }).observe(final);
  }
})();

// Claquete "Em mais uma produção": uma vez por carregamento, depois que a abertura sai e o
// vídeo da hero começa a rodar (ou em 2,5 s, se ele demorar). Some sozinha.
(() => {
  const abertura = document.querySelector(".abertura"), video = document.getElementById("video-abertura");
  if (!abertura) return;
  const html = document.documentElement;
  const abriu = new Promise((ok) => (html.classList.contains("intro") ? document.addEventListener("av:pronto", ok, { once: true }) : ok()));
  const rodando = new Promise((ok) => {
    if (!video || (!video.paused && video.readyState > 2)) return ok();
    video.addEventListener("playing", ok, { once: true });
    setTimeout(ok, 2500);
  });
  Promise.all([abriu, rodando]).then(() => setTimeout(() => {
    const c = document.createElement("p");
    c.className = "no-set"; c.setAttribute("role", "status");
    c.innerHTML = '<i aria-hidden="true"></i>Em mais uma produção';
    abertura.append(c);
    setTimeout(() => {
      if (html.classList.contains("parado")) return c.remove();
      c.classList.add("sai");
      c.addEventListener("animationend", (e) => { if (e.target === c) c.remove(); });
    }, 3000);
  }, 900));
})();
