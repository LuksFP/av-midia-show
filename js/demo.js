// Estúdio aberto: rascunho de chamada de show. Voz do navegador (speechSynthesis, pt-BR)
// em cima de uma trilha sintetizada na hora (Web Audio), com faders, VU e texto que acende.
// É prévia: o aviso na tela diz que a gravação de verdade é com locutor.
(() => {
  const $ = (s) => document.querySelector(s);
  const sec = $("#demo");
  if (!sec) return;
  const AV = window.AV;
  const ficha = $("#demo-ficha"), texto = $("#demo-texto"), canvas = $("#demo-onda");
  const play = $("#demo-play"), quero = $("#demo-quero"), aviso = $("#demo-aviso"), tc = $("#demo-tc");
  const fala = window.speechSynthesis;

  // ---------- Roteiro ----------
  const dias = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const meses = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const quando = (v) => {
    if (!v) return "em breve";
    const [a, m, d] = v.split("-").map(Number), dt = new Date(a, m - 1, d);
    return `${dias[dt.getDay()]}, ${d} de ${meses[m - 1]}`;
  };
  const MODELOS = {
    show: (a, q, l) => [`Atenção, ${l}!`, `É ${q}!`, `${a}, ao vivo!`, "Ingressos à venda. Garanta o seu!"],
    pagode: (a, q, l) => ["Chegou a hora do pagode!", `${a}, ${q},`, `no ${l}.`, "Chama a galera e vem!"],
    sertanejo: (a, q, l) => ["Segura o paredão!", `${q}, tem ${a}`, `no ${l}!`, "Não fica de fora não!"],
    eletronica: (a, q, l) => [`${l} apresenta:`, `${a}!`, `${q}.`, "Uma noite pra ficar na história."],
  };
  const dados = () => ({
    atracao: ficha.atracao.value.trim() || "Priscila Senna",
    local: ficha.local.value.trim() || "Marco Zero",
    data: ficha.data.value,
    ritmo: ficha.ritmo.value,
  });
  const frases = () => { const d = dados(); return MODELOS[d.ritmo](d.atracao, quando(d.data), d.local); };
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const mostrarTexto = () => { texto.innerHTML = frases().map((f, i) => `<span class="p" data-i="${i}">${esc(f)}</span>`).join(" "); };
  const atualizarQuero = () => {
    const d = dados();
    const cupom = AV.cupomAtivo?.() ? `\nTenho o cupom ${AV.cupom.codigo}.` : "";
    quero.href = AV.linkWhats(`Olá! Testei a chamada no site e quero gravar de verdade.\n• Atração: ${d.atracao}\n• Quando: ${quando(d.data)}\n• Onde: ${d.local}\n• Ritmo: ${ficha.querySelector("input[name=ritmo]:checked + span").textContent}${cupom}`);
  };
  ficha.addEventListener("input", () => { if (!tocando) mostrarTexto(); atualizarQuero(); });
  ficha.addEventListener("submit", (e) => e.preventDefault());

  // ---------- Áudio ----------
  let ctx, mestre, analisador, gTrilha, gEfeito, laco = 0, tocando = false, inicio = 0, fimTrilha = 0;
  const RITMO = { show: 124, pagode: 98, sertanejo: 104, eletronica: 128 };
  const nivel = (n) => (Number(ficha[n].value) / 100) ** 1.6;
  const ruido = () => {
    const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  };
  let bufRuido;
  const montar = () => {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    mestre = ctx.createGain(); mestre.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    analisador = ctx.createAnalyser(); analisador.fftSize = 1024;
    gTrilha = ctx.createGain(); gEfeito = ctx.createGain();
    gTrilha.connect(mestre); gEfeito.connect(mestre); mestre.connect(comp).connect(analisador).connect(ctx.destination);
    bufRuido = ruido();
  };
  const bumbo = (t) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    o.connect(g).connect(gTrilha); o.start(t); o.stop(t + 0.35);
  };
  const chiado = (t, dur, freq, vol, tipo = "highpass", destino = gTrilha) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bufRuido; f.type = tipo; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(destino); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  };
  const baixo = (t, nota, dur) => {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = "sawtooth"; o.frequency.value = 55 * 2 ** (nota / 12);
    f.type = "lowpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(180, t + dur);
    g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f).connect(g).connect(gTrilha); o.start(t); o.stop(t + dur + 0.02);
  };
  const acorde = (t, notas, dur) => notas.forEach((n) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.value = 220 * 2 ** (n / 12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(gTrilha); o.start(t); o.stop(t + dur + 0.02);
  });
  // efeito: whoosh na entrada e impacto no fim
  const whoosh = (t) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bufRuido; s.loop = true; f.type = "bandpass"; f.Q.value = 2;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(6000, t + 0.9);
    g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.8); g.gain.exponentialRampToValueAtTime(0.001, t + 1.05);
    s.connect(f).connect(g).connect(gEfeito); s.start(t); s.stop(t + 1.1);
  };
  const impacto = (t) => { bumbo(t); chiado(t, 1.6, 400, 0.6, "lowpass", gEfeito); chiado(t, 0.9, 5000, 0.25, "highpass", gEfeito); };

  // padrões: 16 passos por compasso
  const PADROES = {
    show:       { k: "x...x...x...x...", s: "....x.......x...", h: "..x...x...x...x.", b: [0, 0, 7, 5], c: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [3, 7, 10]] },
    pagode:     { k: "x.....x...x.....", s: "...x..x....x..x.", h: "xxxxxxxxxxxxxxxx", b: [0, 5, 7, 5], c: [[0, 4, 7], [5, 9, 12], [2, 5, 9], [7, 11, 14]] },
    sertanejo:  { k: "x..x..x.x..x..x.", s: "....x.......x...", h: "x.x.x.x.x.x.x.x.", b: [0, 0, 5, 7], c: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]] },
    eletronica: { k: "x...x...x...x...", s: "....x.......x...", h: "..x...x...x...x.", b: [0, 0, 3, 5], c: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]] },
  };
  const agendarTrilha = (t0, compassos) => {
    const r = ficha.ritmo.value, p = PADROES[r], passo = 60 / RITMO[r] / 4;
    for (let c = 0; c < compassos; c++) for (let i = 0; i < 16; i++) {
      const t = t0 + (c * 16 + i) * passo;
      if (p.k[i] === "x") bumbo(t);
      if (p.s[i] === "x") chiado(t, 0.16, 1500, 0.45, "bandpass");
      if (p.h[i] === "x") chiado(t, 0.04, 8000, r === "pagode" ? 0.12 : 0.18);
      if (i % 4 === 0) baixo(t, p.b[(i / 4) | 0], passo * 3.2);
      if (i === 0) acorde(t, p.c[c % 4], passo * 15);
    }
    return t0 + compassos * 16 * passo;
  };
  const aplicarMesa = () => {
    if (!ctx) return;
    const agora = ctx.currentTime;
    gTrilha.gain.setTargetAtTime(nivel("trilha") * (falando ? 0.45 : 1), agora, 0.08); // abaixa a trilha embaixo da voz
    gEfeito.gain.setTargetAtTime(nivel("efeitos"), agora, 0.05);
  };
  ["trilha", "efeitos", "voz"].forEach((n) => ficha[n].addEventListener("input", aplicarMesa));

  // ---------- Voz ----------
  let falando = false, voz = null;
  const escolherVoz = () => {
    const vs = fala?.getVoices() ?? [];
    voz = vs.find((v) => /pt-BR/i.test(v.lang) && /google|natural|online/i.test(v.name)) || vs.find((v) => /pt-BR/i.test(v.lang)) || vs.find((v) => /^pt/i.test(v.lang)) || null;
  };
  if (fala) { escolherVoz(); fala.addEventListener?.("voiceschanged", escolherVoz); }

  const acender = (i) => texto.querySelectorAll(".p").forEach((el) => {
    const n = Number(el.dataset.i);
    el.classList.toggle("lida", n < i); el.classList.toggle("agora", n === i);
  });
  // sem voz no aparelho: o texto acende no tempo da trilha, como teleprompter
  const falarFrases = (lista, quandoAcabar) => {
    let i = 0;
    const proxima = () => {
      if (!tocando) return;
      if (i >= lista.length) { falando = false; aplicarMesa(); return quandoAcabar(); }
      acender(i);
      if (!voz) { falando = true; aplicarMesa(); i++; return setTimeout(proxima, 1500); }
      const u = new SpeechSynthesisUtterance(lista[i]);
      u.voice = voz; u.lang = voz.lang; u.rate = ficha.ritmo.value === "pagode" ? 1.05 : 1.12; u.pitch = 0.85;
      u.volume = Math.max(0.05, nivel("voz"));
      u.onstart = () => { falando = true; aplicarMesa(); };
      u.onend = u.onerror = () => { i++; proxima(); };
      fala.speak(u);
    };
    proxima();
  };

  // ---------- Tocar / parar ----------
  const parar = (terminou = false) => {
    tocando = false; falando = false;
    fala?.cancel();
    if (ctx) { gTrilha.gain.cancelScheduledValues(ctx.currentTime); gTrilha.gain.setTargetAtTime(0, ctx.currentTime, 0.05); gEfeito.gain.setTargetAtTime(0, ctx.currentTime, 0.08); }
    sec.classList.remove("tocando");
    play.setAttribute("aria-label", "Tocar a prévia");
    if (terminou) { sec.classList.add("tocou"); acender(99); }
    else mostrarTexto();
    // a trilha já agendada continua no contexto mudo: suspende pra não gastar
    setTimeout(() => { if (!tocando) ctx?.suspend(); }, 400);
  };
  const tocar = async () => {
    montar();
    await ctx.resume();
    // canais novos a cada play: as notas que sobraram do take anterior ficam no canal desligado
    gTrilha.disconnect(); gEfeito.disconnect();
    gTrilha = ctx.createGain(); gEfeito = ctx.createGain();
    gTrilha.connect(mestre); gEfeito.connect(mestre);
    tocando = true; mostrarTexto(); atualizarQuero();
    sec.classList.add("tocando");
    play.setAttribute("aria-label", "Parar");
    aviso.textContent = voz ? "Prévia com a voz do seu aparelho. A gravação de verdade é com locutor."
      : "Seu aparelho não tem voz em português: a prévia mostra o texto no ritmo. A gravação de verdade é com locutor.";
    const t0 = ctx.currentTime + 0.05;
    inicio = t0;
    aplicarMesa();
    whoosh(t0);
    fimTrilha = agendarTrilha(t0 + 0.9, 6);
    setTimeout(() => falarFrases(frases(), () => {
      if (!tocando) return;
      const t = Math.max(ctx.currentTime + 0.15, 0);
      impacto(t);
      setTimeout(() => parar(true), 1700);
    }), 1300);
    // segurança: se a fala travar, para quando a trilha acaba
    setTimeout(() => { if (tocando) parar(true); }, (fimTrilha - t0) * 1000 + 6000);
    desenhar();
  };
  play.addEventListener("click", () => (tocando ? parar() : tocar()));
  addEventListener("pagehide", () => parar());

  // ---------- Onda e timecode ----------
  const c2d = canvas.getContext("2d");
  const ajustar = () => { const r = canvas.getBoundingClientRect(); canvas.width = r.width * devicePixelRatio; canvas.height = r.height * devicePixelRatio; desenharParado(); };
  const desenharParado = (fase = 0) => {
    const w = canvas.width, h = canvas.height;
    c2d.clearRect(0, 0, w, h);
    const barras = 64, lb = w / barras;
    for (let i = 0; i < barras; i++) {
      const a = (Math.sin(i * 0.45 + fase) * 0.5 + 0.5) * 0.12 + 0.03;
      c2d.fillStyle = "#2a282d";
      c2d.fillRect(i * lb + 1, h / 2 - (a * h) / 2, lb - 3, a * h);
    }
  };
  const desenhar = () => {
    cancelAnimationFrame(laco);
    const dadosF = new Uint8Array(analisador.frequencyBinCount);
    const quadro = () => {
      if (!tocando) { desenharParado(); tc.textContent = "00:00:00"; return; }
      analisador.getByteFrequencyData(dadosF);
      const w = canvas.width, h = canvas.height, barras = 64, lb = w / barras;
      c2d.clearRect(0, 0, w, h);
      for (let i = 0; i < barras; i++) {
        const v = dadosF[Math.floor((i / barras) ** 1.6 * dadosF.length * 0.7)] / 255;
        const a = Math.max(0.03, v * (falando ? 1 : 0.8));
        c2d.fillStyle = v > 0.82 ? "#ffffff" : "#fc1176";
        c2d.fillRect(i * lb + 1, h / 2 - (a * h) / 2, lb - 3, a * h);
      }
      const s = Math.max(0, ctx.currentTime - inicio), q = Math.floor((s % 1) * 30);
      tc.textContent = `00:${String(Math.floor(s)).padStart(2, "0")}:${String(q).padStart(2, "0")}`;
      laco = requestAnimationFrame(quadro);
    };
    quadro();
  };
  new ResizeObserver(ajustar).observe(canvas);

  mostrarTexto(); atualizarQuero();
})();
