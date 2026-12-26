import type { Dictionary } from "../types.ts";

/** Spanish (Latin America). Neutral Latin American Spanish, tú. */
const dict = {
  meta: {
    siteName: "Celeste POS",
    pages: {
      home: {
        title: "Celeste POS: paga con una sonrisa",
        description:
          "Con Celeste POS, la gente paga en la caja con su cara y una sonrisa. Es un prototipo que ya funciona, con servidor en Go, hecho por un equipo pequeño. El arquitecto principal es Dmitrii Prikhodko.",
      },
      how: {
        title: "Cómo funciona · Celeste POS",
        description:
          "Sigue un pago de principio a fin: la caja, la terminal, el servidor y el banco. Y las tres preguntas que hace el servidor antes de decir que sí.",
      },
      security: {
        title: "Seguridad · Celeste POS",
        description:
          "Intenta engañar a Celeste POS con una foto, una cara seria o una cuenta vacía. Y mira qué hace el servidor con tu cara.",
      },
      inside: {
        title: "Por dentro · Celeste POS",
        description:
          "Cuatro lenguajes y qué hace cada uno. Qué hay dentro de Celeste POS y qué hace falta para ponerlo en marcha.",
      },
      contact: {
        title: "Contacto · Celeste POS",
        description:
          "Escríbele a Dmitrii Prikhodko si quieres invertir en Celeste POS, integrarlo en tu producto u ofrecerle trabajo.",
      },
      notFound: {
        title: "Página no encontrada · Celeste POS",
        description: "No hay ninguna página en esta dirección.",
      },
      pay: {
        title: "Paga con tu propia sonrisa · Celeste POS",
        description:
          "Este celular o computadora se convierte en una terminal de Celeste POS. Escribe un monto y sonríele a la cámara. Es una simulación: no se mueve dinero y la imagen no sale del dispositivo.",
      },
      privacy: {
        title: "Tus datos · Celeste POS",
        description:
          "Qué recopila este sitio, qué guarda tu navegador y qué nunca sale de tu dispositivo.",
      },
    },
  },
  a11y: {
    skip: "Saltar al contenido",
    home: "Celeste POS, página de inicio",
    mainNav: "Principal",
    menuOpen: "Abrir menú",
    menuClose: "Cerrar menú",
    language: "Idioma: {name}",
    themeToDark: "Cambiar al tema oscuro",
    themeToLight: "Cambiar al tema claro",
  },
  nav: {
    home: "Inicio",
    how: "Cómo funciona",
    security: "Seguridad",
    inside: "Por dentro",
  },
  dock: {
    home: "Inicio",
    how: "El pago",
    security: "Seguridad",
    inside: "Por dentro",
    contact: "Escribir",
  },
  cta: "Contacto",
  theme: {
    light: "Claro",
    dark: "Oscuro",
  },
  hero: {
    title: ["Sin\u00a0tarjeta. Sin\u00a0celular.", "Solo una\u00a0sonrisa."],
    sub: "Con Celeste POS, la gente paga en la caja con su cara y una sonrisa. Un prototipo que ya funciona, con servidor en Go, creado por un equipo pequeño.",
    hint: "Desliza la línea hacia abajo",
    play: "O agarra la moneda y lánzala",
    harder: "Un poco más fuerte",
    handle: "Desliza la línea hacia abajo para pagar con una sonrisa",
    paid: "Pagado. De eso se trata.",
    own: "Ahora con tu propia sonrisa",
    replay: "Volver a la noche y verlo otra vez",
    toss: "Lanzar la moneda al aire",
  },
  langs: {
    title: "En qué está escrito Celeste POS",
    go: {
      title: "El servidor es Go.",
      lead: "Todo lo que hay detrás de la terminal: el servicio que deja entrar las solicitudes, los que revisan la cara y la sonrisa, y el que habla con el banco.",
      does: ["Gateway", "Verificaciones", "Pagos"],
      notes: [
        "Pay deja pasar un pago solo si cada verificación dice que sí.",
        "Un retraso, un error o una duda es un no: nadie cobra nada.",
      ],
      inner: "Las tres corren a la vez; el primer no detiene al resto.",
    },
    kotlin: {
      title: "La terminal es Kotlin.",
      lead: "La app de Android recibe el monto, encuentra la cara y graba la sonrisa. La decisión siempre es del servidor.",
      does: ["Pantalla", "Cámara", "Recibo"],
      notes: [
        "Un pago tiene un solo estado. La pantalla solo lo dibuja.",
        "Aquí no se decide nada: la última palabra es del servidor.",
      ],
      inner: "Si falta un estado, esto no compila.",
    },
    typescript: {
      title: "La consola es TypeScript.",
      lead: "Una consola web para quienes operan el sistema: la salud de los servicios, los registros, cada terminal y el recorrido de un pago por el servidor.",
      does: ["Salud de los servicios", "Registros", "Recorrido de un pago"],
      notes: [
        "El recorrido de un pago, tal como lo ve quien opera.",
        "Cada paso dice qué se revisó y cuál fue la respuesta.",
      ],
      inner: "Un paso pasó o no pasó. Aquí no hay “quizás”.",
    },
    python: {
      title: "Python prepara los modelos.",
      lead: "Descarga los modelos de rostros, comprueba cada archivo y los convierte al formato que lee el servidor. Cuando alguien paga, su trabajo ya está hecho.",
      does: ["Descarga", "Suma de control", "ONNX"],
      notes: [
        "Corre antes que el servidor, así nadie espera en la caja.",
        "Descargar, comparar la suma, convertir y revisar todo.",
      ],
      inner: "Un archivo con otra suma de control no pasa de aquí.",
    },
  },
  steps: {
    label: "Un pago en tres pasos",
    items: [
      {
        title: "Mira.",
        text: "La terminal encuentra tu cara. Todavía no se cobra nada.",
      },
      {
        title: "Sonríe.",
        text: "Tu sonrisa es el sí. El servidor la compara con tu cara neutra.",
      },
      {
        title: "Pagado.",
        text: "El cajero ve el resultado. Tú te llevas tu café.",
      },
    ],
    camera: "Paga con tu propia sonrisa",
    drawn: "O prueba la terminal dibujada",
  },
  doubt: {
    title: "Ante la duda, no.",
    text: "Si una verificación falla, tarda demasiado o deja dudas, no se cobra nada. El cliente paga de otra forma y listo.",
    rows: [
      {
        case: "Un cliente real, sonriendo",
        result: "Pagado",
      },
      {
        case: "Una foto en la pantalla de un celular",
        result: "No es una persona real",
      },
      {
        case: "Una cara conocida, sin sonrisa",
        result: "No se cobra",
      },
      {
        case: "Una sonrisa, pero sin saldo suficiente",
        result: "El banco lo rechaza",
      },
    ],
  },
  facts: {
    statement: "Hoy, Celeste POS es\nun **prototipo** que funciona.",
    note: "Las terminales y el servidor son reales; el banco es un simulador. Todavía no se mueve dinero real.",
    status: [
      {
        title: "Ya funciona",
        text: "Activarlo, reconocer una cara, verificar la sonrisa y pagar a través de un simulador bancario.",
      },
      {
        title: "En ajuste",
        text: "Espacios con poca luz y contraluz fuerte. Lo estamos probando en terminales reales.",
      },
      {
        title: "Lo que sigue",
        text: "El primer banco real. Hasta entonces, Celeste POS sigue siendo un proyecto sin fines comerciales.",
      },
    ],
  },
  video: {
    title: "Último video",
    text: "Aquí siempre está lo más nuevo del canal de Celeste POS.",
    textClip:
      "Un fragmento del corto de Celeste POS. Cuando el canal publique videos, el más reciente se verá aquí mismo.",
    follow: "Dale play y te va a seguir mientras te desplazas por la página.",
    open: "Ver en YouTube",
    play: "Reproducir video",
    pause: "Pausar video",
    close: "Cerrar el minirreproductor",
    cover: "Portada del video: una terminal de Celeste POS cobrando un pago tras otro",
    seek: "Avanzar o retroceder en el video",
    full: "Pantalla completa",
    more: "Más",
    speed: "Velocidad",
    again: "Repetir",
  },
  people: {
    title: "A quién me gustaría conocer",
    cards: [
      {
        title: "Inversionistas",
        text: "Para llevar a Celeste POS de un prototipo que funciona a su primer banco real.",
        go: "Hablemos de inversión",
      },
      {
        title: "Bancos, fintechs y fabricantes de terminales",
        text: "Para integrar el pago con sonrisa en tu propio producto, con tu propia marca.",
        go: "Hablemos de integración",
      },
      {
        title: "Empleadores",
        text: "Para sumar a tu equipo al arquitecto principal de este proyecto.",
        go: "Hablemos de trabajo",
      },
    ],
  },
  me: {
    title: "Hola, soy Dmitrii.",
    text: "Soy el arquitecto principal de Celeste POS y el autor de la idea, y lo desarrollo con un equipo pequeño. Soy ingeniero de software y automatización, vivo en Montevideo y estoy abierto a ofertas de trabajo.",
    cv: "Ver mi CV",
    photo: "Dmitrii Prikhodko",
    turn: "Dmitrii se gira hacia ti",
    facts: [
      {
        title: "Ingeniería",
        text: "Más de cinco años en petróleo y gas, energía nuclear y térmica. Automatización, IoT industrial, gemelos digitales.",
      },
      {
        title: "Lenguajes de programación",
        text: "C++ y Python. Celeste POS está escrito en Go, Kotlin, TypeScript y Python.",
      },
      {
        title: "Formación",
        text: "Maestría en ingeniería de energía térmica, con honores. Diploma de desarrollador C++, 2025.",
      },
    ],
  },
  gallery: {
    title: "Detrás de la sonrisa",
    text: "La terminal, el escritorio y la ciudad donde se hace Celeste POS. Nada de fotos de stock, todas son nuestras.",
    open: "Abrir imagen: {title}",
    prev: "Imagen anterior",
    next: "Imagen siguiente",
    close: "Cerrar imagen",
    counter: "{n} de {all}",
    items: [
      {
        title: "La terminal",
        alt: "Una terminal de pago roja en la mano; la pantalla pide mirar a la cámara",
      },
      {
        title: "El lugar de trabajo",
        alt: "Un escritorio junto a una pared azul: dos pantallas, un micrófono, una cámara web y auriculares",
      },
      {
        title: "Una sonrisa de verdad",
        alt: "Dmitrii mira serio a la cámara y luego sonríe",
      },
      {
        title: "No se convence",
        alt: "La misma terminal con una cruz roja en la pantalla: no pudo confirmar a una persona real",
      },
      {
        title: "No y sí",
        alt: "Dmitrii dos veces: serio sobre una línea recta y sonriente sobre una curva",
      },
      {
        title: "La playa",
        alt: "Una playa de Montevideo bajo un cielo cargado de nubes",
      },
      {
        title: "Una pausa",
        alt: "Dmitrii junto al agua al atardecer",
      },
      {
        title: "Combustible",
        alt: "Asado de tira a la parrilla en un plato blanco",
      },
      {
        title: "Palacio Legislativo",
        alt: "El Palacio Legislativo de Montevideo bajo un cielo azul",
      },
    ],
  },
  terminal: {
    demo: "DEMO",
    amount: "Monto",
    total: "Total a pagar",
    erase: "Borrar el último dígito",
    charge: "Pagar con una sonrisa",
    again: "Nuevo pago",
    retry: "Intentar de nuevo",
    checks: ["Distancia", "Luz", "Cara neutra", "Sonrisa"],
    say: {
      look: "Mira a la cámara",
      lookHint: "Pon tu cara dentro del óvalo",
      smile: "Sonríe para pagar",
      smileHint: "Desliza la línea hacia abajo",
      smileHintCamera: "Mejor si es de verdad",
      smileHintNone: "No hay cámara, así que presiona el botón",
      check: "Verificando…",
      checkHint: "En una terminal real, esto lo hace el servidor",
      paid: "Pagado",
      paidNote: "Es una demo. No se movió dinero",
      refused: "No se cobró",
      refusedText: "Sin sonrisa no hay pago. Mirar no es pagar.",
      loading: "Un momento, la cámara se está despertando",
      noFace: "Todavía no veo ninguna cara",
      closer: "Acércate un poco más",
      dark: "Aquí está muy oscuro",
      calm: "Primero, una cara neutra",
    },
    receipt: {
      demo: "DEMO, NO ES COMPROBANTE",
      sum: "MONTO",
      smile: "SONRISA",
      yes: "SÍ",
      note: "NO SE MOVIÓ DINERO",
    },
    card: {
      title: "Pagado con una sonrisa",
      call: "Ahora prueba con la tuya",
      alt: "Recibo con la línea de tu sonrisa",
      share: "Compartir",
      save: "Guardar la imagen",
      write: "Escríbeme",
      text: "Pagué con una sonrisa. Ahora te toca a ti.",
    },
    try: {
      title: "Pruébalo tú",
      text: "Esta terminal funciona como la real, solo que está dibujada. Escribe un monto, mira y sonríe.",
      steps: [
        "Escribe cualquier monto y presiona “Pagar con una sonrisa”.",
        "La terminal busca tu cara: bastante cerca, con buena luz y neutra.",
        "Ahora, la sonrisa. Desliza hacia abajo la línea de la pantalla o presiona el botón.",
        "La respuesta. Si sonríes, sale el papel. Si no, no se cobra nada.",
      ],
      smile: "Sonreír",
      noSmile: "No sonreír",
      note: "Aquí las verificaciones van más lento para que puedas verlas.",
      guide: {
        first: "Primero presiona “Pagar con una sonrisa” en la terminal.",
        look: "Shh, la terminal está mirando…",
        choose: "¡Te toca! Presiona uno de los dos botones.",
        hurry: "¡Anímate, el dinero no es real!",
        paid: "¡Pagado con una sonrisa! Ahora prueba sin ella.",
        refused: "Sin sonrisa no hay cobro. ¡Ahora prueba sonriendo!",
      },
    },
    mode: {
      name: "Modo terminal",
      title: "Paga con tu propia sonrisa",
      offer:
        "Convierte este celular o computadora en una terminal de Celeste POS: tu cámara, tu sonrisa, sin registrarte.",
      open: "Abrir la terminal",
      text: "Escribe un monto, presiona el botón y sonríele a la cámara.",
      privacy:
        "Es una simulación. No se reconoce a nadie y no se mueve dinero. La imagen de la cámara se procesa solo en este dispositivo, no se guarda y no se envía a ningún lado.",
      short: "Una simulación. La imagen no sale de este dispositivo.",
      smile: "Sonreír sin cámara",
      close: "Salir del modo terminal",
      code: "Código QR de esta terminal",
      scan: "Apunta aquí la cámara de tu celular y también se convertirá en una terminal.",
      pass: "Apunta aquí la cámara de otro celular y se convertirá en una terminal.",
      back: "Volver a la terminal",
      install: "Agregar a la pantalla de inicio",
    },
  },
  journal: {
    title: "Cómo empezó todo",
    text: "El comienzo en un solo recibo: de las primeras conversaciones a un servidor en Go. Desde noviembre, cada fecha sale del historial de commits.",
    link: "Cómo empezó todo",
    start: "Principios de octubre",
    sum: "Total",
    idea: "una idea",
    due: "A pagar",
    smile: "una sonrisa",
    code: "El código de barras es real y esconde una sola palabra.",
    more: "Continuará",
    entries: [
      {
        title: "Primero, una conversación",
        text: "Hablamos del proyecto con varios clientes e inversionistas de Sudamérica. Todavía no había código, solo una idea: pagar con la cara.",
      },
      {
        title: "El primer código",
        text: "Una app para la terminal en Kotlin: encontrar la cara, comprobar que hay una persona real y enviar el pago.",
      },
      {
        title: "Un servidor en Rust",
        text: "Empezó la investigación y, con ella, la lógica principal: reconocer la cara, pedir el consentimiento y hacer el pago.",
      },
      {
        title: "El primer cobro",
        text: "La terminal reconoció a un cliente y mostró el resultado del pago. El dinero era de prueba, y lo sigue siendo.",
      },
      {
        title: "Consentimiento en la terminal",
        text: "El cliente activa el pago con la cara ahí mismo en la caja, y antes da su consentimiento.",
      },
      {
        title: "Un simulador bancario con cuentas",
        text: "Los clientes de prueba recibieron saldo, así que ahora un pago también puede rechazarse por falta de fondos.",
      },
      {
        title: "Una sonrisa en lugar de un botón",
        text: "Desde entonces, el pago se confirma sonriendo. Ese mismo día llegó el entorno de pruebas: un solo comando levanta todo el servidor.",
      },
      {
        title: "Una consola web",
        text: "El estado de los servicios, los registros, las terminales y el recorrido de cada pago, todo en el navegador. Está escrita en TypeScript.",
      },
      {
        title: "Una revisión a fondo",
        text: "Volvimos a leer todo el código en busca de errores y de puntos débiles en la seguridad.",
      },
      {
        title: "Basta un servidor pequeño",
        text: "Todo corre en {cores} núcleos y {memory} GB, sin tarjeta gráfica.",
      },
      {
        title: "El nombre Celeste",
        text: "El proyecto recibió su nombre y su emblema: una capibara dentro de un marco de detección facial.",
      },
      {
        title: "El servidor evalúa la sonrisa",
        text: "Lee una serie corta de fotogramas y los compara con la cara neutra. Sin sonrisa, no se cobra nada.",
      },
      {
        title: "Fase de prueba",
        text: "Celeste POS empezó a funcionar en terminales reales, con el servidor de prueba y un simulador bancario.",
      },
      {
        title: "Más liviana para la terminal",
        text: "Las pruebas en una terminal modesta mostraron dónde la app iba lenta. Ahora le deja más potencia a la pantalla.",
      },
      {
        title: "A la vista de todos",
        text: "La parte pública se mudó a GitHub: este sitio, los videos con el código que los genera y la marca. El código del producto sigue siendo privado.",
      },
      {
        title: "Un servidor en Go",
        text: "Todo el servidor pasó de Rust a Go: así es más fácil escalarlo, integrarlo con otros sistemas y seguir desarrollándolo.",
      },
      {
        title: "Todo sigue funcionando",
        text: "Repetimos el recorrido completo en el servidor nuevo: agregamos una cara, pagamos con una sonrisa, anulamos el pago y borramos la cara. Una foto en la pantalla de un teléfono fue rechazada.",
      },
    ],
  },
  motion: {
    less: "Menos movimiento",
    more: "Volver a activar el movimiento",
  },
  leave: {
    opening: "Abriendo {name}",
  },
  footer: {
    title: "Hecho en Montevideo por un equipo pequeño.",
    text: "Dmitrii Prikhodko es el arquitecto principal del proyecto y el autor de la idea. Celeste, como el color del cielo.",
    contacts: "Contacto",
    email: "Correo",
    telegram: "Telegram",
    youtube: "YouTube",
    github: "GitHub",
    linkedin: "LinkedIn",
    fine: "Proyecto no comercial",
    place: "Montevideo, Uruguay, UTC−3",
    privacy: "Tus datos",
  },
  closing: {
    next: "Siguiente",
    pages: {
      home: "Inicio",
      how: "Cómo funciona",
      security: "Seguridad",
      inside: "Por dentro",
      contact: "Escríbeme",
    },
  },
  how: {
    title: "Un pago,\nde principio a fin.",
    routeLabel: "El recorrido de un pago",
    stops: [
      {
        title: "Caja",
        text: "El cajero ingresa el monto y te pide que mires a la cámara.",
      },
      {
        title: "Terminal",
        text: "Encuentra tu cara, graba la sonrisa y envía las dos cosas cifradas.",
      },
      {
        title: "Servidor",
        text: "Lo verifica todo. Solo el servidor puede decir que sí.",
      },
      {
        title: "Banco",
        text: "Mueve el dinero. Por ahora es un simulador.",
      },
    ],
    asksTitle: "El servidor hace tres preguntas",
    asks: [
      {
        q: "¿Es una persona real?",
        a: "Esta verificación está para frenar una foto o un video en una pantalla.",
      },
      {
        q: "¿Quién es?",
        a: "La cara se compara con las de quienes activaron Celeste POS.",
      },
      {
        q: "¿Sonrió?",
        a: "La sonrisa se lee en varios fotogramas y se compara con la cara neutra.",
      },
    ],
    asksEnd: "Tres veces sí, y el pago va al banco.",
    onoffTitle: "Se activa cuando quieres. Se desactiva igual de fácil.",
    onoffText:
      "Activas Celeste POS una sola vez, con tu consentimiento. Si lo desactivas, se borran los números que describen tu cara.",
    toggle: "Celeste POS para este cliente",
  },
  security: {
    title: "Intenta engañarlo.",
    tryLabel: "Quién está frente a la terminal",
    tries: ["Un cliente real", "Una foto en pantalla", "Sin sonrisa", "Sin saldo suficiente"],
    gates: ["Persona real", "Cliente conocido", "Sonrisa", "Saldo suficiente"],
    hints: [
      "Ni una foto ni un video en una pantalla",
      "Una cara que activó Celeste POS",
      "Se lee en varios fotogramas",
      "El banco aprueba el monto",
    ],
    verdicts: [
      "Pagado.",
      "Bloqueado. Una pantalla no es una persona.",
      "No se cobró. Mirar no es pagar.",
      "Rechazado. El banco dijo que no.",
    ],
    faceTitle: "Qué pasa con tu cara",
    face: [
      {
        lead: "Una imagen.",
        text: "El servidor encuentra la cara en ella.",
      },
      {
        lead: "{n} números.",
        text: "Es todo lo que necesita para reconocerte.",
      },
      {
        lead: "Sin nombre.",
        text: "Los números se guardan bajo un ID, separados de tus datos personales.",
      },
    ],
    faceLabel: "Una cara se convierte en números bajo un ID",
  },
  inside: {
    title: "Cuatro lenguajes,\nuna sonrisa.",
    signLabel: "Un pago y los cuatro lenguajes que lo hacen posible",
    jobs: {
      python: {
        when: "Antes de abrir",
        what: "Descarga los modelos de rostros, comprueba cada archivo y los deja listos para el servidor.",
      },
      kotlin: {
        when: "En la caja",
        what: "Muestra el monto, encuentra la cara y graba la sonrisa.",
      },
      go: {
        when: "En el servidor",
        what: "Comprueba que la persona sea real, quién es y si sonrió. Después le pregunta al banco.",
      },
      typescript: {
        when: "Tras bambalinas",
        what: "Muestra a quienes operan el sistema cómo están los servicios y cómo fue cada pago.",
      },
    },
    partsTitle: "De qué está hecho",
    parts: [
      {
        name: "App de la terminal",
        what: "Recibe el monto, encuentra la cara, graba la sonrisa",
        tech: "Kotlin, Android {android} o superior",
      },
      {
        name: "Gateway",
        what: "La única puerta de entrada. Cada solicitud va cifrada y sirve una sola vez",
        tech: "Go, TLS mutuo",
      },
      {
        name: "Servicios",
        what: "Rostros, clientes, pagos y registro de auditoría",
        tech: "Go, NATS, Protocol Buffers",
      },
      {
        name: "Almacenamiento",
        what: "Los datos personales y los números de la cara se guardan por separado",
        tech: "PostgreSQL, Qdrant",
      },
    ],
    needTitle: "Qué necesitas para ponerlo en marcha",
    need: "Un servidor pequeño con **{cores}\u00a0núcleos y {memory}\u00a0GB**. Terminales con **Android\u00a0{android}** o superior. Una conexión con tu banco.",
    needNote:
      "Todavía no hay certificaciones ni porcentajes de precisión. Cuando los haya, van a estar en esta página.",
  },
  form: {
    title: "Escríbeme.",
    intro:
      "Cuéntame qué necesitas. Mejor en inglés o en ruso, que el español todavía lo estoy aprendiendo.",
    topic: "Tema (opcional)",
    topics: {
      invest: "Inversión",
      integrate: "Integración",
      work: "Contratación",
      other: "Otra cosa",
    },
    given: "Nombre",
    family: "Apellidos",
    middle: "Segundo nombre (opcional)",
    org: "Empresa u organización (opcional)",
    email: "Correo electrónico",
    phone: "Teléfono (opcional)",
    phoneHint: "Mejor con + y el código de país",
    message: "¿De qué te gustaría hablar?",
    consent: "Puedes usar estos datos para responderme.",
    privacy: "Cómo uso tus datos",
    send: "Enviar",
    sending: "Enviando…",
    steps: {
      name: "¿Cómo te llamas?",
      reply: "¿A dónde te respondo?",
      add: "Agregar más:",
      middle: "Segundo nombre",
      org: "Empresa",
      phone: "Teléfono",
      next: "Siguiente",
      back: "Atrás",
      at: "Paso {n} de {all}",
    },
    errors: {
      given: "Escribe tu nombre. Sirve cualquier alfabeto, con guiones, apóstrofos o espacios.",
      family:
        "Escribe tus apellidos. Sirve cualquier alfabeto, con guiones, apóstrofos o espacios.",
      middle: "Aquí solo van letras, con guiones, apóstrofos o espacios si hace falta.",
      email: "Escribe un correo al que pueda responderte, como nombre@ejemplo.com.",
      phone: "Revisa el número: debe tener de 8 a 15 dígitos.",
      message: "Cuéntame un poco más. Con una o dos frases basta.",
      consent: "Marca esta casilla para que pueda responderte.",
      summary: "Hay algunos campos que revisar. Mira las notas debajo de cada uno.",
    },
    mate: {
      hello: "¡Hola! Completa el formulario, por favor. Significa mucho para mí.",
      met: "¡Mucho gusto!",
      org: "¡Vaya, suena importante!",
      email: "Genial, te escribo ahí.",
      phone: "Queda entre nosotros. Nada de spam.",
      message: "¡Eso sí que es interesante!",
      consent: "¡Gracias por la confianza!",
      quick: "¡Vaya, qué rapidez!",
      invest: "¡Música para mis oídos!",
      integrate: "¡Hagámoslo juntos!",
      work: "¡Soy todo oídos!",
      other: "¡Ya me dio curiosidad!",
      typo: "Mmm, ¿está bien escrito?",
      waiting: "Sin apuro, aquí te espero.",
      ready: "¡Listo! Ahora presiona Enviar.",
      missed: "¡Casi! Revisa los campos marcados.",
      stay: "¡Espera! ¡No te vayas, por favor!",
      phew: "¡Uf! Gracias por quedarte.",
      bye: "¡Hasta pronto!",
      tickle: "¡Ja, me haces cosquillas!",
      back: "¡Hola de nuevo! Tu texto sigue aquí.",
      peek: "¡No estoy mirando!",
      long: "¡Cuántos detalles! Me encanta.",
      erase: "No pasa nada, empecemos de nuevo.",
      hum: "Mientras espero, silbo un poco.",
      woke: "¿Eh? ¡No estaba durmiendo!",
      laugh: "¡Ja, ja, ya basta!",
      dizzy: "Uy, todo me da vueltas…",
      sent: "¡Bravo! Ya va en camino.",
    },
    stub: {
      title: "El formulario todavía no está conectado.",
      text: "No se envió nada, pero puedes mandar tu mensaje desde tu app de correo.",
      ready: "El correo se abre con el texto ya escrito.",
      mail: "Abrir mi app de correo",
      copy: "Copiar mi texto",
      copied: "Copiado",
      back: "Volver al formulario",
    },
    failed: {
      title: "El mensaje no se envió.",
      text: "Tu texto sigue aquí. Inténtalo otra vez o envíalo desde tu app de correo.",
      retry: "Intentar de nuevo",
      mail: "Abrir mi app de correo",
    },
    sent: {
      title: "Enviado. ¡Gracias, {given}!",
      text: "Dmitrii te va a responder a {email}.",
    },
    mailSubject: "Celeste POS: {topic}",
    mailLong:
      "Tu mensaje es demasiado largo para un enlace de correo, así que el botón lo copia. Pégalo en el correo que se abre.",
    mailPaste: "(Pega tu mensaje aquí. Ya está copiado.)",
    noscript: "Este formulario necesita JavaScript. Escríbeme directamente:",
    open: "Abrir el formulario",
    close: "Cerrar el formulario",
    side: {
      email: "Correo",
      linkedin: "LinkedIn",
      youtube: "YouTube",
      github: "GitHub",
      channel: "Canal de Telegram",
      scan: "Escanea para abrir el canal",
      chat: "Chat, muy pronto",
      chatOpen: "¿Prefieres un chat?",
      telegram: "Telegram",
    },
  },
  privacy: {
    title: "Tus datos.",
    lead: "Qué recopila este sitio, qué guarda tu navegador y qué nunca sale de tu dispositivo, en palabras simples.",
    updated: "Actualizado el {date}",
    form: {
      title: "El formulario",
      text: [
        "Cuando me escribes, el formulario te pide tu nombre, tu correo y tu mensaje y, si quieres, un segundo nombre, una empresa y un teléfono. Los uso para una sola cosa: responderte.",
        "Mientras escribes, el borrador se queda en esta pestaña del navegador, así no se pierde si recargas la página. Al cerrar la pestaña, se borra.",
      ],
      stub: "Por ahora el formulario no envía nada por sí solo. Te ofrece abrir tu propia app de correo con tu texto, y eres tú quien envía ese correo a {email}.",
      live: "Tu mensaje pasa por Formspree, un servicio de formularios, y llega a mi correo; Formspree guarda una copia hasta que yo la borre. Lo leo yo y solo lo uso para responderte. Nada de listas de correo ni publicidad.",
    },
    camera: {
      title: "La cámara",
      text: [
        "La cámara se enciende solo en el modo terminal y solo si le das permiso. La imagen se analiza en tu propio navegador para encontrar una cara y una sonrisa. Nunca sale de tu dispositivo, no se guarda ni se envía a ningún lado, y no se reconoce a nadie.",
        "El modelo que busca la cara se carga desde este sitio, no desde otro. Al cerrar el modo terminal, la cámara se apaga.",
        "Después de un pago con sonrisa, el navegador dibuja un recibo. En él solo está la línea de tu sonrisa, nunca tu cara, y la imagen se queda contigo hasta que tú la compartas.",
      ],
    },
    video: {
      title: "Videos",
      text: [
        "El video de la página de inicio lo reproduce YouTube, desde youtube-nocookie.com. Se carga solo cuando le das play, y hasta entonces la página no se conecta con YouTube. Una vez que empieza, rigen las reglas de YouTube.",
      ],
    },
    browser: {
      title: "Qué guarda tu navegador",
      text: [
        "El tema que elijas y la opción de menos movimiento quedan guardados en tu navegador hasta que borres sus datos.",
        "Algunas notas se guardan solo en esta pestaña y desaparecen al cerrarla: el borrador del formulario y dónde te quedaste, como la foto abierta en la galería.",
        "La página de la terminal guarda en tu navegador una copia de sí misma, junto con el modelo que busca la cara, para abrirse sin conexión. No contiene nada sobre ti y desaparece cuando borras los datos del sitio.",
        "Sin cookies, sin analítica, sin publicidad. Las fuentes también se sirven desde este sitio.",
      ],
    },
    stats:
      "Sin cookies ni publicidad. Cloudflare Web Analytics cuenta cuántas veces se abre una página, en qué tipo de pantalla y qué tan rápido carga, sin cookies y sin seguir a nadie de un sitio a otro. Las fuentes también vienen de este sitio.",
    others: {
      title: "Otros sitios",
      text: [
        "Los enlaces a Telegram, YouTube, GitHub y LinkedIn abren esos sitios, y allí rigen sus propias reglas de privacidad.",
      ],
    },
    ask: {
      title: "Pregúntame",
      text: "Para saber qué datos tuyos guardo, o para pedir que los borre, escríbeme a {email}.",
    },
  },
  notFound: {
    title: "Aquí no hay nada.",
    text: "No hay ninguna página en esta dirección. Una línea recta significa que no.",
    home: "Volver al inicio",
  },
} satisfies Dictionary;

export default dict;
