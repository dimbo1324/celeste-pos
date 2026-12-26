import type { Dictionary } from "../types.ts";

/** Portuguese (Brazil). Você. */
const dict = {
  meta: {
    siteName: "Celeste POS",
    pages: {
      home: {
        title: "Celeste POS: pague com um sorriso",
        description:
          "Com o Celeste POS, as pessoas pagam no caixa com o rosto e um sorriso. É um protótipo funcional, com servidor em Go, criado por uma equipe pequena. O arquiteto-chefe é Dmitrii Prikhodko.",
      },
      how: {
        title: "Como funciona · Celeste POS",
        description:
          "Acompanhe um pagamento do começo ao fim: o caixa, o terminal, o servidor e o banco. E as três perguntas que o servidor faz antes de dizer sim.",
      },
      security: {
        title: "Segurança · Celeste POS",
        description:
          "Tente enganar o Celeste POS com uma foto, uma cara séria ou uma conta sem saldo. E veja o que o servidor faz com o seu rosto.",
      },
      inside: {
        title: "Por dentro · Celeste POS",
        description:
          "Quatro linguagens e o papel de cada uma. Do que o Celeste POS é feito e o que é preciso para fazê-lo rodar.",
      },
      contact: {
        title: "Fale comigo · Celeste POS",
        description:
          "Escreva para Dmitrii Prikhodko se quiser investir no Celeste POS, integrá-lo ao seu produto ou convidá-lo para trabalhar com você.",
      },
      notFound: {
        title: "Página não encontrada · Celeste POS",
        description: "Não existe nenhuma página neste endereço.",
      },
      pay: {
        title: "Pague com o seu próprio sorriso · Celeste POS",
        description:
          "Este celular ou computador vira um terminal do Celeste POS. Digite um valor e sorria para a câmera. É uma simulação: nenhum dinheiro sai da conta, e a imagem não sai do aparelho.",
      },
      privacy: {
        title: "Seus dados · Celeste POS",
        description:
          "O que este site coleta, o que o seu navegador guarda e o que nunca sai do seu aparelho.",
      },
    },
  },
  a11y: {
    skip: "Pular para o conteúdo",
    home: "Celeste POS, página inicial",
    mainNav: "Principal",
    menuOpen: "Abrir menu",
    menuClose: "Fechar menu",
    language: "Idioma: {name}",
    themeToDark: "Mudar para o tema escuro",
    themeToLight: "Mudar para o tema claro",
  },
  nav: {
    home: "Início",
    how: "Como funciona",
    security: "Segurança",
    inside: "Por dentro",
  },
  dock: {
    home: "Início",
    how: "Pagamento",
    security: "Segurança",
    inside: "Por dentro",
    contact: "Escrever",
  },
  cta: "Fale comigo",
  theme: {
    light: "Claro",
    dark: "Escuro",
  },
  hero: {
    title: ["Sem\u00a0cartão. Sem\u00a0celular.", "Só um\u00a0sorriso."],
    sub: "Com o Celeste POS, as pessoas pagam no caixa com o rosto e um sorriso. Um protótipo funcional, com servidor em Go, criado por uma equipe pequena.",
    hint: "Puxe a linha para baixo",
    play: "Ou pegue a moeda e jogue",
    harder: "Um pouco mais forte",
    handle: "Puxe a linha para baixo e pague com um sorriso",
    paid: "Pago. É só isso.",
    own: "Agora com o seu próprio sorriso",
    replay: "Trazer a noite de volta e ver de novo",
    toss: "Jogar a moeda para o alto",
  },
  langs: {
    title: "Em que o Celeste POS é escrito",
    go: {
      title: "O servidor é Go.",
      lead: "Tudo o que fica por trás do terminal: o serviço que deixa as requisições entrarem, os que conferem o rosto e o sorriso e o que fala com o banco.",
      does: ["Gateway", "Verificações", "Pagamentos"],
      notes: [
        "Pay só deixa passar se cada verificação disser sim.",
        "Demora, erro ou dúvida é um não: o dinheiro fica onde está.",
      ],
      inner: "As três rodam juntas, e o primeiro não para as outras.",
    },
    kotlin: {
      title: "O terminal é Kotlin.",
      lead: "O app Android recebe o valor, encontra o rosto e filma o sorriso. A decisão é sempre do servidor.",
      does: ["Tela", "Câmera", "Recibo"],
      notes: [
        "Um pagamento tem um estado por vez. A tela só o desenha.",
        "Nada é decidido aqui: a última palavra é do servidor.",
      ],
      inner: "Se faltar um estado, isto não compila.",
    },
    typescript: {
      title: "O console é TypeScript.",
      lead: "Um console web para quem opera o sistema: a saúde dos serviços, os logs, cada terminal e o caminho de um pagamento pelo servidor.",
      does: ["Saúde dos serviços", "Logs", "Caminho de um pagamento"],
      notes: [
        "O caminho de um pagamento, como o operador o vê.",
        "Cada passo diz o que foi verificado e qual foi a resposta.",
      ],
      inner: "Um passo passou ou não passou. Aqui não existe “talvez”.",
    },
    python: {
      title: "Python prepara os modelos.",
      lead: "Ele baixa os modelos de rosto, confere cada arquivo e os converte para o formato que o servidor lê. Quando o cliente paga, o trabalho dele já está feito.",
      does: ["Download", "Soma de verificação", "ONNX"],
      notes: [
        "Roda antes de o servidor subir: ninguém espera no caixa.",
        "Baixar, comparar a soma, converter e conferir o resultado.",
      ],
      inner: "Arquivo com a soma errada não passa daqui.",
    },
  },
  steps: {
    label: "Um pagamento em três passos",
    items: [
      {
        title: "Olhe.",
        text: "O terminal encontra seu rosto. Nada é cobrado ainda.",
      },
      {
        title: "Sorria.",
        text: "Seu sorriso é o sim. O servidor compara com o seu rosto neutro.",
      },
      {
        title: "Pago.",
        text: "O atendente vê o resultado. Você leva seu café.",
      },
    ],
    camera: "Pague com o seu próprio sorriso",
    drawn: "Ou teste o terminal desenhado",
  },
  doubt: {
    title: "Na dúvida, não.",
    text: "Se uma verificação falha, demora demais ou não tem certeza, nada é cobrado. O cliente simplesmente paga de outro jeito.",
    rows: [
      {
        case: "Cliente real, sorrindo",
        result: "Pago",
      },
      {
        case: "Foto na tela de um celular",
        result: "Não é uma pessoa de verdade",
      },
      {
        case: "Rosto conhecido, sem sorriso",
        result: "Não cobrado",
      },
      {
        case: "Sorriso, mas sem saldo suficiente",
        result: "Recusado pelo banco",
      },
    ],
  },
  facts: {
    statement: "Hoje, o Celeste POS é\num **protótipo** que funciona.",
    note: "Os terminais e o servidor são reais, o banco é um simulador. Ainda não há dinheiro de verdade envolvido.",
    status: [
      {
        title: "Já funciona",
        text: "Ativar, reconhecer um rosto, verificar o sorriso e pagar por meio de um simulador de banco.",
      },
      {
        title: "Em ajuste",
        text: "Ambientes escuros e contraluz forte. Isso está sendo testado em terminais reais.",
      },
      {
        title: "Próximo passo",
        text: "O primeiro banco de verdade. Até lá, o Celeste POS continua sem fins comerciais.",
      },
    ],
  },
  video: {
    title: "Último vídeo",
    text: "O vídeo mais recente do canal do Celeste POS sempre aparece aqui.",
    textClip:
      "Um trecho do filme do Celeste POS. Quando o canal publicar vídeos, o mais novo vai passar bem aqui.",
    follow: "Dê o play e ele acompanha enquanto você rola a página.",
    open: "Ver no YouTube",
    play: "Reproduzir vídeo",
    pause: "Pausar vídeo",
    close: "Fechar o miniplayer",
    cover: "Capa do vídeo: um terminal do Celeste POS recebendo um pagamento atrás do outro",
    seek: "Avançar ou voltar no vídeo",
    full: "Tela cheia",
    more: "Mais",
    speed: "Velocidade",
    again: "Repetir",
  },
  people: {
    title: "Quem eu gostaria de conhecer",
    cards: [
      {
        title: "Investidores",
        text: "Para levar o Celeste POS de protótipo funcional ao primeiro banco de verdade.",
        go: "Falar sobre investimento",
      },
      {
        title: "Bancos, fintechs e fabricantes de terminais",
        text: "Para incluir o pagamento com sorriso no seu próprio produto, com a sua marca.",
        go: "Falar sobre integração",
      },
      {
        title: "Empresas que contratam",
        text: "Para trazer para o seu time o arquiteto-chefe deste projeto.",
        go: "Falar sobre uma vaga",
      },
    ],
  },
  me: {
    title: "Oi, eu sou o Dmitrii.",
    text: "Sou o arquiteto-chefe e idealizador do Celeste POS, que desenvolvo com uma equipe pequena. Sou engenheiro de software e automação, moro em Montevidéu e estou aberto a oportunidades.",
    cv: "Ver meu currículo",
    photo: "Dmitrii Prikhodko",
    turn: "Dmitrii se vira para você",
    facts: [
      {
        title: "Engenharia",
        text: "Mais de cinco anos em petróleo e gás, energia nuclear e térmica. Automação, IoT industrial, gêmeos digitais.",
      },
      {
        title: "Linguagens de programação",
        text: "C++ e Python. Já o Celeste POS é escrito em Go, Kotlin, TypeScript e Python.",
      },
      {
        title: "Formação",
        text: "Mestrado em engenharia de energia térmica, com distinção. Diploma de desenvolvedor C++, 2025.",
      },
    ],
  },
  gallery: {
    title: "Por trás do sorriso",
    text: "O terminal, a mesa de trabalho e a cidade onde o Celeste POS é feito. Nada de banco de imagens, as fotos são todas nossas.",
    open: "Abrir imagem: {title}",
    prev: "Imagem anterior",
    next: "Próxima imagem",
    close: "Fechar imagem",
    counter: "{n} de {all}",
    items: [
      {
        title: "O terminal",
        alt: "Um terminal de pagamento vermelho na mão; a tela pede para olhar para a câmera",
      },
      {
        title: "O local de trabalho",
        alt: "Uma mesa junto a uma parede azul: duas telas, um microfone, uma webcam e fones de ouvido",
      },
      {
        title: "Um sorriso de verdade",
        alt: "Dmitrii olha sério para a câmera e depois sorri",
      },
      {
        title: "Não se convenceu",
        alt: "O mesmo terminal com um X vermelho na tela: não conseguiu confirmar uma pessoa real",
      },
      {
        title: "Não e sim",
        alt: "Dmitrii duas vezes: sério sobre uma linha reta e sorrindo sobre uma curva",
      },
      {
        title: "A praia",
        alt: "Uma praia de Montevidéu sob um céu carregado de nuvens",
      },
      {
        title: "Uma pausa",
        alt: "Dmitrii à beira da água ao pôr do sol",
      },
      {
        title: "Combustível",
        alt: "Costela bovina grelhada num prato branco",
      },
      {
        title: "Palácio Legislativo",
        alt: "O Palácio Legislativo de Montevidéu sob um céu azul",
      },
    ],
  },
  terminal: {
    demo: "DEMO",
    amount: "Valor",
    total: "Total a pagar",
    erase: "Apagar o último dígito",
    charge: "Pagar com um sorriso",
    again: "Novo pagamento",
    retry: "Tentar de novo",
    checks: ["Distância", "Luz", "Rosto neutro", "Sorriso"],
    say: {
      look: "Olhe para a câmera",
      lookHint: "Coloque o rosto dentro do oval",
      smile: "Sorria para pagar",
      smileHint: "Puxe a linha para baixo",
      smileHintCamera: "De verdade é melhor",
      smileHintNone: "Sem câmera, então aperte o botão",
      check: "Verificando…",
      checkHint: "Num terminal de verdade, quem faz isso é o servidor",
      paid: "Pago",
      paidNote: "É só uma demonstração. Nenhum dinheiro saiu da conta",
      refused: "Não cobrado",
      refusedText: "Sem sorriso, sem pagamento. Olhar não é pagar.",
      loading: "Um instante, a câmera está acordando",
      noFace: "Ainda não estou vendo nenhum rosto",
      closer: "Chegue um pouco mais perto",
      dark: "Está escuro demais aqui",
      calm: "Primeiro, um rosto neutro",
    },
    receipt: {
      demo: "DEMO, NÃO É COMPROVANTE",
      sum: "VALOR",
      smile: "SORRISO",
      yes: "SIM",
      note: "NADA FOI COBRADO",
    },
    card: {
      title: "Pago com um sorriso",
      call: "Agora tente com o seu",
      alt: "Recibo com a linha do seu sorriso",
      share: "Compartilhar",
      save: "Salvar a imagem",
      write: "Escreva para mim",
      text: "Paguei com um sorriso. Agora é a sua vez.",
    },
    try: {
      title: "Experimente",
      text: "Este terminal funciona como o de verdade, só que é desenhado. Digite um valor, olhe e sorria.",
      steps: [
        "Digite qualquer valor e aperte “Pagar com um sorriso”.",
        "O terminal procura um rosto: não muito longe, com luz suficiente e neutro.",
        "Agora o sorriso. Puxe a linha da tela para baixo ou aperte o botão.",
        "A resposta. Com sorriso, o papel sai. Sem sorriso, nada é cobrado.",
      ],
      smile: "Sorrir",
      noSmile: "Não sorrir",
      note: "Aqui as verificações estão mais lentas para você conseguir ver.",
      guide: {
        first: "Primeiro aperte “Pagar com um sorriso” no terminal.",
        look: "Psiu, o terminal está olhando…",
        choose: "Sua vez! Aperte um dos dois botões.",
        hurry: "Vai lá, o dinheiro não é de verdade!",
        paid: "Pago com um sorriso! Agora tente sem ele.",
        refused: "Sem sorriso, sem cobrança. Agora tente sorrindo!",
      },
    },
    mode: {
      name: "Modo terminal",
      title: "Pague com o seu próprio sorriso",
      offer:
        "Transforme este celular ou computador em um terminal do Celeste POS: sua câmera, seu sorriso, sem cadastro.",
      open: "Abrir o terminal",
      text: "Digite um valor, aperte o botão e sorria para a câmera.",
      privacy:
        "Isto é uma simulação. Ninguém é reconhecido e nenhum dinheiro sai da conta. A imagem da câmera é processada só neste dispositivo, não é guardada nem enviada.",
      short: "Uma simulação. A imagem não sai deste dispositivo.",
      smile: "Sorrir sem câmera",
      close: "Sair do modo terminal",
      code: "Código QR deste terminal",
      scan: "Aponte a câmera do celular para cá, e ele também vira um terminal.",
      pass: "Aponte a câmera de outro celular para cá, e ele vira um terminal.",
      back: "Voltar ao terminal",
      install: "Adicionar à tela inicial",
    },
  },
  journal: {
    title: "Como tudo começou",
    text: "O começo em um só recibo: das primeiras conversas a um servidor em Go. De novembro em diante, cada data vem do histórico de commits.",
    link: "Como tudo começou",
    start: "Início de outubro",
    sum: "Total",
    idea: "uma ideia",
    due: "A pagar",
    smile: "um sorriso",
    code: "O código de barras é de verdade e esconde uma só palavra.",
    more: "Continua",
    entries: [
      {
        title: "Primeiro, uma conversa",
        text: "Conversamos sobre o projeto com alguns clientes e investidores da América do Sul. Ainda não havia código, só uma ideia: pagar com o rosto.",
      },
      {
        title: "O primeiro código",
        text: "Um app para o terminal em Kotlin: encontrar o rosto, conferir se é uma pessoa de verdade e enviar o pagamento.",
      },
      {
        title: "Um servidor em Rust",
        text: "Começou a pesquisa e, com ela, a lógica principal: reconhecer o rosto, pedir o consentimento e fazer o pagamento.",
      },
      {
        title: "A primeira cobrança",
        text: "O terminal reconheceu um cliente e mostrou o resultado do pagamento. O dinheiro era de teste, e continua sendo.",
      },
      {
        title: "Consentimento no terminal",
        text: "O cliente ativa o pagamento com o rosto no próprio caixa, e antes dá o seu consentimento.",
      },
      {
        title: "Simulador de banco com contas",
        text: "Os clientes de teste ganharam saldo, então agora um pagamento também pode ser recusado por saldo insuficiente.",
      },
      {
        title: "Um sorriso no lugar do botão",
        text: "Desde então, é o sorriso que confirma o pagamento. No mesmo dia surgiu o ambiente de testes: um só comando sobe o servidor inteiro.",
      },
      {
        title: "Um console web",
        text: "O estado dos serviços, os logs, os terminais e o caminho de cada pagamento, tudo no navegador. Escrito em TypeScript.",
      },
      {
        title: "Um pente-fino",
        text: "Relemos todo o código em busca de erros e de pontos fracos na segurança.",
      },
      {
        title: "Um servidor pequeno basta",
        text: "Tudo roda em {cores} núcleos e {memory} GB, sem placa de vídeo.",
      },
      {
        title: "O nome Celeste",
        text: "O projeto ganhou nome e emblema: uma capivara dentro de uma moldura de detecção facial.",
      },
      {
        title: "O servidor avalia o sorriso",
        text: "Ele lê uma curta sequência de quadros e compara com o rosto neutro. Sem sorriso, nada é cobrado.",
      },
      {
        title: "Fase de testes",
        text: "O Celeste POS começou a rodar em terminais reais, com o servidor de testes e um simulador de banco.",
      },
      {
        title: "Mais leve no terminal",
        text: "Os testes em um terminal modesto mostraram onde o app ficava lento. Agora ele deixa mais fôlego para a tela.",
      },
      {
        title: "À vista de todos",
        text: "A parte pública foi para o GitHub: este site, os filmes com o código que os gera e a marca. O código do produto continua fechado.",
      },
      {
        title: "Um servidor em Go",
        text: "O servidor inteiro passou de Rust para Go: assim fica mais fácil escalar, integrar com outros sistemas e desenvolver.",
      },
      {
        title: "Tudo continua funcionando",
        text: "Refizemos o caminho completo no servidor novo: cadastramos um rosto, pagamos com um sorriso, cancelamos o pagamento e apagamos o rosto. Uma foto na tela de um celular foi recusada.",
      },
    ],
  },
  motion: {
    less: "Menos movimento",
    more: "Trazer o movimento de volta",
  },
  leave: {
    opening: "Abrindo {name}",
  },
  footer: {
    title: "Feito em Montevidéu por uma equipe pequena.",
    text: "Dmitrii Prikhodko é o arquiteto-chefe e idealizador do projeto. Em espanhol, celeste é o nome do azul do céu.",
    contacts: "Contato",
    email: "E-mail",
    telegram: "Telegram",
    youtube: "YouTube",
    github: "GitHub",
    linkedin: "LinkedIn",
    fine: "Projeto sem fins comerciais",
    place: "Montevidéu, Uruguai, UTC−3",
    privacy: "Seus dados",
  },
  closing: {
    next: "Próximo",
    pages: {
      home: "Início",
      how: "Como funciona",
      security: "Segurança",
      inside: "Por dentro",
      contact: "Fale comigo",
    },
  },
  how: {
    title: "Um pagamento,\ndo começo ao fim.",
    routeLabel: "O caminho de um pagamento",
    stops: [
      {
        title: "Caixa",
        text: "O atendente digita o valor e pede para você olhar para a câmera.",
      },
      {
        title: "Terminal",
        text: "Encontra o seu rosto, filma o sorriso e envia os dois criptografados.",
      },
      {
        title: "Servidor",
        text: "Confere tudo. Só o servidor pode dizer sim.",
      },
      {
        title: "Banco",
        text: "Movimenta o dinheiro. Por enquanto, é um simulador.",
      },
    ],
    asksTitle: "O servidor faz três perguntas",
    asks: [
      {
        q: "É uma pessoa de verdade?",
        a: "Esta verificação existe para barrar foto ou vídeo numa tela.",
      },
      {
        q: "Quem é?",
        a: "O rosto é comparado com os de quem ativou o Celeste POS.",
      },
      {
        q: "A pessoa sorriu?",
        a: "O sorriso é lido em vários quadros e comparado com o rosto neutro.",
      },
    ],
    asksEnd: "Três vezes sim, e o pagamento vai para o banco.",
    onoffTitle: "Liga quando você quiser. Desliga com a mesma facilidade.",
    onoffText:
      "Você ativa o Celeste POS uma vez, com o seu consentimento. Desative, e os números que descrevem o seu rosto são apagados.",
    toggle: "Celeste POS para este cliente",
  },
  security: {
    title: "Tente enganá-lo.",
    tryLabel: "Quem está no terminal",
    tries: ["Cliente real", "Foto numa tela", "Sem sorriso", "Sem saldo"],
    gates: ["Pessoa real", "Cliente conhecido", "Sorriso", "Saldo suficiente"],
    hints: [
      "Nem foto, nem vídeo numa tela",
      "Um rosto que ativou o Celeste POS",
      "Lido em vários quadros",
      "O banco aprova o valor",
    ],
    verdicts: [
      "Pago.",
      "Barrado. Tela não é gente.",
      "Não cobrado. Olhar não é pagar.",
      "Recusado. O banco disse não.",
    ],
    faceTitle: "O que acontece com o seu rosto",
    face: [
      {
        lead: "Uma imagem.",
        text: "O servidor encontra o rosto nela.",
      },
      {
        lead: "{n} números.",
        text: "É tudo de que ele precisa para reconhecer você.",
      },
      {
        lead: "Sem nome.",
        text: "Os números ficam guardados sob um ID, separados dos seus dados pessoais.",
      },
    ],
    faceLabel: "Um rosto vira números sob um ID",
  },
  inside: {
    title: "Quatro linguagens,\num sorriso.",
    signLabel: "Um pagamento e as quatro linguagens por trás dele",
    jobs: {
      python: {
        when: "Antes de abrir",
        what: "Baixa os modelos de rosto, confere cada arquivo e os deixa prontos para o servidor.",
      },
      kotlin: { when: "No caixa", what: "Mostra o valor, encontra o rosto e filma o sorriso." },
      go: {
        when: "No servidor",
        what: "Verifica se a pessoa é real, quem ela é e se sorriu. Depois pergunta ao banco.",
      },
      typescript: {
        when: "Nos bastidores",
        what: "Mostra a quem opera o sistema como estão os serviços e como foi cada pagamento.",
      },
    },
    partsTitle: "Do que é feito",
    parts: [
      {
        name: "App do terminal",
        what: "Recebe o valor, encontra o rosto, filma o sorriso",
        tech: "Kotlin, Android {android} ou superior",
      },
      {
        name: "Gateway",
        what: "A única porta de entrada. Cada requisição é criptografada e vale uma vez só",
        tech: "Go, TLS mútuo",
      },
      {
        name: "Serviços",
        what: "Rostos, clientes, pagamentos e log de auditoria",
        tech: "Go, NATS, Protocol Buffers",
      },
      {
        name: "Armazenamento",
        what: "Dados pessoais e números do rosto ficam separados",
        tech: "PostgreSQL, Qdrant",
      },
    ],
    needTitle: "O que é preciso para rodar",
    need: "Um servidor pequeno com **{cores}\u00a0núcleos e {memory}\u00a0GB**. Terminais com **Android\u00a0{android}** ou superior. Uma conexão com o seu banco.",
    needNote:
      "Ainda não há certificações nem porcentagens de precisão. Quando houver, vão estar nesta página.",
  },
  form: {
    title: "Fale comigo.",
    intro: "Conte do que você precisa. Prefiro inglês ou russo, e estou aprendendo espanhol.",
    topic: "Assunto (opcional)",
    topics: {
      invest: "Investimento",
      integrate: "Integração",
      work: "Contratação",
      other: "Outro assunto",
    },
    given: "Nome",
    family: "Sobrenome",
    middle: "Nome do meio (opcional)",
    org: "Empresa ou organização (opcional)",
    email: "E-mail",
    phone: "Telefone (opcional)",
    phoneHint: "De preferência com + e o código do país",
    message: "Sobre o que você quer conversar?",
    consent: "Você pode usar estes dados para me responder.",
    privacy: "Como eu cuido dos seus dados",
    send: "Enviar",
    sending: "Enviando…",
    steps: {
      name: "Como você se chama?",
      reply: "Para onde eu respondo?",
      add: "Adicionar mais:",
      middle: "Nome do meio",
      org: "Empresa",
      phone: "Telefone",
      next: "Continuar",
      back: "Voltar",
      at: "Etapa {n} de {all}",
    },
    errors: {
      given: "Escreva seu nome. Vale qualquer alfabeto, com hífens, apóstrofos ou espaços.",
      family: "Escreva seu sobrenome. Vale qualquer alfabeto, com hífens, apóstrofos ou espaços.",
      middle: "Aqui só letras, com hífens, apóstrofos ou espaços se precisar.",
      email: "Escreva um e-mail para o qual eu possa responder, como nome@exemplo.com.",
      phone: "Confira o número: ele deve ter de 8 a 15 dígitos.",
      message: "Conte um pouco mais. Uma ou duas frases já bastam.",
      consent: "Marque esta opção para eu poder responder.",
      summary: "Alguns campos precisam de atenção. Veja as dicas embaixo deles.",
    },
    mate: {
      hello: "Oi! Preencha o formulário, por favor. Isso é muito importante para mim.",
      met: "Muito prazer!",
      org: "Uau, parece coisa séria!",
      email: "Ótimo, escrevo para você aí.",
      phone: "Fica entre nós. Nada de spam.",
      message: "Isso, sim, é interessante!",
      consent: "Obrigado pela confiança!",
      quick: "Uau, que rapidez!",
      invest: "Música para os meus ouvidos!",
      integrate: "Vamos construir juntos!",
      work: "Sou todo ouvidos!",
      other: "Fiquei curioso!",
      typo: "Hum, está certo mesmo?",
      waiting: "Sem pressa, eu espero aqui.",
      ready: "Tudo pronto! Agora é só clicar em Enviar.",
      missed: "Quase! Confira os campos marcados.",
      stay: "Espere! Não vá embora, por favor!",
      phew: "Ufa! Obrigado por ficar.",
      bye: "Até breve!",
      tickle: "Ha, isso faz cócegas!",
      back: "Oi de novo! Seu texto continua aqui.",
      peek: "Não estou espiando!",
      long: "Quantos detalhes! Adoro isso.",
      erase: "Sem problema, a gente recomeça.",
      hum: "Enquanto espero, vou assobiar.",
      woke: "Hã? Eu não estava dormindo!",
      laugh: "Ha-ha, chega!",
      dizzy: "Opa, está tudo girando…",
      sent: "Oba! Já está a caminho.",
    },
    stub: {
      title: "O formulário ainda não está conectado.",
      text: "Nada foi enviado, mas você pode mandar a mensagem pelo seu app de e-mail.",
      ready: "O e-mail abre com o texto já escrito.",
      mail: "Abrir meu app de e-mail",
      copy: "Copiar meu texto",
      copied: "Copiado",
      back: "Voltar ao formulário",
    },
    failed: {
      title: "A mensagem não foi enviada.",
      text: "Seu texto continua aqui. Tente de novo ou envie pelo seu app de e-mail.",
      retry: "Tentar de novo",
      mail: "Abrir meu app de e-mail",
    },
    sent: {
      title: "Enviado. Obrigado, {given}!",
      text: "Dmitrii vai responder para {email}.",
    },
    mailSubject: "Celeste POS: {topic}",
    mailLong:
      "Sua mensagem é longa demais para um link de e-mail, então o botão copia o texto. É só colar no e-mail que vai abrir.",
    mailPaste: "(Cole sua mensagem aqui. Ela já foi copiada.)",
    noscript: "Este formulário precisa de JavaScript. Escreva direto para mim:",
    open: "Abrir o formulário",
    close: "Fechar o formulário",
    side: {
      email: "E-mail",
      linkedin: "LinkedIn",
      youtube: "YouTube",
      github: "GitHub",
      channel: "Canal no Telegram",
      scan: "Escaneie para abrir o canal",
      chat: "Chat em breve",
      chatOpen: "Prefere conversar por chat?",
      telegram: "Telegram",
    },
  },
  privacy: {
    title: "Seus dados.",
    lead: "O que este site coleta, o que o seu navegador guarda e o que nunca sai do seu aparelho, sem juridiquês.",
    updated: "Atualizado em {date}",
    form: {
      title: "O formulário",
      text: [
        "Quando você me escreve, o formulário pede seu nome, seu e-mail e sua mensagem e, se quiser, um nome do meio, uma empresa e um telefone. Uso esses dados para uma coisa só: responder a você.",
        "Enquanto você digita, um rascunho fica nesta aba do navegador, para não se perder se a página recarregar. Ao fechar a aba, ele é apagado.",
      ],
      stub: "Por enquanto o formulário não envia nada sozinho. Ele oferece abrir o seu próprio app de e-mail com o seu texto, e quem envia esse e-mail para {email} é você.",
      live: "Sua mensagem passa pelo Formspree, um serviço de formulários, e chega à minha caixa de entrada; o Formspree guarda uma cópia até eu apagá-la. Eu mesmo leio e uso só para responder. Nada de listas de e-mail, nada de anúncios.",
    },
    camera: {
      title: "A câmera",
      text: [
        "A câmera só liga no modo terminal, e só depois que você permitir. A imagem é analisada no próprio navegador para encontrar um rosto e um sorriso. Ela nunca sai do seu aparelho, não é guardada nem enviada a lugar nenhum, e ninguém é reconhecido.",
        "O modelo que encontra o rosto é carregado deste site, não de terceiros. Feche o modo terminal e a câmera desliga.",
        "Depois de um pagamento com sorriso, o navegador desenha um recibo. Nele há só a linha do seu sorriso, nunca o seu rosto, e a imagem fica com você até que você mesmo a compartilhe.",
      ],
    },
    video: {
      title: "Vídeos",
      text: [
        "O vídeo da página inicial é reproduzido pelo YouTube, a partir de youtube-nocookie.com. Ele só carrega depois que você aperta o play, e até lá a página não se conecta ao YouTube. Quando começa a tocar, valem as regras do próprio YouTube.",
      ],
    },
    browser: {
      title: "O que o seu navegador guarda",
      text: [
        "O tema escolhido e a opção de menos movimento ficam no seu navegador até você apagar os dados dele.",
        "Algumas anotações ficam só nesta aba e somem quando você a fecha: o rascunho do formulário e onde você parou, como a foto aberta na galeria.",
        "A página do terminal guarda no seu navegador uma cópia dela mesma, com o modelo que encontra o rosto, para abrir sem internet. Não há nada sobre você nessa cópia, e ela some quando você apaga os dados do site.",
        "Sem cookies, sem ferramentas de análise, sem anúncios. As fontes também vêm deste site.",
      ],
    },
    stats:
      "Sem cookies e sem anúncios. O Cloudflare Web Analytics conta quantas vezes uma página é aberta, em que tipo de tela e com que rapidez ela carrega, sem cookies e sem seguir ninguém de um site para outro. As fontes também vêm deste site.",
    others: {
      title: "Outros sites",
      text: [
        "Os links para Telegram, YouTube, GitHub e LinkedIn abrem esses sites, e lá valem as regras de privacidade de cada um.",
      ],
    },
    ask: {
      title: "Fale comigo",
      text: "Para saber o que eu guardo sobre você, ou para pedir que eu apague, escreva para {email}.",
    },
  },
  notFound: {
    title: "Nada por aqui.",
    text: "Não existe página neste endereço. Linha reta quer dizer não.",
    home: "Voltar ao início",
  },
} satisfies Dictionary;

export default dict;
