// Rodapé: frase letra por letra, onda de áudio que toca e cresce perto do mouse.
// Tudo só roda com o rodapé na tela (.tocando); a classe .parado para.
(() => {
  // Contato: nome solto em letras pra pularem no hover; o leitor de tela lê a versão inteira
  document.querySelectorAll(".contato-linhas a b").forEach((b) => {
    const t = b.textContent;
    b.innerHTML = `<span class="rl-lida">${t}</span><i aria-hidden="true">${[...t].map((c, i) => `<i class="lt" style="--i:${i}">${c}</i>`).join("")}</i>`;
  });

  const rodape = document.querySelector(".rodape"), frase = rodape?.querySelector(".rodape-frase");
  if (!frase) return;

  // Frase: o leitor de tela lê a versão inteira, os olhos veem as letras soltas
  const texto = frase.textContent.trim();
  let n = 0;
  const letras = (t) => t.trim().split(/\s+/).map((p) =>
    `<span class="rl-pal">${[...p].map((c) => `<i style="--i:${n++}"><b>${c}</b></i>`).join("")}</span>`).join(" ");
  const fim = frase.querySelector("span").textContent, comeco = texto.slice(0, texto.length - fim.length);
  frase.innerHTML = `<span class="rl-lida">${texto}</span><span class="rl" aria-hidden="true">${letras(comeco)}</span><span class="rl rl-rosa" aria-hidden="true">${letras(fim)}</span>`;
  frase.dataset.rev = "letras";

  // Onda: alturas de uma fala (sobe e desce em sílabas), iguais em toda visita
  const onda = document.createElement("div");
  onda.className = "rodape-onda"; onda.setAttribute("aria-hidden", "true");
  const TOTAL = innerWidth > 1700 ? 56 : innerWidth > 1000 ? 36 : 24;
  onda.innerHTML = Array.from({ length: TOTAL }, (_, i) => {
    const silaba = Math.abs(Math.sin(i * 0.42) * Math.cos(i * 0.17 + 0.5));
    const h = 0.16 + 0.84 * silaba * (0.65 + 0.35 * Math.abs(Math.sin(i * 2.3)));
    return `<i style="--i:${i};--h:${h.toFixed(2)};--t:${(0.9 + (i * 7 % 5) * 0.16).toFixed(2)}s"><b></b></i>`;
  }).join("");
  frase.after(onda);
  const barras = [...onda.children];

  if (matchMedia("(hover: hover)").matches) {
    let caixa = null, x = 0, pedido = 0;
    const pintar = () => {
      pedido = 0;
      if (!caixa) return;
      barras.forEach((b, i) => {
        const d = (x - caixa.left - (i + 0.5) * caixa.width / TOTAL) / 70;
        b.style.scale = `1 ${(1 + 1.1 * Math.exp(-d * d)).toFixed(2)}`;
      });
    };
    onda.addEventListener("pointerenter", () => { caixa = onda.getBoundingClientRect(); });
    onda.addEventListener("pointermove", (e) => {
      if (document.documentElement.classList.contains("parado")) return;
      x = e.clientX; if (!pedido) pedido = requestAnimationFrame(pintar);
    });
    onda.addEventListener("pointerleave", () => { caixa = null; barras.forEach((b) => { b.style.scale = ""; }); });
  }

  new IntersectionObserver(([e]) => rodape.classList.toggle("tocando", e.isIntersecting)).observe(rodape);
  // a frase e a onda entram juntas, quando a frase aparece (e de novo a cada volta ao rodapé)
  new IntersectionObserver(([e]) => rodape.classList.toggle("entrou", e.isIntersecting), { threshold: 0.2 }).observe(frase);
})();
