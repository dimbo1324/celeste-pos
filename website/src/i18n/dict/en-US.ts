/**
 * English (US): the reference dictionary. Every other language has the same keys.
 *
 * Markup inside strings: `**bold**`, `{name}` for a value formatted by the page (numbers and
 * dates go through Intl), `\n` for a line break in a big heading.
 */
const en = {
  meta: {
    siteName: "Celeste POS",
    pages: {
      home: {
        title: "Celeste POS: pay with a smile",
        description:
          "Celeste POS lets people pay at the counter with their face and a smile. It’s a working prototype with a Go server, built by a small team. The chief architect is Dmitrii Prikhodko.",
      },
      how: {
        title: "How it works · Celeste POS",
        description:
          "Follow one payment from start to finish through the counter, the terminal, the server and the bank, plus the three questions the server asks before it says yes.",
      },
      security: {
        title: "Security · Celeste POS",
        description:
          "Try to fool Celeste POS with a photo, a straight face or an empty account. Then see what the server does with your face.",
      },
      inside: {
        title: "Inside · Celeste POS",
        description:
          "Four languages and what each of them does. What Celeste POS is made of, and what it takes to run it.",
      },
      contact: {
        title: "Say hello · Celeste POS",
        description:
          "Write to Dmitrii Prikhodko about investing in Celeste POS, building it into your product, or hiring him.",
      },
      notFound: {
        title: "Page not found · Celeste POS",
        description: "There’s no page at this address.",
      },
      pay: {
        title: "Pay with your own smile · Celeste POS",
        description:
          "This phone or computer becomes a Celeste POS terminal. Type an amount and smile at the camera. It’s a simulation: no money moves, and the image stays on the device.",
      },
      privacy: {
        title: "Your data · Celeste POS",
        description:
          "What this site collects, what your browser keeps and what never leaves your device.",
      },
    },
  },
  a11y: {
    skip: "Skip to content",
    home: "Celeste POS, home page",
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
  // The bar at the bottom of a phone: five words side by side, at most ten letters each.
  dock: {
    home: "Home",
    how: "Payment",
    security: "Security",
    inside: "Inside",
    contact: "Contact",
  },
  cta: "Get in touch",
  theme: {
    light: "Light",
    dark: "Dark",
  },
  hero: {
    title: ["No\u00a0card. No\u00a0phone.", "Just a\u00a0smile."],
    sub: "Celeste POS lets people pay at the counter with their face and a smile. A working prototype with a Go server, built by a small team.",
    hint: "Pull the line down",
    play: "Or grab the coin and throw it",
    harder: "A little harder",
    handle: "Pull the line down to pay with a smile",
    paid: "Paid. That’s the whole idea.",
    own: "Now with your own smile",
    replay: "Bring the night back and play it again",
    toss: "Toss the coin",
  },
  langs: {
    title: "What Celeste POS is written in",
    go: {
      title: "The server is Go.",
      lead: "Everything behind the terminal: the service that lets requests in, the ones that check the face and the smile, and the one that talks to the bank.",
      does: ["Gateway", "Checks", "Payments"],
      notes: [
        "Pay lets a payment through only when every check says yes.",
        "A timeout, an error or a doubt is a no: the money stays put.",
      ],
      inner: "All three run at once, and the first no stops the rest.",
    },
    kotlin: {
      title: "The terminal is Kotlin.",
      lead: "The Android app takes the amount, finds the face and films the smile. The decision always belongs to the server.",
      does: ["Screen", "Camera", "Receipt"],
      notes: [
        "A payment has one state at a time. The screen only draws it.",
        "Nothing is decided here: the server has the last word.",
      ],
      inner: "Miss one of the states, and this won’t compile.",
    },
    typescript: {
      title: "The console is TypeScript.",
      lead: "A web console for the people who run the system: the health of the services, the logs, every terminal, and the path of a payment through the server.",
      does: ["Service health", "Logs", "Path of a payment"],
      notes: [
        "The path of one payment, as the operator sees it.",
        "Each step says what was checked and what the answer was.",
      ],
      inner: "A step has either passed or it hasn’t. No “maybe” here.",
    },
    python: {
      title: "Python gets the models ready.",
      lead: "It downloads the face models, checks every file and converts them to the format the server reads. By the time a customer pays, its work is done.",
      does: ["Download", "Checksum", "ONNX"],
      notes: [
        "Runs before the server starts, so no customer ever waits.",
        "Download, compare the checksum, convert, check the result.",
      ],
      inner: "A file with the wrong checksum goes no further.",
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
    statement: "Celeste POS today is\na working **prototype**.",
    note: "The terminals and the server are real, the bank is a simulator. No real money moves yet.",
    status: [
      {
        title: "Works today",
        text: "Turning it on, recognizing a face, checking the smile, paying through a bank simulator.",
      },
      {
        title: "Still tuning",
        text: "Dark rooms and bright backlight. It’s being tried out on real terminals.",
      },
      {
        title: "Next",
        text: "The first real bank. Until then, Celeste POS stays non-commercial.",
      },
    ],
  },
  video: {
    title: "Latest video",
    text: "The newest upload from the Celeste POS channel always lands here.",
    textClip:
      "A clip from the Celeste POS film. Once the channel starts posting, its newest video will play right here.",
    follow: "Press play and it’ll follow you as you scroll.",
    open: "Watch on YouTube",
    play: "Play video",
    pause: "Pause video",
    close: "Close mini player",
    cover: "Video cover showing a Celeste POS terminal taking one payment after another",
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
        text: "To take Celeste POS from a working prototype to its first real bank.",
        go: "Talk about investing",
      },
      {
        title: "Banks, fintechs and terminal makers",
        text: "To build smile payments into your own product, under your own brand.",
        go: "Talk about integration",
      },
      {
        title: "Employers",
        text: "To hire the chief architect of this project.",
        go: "Talk about a role",
      },
    ],
  },
  me: {
    title: "Hi, I’m Dmitrii.",
    text: "I’m the chief architect of Celeste POS, and the idea behind it is mine. I build it with a small team. By trade I’m a software and automation engineer. I live in Montevideo, and I’m open to work.",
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
        text: "C++ and Python. Celeste POS itself is written in Go, Kotlin, TypeScript and Python.",
      },
      {
        title: "Education",
        text: "Master’s in thermal power engineering, with honors. C++ developer diploma, 2025.",
      },
    ],
  },
  gallery: {
    title: "Behind the smile",
    text: "The terminal, the desk and the city where Celeste POS is made. No stock photos, only our own.",
    open: "Open picture: {title}",
    prev: "Previous picture",
    next: "Next picture",
    close: "Close picture",
    counter: "{n} of {all}",
    items: [
      {
        title: "The terminal",
        alt: "A red payment terminal held in a hand; its screen asks you to look at the camera",
      },
      {
        title: "The workplace",
        alt: "A desk by a blue wall: two screens, a microphone, a webcam and headphones",
      },
      {
        title: "A live smile",
        alt: "Dmitrii looks calmly into the camera, then smiles",
      },
      {
        title: "Not convinced",
        alt: "The same terminal with a red cross on its screen: it could not confirm a live person",
      },
      {
        title: "No and yes",
        alt: "Dmitrii twice: a straight face over a flat line, a smile over a curved one",
      },
      {
        title: "The beach",
        alt: "A sandy beach in Montevideo under heavy clouds",
      },
      {
        title: "A break",
        alt: "Dmitrii by the water at sunset",
      },
      {
        title: "Developer fuel",
        alt: "Grilled beef ribs on a white plate",
      },
      {
        title: "Palacio Legislativo",
        alt: "The parliament building in Montevideo under a blue sky",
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
    card: {
      title: "Paid with a smile",
      call: "Now try yours",
      alt: "A receipt with the line of your smile",
      share: "Share",
      save: "Save the picture",
      write: "Write to me",
      text: "I paid with a smile. Your turn.",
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
      note: "The checks are slowed down here so you can watch them.",
      guide: {
        first: "First press “Pay with a smile” on the terminal.",
        look: "Shh, the terminal is looking…",
        choose: "Your turn! Press one of the two buttons.",
        hurry: "Go on, the money isn’t real!",
        paid: "Paid with a smile! Now try it without one.",
        refused: "No smile, no charge. Now try it with a smile!",
      },
    },
    mode: {
      name: "Terminal mode",
      title: "Pay with your own smile",
      offer:
        "Turn this phone or computer into a Celeste POS terminal. Your camera, your smile, no sign-up.",
      open: "Open the terminal",
      text: "Type an amount, press the button and smile at the camera.",
      privacy:
        "This is a simulation. Nobody gets recognized and no money moves. The camera image stays on this device and is never stored or sent anywhere.",
      short: "A simulation. The image never leaves this device.",
      smile: "Smile without a camera",
      close: "Exit terminal mode",
      code: "QR code of this terminal",
      scan: "Point your phone’s camera here, and the phone becomes a terminal too.",
      pass: "Point another phone’s camera here, and it becomes a terminal.",
      back: "Back to the terminal",
      install: "Add to the home screen",
    },
  },
  journal: {
    title: "How it began",
    text: "The beginning on one receipt: from the first conversations to a server in Go. From November on, every date comes from the commit history.",
    link: "How it all began",
    start: "Early October",
    sum: "Total",
    idea: "one idea",
    due: "Amount due",
    smile: "one smile",
    code: "The barcode is real. There’s one word in it.",
    more: "To be continued",
    entries: [
      {
        title: "First, a conversation",
        text: "We talked the project over with several customers and investors in South America. There was no code yet, only an idea: paying with your face.",
      },
      {
        title: "The first code",
        text: "A terminal app in Kotlin: find the face, make sure the person is real, send the payment.",
      },
      {
        title: "A server in Rust",
        text: "Research began, and with it the core logic: recognize the face, ask for consent, make the payment.",
      },
      {
        title: "The first charge",
        text: "The terminal recognized a customer and showed the result of the payment. It was test money, and it still is.",
      },
      {
        title: "Consent at the terminal",
        text: "Customers turn on face payment right at the counter, and they agree to it first.",
      },
      {
        title: "A bank simulator with accounts",
        text: "Test customers got balances, so a payment can now be declined for insufficient funds.",
      },
      {
        title: "A smile instead of a button",
        text: "From now on, a smile confirms the payment. The same day brought a test stand: one command starts the whole server.",
      },
      {
        title: "A web console",
        text: "The health of the services, the logs, the terminals and the path of every payment, all in a browser. Written in TypeScript.",
      },
      {
        title: "A hard look",
        text: "We read all of the code again, looking for mistakes and for weak spots in the security.",
      },
      {
        title: "A small server is enough",
        text: "Everything runs on {cores} cores and {memory} GB, with no graphics card.",
      },
      {
        title: "The name Celeste",
        text: "The project got its name and its emblem, a capybara inside a face-detection frame.",
      },
      {
        title: "The server judges the smile",
        text: "It reads a short series of frames and compares them with the neutral face. No smile, no charge.",
      },
      {
        title: "Trial run",
        text: "Celeste POS went to work on real terminals, with the test server and a bank simulator.",
      },
      {
        title: "Lighter on the terminal",
        text: "Tests on a modest terminal showed where the app was slow. It now leaves more of the power to the screen.",
      },
      {
        title: "Out in the open",
        text: "The public side moved to GitHub: this site, the films with the code that makes them, and the brand. The product code stays private.",
      },
      {
        title: "A server in Go",
        text: "The whole server moved from Rust to Go: it’s easier to scale, easier to connect to other systems and easier to develop.",
      },
      {
        title: "Everything still works",
        text: "We went through it all again on the new server: added a face, paid with a smile, voided the payment and erased the face. A photo on a phone’s screen was turned away.",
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
    title: "Built in Montevideo by a small team.",
    text: "Dmitrii Prikhodko is the chief architect of the project and the author of its idea. In Spanish, celeste means sky blue.",
    contacts: "Contact",
    email: "Email",
    telegram: "Telegram",
    youtube: "YouTube",
    github: "GitHub",
    linkedin: "LinkedIn",
    fine: "A non-commercial project",
    place: "Montevideo, Uruguay, UTC−3",
    privacy: "Your data",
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
        a: "This check is there to stop a photo or a video on a screen.",
      },
      {
        q: "Who is it?",
        a: "The face is matched against people who turned Celeste POS on.",
      },
      {
        q: "Did they smile?",
        a: "The smile is read over several frames and compared with the neutral face.",
      },
    ],
    asksEnd: "Three yeses, and the payment goes to the bank.",
    onoffTitle: "On when you want it. Off just as easily.",
    onoffText:
      "You turn Celeste POS on once, with your consent. Turn it off, and the numbers that describe your face are deleted.",
    toggle: "Celeste POS for this customer",
  },
  security: {
    title: "Try to fool it.",
    tryLabel: "Who’s at the terminal",
    tries: ["A real customer", "A photo on a screen", "No smile", "Not enough money"],
    gates: ["Live person", "Known customer", "Smile", "Enough money"],
    hints: [
      "Not a photo or a video on a screen",
      "A face that turned Celeste POS on",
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
    title: "Four languages,\none smile.",
    signLabel: "One payment and the four languages behind it",
    jobs: {
      python: {
        when: "Before opening",
        what: "Downloads the face models, checks every file and gets them ready for the server.",
      },
      kotlin: {
        when: "At the counter",
        what: "Shows the amount, finds the face and films the smile.",
      },
      go: {
        when: "On the server",
        what: "Checks that the person is real, who it is and whether they smiled. Then it asks the bank.",
      },
      typescript: {
        when: "Behind the scenes",
        what: "Shows the operators how the services are doing and how each payment went.",
      },
    },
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
        tech: "Go, mutual TLS",
      },
      {
        name: "Services",
        what: "Faces, customers, payments and the audit log",
        tech: "Go, NATS, Protocol Buffers",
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
    phoneHint: "Best with a + and the country code",
    message: "What would you like to talk about?",
    consent: "You may use these details to get back to me.",
    privacy: "How I handle your details",
    send: "Send",
    sending: "Sending…",
    // A phone asks for one thing at a time: its questions, and the short names of what may be added.
    steps: {
      name: "What’s your name?",
      reply: "Where can I write back?",
      add: "Add more:",
      middle: "Middle name",
      org: "Company",
      phone: "Phone",
      next: "Next",
      back: "Back",
      at: "Step {n} of {all}",
    },
    errors: {
      given:
        "Please enter your first name. Any alphabet works, and hyphens, apostrophes and spaces are fine.",
      family:
        "Please enter your last name. Any alphabet works, and hyphens, apostrophes and spaces are fine.",
      middle: "Letters only here, plus hyphens, apostrophes or spaces if you need them.",
      email: "Enter an email address I can reply to, like name@example.com.",
      phone: "Check the number: it should have 8 to 15 digits.",
      message: "Tell me a bit more. A sentence or two will do.",
      consent: "Check this box so I can write back to you.",
      summary: "A few fields need another look. See the notes under them.",
    },
    // What the smiley of the form says in its bubble: short, warm, never longer than two or three lines.
    mate: {
      hello: "Hi! Please fill in the form. It means a lot to me.",
      met: "Nice to meet you!",
      org: "Ooh, sounds serious!",
      email: "Great, I’ll write to you there.",
      phone: "Safe with me. No spam, ever.",
      message: "Now that’s interesting!",
      consent: "Thank you for your trust!",
      quick: "Wow, that was quick!",
      invest: "Music to my ears!",
      integrate: "Let’s build it together!",
      work: "I’m all ears!",
      other: "Now I’m curious!",
      typo: "Hmm, is that right?",
      waiting: "No rush. I’ll wait right here.",
      ready: "All done! Now press Send.",
      missed: "Almost! Look at the marked fields.",
      stay: "Wait! Please don’t go!",
      phew: "Phew. Thanks for staying!",
      bye: "See you soon!",
      tickle: "Ha, that tickles!",
      back: "Welcome back! Your text is still here.",
      peek: "I’m not peeking!",
      long: "So thorough! I love details.",
      erase: "No worries, let’s start over.",
      hum: "I’ll whistle while I wait.",
      woke: "Huh? I wasn’t asleep!",
      laugh: "Ha-ha, stop it!",
      dizzy: "Whoa, my head is spinning…",
      sent: "Hooray! It’s on its way.",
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
    mailSubject: "Celeste POS: {topic}",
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
      github: "GitHub",
      channel: "Telegram channel",
      scan: "Scan to open the channel",
      chat: "Chat coming soon",
      chatOpen: "Prefer a chat?",
      telegram: "Telegram",
    },
  },
  privacy: {
    title: "Your data.",
    lead: "What this site collects, what your browser keeps and what never leaves your device, in plain words.",
    updated: "Updated {date}",
    form: {
      title: "The form",
      text: [
        "When you write to me, the form asks for your name, your email and your message and, if you like, a middle name, a company and a phone number. I use them for one thing only: to reply to you.",
        "While you type, a draft stays in this browser tab, so a reload doesn’t lose it. Closing the tab clears it.",
      ],
      stub: "Right now the form sends nothing by itself. It offers to open your own email app with your text, and you send that email to {email} yourself.",
      live: "Your message goes through Formspree, a form service, to my mailbox, and Formspree keeps a copy until I delete it. I read it myself and use it only to reply. No mailing lists, no ads.",
    },
    camera: {
      title: "The camera",
      text: [
        "The camera turns on only in terminal mode, and only after you allow it. The picture is read right in your browser to find a face and a smile. It never leaves your device, it isn’t stored or sent anywhere, and nobody is recognized.",
        "The face model loads from this site, not from anyone else. Close terminal mode and the camera turns off.",
        "After a payment with a smile the browser draws a receipt. Only the line of your smile is on it, never your face, and the picture stays with you until you share it yourself.",
      ],
    },
    video: {
      title: "Videos",
      text: [
        "The video on the home page is played by YouTube, from youtube-nocookie.com. It loads only after you press play, and until then the page doesn’t contact YouTube. Once it plays, YouTube’s own rules apply.",
      ],
    },
    browser: {
      title: "What your browser keeps",
      text: [
        "Your choice of theme and of less motion stays in your browser until you clear its data.",
        "A few notes stay in this tab only and go away when you close it: the form draft and where you left off, like the picture open in the gallery.",
        "The page of the terminal keeps a copy of itself in your browser, together with the face model, so it opens without a connection. There’s nothing about you in it, and it goes away when you clear the site’s data.",
        "No cookies, no analytics, no ads. The fonts come from this site too.",
      ],
    },
    stats:
      "No cookies and no ads. Cloudflare Web Analytics counts how often a page is opened, on what kind of screen and how fast it loads, without cookies and without following anyone from site to site. The fonts come from this site too.",
    others: {
      title: "Other sites",
      text: [
        "Links to Telegram, YouTube, GitHub and LinkedIn open those sites, and their own privacy rules apply there.",
      ],
    },
    ask: {
      title: "Ask me",
      text: "To find out what I keep about you, or to have it deleted, write to {email}.",
    },
  },
  notFound: {
    title: "Nothing here.",
    text: "There’s no page at this address. A flat line means no.",
    home: "Back to home",
  },
};

export default en;
