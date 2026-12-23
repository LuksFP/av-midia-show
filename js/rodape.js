// Barra de contato (o texto vira mensagem no WhatsApp, nada fica salvo) e animações do rodapé só na tela.
(() => {
  const barra = document.getElementById("barra-contato"), rodape = document.querySelector(".rodape");
  barra?.addEventListener("submit", (e) => {
    e.preventDefault();
    const pedido = barra.elements.pedido.value.trim();
    const texto = "Olá! Vim pelo site da Mídia Pronta" + (pedido ? `. Preciso de: ${pedido}` : " e quero falar com vocês.");
    open(AV.linkWhats(texto + (AV.textoVoucher?.() || "")), "_blank", "noopener");
  });
  if (rodape) new IntersectionObserver(([e]) => rodape.classList.toggle("tocando", e.isIntersecting)).observe(rodape);
})();
