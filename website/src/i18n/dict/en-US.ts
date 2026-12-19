/**
 * English (US): the reference dictionary. Every other language has the same keys.
 *
 * Markup inside strings: `**bold**`, `{name}` for a value formatted by the page (numbers and
 * dates go through Intl), `\n` for a line break in a big heading.
 */
const en = {
  meta: {
    siteName: "Celeste",
    pages: {
      home: {
        title: "Celeste: pay with a smile",
        description:
          "Celeste lets people pay at the counter with their face and a smile. It’s a working prototype with a Rust server, built by a single independent developer in Montevideo.",
      },
      how: {
        title: "How it works · Celeste",
        description:
          "Follow one payment from start to finish through the counter, the terminal, the server and the bank, plus the three questions the server asks before it says yes.",
      },
      security: {
        title: "Security · Celeste",
        description:
          "Try to fool Celeste with a photo, a straight face or an empty account. Then see what the server does with your face.",
      },
      inside: {
        title: "Inside · Celeste",
        description:
          "The server is Rust from end to end. What Celeste is made of, and what it takes to run it.",
      },
      contact: {
        title: "Say hello · Celeste",
        description:
          "Write to Dmitrii Prikhodko about investing in Celeste, building it into your product, or hiring him.",
      },
      notFound: {
        title: "Page not found · Celeste",
        description: "There’s no page at this address.",
      },
    },
  },
  a11y: {
    skip: "Skip to content",
    home: "Celeste, home page",
    mainNav: "Main",
    menuOpen: "Open menu",
    menuClose: "Close menu",
    language: "Language: {name}",
    themeToDark: "Switch to dark theme",
    themeToLight: "Switch to light theme",
  },
  nav: {
    home: "Home",
    how: "How it works",
    security: "Security",
    inside: "Inside",
  },
  cta: "Get in touch",
  theme: {
    light: "Light",
    dark: "Dark",
  },
  hero: {
    title: ["No\u00a0card. No\u00a0phone.", "Just a\u00a0smile."],
    sub: "Celeste lets people pay at the counter with their face and a smile. A working prototype with a Rust server, built by one independent developer.",
    hint: "Pull the line down",
    handle: "Pull the line down to pay with a smile",
    paid: "Paid. That’s the whole idea.",
    replay: "Bring the night back and play it again",
  },
  rust: {
    title: "Written in\u00a0Rust.",
    lead: "Rust is a modern language that’s both safe and fast. It’s the main language behind Celeste, and the whole server is written in it.",
    facts: ["{lines} lines of Rust", "More than {tests} tests", "Two CPU cores, no graphics card"],
    figure: "Sample Rust written for this page (it isn’t the Celeste source code)",
    comments: {
      about: "**Rust** is a modern, safe and fast language.",
      sample: "Written for this page. Not the Celeste source.",
      fast: "**Fast**: machine code, no garbage collector, no pauses.",
      safe: "**Safe**: no null, no data races, no use after free.",
      modern: "**Modern**: async, strong types, one tool for everything.",
      compiler: "The compiler makes us handle every outcome.",
    },
    output: {
      paid: "Paid.",
      bye: "Have a nice day.",
    },
  },
  steps: {
    label: "A payment in three steps",
    items: [
      {
        title: "Look.",
        text: "The terminal finds your face. Nothing is charged yet.",
      },
      {
        title: "Smile.",
        text: "Your smile is the yes. The server compares it with your neutral face.",
      },
      {
        title: "Paid.",
        text: "The cashier sees the result. You take your coffee.",
      },
    ],
    camera: "Pay with your own smile",
    drawn: "Or try the drawn terminal",
  },
  doubt: {
    title: "Any doubt means no.",
    text: "If a check fails, takes too long or isn’t sure, nothing is charged. The customer just pays another way.",
    rows: [
      {
        case: "A real customer, smiling",
        result: "Paid",
      },
      {
        case: "A photo on a phone screen",
        result: "Not a live person",
      },
      {
        case: "A known face, no smile",
        result: "Not charged",
      },
      {
        case: "A smile, but not enough money",
        result: "Declined by the bank",
      },
    ],
  },
  facts: {
    statement: "Our fastest payment so far took\n**{seconds} seconds** from smile to answer.",
    note: "Measured on a terminal with our test server on {date}: {ms} ms. That’s the best run so far, and it isn’t a promise.",
    status: [
      {
        title: "Works today",
        text: "Turning it on, recognizing a face, checking the smile, paying through a bank simulator.",
      },
      {
        title: "Still tuning",
        text: "Dark rooms and bright backlight. Real terminals have been on trial since {month}.",
      },
      {
        title: "Next",
        text: "The first real bank. Until then, Celeste stays non-commercial.",
      },
    ],
  },
  video: {
    title: "Latest video",
    text: "The newest upload from the Celeste channel always lands here.",
    textClip:
      "A clip from the Celeste film. Once the channel starts posting, its newest video will play right here.",
    follow: "Press play and it’ll follow you as you scroll.",
    open: "Watch on YouTube",
    play: "Play video",
    pause: "Pause video",
    close: "Close mini player",
    cover: "Video cover showing a Celeste terminal taking one payment after another",
    seek: "Seek through the video",
    full: "Full screen",
    more: "More",
    speed: "Speed",
    again: "Loop",
  },
  people: {
    title: "Who I’d like to meet",
    cards: [
      {
        title: "Investors",
        text: "To take Celeste from a working prototype to its first real bank.",
        go: "Talk about investing",
      },
      {
        title: "Banks, fintechs and terminal makers",
        text: "To build smile payments into your own product, under your own brand.",
        go: "Talk about integration",
      },
      {
        title: "Employers",
        text: "To hire the engineer who built all of this.",
        go: "Talk about a role",
      },
    ],
  },
  me: {
    title: "Hi, I’m Dmitrii.",
    text: "I’m an independent software and automation engineer, and I’m open to work. I live in Montevideo and build Celeste on my own.",
    cv: "Read my résumé",
    photo: "Dmitrii Prikhodko",
    turn: "Dmitrii turns toward you",
    facts: [
      {
        title: "Engineering",
        text: "Over five years in oil and gas, nuclear and thermal power. Automation, industrial IoT, digital twins.",
      },
      {
        title: "Programming languages",
        text: "C++ and Python. I’ve been writing Rust for three months, and it’s taking over from C++ for me.",
      },
      {
        title: "Education",
        text: "Master’s in thermal power engineering, with honors. C++ developer diploma, 2025.",
      },
    ],
  },
  gallery: {
    title: "Behind the smile",
    text: "The counter, the code and the city where Celeste is made. For now these photos are from Unsplash; mine will take their place soon.",
    open: "Open picture: {title}",
    prev: "Previous picture",
    next: "Next picture",
    close: "Close picture",
    counter: "{n} of {all}",
    items: [
      {
        title: "The terminal",
        alt: "A card held out to a terminal over a cup of coffee",
      },
      {
        title: "The workplace",
        alt: "Screens full of code in neon light",
      },
      {
        title: "The smile",
        alt: "A neon smiley on a brick wall",
      },
      {
        title: "At the counter",
        alt: "The wooden counter of a small coffee shop",
      },
      {
        title: "The rambla",
        alt: "Montevideo’s waterfront, right by the water",
      },
      {
        title: "Palacio Salvo",
        alt: "The tower of Palacio Salvo in downtown Montevideo",
      },
      {
        title: "Late evening",
        alt: "A laptop with code on a wooden desk at night",
      },
      {
        title: "Montevideo",
        alt: "Big white letters spelling Montevideo above the bay",
      },
    ],
  },
  terminal: {
    demo: "DEMO",
    amount: "Amount",
    total: "Total",
    erase: "Delete last digit",
    charge: "Pay with a smile",
    again: "New payment",
    retry: "Try again",
    checks: ["Distance", "Light", "Neutral face", "Smile"],
    say: {
      look: "Look at the camera",
      lookHint: "Fit your face inside the oval",
      smile: "Smile to pay",
      smileHint: "Pull the line down",
      smileHintCamera: "A real smile works best",
      smileHintNone: "No camera? Press the button",
      check: "Checking…",
      checkHint: "On a real terminal, the server does this",
      paid: "Paid",
      paidNote: "Just a demo. No money moved",
      refused: "Not charged",
      refusedText: "No smile, no payment. Looking isn’t paying.",
      loading: "Hang on, the camera is waking up",
      noFace: "I can’t see a face yet",
      closer: "Come a little closer",
      dark: "It’s too dark here",
      calm: "Neutral face first, please",
    },
    receipt: {
      demo: "DEMO, NOT A RECEIPT",
      sum: "AMOUNT",
      smile: "SMILE",
      yes: "YES",
      note: "NO MONEY MOVED",
    },
    try: {
      title: "Try it yourself",
      text: "This terminal works like the real one, it’s just drawn. Type an amount, look, smile.",
      steps: [
        "Type any amount and press “Pay with a smile”.",
        "The terminal looks for your face: close enough, well lit, neutral.",
        "Now smile. Pull the line on the screen down or press the button.",
        "The answer. Smile and the slip prints. Don’t, and nothing is charged.",
      ],
      smile: "Smile",
      noSmile: "Don’t smile",
      note: "The checks are slowed down here so you can watch them. The best real run so far took {seconds} seconds.",
    },
    mode: {
      name: "Terminal mode",
      title: "Pay with your own smile",
      offer:
        "Turn this phone or computer into a Celeste terminal. Your camera, your smile, no sign-up.",
      open: "Open the terminal",
      text: "Type an amount, press the button and smile at the camera.",
      privacy:
        "This is a simulation. Nobody gets recognized and no money moves. The camera image stays on this device and is never stored or sent anywhere.",
      short: "A simulation. The image never leaves this device.",
      smile: "Smile without a camera",
      close: "Exit terminal mode",
    },
  },
  journal: {
    title: "Journal",
    text: "What got done, and when. Every date comes straight from the commit history.",
    link: "Project journal",
    entries: [
      {
        title: "This site",
        text: "Made by the same developer, around a single line that can smile.",
      },
      {
        title: "Trial run",
        text: "Celeste is running on real terminals, with the test server and a bank simulator.",
      },
      {
        title: "The server judges the smile",
        text: "It reads a short series of frames and compares them with the neutral face. No smile, no charge.",
      },
      {
        title: "The name Celeste",
        text: "The project got its name and its emblem, a capybara inside a face-detection frame.",
      },
      {
        title: "A small server is enough",
        text: "Everything runs on {cores} cores and {memory} GB, with no graphics card.",
      },
      {
        title: "{ms} milliseconds",
        text: "The fastest payment so far, timed on a terminal from smile to answer.",
      },
      {
        title: "A bank simulator with accounts",
        text: "Test customers got balances, so a payment can now be declined for insufficient funds.",
      },
      {
        title: "Consent at the terminal",
        text: "Customers turn Celeste on right at the counter, and they agree to it first.",
      },
      {
        title: "The server in Rust",
        text: "The first three services went in: the gateway, the face service and the audit log.",
      },
      {
        title: "The first commit",
        text: "The terminal’s Android app. This is where it all started.",
      },
    ],
  },
  motion: {
    less: "Less motion",
    more: "Bring motion back",
  },
  leave: {
    opening: "Opening {name}",
  },
  footer: {
    title: "Built in Montevideo by one developer.",
    text: "The Rust server, the Android app and the brand are all the work of Dmitrii Prikhodko. In Spanish, celeste means sky blue.",
    contacts: "Contact",
    email: "Email",
    telegram: "Telegram",
    youtube: "YouTube",
    linkedin: "LinkedIn",
    fine: "A non-commercial project, {month}",
    place: "Montevideo, Uruguay, UTC−3",
  },
  closing: {
    next: "Next up",
    pages: {
      home: "Home",
      how: "How it works",
      security: "Security",
      inside: "Inside",
      contact: "Say hello",
    },
  },
  how: {
    title: "One payment,\nstart to finish.",
    routeLabel: "The path of one payment",
    stops: [
      {
        title: "Counter",
        text: "The cashier types in the amount and asks you to look at the camera.",
      },
      {
        title: "Terminal",
        text: "It finds your face, films the smile and sends both, encrypted.",
      },
      {
        title: "Server",
        text: "It checks everything. Only the server can say yes.",
      },
      {
        title: "Bank",
        text: "It moves the money. For now, that’s a simulator.",
      },
    ],
    asksTitle: "The server asks three questions",
    asks: [
      {
        q: "Is it a live person?",
        a: "A photo or a video on a screen won’t get through.",
      },
      {
        q: "Who is it?",
        a: "The face is matched against people who turned Celeste on.",
      },
      {
        q: "Did they smile?",
        a: "The smile is read over several frames and compared with the neutral face.",
      },
    ],
    asksEnd: "Three yeses, and the payment goes to the bank.",
    onoffTitle: "On when you want it. Off just as easily.",
    onoffText:
      "You turn Celeste on once, with your consent. Turn it off, and the numbers that describe your face are deleted.",
    toggle: "Celeste for this customer",
  },
  security: {
    title: "Try to fool it.",
    tryLabel: "Who’s at the terminal",
    tries: ["A real customer", "A photo on a screen", "No smile", "Not enough money"],
    gates: ["Live person", "Known customer", "Smile", "Enough money"],
    hints: [
      "Not a photo or a video on a screen",
      "A face that turned Celeste on",
      "Read across several frames",
      "The bank approves the amount",
    ],
    verdicts: [
      "Paid.",
      "Stopped. A screen isn’t a person.",
      "Not charged. Looking isn’t paying.",
      "Declined. The bank said no.",
    ],
    faceTitle: "What happens to your face",
    face: [
      {
        lead: "A snapshot.",
        text: "The server finds the face in it.",
      },
      {
        lead: "{n} numbers.",
        text: "That’s all it needs to recognize you.",
      },
      {
        lead: "No name.",
        text: "The numbers are stored under an ID, separate from your personal details.",
      },
    ],
    faceLabel: "A face becomes numbers under an ID",
  },
  inside: {
    title: "The server is Rust,\nend to end.",
    rust: "Rust, {lines} lines",
    rustNote: "seven services, tools and tests",
    kotlin: "Kotlin, {lines} lines",
    kotlinNote: "the Android app on the terminal",
    partsTitle: "What it’s made of",
    parts: [
      {
        name: "Terminal app",
        what: "Takes the amount, finds the face, films the smile",
        tech: "Kotlin, Android {android} and up",
      },
      {
        name: "Gateway",
        what: "The only way in. Every request is encrypted and works only once",
        tech: "Rust, mutual TLS",
      },
      {
        name: "Four services",
        what: "Faces, customers, payments and the audit log",
        tech: "Rust, Tokio, NATS",
      },
      {
        name: "Storage",
        what: "Personal details and face numbers are stored separately",
        tech: "PostgreSQL, Qdrant",
      },
    ],
    needTitle: "What it takes to run",
    need: "A small server with **{cores}\u00a0cores and {memory}\u00a0GB**. Terminals on **Android\u00a0{android}** or newer. A connection to your bank.",
    needNote:
      "No certifications or accuracy figures yet. Once there are, you’ll find them on this page.",
  },
  form: {
    title: "Say hello.",
    intro: "Tell me what you need. English or Russian works best, and I’m learning Spanish.",
    topic: "Topic (optional)",
    topics: {
      invest: "Investing",
      integrate: "Integration",
      work: "Hiring",
      other: "Something else",
    },
    given: "First name",
    family: "Last name",
    middle: "Middle name or patronymic (optional)",
    org: "Company or organization (optional)",
    email: "Email",
    phone: "Phone (optional)",
    phoneHint: "International format, starting with + and the country code",
    message: "What would you like to talk about?",
    consent: "You may use these details to get back to me.",
    send: "Send",
    sending: "Sending…",
    errors: {
      given:
        "Please enter your first name. Any alphabet works, and hyphens, apostrophes and spaces are fine.",
      family:
        "Please enter your last name. Any alphabet works, and hyphens, apostrophes and spaces are fine.",
      middle: "Letters only here, plus hyphens, apostrophes or spaces if you need them.",
      email: "Enter an email address I can reply to, like name@example.com.",
      phone: "Start with + and the country code, then the number. That’s 8 to 15 digits in total.",
      message: "Tell me a bit more. A sentence or two will do.",
      consent: "Check this box so I can write back to you.",
      summary: "A few fields need another look. See the notes under them.",
    },
    stub: {
      title: "The form isn’t connected yet.",
      text: "Nothing was sent, but you can send your message from your own email app.",
      ready: "The email will open with your text already in it.",
      mail: "Open my email app",
      copy: "Copy my text",
      copied: "Copied",
      back: "Back to the form",
    },
    failed: {
      title: "The message didn’t go through.",
      text: "Your text is still here. Try again, or send it from your email app.",
      retry: "Try again",
      mail: "Open my email app",
    },
    sent: {
      title: "Sent. Thank you, {given}.",
      text: "Dmitrii will reply to {email}.",
    },
    mailSubject: "Celeste: {topic}",
    mailLong:
      "Your message is too long for an email link, so the button copies it instead. Just paste it into the email that opens.",
    mailPaste: "(Paste your message here. It’s already been copied.)",
    noscript: "This form needs JavaScript. You can write to me directly:",
    open: "Open the form",
    close: "Close the form",
    side: {
      email: "Email",
      linkedin: "LinkedIn",
      youtube: "YouTube",
      channel: "Telegram channel",
      scan: "Scan to open the channel",
      chat: "Chat coming soon",
      telegram: "Telegram",
      whatsapp: "WhatsApp",
    },
  },
  notFound: {
    title: "Nothing here.",
    text: "There’s no page at this address. A flat line means no.",
    home: "Back to home",
  },
};

export default en;
