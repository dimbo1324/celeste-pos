import type { Dictionary } from "../types.ts";

/** German. Du, as in the mockup; „quotes“. */
const dict = {
  meta: {
    siteName: "Celeste POS",
    pages: {
      home: {
        title: "Celeste POS: Bezahlen mit einem Lächeln",
        description:
          "Mit Celeste POS bezahlt man an der Kasse mit Gesicht und Lächeln. Ein funktionierender Prototyp mit Go-Server, gebaut von einem kleinen Team um Chefarchitekt Dmitrii Prikhodko.",
      },
      how: {
        title: "So geht’s · Celeste POS",
        description:
          "Eine Zahlung von Anfang bis Ende: Kasse, Terminal, Server und Bank. Dazu die drei Fragen, die der Server stellt, bevor er Ja sagt.",
      },
      security: {
        title: "Sicherheit · Celeste POS",
        description:
          "Versuch, Celeste POS mit einem Foto, einem Gesicht ohne Lächeln oder einem leeren Konto zu täuschen. Und sieh dir an, was der Server mit deinem Gesicht macht.",
      },
      inside: {
        title: "Aufbau · Celeste POS",
        description:
          "Vier Sprachen und was jede davon tut. Woraus Celeste POS besteht und was du brauchst, um es zu betreiben.",
      },
      contact: {
        title: "Kontakt · Celeste POS",
        description:
          "Schreib Dmitrii Prikhodko, wenn du in Celeste POS investieren, es in dein Produkt einbauen oder ihm einen Job anbieten möchtest.",
      },
      notFound: {
        title: "Seite nicht gefunden · Celeste POS",
        description: "Unter dieser Adresse gibt es keine Seite.",
      },
      pay: {
        title: "Bezahl mit deinem eigenen Lächeln · Celeste POS",
        description:
          "Dieses Handy oder dieser Computer wird zum Terminal mit Celeste POS. Gib einen Betrag ein und lächle in die Kamera. Eine Simulation: Es fließt kein Geld, und das Bild bleibt auf dem Gerät.",
      },
      privacy: {
        title: "Deine Daten · Celeste POS",
        description:
          "Was diese Website erfasst, was dein Browser speichert und was dein Gerät nie verlässt.",
      },
    },
  },
  a11y: {
    skip: "Zum Inhalt springen",
    home: "Celeste POS, Startseite",
    mainNav: "Hauptmenü",
    menuOpen: "Menü öffnen",
    menuClose: "Menü schließen",
    language: "Sprache: {name}",
    themeToDark: "Zum dunklen Design wechseln",
    themeToLight: "Zum hellen Design wechseln",
  },
  nav: {
    home: "Start",
    how: "So geht’s",
    security: "Sicherheit",
    inside: "Aufbau",
  },
  dock: {
    home: "Start",
    how: "So geht’s",
    security: "Sicherheit",
    inside: "Aufbau",
    contact: "Schreiben",
  },
  cta: "Kontakt",
  theme: {
    light: "Hell",
    dark: "Dunkel",
  },
  hero: {
    title: ["Keine\u00a0Karte. Kein\u00a0Handy.", "Nur ein\u00a0Lächeln."],
    sub: "Mit Celeste POS bezahlt man an der Kasse mit Gesicht und Lächeln. Ein funktionierender Prototyp mit Go-Server, gebaut von einem kleinen Team.",
    hint: "Zieh die Linie nach unten",
    play: "Oder schnapp dir die Münze und wirf sie",
    harder: "Ein bisschen kräftiger",
    handle: "Zieh die Linie nach unten, um mit einem Lächeln zu bezahlen",
    paid: "Bezahlt. Genau darum geht’s.",
    own: "Jetzt mit deinem eigenen Lächeln",
    replay: "Zurück zur Nacht und noch mal abspielen",
    toss: "Münze hochwerfen",
  },
  langs: {
    title: "Womit Celeste POS geschrieben ist",
    go: {
      title: "Der Server ist Go.",
      lead: "Alles hinter dem Terminal: der Dienst, der Anfragen hereinlässt, die Dienste, die Gesicht und Lächeln prüfen, und der, der mit der Bank spricht.",
      does: ["Gateway", "Prüfungen", "Zahlungen"],
      notes: [
        "Pay lässt eine Zahlung nur durch, wenn jede Prüfung Ja sagt.",
        "Zeitüberschreitung, Fehler, Zweifel: Nein, das Geld bleibt.",
      ],
      inner: "Alle drei laufen zugleich, das erste Nein stoppt alles.",
    },
    kotlin: {
      title: "Das Terminal ist Kotlin.",
      lead: "Die Android-App nimmt den Betrag an, findet das Gesicht und filmt das Lächeln. Die Entscheidung trifft immer der Server.",
      does: ["Bildschirm", "Kamera", "Beleg"],
      notes: [
        "Eine Zahlung hat genau einen Zustand. Der Schirm zeigt ihn.",
        "Hier wird nichts entschieden: Der Server hat das letzte Wort.",
      ],
      inner: "Fehlt ein Zustand, wird das nicht kompiliert.",
    },
    typescript: {
      title: "Die Konsole ist TypeScript.",
      lead: "Eine Webkonsole für alle, die das System betreiben: der Zustand der Dienste, die Logs, jedes Terminal und der Weg einer Zahlung durch den Server.",
      does: ["Zustand der Dienste", "Logs", "Weg einer Zahlung"],
      notes: [
        "Der Weg einer Zahlung, wie ihn der Betrieb sieht.",
        "Jeder Schritt nennt die Prüfung und die Antwort darauf.",
      ],
      inner: "Ein Schritt ist bestanden oder nicht. Kein „Vielleicht“.",
    },
    python: {
      title: "Python bereitet die Modelle vor.",
      lead: "Es lädt die Gesichtsmodelle herunter, prüft jede Datei und wandelt sie in das Format um, das der Server liest. Wenn jemand bezahlt, ist seine Arbeit längst getan.",
      does: ["Download", "Prüfsumme", "ONNX"],
      notes: [
        "Läuft vor dem Serverstart, damit niemand warten muss.",
        "Laden, Prüfsumme vergleichen, umwandeln, Ergebnis prüfen.",
      ],
      inner: "Eine Datei mit falscher Prüfsumme kommt nicht weiter.",
    },
  },
  steps: {
    label: "Eine Zahlung in drei Schritten",
    items: [
      {
        title: "Schauen.",
        text: "Das Terminal findet dein Gesicht. Noch wird nichts abgebucht.",
      },
      {
        title: "Lächeln.",
        text: "Dein Lächeln ist das Ja. Der Server vergleicht es mit deinem neutralen Gesicht.",
      },
      {
        title: "Bezahlt.",
        text: "Der Kassierer sieht das Ergebnis. Du nimmst deinen Kaffee.",
      },
    ],
    camera: "Mit deinem eigenen Lächeln bezahlen",
    drawn: "Oder das gezeichnete Terminal ausprobieren",
  },
  doubt: {
    title: "Im Zweifel heißt es Nein.",
    text: "Wenn eine Prüfung fehlschlägt, zu lange dauert oder nicht eindeutig ist, wird nichts abgebucht. Dann zahlt der Kunde eben anders.",
    rows: [
      {
        case: "Ein echter Kunde, der lächelt",
        result: "Bezahlt",
      },
      {
        case: "Ein Foto auf einem Handydisplay",
        result: "Kein lebender Mensch",
      },
      {
        case: "Ein bekanntes Gesicht, kein Lächeln",
        result: "Nicht abgebucht",
      },
      {
        case: "Ein Lächeln, aber zu wenig Geld",
        result: "Von der Bank abgelehnt",
      },
    ],
  },
  facts: {
    statement: "Celeste POS ist heute\nein lauffähiger **Prototyp**.",
    note: "Die Terminals und der Server sind echt, die Bank ist ein Simulator. Echtes Geld fließt noch nicht.",
    status: [
      {
        title: "Läuft schon",
        text: "Einschalten, Gesicht erkennen, Lächeln prüfen, Bezahlen über einen Banksimulator.",
      },
      {
        title: "Wird feinjustiert",
        text: "Dunkle Räume und starkes Gegenlicht. Echte Terminals laufen im Testbetrieb.",
      },
      {
        title: "Als Nächstes",
        text: "Eine erste echte Bank. Bis dahin bleibt Celeste POS ein nicht kommerzielles Projekt.",
      },
    ],
  },
  video: {
    title: "Neuestes Video",
    text: "Hier läuft immer das neueste Video vom Kanal Celeste POS.",
    textClip:
      "Ein Ausschnitt aus dem Film über Celeste POS. Sobald der Kanal Videos veröffentlicht, läuft hier das neueste.",
    follow: "Starte das Video, und es begleitet dich beim Scrollen.",
    open: "Auf YouTube ansehen",
    play: "Video abspielen",
    pause: "Video pausieren",
    close: "Mini-Player schließen",
    cover: "Videocover: Ein Terminal mit Celeste POS nimmt eine Zahlung nach der anderen an",
    seek: "Im Video spulen",
    full: "Vollbild",
    more: "Mehr",
    speed: "Geschwindigkeit",
    again: "Wiederholen",
  },
  people: {
    title: "Wen ich gern kennenlernen möchte",
    cards: [
      {
        title: "Investoren",
        text: "Um Celeste POS vom funktionierenden Prototyp zur ersten echten Bank zu bringen.",
        go: "Über Investitionen sprechen",
      },
      {
        title: "Banken, Fintechs und Terminalhersteller",
        text: "Um Bezahlen per Lächeln in dein eigenes Produkt einzubauen, unter deiner eigenen Marke.",
        go: "Über Integration sprechen",
      },
      {
        title: "Arbeitgeber",
        text: "Um den Chefarchitekten dieses Projekts in dein Team zu holen.",
        go: "Über einen Job sprechen",
      },
    ],
  },
  me: {
    title: "Hallo, ich bin Dmitrii.",
    text: "Ich bin Chefarchitekt und Ideengeber von Celeste POS und entwickle es mit einem kleinen Team. Von Beruf bin ich Software- und Automatisierungsingenieur. Ich lebe in Montevideo und bin offen für neue Aufgaben.",
    cv: "Mein Lebenslauf",
    photo: "Dmitrii Prikhodko",
    turn: "Dmitrii dreht sich zu dir um",
    facts: [
      {
        title: "Ingenieurwesen",
        text: "Über fünf Jahre in der Öl- und Gasbranche, in Kern- und Wärmekraft. Automatisierung, industrielles IoT, digitale Zwillinge.",
      },
      {
        title: "Programmiersprachen",
        text: "C++ und Python. Celeste POS selbst ist in Go, Kotlin, TypeScript und Python geschrieben.",
      },
      {
        title: "Ausbildung",
        text: "Master in Wärmeenergietechnik, mit Auszeichnung. Abschluss als C++-Entwickler, 2025.",
      },
    ],
  },
  gallery: {
    title: "Hinter dem Lächeln",
    text: "Das Terminal, der Schreibtisch und die Stadt, in der Celeste POS entsteht. Keine Stockfotos, nur eigene Bilder.",
    open: "Bild öffnen: {title}",
    prev: "Vorheriges Bild",
    next: "Nächstes Bild",
    close: "Bild schließen",
    counter: "{n} von {all}",
    items: [
      {
        title: "Das Terminal",
        alt: "Ein rotes Zahlungsterminal in der Hand, der Bildschirm bittet um einen Blick in die Kamera",
      },
      {
        title: "Der Arbeitsplatz",
        alt: "Ein Schreibtisch vor einer blauen Wand: zwei Bildschirme, Mikrofon, Webcam und Kopfhörer",
      },
      {
        title: "Ein echtes Lächeln",
        alt: "Dmitrii schaut ruhig in die Kamera und lächelt dann",
      },
      {
        title: "Nicht überzeugt",
        alt: "Dasselbe Terminal mit rotem Kreuz auf dem Bildschirm: Es konnte keinen echten Menschen bestätigen",
      },
      {
        title: "Nein und ja",
        alt: "Dmitrii zweimal: ernst über einer geraden Linie, lächelnd über einer gebogenen",
      },
      {
        title: "Der Strand",
        alt: "Ein Sandstrand in Montevideo unter schweren Wolken",
      },
      {
        title: "Eine Pause",
        alt: "Dmitrii am Wasser bei Sonnenuntergang",
      },
      {
        title: "Treibstoff",
        alt: "Gegrillte Rinderrippen auf einem weißen Teller",
      },
      {
        title: "Palacio Legislativo",
        alt: "Das Parlamentsgebäude in Montevideo unter blauem Himmel",
      },
    ],
  },
  terminal: {
    demo: "DEMO",
    amount: "Betrag",
    total: "Zu zahlen",
    erase: "Letzte Ziffer löschen",
    charge: "Mit Lächeln bezahlen",
    again: "Neue Zahlung",
    retry: "Noch mal versuchen",
    checks: ["Abstand", "Licht", "Neutrales Gesicht", "Lächeln"],
    say: {
      look: "Schau in die Kamera",
      lookHint: "Bring dein Gesicht ins Oval",
      smile: "Lächle, um zu bezahlen",
      smileHint: "Zieh die Linie nach unten",
      smileHintCamera: "Am besten ein echtes",
      smileHintNone: "Keine Kamera, also drück den Knopf",
      check: "Wird geprüft…",
      checkHint: "Auf einem echten Terminal macht das der Server",
      paid: "Bezahlt",
      paidNote: "Nur eine Demo, es ist kein Geld geflossen",
      refused: "Nicht abgebucht",
      refusedText: "Kein Lächeln, keine Zahlung. Hinschauen ist nicht bezahlen.",
      loading: "Einen Moment, die Kamera wacht auf",
      noFace: "Ich sehe noch kein Gesicht",
      closer: "Komm ein bisschen näher",
      dark: "Hier ist es zu dunkel",
      calm: "Erst ein neutrales Gesicht, bitte",
    },
    receipt: {
      demo: "DEMO, KEIN BELEG",
      sum: "BETRAG",
      smile: "LÄCHELN",
      yes: "JA",
      note: "KEIN GELD GEFLOSSEN",
    },
    card: {
      title: "Mit einem Lächeln bezahlt",
      call: "Jetzt du",
      alt: "Ein Beleg mit der Linie deines Lächelns",
      share: "Teilen",
      save: "Bild speichern",
      write: "Schreib mir",
      text: "Ich habe mit einem Lächeln bezahlt. Jetzt bist du dran.",
    },
    try: {
      title: "Probier es selbst",
      text: "Dieses Terminal funktioniert wie das echte, es ist nur gezeichnet. Betrag eingeben, hinschauen, lächeln.",
      steps: [
        "Gib einen beliebigen Betrag ein und drück auf „Mit Lächeln bezahlen“.",
        "Das Terminal sucht ein Gesicht: nicht zu weit weg, genug Licht, neutral.",
        "Jetzt das Lächeln. Zieh die Linie auf dem Bildschirm nach unten oder drück den Knopf.",
        "Die Antwort. Mit Lächeln kommt der Zettel raus, ohne wird nichts abgebucht.",
      ],
      smile: "Lächeln",
      noSmile: "Nicht lächeln",
      note: "Die Prüfungen laufen hier langsamer, damit du sie sehen kannst.",
      guide: {
        first: "Drück zuerst am Terminal auf „Mit Lächeln bezahlen“.",
        look: "Pst, das Terminal schaut gerade\u00a0…",
        choose: "Du bist dran! Drück einen der beiden Knöpfe.",
        hurry: "Trau dich, das Geld ist nicht echt!",
        paid: "Mit Lächeln bezahlt! Jetzt probier es ohne.",
        refused: "Ohne Lächeln wird nichts abgebucht. Jetzt mit Lächeln!",
      },
    },
    mode: {
      name: "Terminalmodus",
      title: "Bezahl mit deinem eigenen Lächeln",
      offer:
        "Mach dieses Handy oder diesen Computer zum Terminal mit Celeste POS: deine Kamera, dein Lächeln, keine Anmeldung.",
      open: "Terminal öffnen",
      text: "Gib einen Betrag ein, drück den Knopf und lächle in die Kamera.",
      privacy:
        "Das ist eine Simulation. Niemand wird erkannt, und es fließt kein Geld. Das Kamerabild wird nur auf diesem Gerät verarbeitet, nicht gespeichert und nirgendwohin gesendet.",
      short: "Eine Simulation. Das Bild bleibt auf diesem Gerät.",
      smile: "Ohne Kamera lächeln",
      close: "Terminalmodus verlassen",
      code: "QR-Code dieses Terminals",
      scan: "Richte die Kamera deines Handys hierher, und es wird auch zum Terminal.",
      pass: "Richte die Kamera eines anderen Handys hierher, und es wird zum Terminal.",
      back: "Zurück zum Terminal",
      install: "Zum Startbildschirm hinzufügen",
    },
  },
  journal: {
    title: "Wie alles begann",
    text: "Der Anfang auf einem Kassenbon: von den ersten Gesprächen bis zum Server in Go. Ab November stammt jedes Datum aus der Commit-Historie.",
    link: "Wie alles begann",
    start: "Anfang Oktober",
    sum: "Summe",
    idea: "eine Idee",
    due: "Zu zahlen",
    smile: "ein Lächeln",
    code: "Der Strichcode ist echt, in ihm steckt ein einziges Wort.",
    more: "Fortsetzung folgt",
    entries: [
      {
        title: "Am Anfang stand ein Gespräch",
        text: "Wir haben das Projekt mit mehreren Kunden und Investoren in Südamerika besprochen. Code gab es noch keinen, nur eine Idee: mit dem Gesicht bezahlen.",
      },
      {
        title: "Der erste Code",
        text: "Eine App für das Terminal in Kotlin: das Gesicht finden, sichergehen, dass ein echter Mensch davorsteht, und die Zahlung abschicken.",
      },
      {
        title: "Ein Server in Rust",
        text: "Die Forschung begann und mit ihr die Kernlogik: das Gesicht erkennen, um Zustimmung bitten, die Zahlung ausführen.",
      },
      {
        title: "Die erste Abbuchung",
        text: "Das Terminal erkannte einen Kunden und zeigte das Ergebnis der Zahlung. Es war Testgeld, und das ist es bis heute.",
      },
      {
        title: "Einwilligung am Terminal",
        text: "Kunden schalten das Bezahlen mit dem Gesicht direkt an der Kasse ein und stimmen vorher zu.",
      },
      {
        title: "Ein Banksimulator mit Konten",
        text: "Testkunden haben Guthaben bekommen, also kann eine Zahlung jetzt auch mangels Deckung abgelehnt werden.",
      },
      {
        title: "Ein Lächeln statt einer Taste",
        text: "Seitdem bestätigt ein Lächeln die Zahlung. Am selben Tag kam der Teststand dazu: Ein Befehl startet den ganzen Server.",
      },
      {
        title: "Eine Webkonsole",
        text: "Der Zustand der Dienste, die Logs, die Terminals und der Weg jeder Zahlung, alles im Browser. Geschrieben in TypeScript.",
      },
      {
        title: "Auf Herz und Nieren",
        text: "Wir haben den gesamten Code noch einmal gelesen und nach Fehlern und Sicherheitslücken gesucht.",
      },
      {
        title: "Ein kleiner Server reicht",
        text: "Alles läuft auf {cores} Kernen und {memory} GB, ohne Grafikkarte.",
      },
      {
        title: "Der Name Celeste",
        text: "Das Projekt bekam seinen Namen und sein Emblem, ein Capybara im Suchrahmen der Gesichtserkennung.",
      },
      {
        title: "Der Server bewertet das Lächeln",
        text: "Er liest eine kurze Bildfolge und vergleicht sie mit dem neutralen Gesicht. Ohne Lächeln wird nichts abgebucht.",
      },
      {
        title: "Testbetrieb",
        text: "Celeste POS ging auf echten Terminals in Betrieb, mit dem Testserver und einem Banksimulator.",
      },
      {
        title: "Leichter für das Terminal",
        text: "Tests auf einem schwächeren Terminal zeigten, wo die App ins Stocken kam. Jetzt lässt sie dem Bildschirm mehr Leistung.",
      },
      {
        title: "Für alle sichtbar",
        text: "Der öffentliche Teil ist auf GitHub umgezogen: diese Website, die Filme samt ihrem Code und das Branding. Der Code des Produkts bleibt privat.",
      },
      {
        title: "Ein Server in Go",
        text: "Der ganze Server ist von Rust auf Go umgestiegen: So lässt er sich leichter skalieren, leichter anbinden und leichter weiterentwickeln.",
      },
      {
        title: "Alles läuft wie vorher",
        text: "Auf dem neuen Server sind wir den ganzen Weg noch einmal gegangen: ein Gesicht angelegt, mit einem Lächeln bezahlt, die Zahlung storniert und das Gesicht gelöscht. Ein Foto auf einem Handybildschirm wurde abgelehnt.",
      },
    ],
  },
  motion: {
    less: "Weniger Bewegung",
    more: "Bewegung wieder an",
  },
  leave: {
    opening: "{name} wird geöffnet",
  },
  footer: {
    title: "Gebaut in Montevideo, von einem kleinen Team.",
    text: "Dmitrii Prikhodko ist Chefarchitekt und Ideengeber des Projekts. Auf Spanisch heißt celeste himmelblau.",
    contacts: "Kontakt",
    email: "E-Mail",
    telegram: "Telegram",
    youtube: "YouTube",
    github: "GitHub",
    linkedin: "LinkedIn",
    fine: "Ein nicht kommerzielles Projekt",
    place: "Montevideo, Uruguay, UTC−3",
    privacy: "Deine Daten",
  },
  closing: {
    next: "Weiter",
    pages: {
      home: "Start",
      how: "So geht’s",
      security: "Sicherheit",
      inside: "Aufbau",
      contact: "Schreib mir",
    },
  },
  how: {
    title: "Eine Zahlung,\nvon Anfang bis Ende.",
    routeLabel: "Der Weg einer Zahlung",
    stops: [
      {
        title: "Kasse",
        text: "Der Kassierer tippt den Betrag ein und bittet dich, in die Kamera zu schauen.",
      },
      {
        title: "Terminal",
        text: "Es findet dein Gesicht, filmt das Lächeln und schickt beides verschlüsselt los.",
      },
      {
        title: "Server",
        text: "Er prüft alles. Nur der Server kann Ja sagen.",
      },
      {
        title: "Bank",
        text: "Sie bewegt das Geld. Im Moment ist das ein Simulator.",
      },
    ],
    asksTitle: "Der Server stellt drei Fragen",
    asks: [
      {
        q: "Ist das ein lebender Mensch?",
        a: "Diese Prüfung soll ein Foto oder Video auf einem Bildschirm abfangen.",
      },
      {
        q: "Wer ist das?",
        a: "Das Gesicht wird mit allen abgeglichen, die Celeste POS eingeschaltet haben.",
      },
      {
        q: "Wurde gelächelt?",
        a: "Das Lächeln wird über mehrere Bilder hinweg ausgewertet und mit dem neutralen Gesicht verglichen.",
      },
    ],
    asksEnd: "Dreimal Ja, und die Zahlung geht an die Bank.",
    onoffTitle: "An, wann du willst. Genauso leicht wieder aus.",
    onoffText:
      "Du schaltest Celeste POS einmal ein, mit deiner Zustimmung. Schaltest du es aus, werden die Zahlen gelöscht, die dein Gesicht beschreiben.",
    toggle: "Celeste POS für diesen Kunden",
  },
  security: {
    title: "Versuch, es zu täuschen.",
    tryLabel: "Wer steht am Terminal",
    tries: ["Ein echter Kunde", "Ein Foto auf dem Display", "Kein Lächeln", "Zu wenig Geld"],
    gates: ["Lebender Mensch", "Bekannter Kunde", "Lächeln", "Genug Geld"],
    hints: [
      "Kein Foto, kein Video auf einem Bildschirm",
      "Ein Gesicht, das Celeste POS eingeschaltet hat",
      "Über mehrere Bilder ausgewertet",
      "Die Bank gibt den Betrag frei",
    ],
    verdicts: [
      "Bezahlt.",
      "Gestoppt. Ein Bildschirm ist kein Mensch.",
      "Nicht abgebucht. Hinschauen ist nicht bezahlen.",
      "Abgelehnt. Die Bank hat Nein gesagt.",
    ],
    faceTitle: "Was mit deinem Gesicht passiert",
    face: [
      {
        lead: "Ein Bild.",
        text: "Der Server findet darauf das Gesicht.",
      },
      {
        lead: "{n} Zahlen.",
        text: "Mehr braucht er nicht, um dich zu erkennen.",
      },
      {
        lead: "Kein Name.",
        text: "Die Zahlen liegen unter einer ID, getrennt von deinen persönlichen Daten.",
      },
    ],
    faceLabel: "Ein Gesicht wird zu Zahlen unter einer ID",
  },
  inside: {
    title: "Vier Sprachen,\nein Lächeln.",
    signLabel: "Eine Zahlung und die vier Sprachen dahinter",
    jobs: {
      python: {
        when: "Vor Ladenöffnung",
        what: "Lädt die Gesichtsmodelle herunter, prüft jede Datei und bereitet sie für den Server vor.",
      },
      kotlin: {
        when: "An der Kasse",
        what: "Zeigt den Betrag, findet das Gesicht und filmt das Lächeln.",
      },
      go: {
        when: "Auf dem Server",
        what: "Prüft, ob der Mensch echt ist, wer er ist und ob er gelächelt hat. Dann fragt es die Bank.",
      },
      typescript: {
        when: "Hinter den Kulissen",
        what: "Zeigt dem Betrieb, wie es den Diensten geht und wie jede Zahlung gelaufen ist.",
      },
    },
    partsTitle: "Woraus es besteht",
    parts: [
      {
        name: "Terminal-App",
        what: "Nimmt den Betrag an, findet das Gesicht, filmt das Lächeln",
        tech: "Kotlin, Android {android} und neuer",
      },
      {
        name: "Gateway",
        what: "Der einzige Weg hinein. Jede Anfrage ist verschlüsselt und gilt nur einmal",
        tech: "Go, Mutual TLS",
      },
      {
        name: "Dienste",
        what: "Gesichter, Kunden, Zahlungen und das Audit-Log",
        tech: "Go, NATS, Protocol Buffers",
      },
      {
        name: "Speicher",
        what: "Persönliche Daten und die Zahlen zum Gesicht liegen getrennt",
        tech: "PostgreSQL, Qdrant",
      },
    ],
    needTitle: "Was du zum Betrieb brauchst",
    need: "Einen kleinen Server mit **{cores}\u00a0Kernen und {memory}\u00a0GB**. Terminals mit **Android\u00a0{android}** oder neuer. Eine Anbindung an deine Bank.",
    needNote:
      "Zertifizierungen und Genauigkeitswerte gibt es noch nicht. Sobald es sie gibt, stehen sie auf dieser Seite.",
  },
  form: {
    title: "Schreib mir.",
    intro:
      "Erzähl mir, worum es geht. Am besten auf Englisch oder Russisch, Spanisch lerne ich gerade.",
    topic: "Thema (optional)",
    topics: {
      invest: "Investition",
      integrate: "Integration",
      work: "Jobangebot",
      other: "Etwas anderes",
    },
    given: "Vorname",
    family: "Nachname",
    middle: "Zweiter Vorname oder Vatersname (optional)",
    org: "Firma oder Organisation (optional)",
    email: "E-Mail",
    phone: "Telefon (optional)",
    phoneHint: "Am besten mit + und Ländervorwahl",
    message: "Worüber möchtest du sprechen?",
    consent: "Du darfst diese Daten nutzen, um mir zu antworten.",
    privacy: "Wie ich mit deinen Daten umgehe",
    send: "Senden",
    sending: "Wird gesendet…",
    steps: {
      name: "Wie heißt du?",
      reply: "Wohin darf ich antworten?",
      add: "Mehr angeben:",
      middle: "Zweiter Vorname",
      org: "Firma",
      phone: "Telefon",
      next: "Weiter",
      back: "Zurück",
      at: "Schritt {n} von {all}",
    },
    errors: {
      given:
        "Gib deinen Vornamen ein. Jedes Alphabet ist okay, auch mit Bindestrichen, Apostrophen oder Leerzeichen.",
      family:
        "Gib deinen Nachnamen ein. Jedes Alphabet ist okay, auch mit Bindestrichen, Apostrophen oder Leerzeichen.",
      middle: "Hier bitte nur Buchstaben, bei Bedarf mit Bindestrich, Apostroph oder Leerzeichen.",
      email:
        "Gib eine E-Mail-Adresse ein, an die ich antworten kann, zum Beispiel name@example.com.",
      phone: "Schau dir die Nummer noch einmal an: Sie hat 8 bis 15 Ziffern.",
      message: "Erzähl mir etwas mehr. Ein, zwei Sätze reichen.",
      consent: "Setz hier einen Haken, damit ich dir antworten kann.",
      summary: "Schau dir ein paar Felder noch einmal an. Die Hinweise stehen darunter.",
    },
    mate: {
      hello: "Hallo! Füll bitte das Formular aus. Das bedeutet mir viel.",
      met: "Freut mich!",
      org: "Oh, das klingt wichtig!",
      email: "Super, ich schreibe dir dorthin.",
      phone: "Bleibt unter uns. Kein Spam.",
      message: "Das ist ja spannend!",
      consent: "Danke für dein Vertrauen!",
      quick: "Wow, das ging schnell!",
      invest: "Musik in meinen Ohren!",
      integrate: "Lass es uns zusammen bauen!",
      work: "Ich bin ganz Ohr!",
      other: "Jetzt bin ich neugierig!",
      typo: "Hm, stimmt das so?",
      waiting: "Lass dir Zeit, ich warte hier.",
      ready: "Alles fertig! Jetzt nur noch senden.",
      missed: "Fast! Schau auf die markierten Felder.",
      stay: "Halt! Bitte geh nicht weg!",
      phew: "Puh! Danke, dass du bleibst.",
      bye: "Bis bald!",
      tickle: "Hihi, das kitzelt!",
      back: "Da bist du ja wieder! Dein Text ist noch da.",
      peek: "Ich gucke nicht!",
      long: "So ausführlich! Ich liebe Details.",
      erase: "Macht nichts, wir fangen neu an.",
      hum: "Ich pfeife solange vor mich hin.",
      woke: "Hä? Ich hab nicht geschlafen!",
      laugh: "Haha, hör auf!",
      dizzy: "Uff, mir dreht sich alles\u00a0…",
      sent: "Juhu! Schon unterwegs.",
    },
    stub: {
      title: "Das Formular ist noch nicht angebunden.",
      text: "Es wurde nichts gesendet, aber du kannst deine Nachricht aus deinem Mailprogramm schicken.",
      ready: "Die Mail öffnet sich mit dem fertigen Text.",
      mail: "In meinem Mailprogramm öffnen",
      copy: "Meinen Text kopieren",
      copied: "Kopiert",
      back: "Zurück zum Formular",
    },
    failed: {
      title: "Die Nachricht ging nicht raus.",
      text: "Dein Text ist noch da. Versuch es noch einmal oder schick ihn aus deinem Mailprogramm.",
      retry: "Noch mal versuchen",
      mail: "In meinem Mailprogramm öffnen",
    },
    sent: {
      title: "Gesendet. Danke, {given}.",
      text: "Dmitrii antwortet dir an {email}.",
    },
    mailSubject: "Celeste POS: {topic}",
    mailLong:
      "Deine Nachricht ist zu lang für einen Mail-Link, deshalb kopiert der Knopf sie. Füg sie einfach in die Mail ein, die sich öffnet.",
    mailPaste: "(Füg deine Nachricht hier ein. Sie ist schon kopiert.)",
    noscript: "Dieses Formular braucht JavaScript. Schreib mir direkt:",
    open: "Formular öffnen",
    close: "Formular schließen",
    side: {
      email: "E-Mail",
      linkedin: "LinkedIn",
      youtube: "YouTube",
      github: "GitHub",
      channel: "Telegram-Kanal",
      scan: "Scannen, um den Kanal zu öffnen",
      chat: "Chat kommt bald",
      chatOpen: "Lieber im Chat?",
      telegram: "Telegram",
    },
  },
  privacy: {
    title: "Deine Daten.",
    lead: "Was diese Website erfasst, was dein Browser speichert und was dein Gerät nie verlässt, in einfachen Worten.",
    updated: "Stand: {date}",
    form: {
      title: "Das Formular",
      text: [
        "Wenn du mir schreibst, fragt das Formular nach deinem Namen, deiner E-Mail-Adresse und deiner Nachricht und, wenn du magst, nach einem zweiten Vornamen, einer Firma und einer Telefonnummer. Ich nutze sie nur für eines: um dir zu antworten.",
        "Während du tippst, bleibt ein Entwurf in diesem Browser-Tab, damit beim Neuladen nichts verloren geht. Schließt du den Tab, ist er weg.",
      ],
      stub: "Im Moment verschickt das Formular selbst nichts. Es bietet an, dein eigenes E-Mail-Programm mit deinem Text zu öffnen, und die E-Mail an {email} schickst du dann selbst ab.",
      live: "Deine Nachricht geht über Formspree, einen Formulardienst, in mein Postfach, und Formspree bewahrt eine Kopie auf, bis ich sie lösche. Ich lese sie selbst und nutze sie nur, um dir zu antworten. Keine Newsletter, keine Werbung.",
    },
    camera: {
      title: "Die Kamera",
      text: [
        "Die Kamera geht nur im Terminalmodus an, und erst wenn du es erlaubst. Das Bild wird direkt in deinem Browser ausgewertet, um ein Gesicht und ein Lächeln zu finden. Es verlässt dein Gerät nie, wird weder gespeichert noch irgendwohin geschickt, und niemand wird erkannt.",
        "Das Modell, das das Gesicht findet, lädt von dieser Website, nicht von Dritten. Schließt du den Terminalmodus, geht die Kamera aus.",
        "Nach dem Bezahlen mit einem Lächeln zeichnet der Browser einen Beleg. Darauf ist nur die Linie deines Lächelns, nie dein Gesicht, und das Bild bleibt bei dir, bis du es selbst teilst.",
      ],
    },
    video: {
      title: "Videos",
      text: [
        "Das Video auf der Startseite spielt YouTube ab, über youtube-nocookie.com. Es lädt erst, wenn du auf Play drückst, und bis dahin nimmt die Seite keinen Kontakt zu YouTube auf. Sobald es läuft, gelten die Regeln von YouTube.",
      ],
    },
    browser: {
      title: "Was dein Browser speichert",
      text: [
        "Deine Wahl zwischen Hell und Dunkel und die Einstellung „Weniger Bewegung“ bleiben in deinem Browser, bis du seine Daten löschst.",
        "Ein paar Notizen bleiben nur in diesem Tab und verschwinden, wenn du ihn schließt: der Entwurf des Formulars und wo du aufgehört hast, etwa das offene Foto in der Galerie.",
        "Die Seite des Terminals legt in deinem Browser eine Kopie von sich ab, samt dem Modell, das das Gesicht findet, damit sie auch ohne Internet aufgeht. Über dich steht darin nichts, und sie verschwindet, wenn du die Daten der Website löschst.",
        "Keine Cookies, keine Analyse-Tools, keine Werbung. Auch die Schriften kommen von dieser Website.",
      ],
    },
    stats:
      "Keine Cookies und keine Werbung. Cloudflare Web Analytics zählt, wie oft eine Seite geöffnet wird, auf was für einem Bildschirm und wie schnell sie lädt, ohne Cookies und ohne jemanden von Website zu Website zu verfolgen. Auch die Schriften kommen von dieser Website.",
    others: {
      title: "Andere Websites",
      text: [
        "Links zu Telegram, YouTube, GitHub und LinkedIn öffnen diese Websites, und dort gelten ihre eigenen Datenschutzregeln.",
      ],
    },
    ask: {
      title: "Frag mich",
      text: "Wenn du wissen willst, was ich über dich gespeichert habe, oder es löschen lassen möchtest, schreib an {email}.",
    },
  },
  notFound: {
    title: "Hier ist nichts.",
    text: "Unter dieser Adresse gibt es keine Seite. Eine gerade Linie heißt Nein.",
    home: "Zur Startseite",
  },
} satisfies Dictionary;

export default dict;
