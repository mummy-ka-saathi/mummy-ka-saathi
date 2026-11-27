/*
 * Mummy ka Saathi - the screen.
 *
 * One big microphone button. She taps it, speaks in Hindi or Hinglish,
 * and hears + reads one calm answer. Nothing is stored and nothing is sent
 * to our own server. (The browser's own speech service turns voice into text.)
 *
 * Handles the real-life problems from the brief:
 *   - noise / unclear audio  -> asks her to repeat, never guesses
 *   - doubtful recognition   -> shows what it heard and asks "Haan / Nahi"
 *   - mixed Hindi + English  -> recognised as Hindi, English words still match
 *   - no mic / unsupported   -> typing box and sample questions still work
 */
(function () {
  "use strict";

  var Engine = window.MKSEngine;
  var Data = window.MKSData;

  var $ = function (id) { return document.getElementById(id); };
  var micBtn = $("mic");
  var statusEl = $("status");
  var heardEl = $("heard");
  var confirmBox = $("confirm");
  var answerBox = $("answer");
  var typeForm = $("type-form");
  var typeInput = $("type-input");
  var samplesEl = $("samples");
  var noteEl = $("note");

  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  var recognition = null;
  var listening = false;
  var lastSpeech = "";
  var pendingText = "";
  var gotResult = false;

  var CONFIDENCE_OK = 0.75; // below this we ask her to confirm what we heard

  // ---------- small helpers ----------
  function setStatus(text, mode) {
    statusEl.textContent = text;
    statusEl.className = "status" + (mode ? " " + mode : "");
  }

  function clearAnswer() {
    answerBox.innerHTML = "";
    answerBox.hidden = true;
  }

  function clearConfirm() {
    confirmBox.innerHTML = "";
    confirmBox.hidden = true;
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }

  // ---------- speaking the answer aloud ----------
  function findHindiVoice() {
    if (!("speechSynthesis" in window)) return null;
    var voices = window.speechSynthesis.getVoices();
    for (var i = 0; i < voices.length; i++) {
      if (voices[i].lang && voices[i].lang.toLowerCase().indexOf("hi") === 0) return voices[i];
    }
    return null;
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) {
      noteEl.textContent = "इस फ़ोन में आवाज़ नहीं चल रही, कृपया लिखा हुआ जवाब पढ़िए।";
      return;
    }
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "hi-IN";
    u.rate = 0.92; // a little slower so a tired mother can follow
    var v = findHindiVoice();
    if (v) {
      u.voice = v;
      noteEl.textContent = "";
    } else {
      noteEl.textContent = "इस डिवाइस में हिंदी आवाज़ नहीं मिली, कृपया लिखा हुआ जवाब पढ़िए।";
    }
    lastSpeech = text;
    window.speechSynthesis.speak(u);
  }

  function stopSpeaking() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  // ---------- showing the answer ----------
  function section(title, body, cls) {
    var box = el("div", "card " + (cls || ""));
    box.appendChild(el("h3", "", title));
    box.appendChild(el("p", "", body));
    return box;
  }

  function showAnswer(a) {
    clearConfirm();
    answerBox.innerHTML = "";
    answerBox.hidden = false;
    answerBox.className = "answer" + (a.emergency ? " emergency" : "");

    answerBox.appendChild(section("आप अकेली नहीं हैं", a.support, "support"));
    answerBox.appendChild(section(a.emergency ? "अभी यह कीजिए" : "अभी एक काम करके देखिए", a.step, "step"));
    if (a.activity) {
      answerBox.appendChild(section("10 मिनट का घर का खेल", a.activity, "activity"));
    }
    if (a.family) {
      answerBox.appendChild(section("घर वालों से कहने के लिए", a.family, "family"));
    }
    answerBox.appendChild(section("डॉक्टर के पास कब जाएँ", a.doctor, "doctor"));

    var actions = el("div", "actions");
    var again = el("button", "ghost", "🔊 दोबारा सुनिए");
    again.type = "button";
    again.addEventListener("click", function () { speak(lastSpeech); });
    var next = el("button", "ghost", "नया सवाल पूछिए");
    next.type = "button";
    next.addEventListener("click", resetScreen);
    actions.appendChild(again);
    actions.appendChild(next);
    answerBox.appendChild(actions);

    answerBox.appendChild(
      el("p", "disclaimer", "मैं डॉक्टर नहीं हूँ। मैं दवाई या खुराक नहीं बताती। सेहत की चिंता हो तो डॉक्टर से मिलिए।")
    );

    setStatus("जवाब तैयार है", "done");
    speak(Engine.toSpeech(a));
    answerBox.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function answerFor(text) {
    heardEl.textContent = "आपका सवाल: " + text;
    heardEl.hidden = false;
    showAnswer(Engine.answer(text));
  }

  // ---------- "did you mean this?" for doubtful recognition ----------
  function askToConfirm(text) {
    pendingText = text;
    clearAnswer();
    confirmBox.innerHTML = "";
    confirmBox.hidden = false;
    confirmBox.appendChild(el("p", "q", "क्या आप यह पूछना चाहती थीं?"));
    confirmBox.appendChild(el("p", "heard-text", "“" + text + "”"));
    var row = el("div", "actions");
    var yes = el("button", "primary", "हाँ");
    yes.type = "button";
    yes.addEventListener("click", function () { answerFor(pendingText); });
    var no = el("button", "ghost", "नहीं, दोबारा बोलूँगी");
    no.type = "button";
    no.addEventListener("click", function () {
      clearConfirm();
      setStatus("ठीक है, माइक दबाकर फिर बोलिए", "");
    });
    row.appendChild(yes);
    row.appendChild(no);
    confirmBox.appendChild(row);
    setStatus("क्या मैंने सही सुना?", "");
  }

  // ---------- listening ----------
  function resetScreen() {
    stopSpeaking();
    clearAnswer();
    clearConfirm();
    heardEl.hidden = true;
    heardEl.textContent = "";
    noteEl.textContent = "";
    setStatus("बोलने के लिए माइक दबाइए", "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setListening(on) {
    listening = on;
    micBtn.classList.toggle("listening", on);
    micBtn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function handleError(code) {
    setListening(false);
    if (code === "no-speech") {
      setStatus("मुझे ठीक से सुनाई नहीं दिया, क्या आप दोबारा बोल सकती हैं?", "warn");
    } else if (code === "not-allowed" || code === "service-not-allowed") {
      setStatus("माइक की अनुमति नहीं मिली। नीचे लिखकर भी पूछ सकती हैं।", "warn");
    } else if (code === "audio-capture") {
      setStatus("माइक नहीं मिला। नीचे लिखकर पूछिए।", "warn");
    } else if (code === "network") {
      setStatus("इंटरनेट में दिक्कत है। नीचे लिखकर पूछिए या दोबारा कोशिश कीजिए।", "warn");
    } else if (code !== "aborted") {
      setStatus("कुछ गड़बड़ हो गई। कृपया दोबारा बोलिए।", "warn");
    }
  }

  function setupRecognition() {
    if (!SpeechRecognition) return false;
    recognition = new SpeechRecognition();
    recognition.lang = "hi-IN"; // Hindi; English words mixed in are still picked up
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = function () {
      gotResult = false;
      setListening(true);
      setStatus("सुन रही हूँ… बोलिए", "listening");
    };

    recognition.onresult = function (event) {
      var result = event.results[event.results.length - 1];
      var text = result[0].transcript.trim();
      if (!result.isFinal) {
        heardEl.hidden = false;
        heardEl.textContent = text;
        return;
      }
      gotResult = true;
      var confidence = result[0].confidence;
      if (!text) {
        handleError("no-speech");
      } else if (typeof confidence === "number" && confidence > 0 && confidence < CONFIDENCE_OK) {
        heardEl.textContent = "आपने कहा: " + text;
        askToConfirm(text);
      } else {
        answerFor(text);
      }
    };

    recognition.onerror = function (event) { handleError(event.error); };

    recognition.onend = function () {
      var wasListening = listening;
      setListening(false);
      // Ended without any words: very likely noise, so ask again instead of guessing.
      if (wasListening && !gotResult && statusEl.className.indexOf("warn") === -1) {
        handleError("no-speech");
      }
    };
    return true;
  }

  function toggleMic() {
    stopSpeaking();
    if (!recognition) return;
    if (listening) {
      recognition.stop();
      return;
    }
    clearAnswer();
    clearConfirm();
    try {
      recognition.start();
    } catch (err) {
      // start() throws if it is already running; ignore and reset
      setListening(false);
    }
  }

  // ---------- typing and sample questions (works without a microphone) ----------
  function buildSamples() {
    Data.SAMPLES.forEach(function (text) {
      var b = el("button", "chip", text);
      b.type = "button";
      b.addEventListener("click", function () { answerFor(text); });
      samplesEl.appendChild(b);
    });
  }

  typeForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var text = typeInput.value.trim();
    if (!text) return;
    typeInput.value = "";
    answerFor(text);
  });

  // ---------- start ----------
  function init() {
    buildSamples();
    if (setupRecognition()) {
      micBtn.addEventListener("click", toggleMic);
      setStatus("बोलने के लिए माइक दबाइए", "");
    } else {
      micBtn.disabled = true;
      setStatus("इस ब्राउज़र में बोलकर पूछना नहीं चलता। Chrome में खोलिए, या नीचे लिखिए।", "warn");
    }
    if ("speechSynthesis" in window) {
      // voices load late in some browsers
      window.speechSynthesis.onvoiceschanged = function () {};
    }
  }

  init();
})();
