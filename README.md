<!--
  PLACEHOLDERS: the addresses of YouTube, Telegram and LinkedIn are set once, at the very bottom of
  this file. Put the real ones there and every badge and link on the page follows.
-->

<picture>
  <source media="(prefers-color-scheme: light)" srcset="assets/celeste-banner-light.gif">
  <img src="assets/celeste-banner-dark.gif" alt="Celeste POS: a capybara in a face-scan frame. Face payment for Android POS, pay with a smile" width="100%">
</picture>

<div align="center">

# Celeste POS

**Pay with a smile.**
No card, no phone, no PIN: look at the terminal, smile, and the payment goes through.

[![YouTube](https://img.shields.io/badge/YouTube-watch-1B1464?style=for-the-badge&logo=youtube&logoColor=white)][youtube]
[![Telegram](https://img.shields.io/badge/Telegram-follow-0073BA?style=for-the-badge&logo=telegram&logoColor=white)][telegram]
[![LinkedIn](https://img.shields.io/badge/LinkedIn-connect-4F95E6?style=for-the-badge)][linkedin]

[How it works](#how-it-works) · [Under the hood](#under-the-hood) · [What is here](#what-is-in-this-repository) · [Downloads](downloads/) · [Contact](#contact)

</div>

---

Celeste POS is biometric checkout for ordinary Android payment terminals. The cashier enters the
amount, the customer looks at the camera and smiles to confirm. The server recognizes the face, checks
that a live person is standing there, and only then asks the bank.

It is built by one independent developer in Montevideo, Uruguay.

> [!NOTE]
> **Where it stands, December 2026.** A working prototype: real terminals, a real server, and a bank
> **simulator** in place of a bank. No real money moves yet, and the project is non-commercial at this
> stage.

## How it works

<img src="assets/payment-flow.jpg" alt="Payment in five steps: the cashier enters the amount, the terminal takes the best frame, the server checks liveness and finds the customer, the smile is confirmed by the server, the payment is approved" width="100%">

1. **Look.** The terminal finds the face and sends its best frame. Nothing is charged yet.
2. **Smile.** A smile is the customer's yes. The server compares it with the same person's calm face.
3. **Paid.** The bank answers, and the cashier sees the result.

<img src="assets/terminal-screens.jpg" alt="Four screens of the terminal app: look at the camera, move a little closer, paid, service unavailable" width="100%">

<div align="center"><sub>Screens of the terminal app, taken by its own interface tests. It speaks Spanish, English and Russian.</sub></div>

### Any doubt means no

| At the counter                       | What happens          |
| ------------------------------------ | --------------------- |
| A known customer, smiling            | Paid                  |
| A photo on a phone screen            | Not a live person     |
| A known face without a smile         | Not charged           |
| A smile, but not enough money        | Declined by the bank  |
| An error, a timeout, an unclear face | Not charged           |

In every case but the first one nothing is charged, and the customer simply pays another way.

### Turning it on

<img src="assets/enrollment-flow.jpg" alt="Enrollment in four steps: the bank cabinet passes the customer reference and consent, the webcam takes one live frame, the server checks liveness and duplicates, a pseudonymous face template is created" width="100%">

A customer links a face to an account once, with consent. The face becomes a template of 128 numbers
under a pseudonymous ID; the name stays in a different database. Deleting the person deletes the
template.

## Under the hood

<img src="assets/architecture.jpg" alt="Architecture: Android POS, bank cabinet and operators reach the gateway; NATS carries calls to biometric-worker, identity-service, audit-service and payment-adapter; data in PostgreSQL and Qdrant; payments go to the bank simulator now, card processing later" width="100%">

| Part      | Built with                                                                       |
| --------- | -------------------------------------------------------------------------------- |
| Terminal  | Kotlin, Jetpack Compose, CameraX, ONNX Runtime                                   |
| Server    | Rust and Tokio, seven services, mutual TLS between the terminal and the gateway   |
| Messaging | NATS JetStream with Protocol Buffers                                             |
| Data      | PostgreSQL with a hash-chained audit trail, Qdrant for face templates            |

The whole server fits a small machine: two CPU cores, 4 GB of memory, no graphics card.

## What is in this repository

This is the public side of the project. The source code of the product itself is private.

| Folder                     | What you find there                                                                                  |
| -------------------------- | ---------------------------------------------------------------------------------------------------- |
| [`website/`](website/)     | The Celeste website: Astro, nine languages, and a terminal you can try with your own camera          |
| [`studio/`](studio/)       | Films, music, sound design, 3D models and the emblem, all made by code                               |
| [`brand/`](brand/)         | The emblem, the 3D capybara, fonts and icons                                                         |
| [`downloads/`](downloads/) | Where to get ready-made builds                                                                       |
| `assets/`                  | The pictures of this page                                                                            |

<div align="center">
<img src="brand/mascot/celeste-mascot-turntable.gif" alt="The Celeste mascot, a blue 3D capybara, turning around" width="260">

<sub>The capybara is made by code too: <a href="studio/mascot/">studio/mascot</a>.</sub>
</div>

## Contact

Banks, payment companies, investors and curious people are welcome.

- Watch: [YouTube][youtube]
- Read: [Telegram channel][telegram] (in Russian)
- Write: [LinkedIn][linkedin]

## Licence

The contents are proprietary unless a folder says otherwise; third-party parts keep their own
licences. See [LICENSE.md](LICENSE.md).

<!-- PLACEHOLDERS: the only place where the addresses are set. -->

[youtube]: https://www.youtube.com/@celeste-pos
[telegram]: https://t.me/celeste_pos
[linkedin]: https://www.linkedin.com/in/dimbo1324/
