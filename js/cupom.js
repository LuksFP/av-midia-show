// Voucher promocional. Na abertura ele entra como claquete (bate, voa e vira a aba do canto);
// o popup em forma de ingresso abre no clique, ou sozinho uma vez, depois de rolar um pouco
// ou quando o mouse vai sair da página.
// O código só aparece depois de nome + CPF + WhatsApp. O site não guarda esses dados: eles
// vão escritos na mensagem do WhatsApp. Quem copia ou usa o código fica com o voucher "pego":
// ele entra sozinho em toda mensagem. Código, desconto e validade ficam em dados.js.
(() => {
  const AV = window.AV;
  const c = AV.cupom;
  const $ = (s) => document.querySelector(s);
  const CHAVE = "midiashow-cupom";
  const DOIS_DIAS = 2 * 864e5;

  const fimDoDia = new Date(`${c.validade}T23:59:59`);
  const valido = c.ativo && !Number.isNaN(fimDoDia.getTime()) && Date.now() <= fimDoDia.getTime();
  if (!valido) { AV.cupomAtivo = () => false; return; }

  const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { return {}; } };
  const gravar = (mudanca) => { try { localStorage.setItem(CHAVE, JSON.stringify({ ...ler(), ...mudanca })); } catch { /* modo anônimo */ } };
  AV.cupomAtivo = () => ler().pegou === c.codigo;
  let dados = ""; // só na memória da página: CPF não vai pro armazenamento do navegador
  AV.textoVoucher = () => (AV.cupomAtivo() ? `\nTenho o voucher ${c.codigo}.${dados}` : "");

  const caixa = $("#cupom"), aba = $("#cupom-aba");
  const passoForm = $("#cupom-form"), passoCodigo = $("#cupom-liberado"), erro = $("#cupom-erro");
  $("#cupom-valor").textContent = c.valor;
  $("#cupom-desc").textContent = c.titulo;
  $("#cupom-regra").textContent = c.regra;
  $("#cupom-codigo").textContent = c.codigo;
  $("#cupom-validade").textContent = `Válido até ${c.validade.split("-").reverse().join("/")}`;
  aba.querySelector("b").textContent = c.valor;

  const usar = $("#cupom-usar");
  const montarUsar = () => { usar.href = AV.linkWhats(`Olá! Peguei o voucher ${c.codigo} (${c.valor} ${c.titulo}) no site e quero fazer um orçamento.${dados}`); };
  montarUsar();
  usar.target = "_blank"; usar.rel = "noopener";

  const pegar = () => { gravar({ pegou: c.codigo }); };

  let focoAntes = null, claquete = null;
  const abrir = () => {
    if (!caixa.hidden) return;
    claquete?.remove(); claquete = null;
    focoAntes = document.activeElement;
    caixa.hidden = false;
    AV.lenis?.stop();
    aba.classList.remove("visivel");
    gravar({ visto: Date.now() });
    mostrarPasso();
    primeiroFocavel()?.focus({ preventScroll: true });
  };
  // A aba entra girando de fora da tela até parar na borda; depois, a cada 10s, chacoalha e acende pra chamar atenção.
  // Animação pelo JS (Web Animations) pra não brigar com o balanço da rolagem, que é CSS.
  const quieto = () => document.documentElement.classList.contains("parado") || !aba.animate;
  let chamada = 0;
  const chamar = () => {
    if (aba.hidden || !aba.classList.contains("visivel") || document.hidden || aba.classList.contains("rolando") || quieto()) return;
    aba.animate([
      { rotate: "0deg", scale: 1, boxShadow: "0 0 0 #fc117600" },
      { rotate: "-10deg", scale: 1.16, boxShadow: "-12px 0 30px #fc1176cc", offset: .2 },
      { rotate: "8deg", scale: 1.12, offset: .4 },
      { rotate: "-6deg", scale: 1.08, offset: .6 },
      { rotate: "3deg", scale: 1.03, offset: .8 },
      { rotate: "0deg", scale: 1, boxShadow: "0 0 0 #fc117600" },
    ], { duration: 1000, easing: "ease-in-out" });
  };
  const mostrarAba = (girando = true) => {
    aba.hidden = false;
    clearInterval(chamada);
    chamada = setInterval(chamar, 10000);
    if (!girando) { // a claquete acabou de pousar aqui: aparece na hora, sem deslizar
      aba.style.transition = "none"; aba.classList.add("visivel"); void aba.offsetWidth; aba.style.transition = "";
      return;
    }
    requestAnimationFrame(() => {
      aba.classList.add("visivel");
      if (!quieto()) aba.animate([
        { translate: "160px 0", rotate: "-720deg", scale: .4, opacity: 0, transformOrigin: "50% 50%" },
        { opacity: 1, offset: .15 },
        { translate: "0 0", rotate: "0deg", scale: 1, opacity: 1, transformOrigin: "50% 50%" },
      ], { duration: 1700, easing: "cubic-bezier(.3, .55, .25, 1)" });
    });
  };

  // ---------- Entrada: claquete na abertura que voa e vira a aba ----------
  const voar = () => {
    const el = claquete;
    if (!el || !caixa.hidden) return;
    const pousar = () => { if (claquete !== el) return; el.remove(); claquete = null; mostrarAba(false); chamar(); };
    if (quieto()) return pousar();
    aba.hidden = false; // sem .visivel ela está fora da tela: serve só pra medir
    const x = el.offsetLeft + el.offsetWidth / 2, y = el.offsetTop + el.offsetHeight / 2;
    const selo = matchMedia("(max-width: 900px)").matches; // no celular a aba é um selo redondo em cima do WhatsApp
    const dx = document.documentElement.clientWidth - aba.offsetWidth / 2 - x - (selo ? 17 : 0);
    const dy = (selo ? aba.offsetTop + aba.offsetHeight / 2 : innerHeight / 2) - y;
    const s = aba.offsetHeight / el.offsetWidth;
    el.animate([
      { translate: "0 0", rotate: "-4deg", scale: 1, easing: "cubic-bezier(.4, 0, .7, 1)" },
      { translate: `${-Math.min(60, x * .2)}px ${dy * .35 - 30}px`, rotate: "-22deg", scale: 1.08, offset: .3, easing: "cubic-bezier(.5, 0, .3, 1)" },
      { translate: `${dx}px ${dy}px`, rotate: selo ? "360deg" : "450deg", scale: s },
    ], { duration: 1150, fill: "forwards" }).finished.then(pousar, () => {});
  };
  const entrarComClaquete = async () => {
    const html = document.documentElement, video = $("#video-abertura");
    if (html.classList.contains("intro")) await new Promise((ok) => document.addEventListener("av:pronto", ok, { once: true }));
    if (video && (video.paused || video.readyState < 3)) await new Promise((ok) => { video.addEventListener("playing", ok, { once: true }); setTimeout(ok, 2500); });
    await new Promise((ok) => setTimeout(ok, 900));
    if (!caixa.hidden || aba.classList.contains("visivel")) return; // o popup já abriu nesse meio-tempo
    if ((AV.sy ?? scrollY) > innerHeight * .5) return mostrarAba(); // já saiu da abertura
    claquete = document.createElement("button");
    claquete.type = "button"; claquete.className = "voucher";
    claquete.innerHTML = '<i aria-hidden="true"></i>Voucher promocional <b></b>';
    claquete.querySelector("b").textContent = c.valor;
    claquete.addEventListener("click", abrir);
    document.body.append(claquete);
    setTimeout(voar, 3600);
  };
  const fechar = () => {
    caixa.hidden = true;
    AV.lenis?.start();
    mostrarAba();
    focoAntes?.focus?.({ preventScroll: true });
  };

  // No celular o picote fica na horizontal: acompanha a altura real do corpo do ingresso
  const ajustarCorte = () => {
    const ing = caixa.querySelector(".cupom-ingresso"), corpo = caixa.querySelector(".cupom-corpo");
    ing.style.setProperty("--corte", `${corpo.offsetHeight}px`);
  };

  caixa.addEventListener("click", (e) => { if (e.target.closest("[data-fechar]")) fechar(); });
  addEventListener("keydown", (e) => {
    if (caixa.hidden) return;
    if (e.key === "Escape") fechar();
    if (e.key === "Tab") { // foco preso no popup
      const f = focaveis();
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  aba.addEventListener("click", abrir);
  // Rolando a página, a aba salta pra fora e balança; parou de rolar, ela volta pro lugar
  let rolagemParou = 0;
  addEventListener("scroll", () => {
    if (aba.hidden || !aba.classList.contains("visivel") || document.documentElement.classList.contains("parado")) return;
    aba.classList.add("rolando");
    clearTimeout(rolagemParou);
    rolagemParou = setTimeout(() => aba.classList.remove("rolando"), 450);
  }, { passive: true });

  $("#cupom-copiar").addEventListener("click", async () => {
    const botao = $("#cupom-copiar"), aviso = $("#cupom-copiado");
    let ok = false;
    try { await navigator.clipboard.writeText(c.codigo); ok = true; }
    catch { // sem https ou navegador antigo: seleciona o texto e tenta o jeito velho
      getSelection().selectAllChildren($("#cupom-codigo"));
      try { ok = document.execCommand("copy"); } catch { ok = false; }
    }
    aviso.textContent = ok ? "copiado ✓" : "segure pra copiar";
    botao.classList.add("copiado");
    pegar();
  });
  usar.addEventListener("click", pegar);

  // ---------- Passo 1: nome + CPF + WhatsApp ----------
  const focaveis = () => [...caixa.querySelectorAll("button, a[href], input:not([tabindex='-1'])")]
    .filter((el) => !el.closest("[hidden]"));
  const primeiroFocavel = () => focaveis().find((el) => !el.matches(".cupom-x"));
  const mostrarPasso = () => {
    const liberou = Boolean(dados) || AV.cupomAtivo();
    passoForm.hidden = liberou;
    passoCodigo.hidden = !liberou;
    ajustarCorte();
  };

  const digitos = (s) => s.replace(/\D/g, "");
  const cpfValido = (d) => {
    if (!/^\d{11}$/.test(d) || /^(\d)\1+$/.test(d)) return false;
    const dv = (n) => { let s = 0; for (let i = 0; i < n; i++) s += d[i] * (n + 1 - i); return ((s * 10) % 11) % 10; };
    return dv(9) === +d[9] && dv(10) === +d[10];
  };
  // 000.000.000-00 enquanto digita
  passoForm.cpf.addEventListener("input", (e) => {
    const d = digitos(e.target.value).slice(0, 11);
    e.target.value = d.replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3}\.\d{3})(\d)/, "$1.$2").replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, "$1-$2");
  });
  // (81) 9 9999-9999 enquanto digita
  passoForm.whatsapp.addEventListener("input", (e) => {
    const d = digitos(e.target.value).replace(/^55(?=\d{10,11}$)/, "").slice(0, 11);
    e.target.value = d.length <= 2 ? d
      : d.length <= 6 ? `(${d.slice(0, 2)}) ${d.slice(2)}`
      : d.length <= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
      : `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
  });

  const marcar = (campo, msg) => {
    erro.textContent = msg;
    [passoForm.nome, passoForm.cpf, passoForm.whatsapp].forEach((c) => c.setAttribute("aria-invalid", String(c === campo)));
    campo?.focus();
  };

  passoForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const nome = passoForm.nome.value.trim();
    const cpf = digitos(passoForm.cpf.value), zap = digitos(passoForm.whatsapp.value);
    if (nome.length < 2) return marcar(passoForm.nome, "Diz seu nome pra gente saber com quem fala.");
    if (!cpfValido(cpf)) return marcar(passoForm.cpf, "Confere o CPF: são 11 números e algum não bateu.");
    if (zap.length < 10 || zap.length > 11) return marcar(passoForm.whatsapp, "Confere o WhatsApp: DDD + número.");
    marcar(null, "");

    dados = `\nNome: ${nome}\nCPF: ${passoForm.cpf.value}\nWhatsApp: ${passoForm.whatsapp.value}`;
    montarUsar();
    mostrarPasso();
    $("#cupom-copiar").focus({ preventScroll: true });
  });


  // Quando aparecer
  const estado = ler();
  const viuRecente = estado.visto && Date.now() - estado.visto < DOIS_DIAS;
  entrarComClaquete();
  if (viuRecente) return;

  const inicio = Date.now();
  let disparou = false;
  const disparar = () => { if (disparou) return; disparou = true; cleanup(); abrir(); };
  // altura medida fora da rolagem (scrollHeight a cada evento forçava recálculo)
  let max = document.documentElement.scrollHeight - innerHeight;
  const medirMax = () => { max = document.documentElement.scrollHeight - innerHeight; };
  addEventListener("resize", medirMax); addEventListener("load", medirMax);
  const porRolagem = () => {
    const y = window.AV?.sy ?? scrollY;
    const passouTempo = Date.now() - inicio > 9000;
    if ((passouTempo && y > innerHeight * 1.2) || y / max > 0.35) disparar();
  };
  const porSaida = (e) => { if (e.clientY <= 0 && Date.now() - inicio > 5000) disparar(); };
  const cleanup = () => { removeEventListener("scroll", porRolagem); document.removeEventListener("mouseout", porSaida); clearTimeout(t); };
  addEventListener("scroll", porRolagem, { passive: true });
  document.addEventListener("mouseout", porSaida);
  const t = setTimeout(() => { if (scrollY > innerHeight * 0.6) disparar(); }, 25000);
})();
