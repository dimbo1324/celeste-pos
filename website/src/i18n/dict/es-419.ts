import type { Dictionary } from "../types.ts";

/** Spanish (Latin America). Neutral Latin American Spanish, tú. */
const dict = {
  meta: {
    siteName: "Celeste",
    pages: {
      home: {
        title: "Celeste: paga con una sonrisa",
        description:
          "Con Celeste, la gente paga en la caja con su cara y una sonrisa. Es un prototipo que ya funciona, con servidor en Rust, hecho por un solo desarrollador independiente en Montevideo.",
      },
      how: {
        title: "Cómo funciona · Celeste",
        description:
          "Sigue un pago de principio a fin: la caja, la terminal, el servidor y el banco. Y las tres preguntas que hace el servidor antes de decir que sí.",
      },
      security: {
        title: "Seguridad · Celeste",
        description:
          "Intenta engañar a Celeste con una foto, una cara seria o una cuenta vacía. Y mira qué hace el servidor con tu cara.",
      },
      inside: {
        title: "Por dentro · Celeste",
        description:
          "El servidor está escrito en Rust de punta a punta. Qué hay dentro de Celeste y qué hace falta para ponerlo en marcha.",
      },
      contact: {
        title: "Contacto · Celeste",
        description:
          "Escríbele a Dmitrii Prikhodko si quieres invertir en Celeste, integrarlo en tu producto o contratarlo.",
      },
      notFound: {
        title: "Página no encontrada · Celeste",
        description: "No hay ninguna página en esta dirección.",
      },
    },
  },
  a11y: {
    skip: "Saltar al contenido",
    home: "Celeste, página de inicio",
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
  cta: "Contacto",
  theme: {
    light: "Claro",
    dark: "Oscuro",
  },
  hero: {
    title: ["Sin\u00a0tarjeta. Sin\u00a0celular.", "Solo una\u00a0sonrisa."],
    sub: "Con Celeste, la gente paga en la caja con su cara y una sonrisa. Un prototipo que ya funciona, con servidor en Rust, creado por un solo desarrollador independiente.",
    hint: "Desliza la línea hacia abajo",
    handle: "Desliza la línea hacia abajo para pagar con una sonrisa",
    paid: "Pagado. De eso se trata.",
    replay: "Volver a la noche y verlo otra vez",
  },
  rust: {
    title: "Escrito en\u00a0Rust.",
    lead: "Rust es un lenguaje moderno, seguro y rápido a la vez. Es el lenguaje principal de Celeste, y todo el servidor está escrito en él.",
    facts: ["{lines} líneas de Rust", "Más de {tests} pruebas", "Dos núcleos, sin tarjeta gráfica"],
    figure: "Código Rust de ejemplo escrito para esta página (no es el código fuente de Celeste)",
    comments: {
      about: "**Rust** es un lenguaje moderno, seguro y rápido.",
      sample: "Escrito para esta página. No es el código de Celeste.",
      fast: "**Rápido**: código máquina, sin recolector de basura, sin pausas.",
      safe: "**Seguro**: sin null, sin carreras de datos, sin uso de memoria liberada.",
      modern: "**Moderno**: async, tipos estrictos, una sola herramienta para todo.",
      compiler: "El compilador nos obliga a manejar cada resultado.",
    },
    output: {
      paid: "Pagado.",
      bye: "Que tengas un lindo día.",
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
    text: "Si una verificación falla, tarda demasiado o no está segura, no se cobra nada. El cliente paga de otra forma y listo.",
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
    statement:
      "El pago más rápido hasta ahora tardó\n**{seconds} segundos** de la sonrisa a la respuesta.",
    note: "Medido en una terminal con nuestro servidor de prueba el {date}: {ms} ms. Es el mejor resultado hasta ahora, y no es una promesa.",
    status: [
      {
        title: "Ya funciona",
        text: "Activarlo, reconocer una cara, verificar la sonrisa y pagar a través de un simulador bancario.",
      },
      {
        title: "En ajuste",
        text: "Espacios con poca luz y contraluz fuerte. Desde {month} lo probamos en terminales reales.",
      },
      {
        title: "Lo que sigue",
        text: "El primer banco real. Hasta entonces, Celeste sigue siendo un proyecto sin fines comerciales.",
      },
    ],
  },
  video: {
    title: "Último video",
    text: "Aquí siempre está lo más nuevo del canal de Celeste.",
    textClip:
      "Un fragmento de la película de Celeste. Cuando el canal publique videos, el más reciente se verá aquí mismo.",
    follow: "Dale play y te va a seguir mientras te desplazas.",
    open: "Ver en YouTube",
    play: "Reproducir video",
    pause: "Pausar video",
    close: "Cerrar el minirreproductor",
    cover: "Portada del video: una terminal de Celeste cobrando un pago tras otro",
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
        text: "Para llevar a Celeste de un prototipo que funciona a su primer banco real.",
        go: "Hablemos de inversión",
      },
      {
        title: "Bancos, fintechs y fabricantes de terminales",
        text: "Para integrar el pago con sonrisa en tu propio producto, con tu propia marca.",
        go: "Hablemos de integración",
      },
      {
        title: "Empleadores",
        text: "Para sumar a tu equipo al ingeniero que construyó todo esto.",
        go: "Hablemos de trabajo",
      },
    ],
  },
  me: {
    title: "Hola, soy Dmitrii.",
    text: "Soy ingeniero independiente de software y automatización, y estoy abierto a ofertas de trabajo. Vivo en Montevideo y desarrollo Celeste por mi cuenta.",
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
        text: "C++ y Python. Hace tres meses que programo en Rust, y poco a poco está reemplazando a C++.",
      },
      {
        title: "Formación",
        text: "Maestría en ingeniería de energía térmica, con honores. Diploma de desarrollador C++, 2025.",
      },
    ],
  },
  gallery: {
    title: "Detrás de la sonrisa",
    text: "La caja, el código y la ciudad donde se hace Celeste. Por ahora las fotos son de Unsplash; pronto las van a reemplazar las mías.",
    open: "Abrir imagen: {title}",
    prev: "Imagen anterior",
    next: "Imagen siguiente",
    close: "Cerrar imagen",
    counter: "{n} de {all}",
    items: [
      {
        title: "La terminal",
        alt: "Sobre una taza de café, alguien le acerca una tarjeta a la terminal",
      },
      {
        title: "El lugar de trabajo",
        alt: "Pantallas llenas de código bajo luz de neón",
      },
      {
        title: "La sonrisa",
        alt: "Una carita de neón sobre una pared de ladrillo",
      },
      {
        title: "En la caja",
        alt: "El mostrador de madera de una cafetería pequeña",
      },
      {
        title: "La rambla",
        alt: "La rambla de Montevideo, junto al agua",
      },
      {
        title: "Palacio Salvo",
        alt: "La torre del Palacio Salvo, en pleno centro de Montevideo",
      },
      {
        title: "Ya de noche",
        alt: "Una laptop con código sobre un escritorio de madera, de noche",
      },
      {
        title: "Montevideo",
        alt: "Las grandes letras blancas de Montevideo frente a la bahía",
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
    try: {
      title: "Pruébalo tú",
      text: "Esta terminal funciona como la real, solo que está dibujada. Escribe un monto, mira y sonríe.",
      steps: [
        "Escribe cualquier monto y presiona “Pagar con una sonrisa”.",
        "La terminal busca una cara: que no esté muy lejos, que haya luz y que esté neutra.",
        "Ahora, la sonrisa. Desliza hacia abajo la línea de la pantalla o presiona el botón.",
        "La respuesta. Si sonríes, sale el papel. Si no, no se cobra nada.",
      ],
      smile: "Sonreír",
      noSmile: "No sonreír",
      note: "Aquí las verificaciones van más lento para que puedas verlas. El mejor resultado real hasta ahora es de {seconds} segundos.",
    },
    mode: {
      name: "Modo terminal",
      title: "Paga con tu propia sonrisa",
      offer:
        "Convierte este celular o computadora en una terminal de Celeste: tu cámara, tu sonrisa, sin registrarte.",
      open: "Abrir la terminal",
      text: "Escribe un monto, presiona el botón y sonríele a la cámara.",
      privacy:
        "Es una simulación. No se reconoce a nadie y no se mueve dinero. La imagen de la cámara se procesa solo en este dispositivo, no se guarda y no se envía a ningún lado.",
      short: "Una simulación. La imagen no sale de este dispositivo.",
      smile: "Sonreír sin cámara",
      close: "Salir del modo terminal",
    },
  },
  journal: {
    title: "Bitácora",
    text: "Qué se hizo y cuándo. Cada fecha sale directamente del historial de commits.",
    link: "Bitácora del proyecto",
    entries: [
      {
        title: "Este sitio",
        text: "Lo hizo el mismo desarrollador, alrededor de una sola línea que sabe sonreír.",
      },
      {
        title: "Fase de prueba",
        text: "Celeste funciona en terminales reales, con el servidor de prueba y un simulador bancario.",
      },
      {
        title: "El servidor evalúa la sonrisa",
        text: "Lee una serie corta de fotogramas y los compara con la cara neutra. Sin sonrisa, no se cobra nada.",
      },
      {
        title: "El nombre Celeste",
        text: "El proyecto recibió su nombre y su emblema: una capibara dentro de un marco de detección facial.",
      },
      {
        title: "Basta un servidor pequeño",
        text: "Todo corre en {cores} núcleos y {memory} GB, sin tarjeta gráfica.",
      },
      {
        title: "{ms} milisegundos",
        text: "El pago más rápido hasta ahora, medido en una terminal desde la sonrisa hasta la respuesta.",
      },
      {
        title: "Un simulador bancario con cuentas",
        text: "Los clientes de prueba recibieron saldo, así que ahora un pago también puede rechazarse por falta de fondos.",
      },
      {
        title: "Consentimiento en la terminal",
        text: "El cliente activa Celeste ahí mismo en la caja, y antes da su consentimiento.",
      },
      {
        title: "El servidor en Rust",
        text: "Llegaron los tres primeros servicios: el gateway, el de rostros y el registro de auditoría.",
      },
      {
        title: "El primer commit",
        text: "La app de Android de la terminal. Aquí empezó todo.",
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
    title: "Hecho en Montevideo por un solo desarrollador.",
    text: "El servidor en Rust, la app de Android y la marca son obra de Dmitrii Prikhodko. Celeste, como el color del cielo.",
    contacts: "Contacto",
    email: "Correo",
    telegram: "Telegram",
    youtube: "YouTube",
    linkedin: "LinkedIn",
    fine: "Proyecto no comercial, {month}",
    place: "Montevideo, Uruguay, UTC−3",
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
        a: "Una foto o un video en una pantalla no pasan.",
      },
      {
        q: "¿Quién es?",
        a: "La cara se compara con las de quienes activaron Celeste.",
      },
      {
        q: "¿Sonrió?",
        a: "La sonrisa se lee en varios fotogramas y se compara con la cara neutra.",
      },
    ],
    asksEnd: "Tres veces sí, y el pago va al banco.",
    onoffTitle: "Se activa cuando quieres. Se desactiva igual de fácil.",
    onoffText:
      "Activas Celeste una sola vez, con tu consentimiento. Si lo desactivas, se borran los números que describen tu cara.",
    toggle: "Celeste para este cliente",
  },
  security: {
    title: "Intenta engañarlo.",
    tryLabel: "Quién está frente a la terminal",
    tries: ["Un cliente real", "Una foto en pantalla", "Sin sonrisa", "Sin saldo suficiente"],
    gates: ["Persona real", "Cliente conocido", "Sonrisa", "Saldo suficiente"],
    hints: [
      "Ni una foto ni un video en una pantalla",
      "Una cara que activó Celeste",
      "Se lee en varios fotogramas",
      "El banco aprueba el monto",
    ],
    verdicts: [
      "Pagado.",
      "Detenido. Una pantalla no es una persona.",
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
    title: "El servidor es Rust,\nde punta a punta.",
    rust: "Rust, {lines} líneas",
    rustNote: "siete servicios, herramientas y pruebas",
    kotlin: "Kotlin, {lines} líneas",
    kotlinNote: "la app de Android de la terminal",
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
        tech: "Rust, TLS mutuo",
      },
      {
        name: "Cuatro servicios",
        what: "Rostros, clientes, pagos y registro de auditoría",
        tech: "Rust, Tokio, NATS",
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
    phoneHint: "Formato internacional, empezando con + y el código de país",
    message: "¿De qué te gustaría hablar?",
    consent: "Puedes usar estos datos para responderme.",
    send: "Enviar",
    sending: "Enviando…",
    errors: {
      given: "Escribe tu nombre. Sirve cualquier alfabeto, con guiones, apóstrofos o espacios.",
      family:
        "Escribe tus apellidos. Sirve cualquier alfabeto, con guiones, apóstrofos o espacios.",
      middle: "Aquí solo van letras, con guiones, apóstrofos o espacios si hace falta.",
      email: "Escribe un correo al que pueda responderte, como nombre@ejemplo.com.",
      phone:
        "Empieza con + y el código de país, y luego el número. Son de 8 a 15 dígitos en total.",
      message: "Cuéntame un poco más. Con una o dos frases basta.",
      consent: "Marca esta casilla para que pueda responderte.",
      summary: "Hay algunos campos que revisar. Mira las notas debajo de cada uno.",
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
    mailSubject: "Celeste: {topic}",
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
      channel: "Canal de Telegram",
      scan: "Escanea para abrir el canal",
      chat: "Chat, muy pronto",
      telegram: "Telegram",
      whatsapp: "WhatsApp",
    },
  },
  notFound: {
    title: "Aquí no hay nada.",
    text: "No hay ninguna página en esta dirección. Una línea recta significa que no.",
    home: "Volver al inicio",
  },
} satisfies Dictionary;

export default dict;
