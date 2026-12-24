<picture>
  <source media="(prefers-color-scheme: light)" srcset="assets/celeste-banner-light.gif">
  <img src="assets/celeste-banner-dark.gif" alt="Celeste POS. Face payment for Android POS: pay with a smile" width="100%">
</picture>

<div align="center">

# Celeste POS

**Pay with a smile.**
No card, no phone, no PIN: look at the terminal, smile, and the payment goes through.

[![Website](https://img.shields.io/badge/Website-visit-FFC83D?style=for-the-badge&labelColor=12123F)][website]
[![YouTube](https://img.shields.io/badge/YouTube-watch-1B1464?style=for-the-badge&logo=youtube&logoColor=white)][youtube]
[![Telegram](https://img.shields.io/badge/Telegram-follow-0073BA?style=for-the-badge&logo=telegram&logoColor=white)][telegram]
[![LinkedIn](https://img.shields.io/badge/LinkedIn-connect-4F95E6?style=for-the-badge)][linkedin]

[One payment](#one-payment) · [Try to fool it](#try-to-fool-it) · [In numbers](#in-numbers) · [Under the hood](#under-the-hood) · [Made by code](#made-by-code) · [Contact](#contact)

</div>

---

You are at the counter with your hands full. The phone is at the bottom of the bag, the card is who
knows where. You look at the terminal and smile. Paid.

Celeste POS brings that to ordinary Android payment terminals. The server recognizes the face, makes
sure a live person is standing there, waits for the smile, and only then asks the bank.

<img src="assets/smile-line.svg" alt="A flat line means no. It bends into a smile, and the smile means yes" width="100%">

<div align="center"><sub>The whole idea in one line. Flat means no, curved means yes, and "no" is where every payment starts.</sub></div>

<br>

> [!NOTE]
> **Where it stands, December 2026.** A working prototype: real terminals, a real server, and a bank
> **simulator** in place of a bank. No real money moves yet, and the project is non-commercial at this
> stage.

## One payment

<img src="assets/payment-flow.jpg" alt="Payment in five steps: the cashier enters the amount, the terminal takes the best frame, the server checks liveness and finds the customer, the smile is confirmed by the server, the payment is approved" width="100%">

Between the amount and the word "Paid", the server has to answer three questions:

| | The question | How it is answered |
| --- | --- | --- |
| **1** | Is this a live person? | Two neural networks look at the face and at what surrounds it |
| **2** | Who is it? | The face is compared with the customers who signed up for this |
| **3** | Did they say yes? | The smile is measured against the same person's calm face, and has to hold |

Three times yes, and the bank is asked. One "no" or one "not sure", and nothing is charged.

<img src="assets/terminal-screens.jpg" alt="Four screens of the terminal app: look at the camera, move a little closer, paid, service unavailable" width="100%">

<div align="center"><sub>Screens of the terminal app, taken by its own interface tests. It speaks Spanish, English and Russian.</sub></div>

## Try to fool it

| You try                                  | The answer                                             |
| ---------------------------------------- | ------------------------------------------------------ |
| A photo of a customer on a phone screen  | Not a live person. Not charged                         |
| A glance at the camera, no smile         | Looking is not agreeing. Not charged                   |
| A face that looks like two customers     | Not sure who it is. Not charged                        |
| A smile, but not enough money            | The bank says no. Not charged                          |
| Pulling the plug on the server           | No answer is never a "Paid"                            |
| **Being yourself, and smiling**          | **Paid**                                               |

Whenever the answer is no, the customer simply pays another way. This is how the prototype is built to
decide, not a certificate: no independent lab has tested it yet.

## Turning it on

<img src="assets/enrollment-flow.jpg" alt="Enrollment in four steps: the bank cabinet passes the customer reference and consent, the webcam takes one live frame, the server checks liveness and duplicates, a pseudonymous face template is created" width="100%">

A customer links a face to an account once, with consent. The face becomes a template of 128 numbers
under a pseudonymous ID; the name stays in a different database. Deleting the person deletes the
template.

## In numbers

| | |
| ---: | --- |
| **7** | programs on the server, all in Go: five services, the operators' console, the database migrator |
| **~181,000** | lines of Go: the server, its tools and tests |
| **~53,000** | lines of Kotlin in the terminal app |
| **~19,500** | lines of TypeScript in the operators' console |
| **~1,700** | lines of Python that get the models ready |
| **2,100+** | tests in Go, 1,100+ more in Kotlin |
| **128** | numbers that a face turns into |
| **2 cores, 4 GB** | the test server, with no graphics card |
| **Android 10** | or newer is enough for the terminal |

<sub>Counted in the private source repository on 24 December 2026, tests included, without generated code and libraries.</sub>

## Under the hood

<img src="assets/architecture.jpg" alt="Architecture: Android POS, bank cabinet and operators reach the gateway; NATS carries calls to biometric-worker, identity-service, audit-service and payment-adapter; data in PostgreSQL and Qdrant; payments go to the bank simulator now, card processing later" width="100%">

| Part      | Built with                                                                       |
| --------- | -------------------------------------------------------------------------------- |
| Terminal  | Kotlin, Jetpack Compose, CameraX, ONNX Runtime                                   |
| Server    | Go, five services and a console, mutual TLS from the terminal to the gateway     |
| Console   | TypeScript, for the people who run the system                                    |
| Models    | Python fetches, checks and converts them before the server starts                |
| Messaging | NATS JetStream with Protocol Buffers                                             |
| Data      | PostgreSQL with a hash-chained audit trail, Qdrant for face templates            |

## Made by code

Not only the product. [The film about Celeste POS][film] is a program too: 6 minutes 20 seconds of
picture, 3D, an orchestral score, sound design and two synthetic hosts, with no timeline and no video
editor. Run the code again and you get the same film. The banner above and the emblem are drawn the same
way, and all of that code is open to read in [`studio/`](studio/).

## What is in this repository

This is the public side of the project. The source code of the product itself is private.

| Folder                     | What you find there                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| [`website/`](website/)     | The code of [the website][website]: Astro, nine languages, a terminal for your own camera   |
| [`studio/`](studio/)       | Films, music, sound design, voices, 3D and the emblem, all made by code                     |
| [`brand/`](brand/)         | The emblem, the mascot, fonts and icons                                                     |
| [`channels/`](channels/)   | Where the project speaks: YouTube, Telegram, LinkedIn, and how a post looks there           |
| [`downloads/`](downloads/) | Where ready-made builds will appear                                                         |
| `assets/`                  | The pictures of this page                                                                   |

## Short answers

<details>
<summary><b>Does it move real money?</b></summary>

Not yet. The terminals and the server are real, the bank is a simulator.
</details>

<details>
<summary><b>My face always looks like I am smiling. Will I pay by accident?</b></summary>

It is built not to let that happen. The smile is measured against your own calm face, not against an
average one, so what counts is the change.
</details>

<details>
<summary><b>Does it need a special camera?</b></summary>

No. It uses the ordinary front camera of an Android terminal.
</details>

<details>
<summary><b>Can I read the source code of the product?</b></summary>

No, it is private. The website and everything in the studio are here to read.
</details>

<details>
<summary><b>Why "Celeste"?</b></summary>

In Spanish, <i>celeste</i> is the blue of the sky. The project is made in Montevideo, under the flag
with those stripes.
</details>

## Contact

Celeste POS is built by a small team. Dmitrii Prikhodko, in Montevideo, Uruguay, is its chief architect
and the author of the idea. Banks, payment companies, investors and curious people are welcome.

- Visit: [celeste-pos.pages.dev][website], in nine languages
- Watch: [YouTube][youtube]
- Read: [Telegram channel][telegram] (in Russian)
- Write: [LinkedIn][linkedin]

## Licence

The contents are proprietary unless a folder says otherwise; third-party parts keep their own
licences. See [LICENSE.md](LICENSE.md).

<!-- The only place where the addresses are set: every badge and link above follows. -->

[website]: https://celeste-pos.pages.dev
[youtube]: https://www.youtube.com/@celeste-pos
[film]: https://www.youtube.com/watch?v=rZYQWTLAwzA
[telegram]: https://t.me/celeste_pos
[linkedin]: https://www.linkedin.com/in/dimbo1324/
