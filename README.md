# Mummy ka Saathi (मम्मी का साथी)

A voice-first helper for mothers of babies and young children in India.
She taps one microphone button, speaks in Hindi or Hinglish, and gets one calm answer:
a support line, one clear step to try now, and when to see a doctor.

Built for the Scaler x Wispr Flow "India Runs on Voice" hackathon, Round 2 prototype.

**Live demo:** https://mummy-ka-saathi.github.io/mummy-ka-saathi/app/ (open in Chrome and allow the microphone)

## What four mothers told me

While building Mummy ka Saathi, I spoke to four mothers I know (names withheld). Much of what they said was similar. Here are two examples, translated from Hindi and lightly shortened:

"We get tired, both physically and mentally. Sometimes even the children's father does not support us, and we become very irritable."

"With two children, the elder one grows up before their time. Because of work we cannot give the children enough time, we get irritable, we often shout at the elder child, and we feel guilty afterwards."

Mummy ka Saathi is built for these moments: a calm step for the mother, words to say to the family, and help with the elder child.

One mother, who had never used an AI app, also told me (translated from Hindi): "What fun is there in an app? Talking face to face is more enjoyable." She is right. Mummy ka Saathi does not replace people. It is for the moments when no one is around, and it points to a doctor, a lactation consultant or a helpline when it matters.

I also asked a mother I know to try the app. Her feedback, translated from Hindi: "The app is very good and answers my questions correctly, but it only answers the topics that are already written in it." She is right. This is a prototype with 18 written topics. Adding more topics, with an expert checking the health answers, is the next step.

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
- 18 topics: fever, cough and cold, loose motions, vomiting, rash, a fall or injury, low milk, baby not feeding,
  honey and ghutti, vaccines, family pressure, the elder child, screens, a tired mother, sleep, crying, and two emergency topics
- Understands Hindi, Hinglish and English words, including English words that Chrome writes in Devanagari ("हाई फीवर")
- Every answer has the same calm shape: support line, one step, doctor line; optional line for family pressure;
  optional 10-minute home game instead of a screen
- **Age aware:** say "2 महीने का बच्चा" or tap an age. For example, a fever under 3 months becomes an emergency answer,
  the honey advice changes at 1 year, and games with a choking or water risk (chickpeas, water) are offered only when the child is old enough
- **Emergency first:** breathing trouble, choking, seizure, unconscious, very high fever, bleeding are checked before anything else
  and send her straight to a doctor or hospital (112)
- **A mother in distress** gets a kind answer and the Tele-MANAS helpline (14416, free, 24 hours)
- Noise and unclear audio: asks her to repeat, does not guess
- Doubtful recognition: shows what it heard and asks "Haan / Nahi"
- A wrongly heard word: "फिर से बोलिए" (one tap) or "सुधारिए" (fix the text and ask again)
- No microphone or unsupported browser: sample questions and a typing box still work
- Made for phones: one column, big buttons, large text

## Works on

Voice input works in Chrome on Windows, Mac and Android. On iPhone Safari and Firefox the voice button may not work;
the sample questions and typing box still do.

## Safety rules

- It is not a doctor. It never suggests medicines or doses.
- Every health answer ends with a doctor or lactation consultant line.
- No photos, names or personal details are asked for or stored.

## How the answers work

For this prototype the answers are written once by a person and chosen by keyword
matching (`app/data.js`, `app/engine.js`). This is deliberate: it needs no API key
and health answers stay predictable. The prototype only knows the topics written in `data.js`;
anything else gets a gentle "please say it once more" answer. A language model can be added later behind the
same answer pattern, after a doctor or lactation consultant reviews the content.
The answers in this prototype have not been reviewed by a doctor yet and must be before real use.

## Files

- `app/index.html`, `app/style.css`: the screen
- `app/app.js`: microphone, speaking, noise, confirmation and age handling
- `app/engine.js`: chooses the answer, reads the child's age from speech
- `app/data.js`: the written answers, keywords and age rules
- `docker-compose.yml`: starts the app with one command

## Honest note on how it was made

Planned and written with an AI assistant (Claude) guided by the builder, who supplied the
idea, the lived experience behind it, and the decisions on safety and wording.
