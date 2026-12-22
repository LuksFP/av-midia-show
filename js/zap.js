// Botão flutuante do WhatsApp (css/zap.css): abre a mensagem de voz sozinho de vez em quando,
// e sempre que o mouse ou o teclado chega nele. Não abre com o popup do cupom na tela.
(() => {
  const zap = document.querySelector(".zap");
  if (!zap) return;
  const PRIMEIRA = 6000, ABERTO = 4200, INTERVALO = 24000;
  let dentro = false, espera = 0;

  zap.querySelector(".zap-ondas").innerHTML = [10, 18, 26, 14, 22, 28, 16, 24, 12, 20, 26, 15, 21, 11]
    .map((h, i) => `<i style="--h:${h};--i:${i}"></i>`).join("");

  const abrir = (sim) => zap.classList.toggle("aberto", sim);
  const agendar = (ms) => { clearTimeout(espera); espera = setTimeout(vez, ms); };
  const vez = () => {
    const cupom = document.getElementById("cupom");
    const livre = !document.hidden && !document.documentElement.classList.contains("parado") && (!cupom || cupom.hidden);
    if (!livre || dentro) return agendar(INTERVALO);
    abrir(true);
    clearTimeout(espera);
    espera = setTimeout(() => { if (!dentro) abrir(false); agendar(INTERVALO); }, ABERTO);
  };

  const entrou = () => { dentro = true; abrir(true); };
  const saiu = () => { dentro = false; abrir(false); agendar(INTERVALO); };
  zap.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") entrou(); });
  zap.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") saiu(); });
  zap.addEventListener("focus", () => { if (zap.matches(":focus-visible")) entrou(); });
  zap.addEventListener("blur", saiu);
  agendar(PRIMEIRA);
})();
