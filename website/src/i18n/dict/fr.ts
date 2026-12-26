import type { Dictionary } from "../types.ts";

/** French. Vous; no-break spaces before : ; ? ! and inside « ». */
const dict = {
  meta: {
    siteName: "Celeste POS",
    pages: {
      home: {
        title: "Celeste POS\u00a0: payer d’un sourire",
        description:
          "Avec Celeste POS, on paie en caisse avec son visage et un sourire. Un prototype qui fonctionne, avec un serveur en Go, conçu par une petite équipe autour de son architecte en chef, Dmitrii Prikhodko.",
      },
      how: {
        title: "Fonctionnement · Celeste POS",
        description:
          "Un paiement suivi du début à la fin\u00a0: la caisse, le terminal, le serveur et la banque. Et les trois questions que le serveur pose avant de dire oui.",
      },
      security: {
        title: "Sécurité · Celeste POS",
        description:
          "Essayez de tromper Celeste POS avec une photo, un visage sans sourire ou un compte vide. Et voyez ce que le serveur fait de votre visage.",
      },
      inside: {
        title: "Coulisses · Celeste POS",
        description:
          "Quatre langages et le rôle de chacun. De quoi Celeste POS est fait, et ce qu’il faut pour le faire tourner.",
      },
      contact: {
        title: "Me contacter · Celeste POS",
        description:
          "Écrivez à Dmitrii Prikhodko pour investir dans Celeste POS, l’intégrer à votre produit ou lui proposer un poste.",
      },
      notFound: {
        title: "Page introuvable · Celeste POS",
        description: "Il n’y a aucune page à cette adresse.",
      },
      pay: {
        title: "Payez avec votre propre sourire · Celeste POS",
        description:
          "Ce téléphone ou cet ordinateur devient un terminal Celeste POS. Tapez un montant et souriez à la caméra. C’est une simulation\u00a0: aucun argent ne bouge, et l’image reste sur l’appareil.",
      },
      privacy: {
        title: "Vos données · Celeste POS",
        description:
          "Ce que ce site recueille, ce que votre navigateur garde et ce qui ne quitte jamais votre appareil.",
      },
    },
  },
  a11y: {
    skip: "Aller au contenu",
    home: "Celeste POS, page d’accueil",
    mainNav: "Principal",
    menuOpen: "Ouvrir le menu",
    menuClose: "Fermer le menu",
    language: "Langue\u00a0: {name}",
    themeToDark: "Passer au thème sombre",
    themeToLight: "Passer au thème clair",
  },
  nav: {
    home: "Accueil",
    how: "Fonctionnement",
    security: "Sécurité",
    inside: "Coulisses",
  },
  dock: {
    home: "Accueil",
    how: "Paiement",
    security: "Sécurité",
    inside: "Coulisses",
    contact: "Écrire",
  },
  cta: "Me contacter",
  theme: {
    light: "Clair",
    dark: "Sombre",
  },
  hero: {
    title: ["Ni\u00a0carte. Ni\u00a0téléphone.", "Juste un\u00a0sourire."],
    sub: "Avec Celeste POS, on paie en caisse avec son visage et un sourire. Un prototype qui fonctionne, avec un serveur en Go, conçu par une petite équipe.",
    hint: "Tirez la ligne vers le bas",
    play: "Ou attrapez la pièce et lancez-la",
    harder: "Un peu plus fort",
    handle: "Tirez la ligne vers le bas pour payer d’un sourire",
    paid: "Payé. C’est toute l’idée.",
    own: "Maintenant, avec votre sourire",
    replay: "Revenir à la nuit et rejouer",
    toss: "Lancer la pièce en l’air",
  },
  langs: {
    title: "En quoi Celeste POS est écrit",
    go: {
      title: "Le serveur est en Go.",
      lead: "Tout ce qui se trouve derrière le terminal\u00a0: le service qui laisse entrer les requêtes, ceux qui vérifient le visage et le sourire, et celui qui parle à la banque.",
      does: ["Passerelle", "Contrôles", "Paiements"],
      notes: [
        "Pay ne laisse passer un paiement que si tout dit oui.",
        "Un délai, une erreur, un doute\u00a0: c’est non, rien n’est payé.",
      ],
      inner: "Les trois tournent ensemble, le premier non arrête tout.",
    },
    kotlin: {
      title: "Le terminal est en Kotlin.",
      lead: "L’application Android reçoit le montant, trouve le visage et filme le sourire. La décision revient toujours au serveur.",
      does: ["Écran", "Caméra", "Ticket"],
      notes: [
        "Un paiement n’a qu’un état à la fois. L’écran le dessine.",
        "Rien ne se décide ici\u00a0: le dernier mot revient au serveur.",
      ],
      inner: "Un état oublié, et rien ne compile.",
    },
    typescript: {
      title: "La console est en TypeScript.",
      lead: "Une console web pour ceux qui font tourner le système\u00a0: la santé des services, les journaux, chaque terminal et le trajet d’un paiement dans le serveur.",
      does: ["Santé des services", "Journaux", "Trajet d’un paiement"],
      notes: [
        "Le trajet d’un paiement, tel que le voit l’opérateur.",
        "Chaque étape dit ce qui a été vérifié et la réponse obtenue.",
      ],
      inner: "Une étape passe ou ne passe pas. Pas de «\u00a0peut-être\u00a0».",
    },
    python: {
      title: "Python prépare les modèles.",
      lead: "Il télécharge les modèles de visages, vérifie chaque fichier et les convertit au format que lit le serveur. Quand un client paie, son travail est déjà fait.",
      does: ["Téléchargement", "Somme de contrôle", "ONNX"],
      notes: [
        "Tourne avant le serveur\u00a0: personne n’attend à la caisse.",
        "Télécharger, comparer la somme, convertir, vérifier.",
      ],
      inner: "Un fichier à la mauvaise somme ne va pas plus loin.",
    },
  },
  steps: {
    label: "Un paiement en trois étapes",
    items: [
      {
        title: "Regardez.",
        text: "Le terminal trouve votre visage. Rien n’est encore débité.",
      },
      {
        title: "Souriez.",
        text: "Votre sourire, c’est le oui. Le serveur le compare à votre visage neutre.",
      },
      {
        title: "Payé.",
        text: "Le caissier voit le résultat. Vous prenez votre café.",
      },
    ],
    camera: "Payer avec votre propre sourire",
    drawn: "Ou essayer le terminal dessiné",
  },
  doubt: {
    title: "Dans le doute, c’est non.",
    text: "Si une vérification échoue, prend trop de temps ou laisse un doute, rien n’est débité. Le client paie autrement, tout simplement.",
    rows: [
      {
        case: "Un vrai client qui sourit",
        result: "Payé",
      },
      {
        case: "Une photo sur un écran de téléphone",
        result: "Pas une personne réelle",
      },
      {
        case: "Un visage connu, sans sourire",
        result: "Pas débité",
      },
      {
        case: "Un sourire, mais pas assez d’argent",
        result: "Refusé par la banque",
      },
    ],
  },
  facts: {
    statement: "Aujourd’hui, Celeste POS est\nun **prototype** qui fonctionne.",
    note: "Les terminaux et le serveur sont réels, la banque est un simulateur. Aucun argent réel ne circule pour l’instant.",
    status: [
      {
        title: "Ça marche déjà",
        text: "L’activation, la reconnaissance du visage, la vérification du sourire et le paiement via un simulateur bancaire.",
      },
      {
        title: "En cours de réglage",
        text: "Pièces sombres et fort contre-jour. Des terminaux réels sont à l’essai.",
      },
      {
        title: "Ensuite",
        text: "Une première vraie banque. D’ici là, Celeste POS reste un projet non commercial.",
      },
    ],
  },
  video: {
    title: "Dernière vidéo",
    text: "La vidéo la plus récente de la chaîne Celeste POS s’affiche toujours ici.",
    textClip:
      "Un extrait du film sur Celeste POS. Dès que la chaîne publiera des vidéos, la plus récente sera lue ici.",
    follow: "Lancez la vidéo, elle vous suivra pendant que vous faites défiler la page.",
    open: "Regarder sur YouTube",
    play: "Lire la vidéo",
    pause: "Mettre la vidéo en pause",
    close: "Fermer le mini-lecteur",
    cover: "Couverture de la vidéo\u00a0: un terminal Celeste POS qui enchaîne les paiements",
    seek: "Avancer ou reculer dans la vidéo",
    full: "Plein écran",
    more: "Plus",
    speed: "Vitesse",
    again: "En boucle",
  },
  people: {
    title: "Ceux que j’aimerais rencontrer",
    cards: [
      {
        title: "Investisseurs",
        text: "Pour faire passer Celeste POS du prototype qui fonctionne à sa première vraie banque.",
        go: "Parler investissement",
      },
      {
        title: "Banques, fintechs et fabricants de terminaux",
        text: "Pour intégrer le paiement par sourire à votre produit, sous votre propre marque.",
        go: "Parler intégration",
      },
      {
        title: "Employeurs",
        text: "Pour faire entrer dans votre équipe l’architecte en chef de ce projet.",
        go: "Parler d’un poste",
      },
    ],
  },
  me: {
    title: "Bonjour, je suis Dmitrii.",
    text: "Je suis l’architecte en chef de Celeste POS et l’auteur de l’idée, et je le développe avec une petite équipe. Ingénieur logiciel et automatisation, j’habite à Montevideo et je suis ouvert aux propositions.",
    cv: "Voir mon CV",
    photo: "Dmitrii Prikhodko",
    turn: "Dmitrii se tourne vers vous",
    facts: [
      {
        title: "Ingénierie",
        text: "Plus de cinq ans dans le pétrole et le gaz, le nucléaire et le thermique. Automatisation, IoT industriel, jumeaux numériques.",
      },
      {
        title: "Langages de programmation",
        text: "C++ et Python. Celeste POS, lui, est écrit en Go, Kotlin, TypeScript et Python.",
      },
      {
        title: "Formation",
        text: "Master en génie thermique et énergétique, avec mention. Diplôme de développeur C++, 2025.",
      },
    ],
  },
  gallery: {
    title: "Derrière le sourire",
    text: "Le terminal, le bureau et la ville où naît Celeste POS. Aucune photo de banque d’images, rien que les nôtres.",
    open: "Ouvrir l’image\u00a0: {title}",
    prev: "Image précédente",
    next: "Image suivante",
    close: "Fermer l’image",
    counter: "{n} sur {all}",
    items: [
      {
        title: "Le terminal",
        alt: "Un terminal de paiement rouge tenu en main\u00a0; l’écran demande de regarder la caméra",
      },
      {
        title: "Le poste de travail",
        alt: "Un bureau contre un mur bleu\u00a0: deux écrans, un micro, une webcam et un casque",
      },
      {
        title: "Un vrai sourire",
        alt: "Dmitrii regarde calmement la caméra, puis sourit",
      },
      {
        title: "Pas convaincu",
        alt: "Le même terminal, une croix rouge à l’écran\u00a0: il n’a pas pu confirmer une personne réelle",
      },
      {
        title: "Non et oui",
        alt: "Dmitrii deux fois\u00a0: sérieux au-dessus d’une ligne droite, souriant au-dessus d’une courbe",
      },
      {
        title: "La plage",
        alt: "Une plage de Montevideo sous un ciel chargé de nuages",
      },
      {
        title: "Une pause",
        alt: "Dmitrii au bord de l’eau, au coucher du soleil",
      },
      {
        title: "Le carburant",
        alt: "Des côtes de bœuf grillées sur une assiette blanche",
      },
      {
        title: "Palais législatif",
        alt: "Le parlement à Montevideo sous un ciel bleu",
      },
    ],
  },
  terminal: {
    demo: "DÉMO",
    amount: "Montant",
    total: "Total à payer",
    erase: "Effacer le dernier chiffre",
    charge: "Payer d’un sourire",
    again: "Nouveau paiement",
    retry: "Réessayer",
    checks: ["Distance", "Lumière", "Visage neutre", "Sourire"],
    say: {
      look: "Regardez la caméra",
      lookHint: "Placez votre visage dans l’ovale",
      smile: "Souriez pour payer",
      smileHint: "Tirez la ligne vers le bas",
      smileHintCamera: "Un vrai sourire, c’est mieux",
      smileHintNone: "Pas de caméra, appuyez sur le bouton",
      check: "Vérification…",
      checkHint: "Sur un vrai terminal, c’est le serveur qui s’en charge",
      paid: "Payé",
      paidNote: "Simple démo, aucun argent n’a bougé",
      refused: "Pas débité",
      refusedText: "Pas de sourire, pas de paiement. Regarder n’est pas payer.",
      loading: "Un instant, la caméra se réveille",
      noFace: "Je ne vois pas encore de visage",
      closer: "Approchez-vous un peu",
      dark: "Il fait trop sombre ici",
      calm: "D’abord un visage neutre, s’il vous plaît",
    },
    receipt: {
      demo: "DÉMO, PAS UN REÇU",
      sum: "MONTANT",
      smile: "SOURIRE",
      yes: "OUI",
      note: "AUCUN ARGENT DÉBITÉ",
    },
    card: {
      title: "Payé d’un sourire",
      call: "Essayez avec le vôtre",
      alt: "Un reçu avec la ligne de votre sourire",
      share: "Partager",
      save: "Enregistrer l’image",
      write: "M’écrire",
      text: "J’ai payé d’un sourire. À votre tour.",
    },
    try: {
      title: "Essayez vous-même",
      text: "Ce terminal fonctionne comme le vrai, sauf qu’il est dessiné. Tapez un montant, regardez, souriez.",
      steps: [
        "Tapez un montant et appuyez sur «\u00a0Payer d’un sourire\u00a0».",
        "Le terminal cherche un visage\u00a0: pas trop loin, assez de lumière, neutre.",
        "Maintenant, le sourire. Tirez la ligne de l’écran vers le bas ou appuyez sur le bouton.",
        "La réponse. Avec un sourire, le ticket sort. Sans sourire, rien n’est débité.",
      ],
      smile: "Sourire",
      noSmile: "Ne pas sourire",
      note: "Ici, les vérifications sont ralenties pour que vous puissiez les suivre.",
      guide: {
        first: "Appuyez d’abord sur «\u00a0Payer d’un sourire\u00a0» sur le terminal.",
        look: "Chut, le terminal regarde…",
        choose: "À vous\u00a0! Appuyez sur l’un des deux boutons.",
        hurry: "Allez-y, ce n’est pas du vrai argent\u00a0!",
        paid: "Payé d’un sourire\u00a0! Essayez maintenant sans.",
        refused: "Sans sourire, rien n’est débité. Et maintenant, souriez\u00a0!",
      },
    },
    mode: {
      name: "Mode terminal",
      title: "Payez avec votre propre sourire",
      offer:
        "Transformez ce téléphone ou cet ordinateur en terminal Celeste POS\u00a0: votre caméra, votre sourire, sans inscription.",
      open: "Ouvrir le terminal",
      text: "Tapez un montant, appuyez sur le bouton et souriez à la caméra.",
      privacy:
        "C’est une simulation. Personne n’est reconnu et aucun argent ne bouge. L’image de la caméra est traitée uniquement sur cet appareil, elle n’est ni conservée ni envoyée.",
      short: "Une simulation. L’image reste sur cet appareil.",
      smile: "Sourire sans caméra",
      close: "Quitter le mode terminal",
      code: "Code QR de ce terminal",
      scan: "Visez ce code avec votre téléphone, et il devient lui aussi un terminal.",
      pass: "Visez ce code avec un autre téléphone, et il devient un terminal.",
      back: "Retour au terminal",
      install: "Ajouter à l’écran d’accueil",
    },
  },
  journal: {
    title: "Comment tout a commencé",
    text: "Les débuts sur un seul ticket\u00a0: des premières discussions à un serveur en Go. À partir de novembre, chaque date vient de l’historique des commits.",
    link: "Comment tout a commencé",
    start: "Début octobre",
    sum: "Total",
    idea: "une idée",
    due: "À payer",
    smile: "un sourire",
    code: "Le code-barres est un vrai, il cache un seul mot.",
    more: "À suivre",
    entries: [
      {
        title: "D’abord, une discussion",
        text: "Nous avons parlé du projet avec plusieurs clients et investisseurs en Amérique du Sud. Il n’y avait pas encore de code, seulement une idée\u00a0: payer avec son visage.",
      },
      {
        title: "Le premier code",
        text: "Une application pour le terminal, en Kotlin\u00a0: trouver le visage, vérifier qu’il y a bien une vraie personne et envoyer le paiement.",
      },
      {
        title: "Un serveur en Rust",
        text: "Les recherches ont commencé et, avec elles, la logique principale\u00a0: reconnaître le visage, demander l’accord, effectuer le paiement.",
      },
      {
        title: "Le premier débit",
        text: "Le terminal a reconnu un client et affiché le résultat du paiement. L’argent était fictif, et il l’est toujours.",
      },
      {
        title: "Le consentement sur le terminal",
        text: "Le client active le paiement par le visage directement en caisse, après avoir donné son accord.",
      },
      {
        title: "Un simulateur bancaire avec des comptes",
        text: "Les clients de test ont reçu un solde, si bien qu’un paiement peut désormais être refusé faute de provision.",
      },
      {
        title: "Un sourire à la place du bouton",
        text: "Depuis, c’est le sourire qui confirme le paiement. Le même jour est arrivé le banc d’essai\u00a0: une seule commande lance tout le serveur.",
      },
      {
        title: "Une console web",
        text: "L’état des services, les journaux, les terminaux et le trajet de chaque paiement, le tout dans un navigateur. Elle est écrite en TypeScript.",
      },
      {
        title: "Un examen sévère",
        text: "Nous avons relu tout le code, à la recherche d’erreurs et de points faibles dans la sécurité.",
      },
      {
        title: "Un petit serveur suffit",
        text: "Tout tient sur {cores}\u00a0cœurs et {memory}\u00a0Go, sans carte graphique.",
      },
      {
        title: "Le nom Celeste",
        text: "Le projet a reçu son nom et son emblème, un capybara dans un cadre de détection de visage.",
      },
      {
        title: "Le serveur juge le sourire",
        text: "Il lit une courte série d’images et les compare au visage neutre. Sans sourire, rien n’est débité.",
      },
      {
        title: "Phase d’essai",
        text: "Celeste POS s’est mis au travail sur de vrais terminaux, avec le serveur de test et un simulateur bancaire.",
      },
      {
        title: "Plus légère pour le terminal",
        text: "Les essais sur un terminal modeste ont montré où l’application ralentissait. Elle laisse maintenant plus de puissance à l’écran.",
      },
      {
        title: "Au grand jour",
        text: "La partie publique a rejoint GitHub\u00a0: ce site, les films avec le code qui les fabrique et l’identité visuelle. Le code du produit reste privé.",
      },
      {
        title: "Un serveur en Go",
        text: "Tout le serveur est passé de Rust à Go\u00a0: il est ainsi plus facile à étendre, à relier à d’autres systèmes et à développer.",
      },
      {
        title: "Tout marche comme avant",
        text: "Nous avons refait tout le parcours sur le nouveau serveur\u00a0: ajouter un visage, payer d’un sourire, annuler le paiement et effacer le visage. Une photo sur l’écran d’un téléphone a été refusée.",
      },
    ],
  },
  motion: {
    less: "Moins d’animations",
    more: "Remettre les animations",
  },
  leave: {
    opening: "Ouverture de {name}",
  },
  footer: {
    title: "Fait à Montevideo par une petite équipe.",
    text: "Dmitrii Prikhodko est l’architecte en chef du projet et l’auteur de l’idée. En espagnol, celeste veut dire bleu ciel.",
    contacts: "Contact",
    email: "E-mail",
    telegram: "Telegram",
    youtube: "YouTube",
    github: "GitHub",
    linkedin: "LinkedIn",
    fine: "Projet non commercial",
    place: "Montevideo, Uruguay, UTC−3",
    privacy: "Vos données",
  },
  closing: {
    next: "Ensuite",
    pages: {
      home: "Accueil",
      how: "Fonctionnement",
      security: "Sécurité",
      inside: "Coulisses",
      contact: "Me contacter",
    },
  },
  how: {
    title: "Un paiement,\nde bout en bout.",
    routeLabel: "Le trajet d’un paiement",
    stops: [
      {
        title: "Caisse",
        text: "Le caissier saisit le montant et vous demande de regarder la caméra.",
      },
      {
        title: "Terminal",
        text: "Il trouve votre visage, filme le sourire et envoie le tout, chiffré.",
      },
      {
        title: "Serveur",
        text: "Il vérifie tout. Seul le serveur peut dire oui.",
      },
      {
        title: "Banque",
        text: "Elle transfère l’argent. Pour l’instant, c’est un simulateur.",
      },
    ],
    asksTitle: "Le serveur pose trois questions",
    asks: [
      {
        q: "Est-ce une vraie personne\u00a0?",
        a: "Cette vérification sert à arrêter une photo ou une vidéo sur un écran.",
      },
      {
        q: "Qui est-ce\u00a0?",
        a: "Le visage est comparé à ceux des personnes qui ont activé Celeste POS.",
      },
      {
        q: "A-t-elle souri\u00a0?",
        a: "Le sourire est lu sur plusieurs images et comparé au visage neutre.",
      },
    ],
    asksEnd: "Trois fois oui, et le paiement part à la banque.",
    onoffTitle: "Activé quand vous voulez. Désactivé tout aussi facilement.",
    onoffText:
      "Vous activez Celeste POS une seule fois, avec votre accord. Désactivez-le, et les nombres qui décrivent votre visage sont effacés.",
    toggle: "Celeste POS pour ce client",
  },
  security: {
    title: "Essayez de le tromper.",
    tryLabel: "Qui est devant le terminal",
    tries: ["Un vrai client", "Une photo sur écran", "Sans sourire", "Pas assez d’argent"],
    gates: ["Personne réelle", "Client connu", "Sourire", "Fonds suffisants"],
    hints: [
      "Ni photo ni vidéo sur un écran",
      "Un visage qui a activé Celeste POS",
      "Lu sur plusieurs images",
      "La banque valide le montant",
    ],
    verdicts: [
      "Payé.",
      "Bloqué. Un écran n’est pas une personne.",
      "Pas débité. Regarder n’est pas payer.",
      "Refusé. La banque a dit non.",
    ],
    faceTitle: "Ce que devient votre visage",
    face: [
      {
        lead: "Une image.",
        text: "Le serveur y trouve le visage.",
      },
      {
        lead: "{n}\u00a0nombres.",
        text: "C’est tout ce dont il a besoin pour vous reconnaître.",
      },
      {
        lead: "Pas de nom.",
        text: "Les nombres sont rangés sous un identifiant, séparément de vos données personnelles.",
      },
    ],
    faceLabel: "Un visage devient des nombres sous un identifiant",
  },
  inside: {
    title: "Quatre langages,\nun sourire.",
    signLabel: "Un paiement et les quatre langages qui le font passer",
    jobs: {
      python: {
        when: "Avant l’ouverture",
        what: "Télécharge les modèles de visages, vérifie chaque fichier et les prépare pour le serveur.",
      },
      kotlin: {
        when: "À la caisse",
        what: "Affiche le montant, trouve le visage et filme le sourire.",
      },
      go: {
        when: "Sur le serveur",
        what: "Vérifie que la personne est bien réelle, qui elle est et si elle a souri. Puis interroge la banque.",
      },
      typescript: {
        when: "En coulisses",
        what: "Montre aux opérateurs l’état des services et le déroulement de chaque paiement.",
      },
    },
    partsTitle: "De quoi c’est fait",
    parts: [
      {
        name: "Application du terminal",
        what: "Reçoit le montant, trouve le visage, filme le sourire",
        tech: "Kotlin, Android {android} et plus",
      },
      {
        name: "Passerelle",
        what: "La seule porte d’entrée. Chaque requête est chiffrée et ne sert qu’une fois",
        tech: "Go, TLS mutuel",
      },
      {
        name: "Services",
        what: "Visages, clients, paiements et journal d’audit",
        tech: "Go, NATS, Protocol Buffers",
      },
      {
        name: "Stockage",
        what: "Les données personnelles et les nombres du visage sont stockés séparément",
        tech: "PostgreSQL, Qdrant",
      },
    ],
    needTitle: "Ce qu’il faut pour le faire tourner",
    need: "Un petit serveur avec **{cores}\u00a0cœurs et {memory}\u00a0Go**. Des terminaux sous **Android\u00a0{android}** ou plus récent. Une connexion à votre banque.",
    needNote:
      "Pas encore de certifications ni de taux de précision. Quand il y en aura, ils seront sur cette page.",
  },
  form: {
    title: "Écrivez-moi.",
    intro:
      "Dites-moi ce dont vous avez besoin. De préférence en anglais ou en russe\u00a0; j’apprends l’espagnol.",
    topic: "Sujet (facultatif)",
    topics: {
      invest: "Investissement",
      integrate: "Intégration",
      work: "Recrutement",
      other: "Autre chose",
    },
    given: "Prénom",
    family: "Nom",
    middle: "Deuxième prénom ou patronyme (facultatif)",
    org: "Entreprise ou organisation (facultatif)",
    email: "E-mail",
    phone: "Téléphone (facultatif)",
    phoneHint: "De préférence avec + et l’indicatif du pays",
    message: "De quoi aimeriez-vous parler\u00a0?",
    consent: "Vous pouvez utiliser ces informations pour me répondre.",
    privacy: "Ce que je fais de vos données",
    send: "Envoyer",
    sending: "Envoi…",
    steps: {
      name: "Comment vous appelez-vous\u00a0?",
      reply: "Où puis-je vous répondre\u00a0?",
      add: "Ajouter\u00a0:",
      middle: "Deuxième prénom",
      org: "Entreprise",
      phone: "Téléphone",
      next: "Suivant",
      back: "Retour",
      at: "Étape {n} sur {all}",
    },
    errors: {
      given:
        "Indiquez votre prénom. Tous les alphabets sont acceptés, avec traits d’union, apostrophes ou espaces.",
      family:
        "Indiquez votre nom. Tous les alphabets sont acceptés, avec traits d’union, apostrophes ou espaces.",
      middle: "Uniquement des lettres ici, avec traits d’union, apostrophes ou espaces si besoin.",
      email:
        "Indiquez une adresse e-mail à laquelle je peux répondre, par exemple nom@exemple.com.",
      phone: "Vérifiez le numéro\u00a0: il doit compter de 8 à 15 chiffres.",
      message: "Dites-m’en un peu plus. Une phrase ou deux suffisent.",
      consent: "Cochez cette case pour que je puisse vous répondre.",
      summary: "Quelques champs sont à revoir. Regardez les indications en dessous.",
    },
    mate: {
      hello:
        "Bonjour\u00a0! Remplissez le formulaire, s’il vous plaît. C’est très important pour moi.",
      met: "Enchanté\u00a0!",
      org: "Oh, ça a l’air sérieux\u00a0!",
      email: "Parfait, je vous écrirai là.",
      phone: "Ça reste entre nous. Aucun spam.",
      message: "Voilà qui est intéressant\u00a0!",
      consent: "Merci de votre confiance\u00a0!",
      quick: "Oh, quelle rapidité\u00a0!",
      invest: "Quelle bonne nouvelle\u00a0!",
      integrate: "Construisons ça ensemble\u00a0!",
      work: "Je suis tout ouïe\u00a0!",
      other: "Vous m’intriguez\u00a0!",
      typo: "Hum, c’est bien ça\u00a0?",
      waiting: "Prenez votre temps, j’attends ici.",
      ready: "C’est prêt\u00a0! Il ne reste qu’à envoyer.",
      missed: "Presque\u00a0! Regardez les champs signalés.",
      stay: "Attendez\u00a0! Ne partez pas, s’il vous plaît\u00a0!",
      phew: "Ouf\u00a0! Merci de rester.",
      bye: "À bientôt\u00a0!",
      tickle: "Hé, ça chatouille\u00a0!",
      back: "Re-bonjour\u00a0! Votre texte est toujours là.",
      peek: "Je ne regarde pas\u00a0!",
      long: "Que de détails\u00a0! J’adore.",
      erase: "Pas grave, on recommence.",
      hum: "En attendant, je sifflote.",
      woke: "Hein\u00a0? Je ne dormais pas\u00a0!",
      laugh: "Ha ha, arrêtez\u00a0!",
      dizzy: "Oh là là, j’ai la tête qui tourne…",
      sent: "Hourra\u00a0! C’est en route.",
    },
    stub: {
      title: "Le formulaire n’est pas encore branché.",
      text: "Rien n’a été envoyé, mais vous pouvez envoyer votre message depuis votre messagerie.",
      ready: "Le message s’ouvrira avec le texte déjà rédigé.",
      mail: "Ouvrir ma messagerie",
      copy: "Copier mon texte",
      copied: "Copié",
      back: "Revenir au formulaire",
    },
    failed: {
      title: "Le message n’est pas parti.",
      text: "Votre texte est toujours là. Réessayez, ou envoyez-le depuis votre messagerie.",
      retry: "Réessayer",
      mail: "Ouvrir ma messagerie",
    },
    sent: {
      title: "Envoyé. Merci, {given}.",
      text: "Dmitrii vous répondra à {email}.",
    },
    mailSubject: "Celeste POS\u00a0: {topic}",
    mailLong:
      "Votre message est trop long pour un lien e-mail, alors le bouton le copie. Collez-le dans le message qui s’ouvre.",
    mailPaste: "(Collez votre message ici, il vient d’être copié.)",
    noscript: "Ce formulaire a besoin de JavaScript. Écrivez-moi directement\u00a0:",
    open: "Ouvrir le formulaire",
    close: "Fermer le formulaire",
    side: {
      email: "E-mail",
      linkedin: "LinkedIn",
      youtube: "YouTube",
      github: "GitHub",
      channel: "Chaîne Telegram",
      scan: "Scannez pour ouvrir la chaîne",
      chat: "Chat bientôt disponible",
      chatOpen: "Vous préférez discuter\u00a0?",
      telegram: "Telegram",
    },
  },
  privacy: {
    title: "Vos données.",
    lead: "Ce que ce site recueille, ce que votre navigateur garde et ce qui ne quitte jamais votre appareil, en termes simples.",
    updated: "Mis à jour le {date}",
    form: {
      title: "Le formulaire",
      text: [
        "Quand vous m’écrivez, le formulaire demande votre nom, votre adresse e-mail et votre message et, si vous le souhaitez, un deuxième prénom, une entreprise et un numéro de téléphone. Je ne m’en sers que pour une chose\u00a0: vous répondre.",
        "Pendant que vous écrivez, un brouillon reste dans cet onglet du navigateur, pour qu’il ne se perde pas si vous rechargez la page. Il disparaît quand vous fermez l’onglet.",
      ],
      stub: "Pour l’instant, le formulaire n’envoie rien de lui-même. Il propose d’ouvrir votre propre messagerie avec votre texte, et c’est vous qui envoyez ce message à {email}.",
      live: "Votre message passe par Formspree, un service de formulaires, jusqu’à ma boîte mail, et Formspree en garde une copie jusqu’à ce que je la supprime. Je le lis moi-même et ne m’en sers que pour vous répondre. Ni liste de diffusion, ni publicité.",
    },
    camera: {
      title: "La caméra",
      text: [
        "La caméra ne s’allume qu’en mode terminal, et seulement si vous l’autorisez. L’image est analysée directement dans votre navigateur pour trouver un visage et un sourire. Elle ne quitte jamais votre appareil, n’est ni enregistrée ni envoyée nulle part, et personne n’est reconnu.",
        "Le modèle qui repère le visage se charge depuis ce site, pas depuis un tiers. Fermez le mode terminal, et la caméra s’éteint.",
        "Après un paiement d’un sourire, le navigateur dessine un reçu. On n’y voit que la ligne de votre sourire, jamais votre visage, et l’image reste chez vous tant que vous ne la partagez pas vous-même.",
      ],
    },
    video: {
      title: "Vidéos",
      text: [
        "La vidéo de la page d’accueil est lue par YouTube, depuis youtube-nocookie.com. Elle ne se charge qu’une fois que vous appuyez sur lecture, et jusque-là, la page ne contacte pas YouTube. Dès que la lecture commence, ce sont les règles de YouTube qui s’appliquent.",
      ],
    },
    browser: {
      title: "Ce que garde votre navigateur",
      text: [
        "Votre choix de thème et l’option «\u00a0Moins d’animations\u00a0» restent dans votre navigateur jusqu’à ce que vous effaciez ses données.",
        "Quelques notes restent dans cet onglet uniquement et disparaissent à sa fermeture\u00a0: le brouillon du formulaire et l’endroit où vous en étiez, comme la photo ouverte dans la galerie.",
        "La page du terminal garde dans votre navigateur une copie d’elle-même, avec le modèle qui repère le visage, pour s’ouvrir sans connexion. Cette copie ne contient rien sur vous et disparaît quand vous effacez les données du site.",
        "Pas de cookies, pas de mesure d’audience, pas de publicité. Les polices viennent elles aussi de ce site.",
      ],
    },
    stats:
      "Ni cookies ni publicité. Cloudflare Web Analytics compte combien de fois une page est ouverte, sur quel type d’écran et en combien de temps elle se charge, sans cookies et sans suivre personne d’un site à l’autre. Les polices viennent aussi de ce site.",
    others: {
      title: "Autres sites",
      text: [
        "Les liens vers Telegram, YouTube, GitHub et LinkedIn ouvrent ces sites, où s’appliquent leurs propres règles de confidentialité.",
      ],
    },
    ask: {
      title: "Demandez-moi",
      text: "Pour savoir ce que je conserve à votre sujet, ou pour le faire effacer, écrivez à {email}.",
    },
  },
  notFound: {
    title: "Rien ici.",
    text: "Il n’y a pas de page à cette adresse. Une ligne plate veut dire non.",
    home: "Retour à l’accueil",
  },
} satisfies Dictionary;

export default dict;
