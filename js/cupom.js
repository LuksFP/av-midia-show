// Popup de oferta em forma de ingresso. Aparece uma vez (depois de rolar um pouco,
// ou quando o mouse vai sair da página); fechado, vira uma aba no canto.
// O código só aparece depois de nome + WhatsApp: isso vai pra /api/inscrever e cai
// no painel /crm. Quem copia ou usa o código fica com o cupom "pego": ele entra
// sozinho em toda mensagem de WhatsApp.
(async () => {
  const AV = window.AV;
  // A configuração vem do painel (/crm → /api/cupom). Sem API (arquivo local, queda),
  // fica o que está em dados.js.
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const r = await fetch("/api/cupom", { signal: ctrl.signal });
    clearTimeout(t);
    if (r.ok) Object.assign(AV.cupom, (await r.json()).cupom);
  } catch { /* segue com dados.js */ }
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

  const caixa = $("#cupom"), aba = $("#cupom-aba");
  const passoForm = $("#cupom-form"), passoCodigo = $("#cupom-liberado"), erro = $("#cupom-erro");
  $("#cupom-valor").textContent = c.valor;
  $("#cupom-desc").textContent = c.titulo;
  $("#cupom-regra").textContent = c.regra;
  $("#cupom-codigo").textContent = c.codigo;
  $("#cupom-validade").textContent = `Válido até ${c.validade.split("-").reverse().join("/")}`;
  aba.querySelector("b").textContent = c.valor;

  const usar = $("#cupom-usar");
  usar.href = AV.linkWhats(`Olá! Peguei o cupom ${c.codigo} (${c.valor} ${c.titulo}) no site e quero fazer um orçamento.`);
  usar.target = "_blank"; usar.rel = "noopener";

  const pegar = () => { gravar({ pegou: c.codigo }); };

  let focoAntes = null;
  const abrir = () => {
    if (!caixa.hidden) return;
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
  const mostrarAba = () => {
    aba.hidden = false;
    requestAnimationFrame(() => {
      aba.classList.add("visivel");
      if (!quieto()) aba.animate([
        { translate: "160px 0", rotate: "-720deg", scale: .4, opacity: 0, transformOrigin: "50% 50%" },
        { opacity: 1, offset: .15 },
        { translate: "0 0", rotate: "0deg", scale: 1, opacity: 1, transformOrigin: "50% 50%" },
      ], { duration: 1700, easing: "cubic-bezier(.3, .55, .25, 1)" });
    });
    clearInterval(chamada);
    chamada = setInterval(chamar, 10000);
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

  // ---------- Passo 1: nome + WhatsApp ----------
  const focaveis = () => [...caixa.querySelectorAll("button, a[href], input:not([tabindex='-1'])")]
    .filter((el) => !el.closest("[hidden]"));
  const primeiroFocavel = () => focaveis().find((el) => !el.matches(".cupom-x"));
  const mostrarPasso = () => {
    const liberou = Boolean(ler().liberou);
    passoForm.hidden = liberou;
    passoCodigo.hidden = !liberou;
    ajustarCorte();
  };

  const digitos = (s) => s.replace(/\D/g, "");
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
    [passoForm.nome, passoForm.whatsapp].forEach((c) => c.setAttribute("aria-invalid", String(c === campo)));
    campo?.focus();
  };

  passoForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = passoForm.nome.value.trim();
    const zap = digitos(passoForm.whatsapp.value);
    if (nome.length < 2) return marcar(passoForm.nome, "Diz seu nome pra gente saber com quem fala.");
    if (zap.length < 10 || zap.length > 11) return marcar(passoForm.whatsapp, "Confere o WhatsApp: DDD + número.");
    marcar(null, "");

    const botao = passoForm.querySelector("button[type=submit]");
    botao.disabled = true; botao.textContent = "Liberando…";
    try {
      const r = await fetch("/api/inscrever", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, whatsapp: zap, cupom: c.codigo, site: passoForm.site.value }),
      });
      if (r.status === 422) {
        const { erro: msg, campo } = await r.json();
        botao.disabled = false; botao.textContent = "Liberar meu cupom";
        return marcar(passoForm[campo] ?? passoForm.whatsapp, msg);
      }
      if (!r.ok) console.warn("cupom: não salvou", r.status);
    } catch (err) {
      console.warn("cupom: sem conexão com a API", err); // não trava o visitante por falha nossa
    }
    gravar({ liberou: Date.now() });
    mostrarPasso();
    $("#cupom-copiar").focus({ preventScroll: true });
  });


  // Quando aparecer
  const estado = ler();
  const viuRecente = estado.visto && Date.now() - estado.visto < DOIS_DIAS;
  if (viuRecente) { mostrarAba(); return; }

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
