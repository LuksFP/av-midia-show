// Animações do rodapé só rodam com ele na tela.
(() => {
  const rodape = document.querySelector(".rodape");
  if (rodape) new IntersectionObserver(([e]) => rodape.classList.toggle("tocando", e.isIntersecting)).observe(rodape);
})();
