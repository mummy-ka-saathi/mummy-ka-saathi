/*
 * Mummy ka Saathi - the "brain" (no network, no keys).
 *
 * It takes what the mother said (Hindi / Hinglish text) and returns ONE answer
 * in the fixed pattern: support line + one step + doctor line (+ family line,
 * + a 10-minute home activity when it fits).
 *
 * Why rules instead of a live AI model for the prototype:
 *   - it must start with NO secret keys (hackathon rule)
 *   - health answers must be predictable and safe, so each one is written
 *     once by a person and never improvised
 */
(function (root) {
  "use strict";

  var D = typeof module !== "undefined" && module.exports ? require("./data.js") : root.MKSData;

  // Spoken Hindi often arrives with extra marks, so we clean the text first.
  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[​‌‍]/g, "")
      .replace(/[।.,!?;:"'()\-_/\\]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // Count how many of a topic's keywords appear in the sentence.
  // Longer keywords are worth more, so "doodh nahi pi" beats a stray "doodh".
  function score(topic, sentence) {
    var total = 0;
    for (var i = 0; i < topic.keywords.length; i++) {
      var kw = topic.keywords[i].toLowerCase();
      if (sentence.indexOf(kw) !== -1) {
        total += 1 + Math.min(kw.length, 12) / 12;
      }
    }
    return total;
  }

  // Pick the activity by a stable number so the same question gives the same answer.
  function pickActivity(sentence) {
    var n = 0;
    for (var i = 0; i < sentence.length; i++) n = (n + sentence.charCodeAt(i)) % 9973;
    return D.ACTIVITIES[n % D.ACTIVITIES.length];
  }

  function buildAnswer(topic, sentence) {
    var answer = {
      id: topic.id,
      emergency: !!topic.emergency,
      support: topic.support,
      step: topic.step,
      doctor: topic.doctor,
      family: topic.family || null,
      activity: null
    };
    if (topic.activity) answer.activity = pickActivity(sentence);
    return answer;
  }

  // Main entry point.
  function answer(text) {
    var sentence = normalize(text);
    if (sentence.length < 3) return buildAnswer(D.FALLBACK, sentence);

    // 1) Emergencies are always checked first. Safety before everything.
    for (var e = 0; e < D.TOPICS.length; e++) {
      var t = D.TOPICS[e];
      if (t.emergency && score(t, sentence) > 0) return buildAnswer(t, sentence);
    }

    // 2) Otherwise choose the best matching topic.
    var best = null;
    var bestScore = 0;
    for (var i = 0; i < D.TOPICS.length; i++) {
      var topic = D.TOPICS[i];
      if (topic.emergency) continue;
      var s = score(topic, sentence);
      // Family pressure is usually the background, not the main question,
      // so when another topic also matches, that one should lead.
      if (topic.id === "family_pressure") s = s * 0.5;
      if (s > bestScore) {
        best = topic;
        bestScore = s;
      }
    }
    if (!best) return buildAnswer(D.FALLBACK, sentence);

    var result = buildAnswer(best, sentence);

    // 3) If she also mentions family pressure, add the respectful family line
    //    from that topic, even when another topic won the main answer.
    if (!result.family) {
      for (var j = 0; j < D.TOPICS.length; j++) {
        var f = D.TOPICS[j];
        if (f.id === "family_pressure" && score(f, sentence) > 0) {
          result.family = f.family;
        }
      }
    }
    return result;
  }

  // Turn an answer into the words that are read aloud, in a calm order.
  function toSpeech(a) {
    var parts = [a.support, a.step];
    if (a.activity) parts.push("दस मिनट का खेल: " + a.activity);
    if (a.family) parts.push(a.family);
    parts.push(a.doctor);
    return parts.join(" ");
  }

  var api = { normalize: normalize, answer: answer, toSpeech: toSpeech };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.MKSEngine = api;
  }
})(typeof window !== "undefined" ? window : this);
