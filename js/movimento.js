// Entradas ao rolar, títulos palavra a palavra, contadores, faixas e inclinação no mouse.
// Os alvos são marcados aqui (não no HTML) pra o index ficar limpo.
(() => {
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toque = matchMedia("(hover: none)").matches;

  const marcar = (sel, tipo, passo = 0, base = 0) =>
    $$(sel).forEach((el, i) => {
      if (el.dataset.rev) return;
      el.dataset.rev = tipo;
      el.style.setProperty("--d", `${(base + Math.min(i, 8) * passo).toFixed(2)}s`);
    });
  // agrupa por pai: o atraso em cascata recomeça em cada lista
  const cascata = (pai, filho, tipo, passo, base = 0) =>
    $$(pai).forEach((p) => $$(filho, p).forEach((el, i) => {
      el.dataset.rev = tipo;
      el.style.setProperty("--d", `${(base + Math.min(i, 10) * passo).toFixed(2)}s`);
    }));

  // Títulos: quebra em palavras
  $$(".cabeca h2, .equipe-titulo, .socio h3").forEach((h) => {
    const palavras = h.textContent.trim().split(/\s+/);
    (h.querySelector("button") || h).innerHTML = palavras.map((p, i) => `<span class="pal" style="--i:${i}"><span>${p}</span></span>`).join(" ");
    h.dataset.rev = "palavras";
  });

  marcar(".cabeca .num", "desfoca");
  marcar(".cabeca p", "sobe", 0, 0.35);
  cascata(".rolo", ".peca", "direita", 0.09);
  marcar(".rolo-setas", "sobe", 0, 0.3);
  cascata(".servicos-lista", "li", "cai", 0);
  marcar(".abas", "sobe");
  cascata("#painel-shows", ".ingresso", "gira", 0.1, 0.1);
  cascata("#painel-publicidade", ".plano", "sobe", 0.1);
  marcar(".avulso h3, .avulso-texto", "sobe", 0.12);
  marcar(".socio img", "cortina");
  cascata(".socio > div", ":scope > *", "sobe", 0.08, 0.25);
  cascata(".equipe", "li", "sobe", 0.1);
  cascata(".duvidas-lista", "details", "sobe", 0.07);
  cascata(".porque", "li", "esquerda", 0.08, 0.3);
  marcar(".form", "direita", 0, 0.15);
  marcar(".barra", "salta");
  marcar(".logo-pecas-rodape, .rodape-fim", "sobe");
  cascata(".rodape-colunas", ":scope > div", "sobe", 0.1);

  // Elemento com clip-path fica invisível pro IntersectionObserver no Chrome:
  // nesses casos quem é vigiado é o pai, e a classe vai pro filho.
  const alvoDe = new Map();
  const vigia = new IntersectionObserver((entradas) => entradas.forEach((e) => {
    if (!e.isIntersecting) return;
    (alvoDe.get(e.target) || [e.target]).forEach((el) => el.classList.add("visto"));
    vigia.unobserve(e.target);
  }), { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });
  // Serviços: clicar no título abre a lista; clicar de novo recolhe. Cada serviço desce quando
  // entra na tela, sempre um pouco depois do anterior, então a cascata continua na rolagem.
  const abrir = document.getElementById("servicos-abrir"), lista = document.getElementById("servicos-lista");
  if (abrir && lista) {
    const itens = $$("li", lista);
    itens.forEach((li, i) => li.style.setProperty("--n", i));
    let anim = null, ultimo = 0;
    const queda = new IntersectionObserver((entradas) => entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      const agora = performance.now();
      ultimo = Math.min(Math.max(agora, ultimo + 120), agora + 600);
      e.target.style.setProperty("--d", `${((ultimo - agora) / 1000).toFixed(2)}s`);
      e.target.classList.add("visto");
      queda.unobserve(e.target);
    }), { rootMargin: "0px 0px -6% 0px" });
    abrir.addEventListener("click", () => {
      const abrindo = abrir.getAttribute("aria-expanded") !== "true";
      const tela = (h) => Math.min(h, innerHeight);     // só anima o que cabe na tela: o resto da altura muda fora da vista
      const de = tela(lista.offsetHeight);              // no meio da animação, parte de onde está
      anim?.cancel(); anim = null;
      abrir.setAttribute("aria-expanded", String(abrindo));
      const fim = () => {
        anim = null; lista.style.overflow = "";
        if (!abrindo) lista.classList.remove("aberta");
      };
      queda.disconnect();
      if (abrindo) {
        lista.classList.add("aberta");
        itens.forEach((li) => { li.classList.remove("visto"); queda.observe(li); });
      }
      if (document.documentElement.classList.contains("parado") || !lista.animate) return fim();
      lista.style.overflow = "hidden";
      anim = lista.animate({ height: [`${de}px`, `${abrindo ? tela(lista.offsetHeight) : 0}px`] },
        { duration: abrindo ? 800 : 450, easing: "cubic-bezier(.4,0,.1,1)" });
      anim.onfinish = fim;
    });
  }
  $$("[data-rev]").forEach((el) => {
    if (el.dataset.rev === "cai") return;
    if (el.dataset.rev === "cortina") {
      const pai = el.parentElement;
      alvoDe.set(pai, [...(alvoDe.get(pai) || []), el]);
      vigia.observe(pai);
    } else vigia.observe(el);
  });

  // Trocar de aba mostra o painel já "entrado" em cascata
  $$('.abas [role="tab"]').forEach((aba) => aba.addEventListener("click", () => {
    const painel = document.getElementById(aba.getAttribute("aria-controls"));
    const itens = $$("[data-rev]", painel);
    itens.forEach((el) => el.classList.remove("visto"));
    requestAnimationFrame(() => requestAnimationFrame(() => itens.forEach((el) => el.classList.add("visto"))));
  }));

  // Contadores da abertura: contam toda vez que a faixa entra na tela
  const fmt = new Intl.NumberFormat("pt-BR");
  const ficha = document.querySelector(".abertura-ficha");
  const contadores = $$(".abertura-ficha b:not([data-fixo])").map((b) => {
    const m = b.textContent.match(/^(\D*)([\d.]+)(\D*)$/);
    if (!m) return null;
    const alvo = Number(m[2].replace(/\./g, ""));
    return { b, m, alvo, base: alvo, sorteia: Number(b.dataset.sorteia) || 0, inicio: 0, ponto: m[2].includes("."), raf: 0 };
  }).filter(Boolean);
  const escreve = (c, v) => { c.b.textContent = c.m[1] + (c.ponto ? fmt.format(v) : v) + c.m[3]; };
  const conta = (c, atraso) => {
    cancelAnimationFrame(c.raf);
    if (c.sorteia) c.alvo = c.base + 1 + Math.floor(Math.random() * c.sorteia);  // data-sorteia="99": o final muda a cada contagem, de base+1 a base+99
    if (document.documentElement.classList.contains("parado")) {
      escreve(c, c.alvo); return;
    }
    c.inicio = Math.floor(Math.random() * c.alvo * 0.85);  // cada volta sai de um número sorteado e termina sempre no verdadeiro
    escreve(c, c.inicio);
    c.b.classList.add("contando");
    const dur = 2600, t0 = performance.now() + atraso;
    const passo = (t) => {
      const k = Math.max(0, Math.min(1, (t - t0) / dur));
      escreve(c, Math.round(c.inicio + (c.alvo - c.inicio) * (1 - Math.pow(1 - k, 4))));
      if (k < 1) c.raf = requestAnimationFrame(passo);
      else {
        c.b.classList.remove("contando"); c.b.classList.add("chegou");
        setTimeout(() => c.b.classList.remove("chegou"), 700);
      }
    };
    c.raf = requestAnimationFrame(passo);
  };
  if (ficha && contadores.length) {
    {
      // conta uma vez quando o site carrega (mesmo com a faixa meio cortada no rodapé da tela)
      // e uma vez a cada volta pra hero; só rearma quando a faixa sai inteira da tela
      let liberado = false, naTela = false, jaContou = false, avisou = false;
      const roda = () => { jaContou = true; if (!avisou) naTela = true;  // o primeiro aviso da tela pode chegar depois da contagem inicial: não conta de novo
        ficha.classList.add("visto-n"); contadores.forEach((c, i) => conta(c, i * 160)); };
      contadores.forEach((c) => escreve(c, c.inicio));  // começa zerado, sem piscar o número final
      document.addEventListener("av:pronto", () => { liberado = true; setTimeout(roda, 350); }, { once: true });
      // lê todos os avisos: numa rolagem rápida "saiu" e "entrou" chegam juntos
      new IntersectionObserver((avisos) => avisos.forEach((e) => {
        avisou = true;
        if (e.intersectionRatio >= 0.25 && !naTela) { naTela = true; if (liberado && jaContou) roda(); }
        else if (!e.isIntersecting) { naTela = false; ficha.classList.remove("visto-n"); }
      }), { threshold: [0, 0.25] }).observe(ficha);
    }
  }

  // Faixas ligadas à rolagem
  const faixas = $$(".faixa").map((f) => ({ f, t: f.querySelector(".faixa-trilho"), dir: Number(f.dataset.dir || -1) }));
  let pedido = false;
  // medidas fora da rolagem (ler layout depois de escrever estilo força a página inteira a recalcular)
  let max = 0;
  const medir = () => {
    max = document.documentElement.scrollHeight - innerHeight;
    faixas.forEach((o) => { const r = o.f.getBoundingClientRect(); o.topo = r.top + scrollY; o.alt = r.height; o.metade = o.t.scrollWidth / 2; });
  };
  const quadro = () => {
    pedido = false;
    const y = window.AV?.sy ?? scrollY;
    // no fim da página a margem do vigia não deixa o rodapé entrar: libera o que estiver na tela
    if (y >= max - 4) $$("[data-rev]:not(.visto)").forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add("visto"); });
  };
  // Faixas andam sozinhas o tempo todo (~55px/s) e a rolagem dá um empurrão a mais.
  // O laço só roda com alguma faixa na tela; "Pausar animações" no rodapé para tudo.
  const html = document.documentElement;
  let tempo = 0, ultT = 0, laco = 0;
  const naTela = new Set();
  const andar = (t) => {
    const dt = ultT ? Math.min(120, t - ultT) : 0; ultT = t;
    if (!html.classList.contains("parado")) tempo += dt * 0.055;
    const y = window.AV?.sy ?? scrollY;
    faixas.forEach((o) => {
      if (!naTela.has(o.f) || !o.metade) return;
      const andou = (tempo + (innerHeight - (o.topo - y)) * 0.45) % o.metade;
      o.t.style.transform = `translate3d(${o.dir < 0 ? -andou : andou - o.metade}px,0,0)`;
    });
    laco = naTela.size ? requestAnimationFrame(andar) : 0;
  };
  const vigiaFaixa = new IntersectionObserver((es) => {
    es.forEach((e) => { e.isIntersecting ? naTela.add(e.target) : naTela.delete(e.target); e.target.classList.toggle("na-tela", e.isIntersecting); });
    if (naTela.size && !laco) { ultT = 0; laco = requestAnimationFrame(andar); }
  }, { rootMargin: "100px 0px" });
  faixas.forEach((o) => vigiaFaixa.observe(o.f));
  let esperaMedir;
  new ResizeObserver(() => { clearTimeout(esperaMedir); esperaMedir = setTimeout(() => { medir(); quadro(); }, 120); }).observe(document.body);
  medir();
  addEventListener("scroll", () => { if (!pedido) { pedido = true; requestAnimationFrame(quadro); } }, { passive: true });
  addEventListener("resize", () => { medir(); quadro(); });
  addEventListener("load", () => { medir(); quadro(); });
  quadro();

  // Inclinação no mouse (só com mouse de verdade e sem "menos movimento")
  if (!toque && !calmo) {
    $$(".peca img, .equipe img, .socio img").forEach((img) => {
      img.classList.add("inclina");
      img.addEventListener("pointermove", (e) => {
        const r = img.getBoundingClientRect();
        img.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`);
        img.style.setProperty("--rx", `${-((e.clientY - r.top) / r.height - 0.5) * 8}deg`);
      });
      img.addEventListener("pointerleave", () => { img.style.setProperty("--rx", "0deg"); img.style.setProperty("--ry", "0deg"); });
    });
  }
})();
