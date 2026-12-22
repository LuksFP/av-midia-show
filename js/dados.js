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
    shows: [
      {
        nome: "Área VIP", preco: 397, frase: "Para começar com o essencial.",
        itens: ["Chamada Principal", "Chamada Secundária", "Chamada para Redes Sociais",
          "Vinheta Personalizada", "Versão de Encerramento", "Produção e edição profissional"],
      },
      {
        nome: "Camarote", preco: 497, frase: "Mais espaço e alcance.", selo: "Mais contratado",
        base: "Área VIP",
        itens: ["É Hoje", "É Amanhã", "Parte Cantada", "Chamada de Reforço", "Atualizações rápidas"],
      },
      {
        nome: "Frontstage", preco: 597, frase: "O pacote mais completo.", base: "Camarote",
        itens: ["Tá Chegando a Hora", "Parte Cantada Premium", "Versões especiais para carro de som",
          "Gravação com a sua direção presencial, acompanhando locutor e editor",
          "Mais opções de versões para divulgação"],
      },
      {
        nome: "Open Black Premium", preco: 997, frase: "Para quem quer presença total.", base: "Frontstage",
        itens: ["Produção Audiovisual Completa", "Vídeo Promocional 15s", "Vídeo Promocional 30s",
          "Fotografia Profissional", "Motion Graphics", "Materiais para Painéis de LED",
          "Conteúdo para campanhas", "Designer exclusivo dedicado ao seu show ou evento",
          "Cobertura de Eventos", "Assessoria de Imprensa Premium", "Direção de Jornalismo",
          "Produção de Releases", "Atendimento Prioritário"],
      },
    ],
    publicidade: [
      {
        nome: "Pop", frase: "Ideal para quem está começando.",
        itens: ["Locução", "Spot Comercial", "Arte Estática", "Conteúdo para Redes Sociais"],
      },
      {
        nome: "Plus", frase: "Mais espaço e alcance.", base: "Pop",
        itens: ["Vídeos Institucionais", "Motion Graphics", "Planejamento de Campanhas",
          "Mais conteúdo para redes sociais"],
      },
      {
        nome: "Prime", frase: "O pacote mais completo.", base: "Plus", selo: "Mais contratado",
        itens: ["Produção Audiovisual", "Fotografia", "Gestão de Campanhas", "Conteúdo Multiplataforma",
          "Rádio", "TV", "Identidade Visual", "Atendimento Prioritário"],
      },
      {
        nome: "Infiniti", frase: "Para quem quer presença total.", base: "Prime", selo: "Solução completa",
        itens: ["Produção Audiovisual Completa", "Designer Exclusivo", "Direção Criativa",
          "Motion Graphics Premium", "Produção para TV", "Produção para Rádio",
          "Conteúdo para todas as redes sociais", "Cobertura de Eventos",
          "Assessoria de Imprensa Premium", "Direção de Jornalismo", "Produção de Releases",
          "Gestão de Imagem", "Planejamento Estratégico de Comunicação", "Atendimento Prioritário"],
      },
    ],
  },

  // Serviços avulsos (comanda embaixo dos pacotes). Sem preço: depende do serviço e da quantidade.
  avulsos: ["Chamada de show", "Spot comercial", "Locução", "Vinheta personalizada", "Vídeo promocional",
    "Motion graphics", "Fotografia profissional", "Arte estática", "Cobertura de evento", "Assessoria de imprensa"],

  // Respostas: no Framer as 6 perguntas abriam vazias.
  duvidas: [
    ["Quanto tempo leva a entrega?",
      "Chamadas, spots e locuções saem em até 48 horas depois que o texto é aprovado. Vídeo, cobertura e campanha completa têm o prazo combinado no orçamento."],
    ["Quais as formas de pagamento?", // CONFERIR
      "A forma de pagamento é combinada no orçamento, direto com a gente pelo WhatsApp."],
    ["Vocês enviam para emissoras de rádio, TV ou agência?", // CONFERIR
      "Sim. A gente entrega o arquivo no formato que a emissora ou a agência pedir, pronto pra ir ao ar."],
    ["Posso acompanhar minha gravação no estúdio?",
      "Pode. Atendemos presencial ou online, e no Frontstage a gravação é feita com a sua direção, acompanhando o locutor e o editor."],
    ["Oferecem produção pontual ou só pacote?",
      "Os dois. Dá pra contratar uma peça só, sob medida, ou fechar um pacote completo."],
    ["Posso enviar o meu texto pelo WhatsApp e receber a mídia pronta?",
      "Pode. Manda o texto, a referência e o prazo pelo WhatsApp que a mídia volta pronta, sem precisar vir ao estúdio."],
  ],
};
