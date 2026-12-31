// Tudo que muda sem mexer no layout fica aqui: contato, cupom, pacotes, equipe, dúvidas.
// Texto tirado do site no Framer (avmidiashow.framer.website). O que está marcado
// com "CONFERIR" foi escrito por nós e precisa do ok do cliente.

window.AV = {
  whatsapp: "5581997510008",
  instagram: "avalonstudiorec",

  // Popup de oferta. ativo:false desliga popup, aba e chip do formulário de uma vez.
  cupom: {
    ativo: true,
    codigo: "MIDIAPRONTA50",          // CONFERIR
    valor: "50%",                    // CONFERIR
    titulo: "de desconto em qualquer um dos nossos serviços",
    regra: "Válido uma vez por cliente.", // CONFERIR
    validade: "2026-12-31",          // AAAA-MM-DD; depois disso o popup some sozinho
  },

  pacotes: {
    // Vazios por dentro a pedido do André (31/12/2026), até ele mandar o conteúdo novo: aí é só pôr frase e itens.
    shows: [
      { nome: "Área VIP", preco: 397 },
      { nome: "Camarote", preco: 497, selo: "Mais contratado" },
      { nome: "Open Black Premium", preco: 997 },
    ],
    publicidade: [
      { nome: "Essencial" },
      { nome: "Prime", selo: "Mais contratado" },
      { nome: "360" },
    ],
  },

  // Texto do cliente. Prazo de 24 horas igual ao da abertura.
  duvidas: [
    ["Demora muito?", "Que nada. A entrega é em até 24 horas."],
    ["Sou obrigado a fechar pacote?", "Não. Pede só o que precisar."],
    ["É caro?", "Depende do serviço e da quantidade. Pergunta sem compromisso."],
    ["Preciso ir aí?", "Só se quiser. Dá pra resolver tudo online."],
  ],
};
