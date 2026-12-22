// Cursor (anel que segue o mouse), botão "Pausar animações" e pausa das animações infinitas fora da tela.
// O céu espacial (estrelas, planeta, estrela cadente) e os satélites saíram: o fundo agora é preto piano (orbita.css).
// Um laço só de requestAnimationFrame, que dorme quando o mouse para.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const html = document.documentElement;
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;

  let mx = innerWidth / 2, my = innerHeight / 2;  // mouse em px
  let parado = false;
  try { parado = localStorage.getItem("ms-parado") === "1"; } catch { /* anônimo */ }

  // ---------- Animações infinitas só na tela ----------
  // carrossel de logos (regra no secoes.css)
  const vigiaVisivel = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("orb-visivel", e.isIntersecting)), { rootMargin: "80px" });
  const clientes = $("#clientes");
  if (clientes) vigiaVisivel.observe(clientes);

  // ---------- Cursor ----------
  let mira = null, ponto = null, ax = mx, ay = my;
  if (mouse) {
    mira = document.createElement("div"); mira.className = "mira"; mira.setAttribute("aria-hidden", "true");
    mira.innerHTML = '<span class="mira-anel"></span><span class="mira-txt">som</span>';
    ponto = document.createElement("div"); ponto.className = "mira-ponto"; ponto.setAttribute("aria-hidden", "true");
    document.body.append(mira, ponto);
    document.addEventListener("pointerover", (e) => {
      const el = e.target;
      mira.classList.toggle("som", !!el.closest(".peca-video"));
      mira.classList.toggle("alvo", !el.closest(".peca-video") && !!el.closest("a, button, summary, select, input, textarea, label, [role=tab], .clientes-fileiras li"));
      mira.classList.toggle("claro", !!el.closest(".pacotes, .form, .cupom-ingresso"));
    });
    document.addEventListener("pointerleave", () => { mira.classList.remove("on"); ponto.classList.remove("on"); });
  }

  // ---------- Botão de pausar (rodapé) ----------
  const pausar = document.createElement("button");
  pausar.type = "button"; pausar.className = "pausar";
  const rotulo = () => { pausar.innerHTML = `<i></i>${parado ? "Animações pausadas · ligar" : "Pausar animações"}`; pausar.setAttribute("aria-pressed", String(parado)); };
  pausar.addEventListener("click", () => {
    parado = !parado; html.classList.toggle("parado", parado); rotulo();
    try { localStorage.setItem("ms-parado", parado ? "1" : "0"); } catch { /* anônimo */ }
  });
  rotulo(); html.classList.toggle("parado", parado);
  $(".rodape-fim")?.before(pausar);

  // ---------- Laço do cursor ----------
  let rodando = false;
  const quadro = () => {
    if (!mira) return;
    ax += (mx - ax) * 0.18; ay += (my - ay) * 0.18;
    mira.style.transform = `translate3d(${ax.toFixed(1)}px,${ay.toFixed(1)}px,0)`;
    ponto.style.transform = `translate3d(${mx}px,${my}px,0)`;
    // dorme quando o anel alcança o mouse; mexer o mouse acorda
    if (!document.hidden && (Math.abs(mx - ax) > 0.3 || Math.abs(my - ay) > 0.3)) requestAnimationFrame(quadro);
    else rodando = false;
  };
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || !mira) return;
    mx = e.clientX; my = e.clientY;
    mira.classList.add("on"); ponto.classList.add("on");
    if (!rodando) { rodando = true; requestAnimationFrame(quadro); }
  }, { passive: true });
})();
