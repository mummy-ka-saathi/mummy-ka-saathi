# Mummy ka Saathi (मम्मी का साथी)

A voice-first helper for mothers of babies and young children in India.
She taps one microphone button, speaks in Hindi or Hinglish, and gets one calm answer:
a support line, one clear step to try now, and when to see a doctor.

Built for the Scaler x Wispr Flow "India Runs on Voice" hackathon, Round 2 prototype.

## Run it

```
docker compose up
```

Open http://localhost:8080 in Chrome or Edge and allow the microphone.
No secret keys are needed. Nothing is stored.

(Without Docker you can also just open `app/index.html` in Chrome.)

## What the prototype does

- One big microphone button, Hindi/Hinglish speech input (the browser's speech service)
- Answer shown as text and read aloud in Hindi
- Every answer: support line, one step, doctor line; optional line for family pressure; optional 10-minute home activity instead of a screen
- Emergency words (breathing trouble, seizure, unconscious, very high fever) are checked first and send her straight to a doctor or hospital
- Noise and unclear audio: asks her to repeat, does not guess
- Doubtful recognition: shows what it heard and asks "Haan / Nahi"
- No microphone or unsupported browser: sample questions and a typing box still work

## Safety rules

- It is not a doctor. It never suggests medicines or doses.
- Every health answer ends with a doctor or lactation consultant line.
- No photos, names or personal details are asked for or stored.

## How the answers work

For this prototype the answers are written once by a person and chosen by keyword
matching (`app/data.js`, `app/engine.js`). This is deliberate: it needs no API key
and health answers stay predictable. A language model can be added later behind the
same answer pattern, after a doctor or lactation consultant reviews the content.

## Files

- `app/index.html`, `app/style.css`: the screen
- `app/app.js`: microphone, speaking, noise and confirmation handling
- `app/engine.js`: chooses the answer
- `app/data.js`: the written answers and keywords
- `docker-compose.yml`: starts the app with one command

## Honest note on how it was made

Planned and written with an AI assistant (Claude) guided by the builder, who supplied the
idea, the lived experience behind it, and the decisions on safety and wording.
