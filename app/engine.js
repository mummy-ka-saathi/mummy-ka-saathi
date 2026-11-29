/*
 * Mummy ka Saathi - the "brain" (no network, no keys).
 *
 * It takes what the mother said (Hindi / Hinglish / English words) and returns ONE answer
 * in the fixed pattern: support line + one step + doctor line (+ family line,
 * + a 10-minute home activity when it fits).
 *
 * It also listens for the child's age ("2 महीने का बच्चा", "teen saal ki beti") or uses
 * the age she tapped on screen, and changes the answer where age matters.
 *
 * Why rules instead of a live AI model for the prototype:
 *   - it must start with NO secret keys (hackathon rule)
 *   - health answers must be predictable and safe, so each one is written
 *     once by a person and never improvised
 */
(function (root) {
  "use strict";

  var D = typeof module !== "undefined" && module.exports ? require("./data.js") : root.MKSData;

  // One spelling for the same Hindi sound, so "साँस"/"सांस" and "बुख़ार"/"बुखार" match.
  // Punctuation becomes a space. Spaces are collapsed but NOT trimmed here, so a
  // keyword like " ulti " keeps its spaces and matches only the whole word.
  function squash(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFC")
      .replace(/़/g, "")
      .replace(/ँ/g, "ं")
      .replace(/[०-९]/g, function (d) { return String(d.charCodeAt(0) - 0x0966); })
      .replace(/[​‌‍]/g, "")
      .replace(/(\d)([a-zऀ-ॿ])/g, "$1 $2")
      .replace(/[।.,!?;:"'“”‘’()\-_/\\]/g, " ")
      .replace(/\s+/g, " ");
  }

  function normalize(text) {
    return squash(text).trim();
  }

  // Count how many of a topic's keywords appear in the sentence.
  // Longer keywords are worth more, so "doodh nahi pi" beats a stray "doodh".
  function score(topic, padded) {
    var total = 0;
    for (var i = 0; i < topic.keywords.length; i++) {
      var kw = squash(topic.keywords[i]);
      if (padded.indexOf(kw) !== -1) {
        total += 1 + Math.min(kw.trim().length, 12) / 12;
      }
    }
    return total;
  }

  // ---------- the child's age ----------
  var NUM = {
    ek: 1, one: 1, do: 2, two: 2, teen: 3, three: 3, char: 4, chaar: 4, four: 4, paanch: 5, panch: 5, five: 5,
    chhe: 6, chhah: 6, che: 6, six: 6, saat: 7, seven: 7, aath: 8, eight: 8, nau: 9, nine: 9, das: 10, ten: 10,
    gyarah: 11, eleven: 11, barah: 12, twelve: 12, dedh: 1.5, dhai: 2.5
  };
  "एक:1,दो:2,तीन:3,चार:4,पाँच:5,छह:6,छः:6,छे:6,सात:7,आठ:8,नौ:9,दस:10,ग्यारह:11,बारह:12,डेढ़:1.5,ढाई:2.5"
    .split(",").forEach(function (pair) {
      var kv = pair.split(":");
      NUM[squash(kv[0])] = parseFloat(kv[1]);
    });

  var UNIT = { mahine: 1, mahina: 1, mahino: 1, month: 1, months: 1, saal: 12, sal: 12, year: 12, years: 12, yr: 12, yrs: 12,
    din: 1 / 30, day: 1 / 30, days: 1 / 30, hafte: 7 / 30, hafta: 7 / 30, haphte: 7 / 30, week: 7 / 30, weeks: 7 / 30 };
  "महीने:1,महीना:1,माह:1,साल:12,वर्ष:12,दिन:0.0333,हफ्ते:0.2333,हफ्ता:0.2333"
    .split(",").forEach(function (pair) {
      var kv = pair.split(":");
      UNIT[squash(kv[0])] = parseFloat(kv[1]);
    });

  var AGE_TAGS = { ka: 1, ki: 1, ke: 1, old: 1, "का": 1, "की": 1, "के": 1 };
  var AGE_WORDS = { age: 1, umar: 1, umr: 1, "उम्र": 1, "आयु": 1 };

  // Finds ages like "2 mahine ka", "6 महीने के", "3 years old", "dedh saal ki", "umar 3 saal".
  // "2 din se bukhar" (a duration) and "main 28 saal ki hoon" (her own age) are NOT taken as the
  // child's age. If several ages are said, the youngest wins, because that is the careful choice.
  function parseAge(sentence) {
    var t = sentence.split(" ");
    var best = null;
    for (var i = 1; i < t.length; i++) {
      var factor = UNIT[t[i]];
      if (factor === undefined) continue;
      var num = /^\d+(\.\d+)?$/.test(t[i - 1]) ? parseFloat(t[i - 1]) : NUM[t[i - 1]];
      if (num === undefined) continue;
      var marked = AGE_TAGS[t[i + 1]] || AGE_WORDS[t[i - 2]] || AGE_WORDS[t[i - 3]];
      if (!marked) continue;
      var months = num * factor;
      if (months > 0 && months <= 144 && (best === null || months < best)) best = months;
    }
    return best;
  }

  function formatAge(m) {
    if (m < 1) return Math.max(1, Math.round(m * 30)) + " दिन";
    if (m < 24) return Math.round(m) + " महीने";
    var y = Math.round((m / 12) * 2) / 2;
    return (y === Math.floor(y) ? y : y.toFixed(1)) + " साल";
  }

  // What she said wins over what she tapped. No age at all is a normal case.
  function readAge(sentence, chip) {
    var spoken = parseAge(sentence);
    if (spoken !== null) return { months: spoken, label: formatAge(spoken) };
    if (chip && typeof chip.months === "number") return { months: chip.months, label: chip.label };
    return { months: null, label: null };
  }

  function inRange(rule, months) {
    if (months === null) return false;
    if (rule.maxMonths !== undefined && !(months < rule.maxMonths)) return false;
    if (rule.minMonths !== undefined && !(months >= rule.minMonths)) return false;
    return true;
  }

  // Pick the game by a stable number so the same question gives the same answer.
  // The game is for the older child, so a baby's age (under 1 year) counts as "age not known".
  // If the age is not known we never offer the games with a choking or water risk.
  function pickActivity(sentence, months) {
    var older = months !== null && months >= 12;
    var pool = D.ACTIVITIES.filter(function (a) {
      return older ? months >= a.minMonths : !a.askFirst;
    });
    var n = 0;
    for (var i = 0; i < sentence.length; i++) n = (n + sentence.charCodeAt(i)) % 9973;
    var a = pool[n % pool.length];
    return a.text + " ध्यान रखिए: " + a.care;
  }

  function buildAnswer(topic, sentence, age) {
    var answer = {
      id: topic.id,
      emergency: !!topic.emergency,
      support: topic.support,
      step: topic.step,
      doctor: topic.doctor,
      doctorTitle: topic.doctorTitle || null,
      family: topic.family || null,
      activity: null,
      ageLabel: age.label,
      askAge: false
    };
    var rules = topic.ageRules || [];
    for (var i = 0; i < rules.length; i++) {
      if (inRange(rules[i], age.months)) {
        if (rules[i].support) answer.support = rules[i].support;
        if (rules[i].step) answer.step = rules[i].step;
        if (rules[i].doctor) answer.doctor = rules[i].doctor;
        if (rules[i].emergency) answer.emergency = true;
        break;
      }
    }
    if (topic.activity && !answer.emergency) answer.activity = pickActivity(sentence, age.months);
    answer.askAge = !!topic.askAge && age.months === null;
    return answer;
  }

  // Main entry point. chipAge is the optional age she tapped: {label, months} or null.
  function answer(text, chipAge) {
    var sentence = normalize(text);
    var age = readAge(sentence, chipAge);
    if (sentence.length < 3) return buildAnswer(D.FALLBACK, sentence, age);
    var padded = " " + sentence + " ";

    // 1) Emergencies are always checked first. Safety before everything.
    for (var e = 0; e < D.TOPICS.length; e++) {
      var t = D.TOPICS[e];
      if (t.emergency && score(t, padded) > 0) return buildAnswer(t, sentence, age);
    }

    // 2) Otherwise choose the best matching topic.
    var best = null;
    var bestScore = 0;
    for (var i = 0; i < D.TOPICS.length; i++) {
      var topic = D.TOPICS[i];
      if (topic.emergency) continue;
      var s = score(topic, padded);
      // Family pressure is usually the background, not the main question,
      // so when another topic also matches, that one should lead.
      if (topic.id === "family_pressure") s = s * 0.5;
      if (s > bestScore) {
        best = topic;
        bestScore = s;
      }
    }
    if (!best) return buildAnswer(D.FALLBACK, sentence, age);

    var result = buildAnswer(best, sentence, age);

    // 3) If she also mentions family pressure, add the respectful family line
    //    from that topic, even when another topic won the main answer.
    if (!result.family) {
      for (var j = 0; j < D.TOPICS.length; j++) {
        var f = D.TOPICS[j];
        if (f.id === "family_pressure" && score(f, padded) > 0) {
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
    if (a.askAge) parts.push("बच्चे की उम्र बताइए, तो जवाब और सही होगा।");
    return parts.join(" ");
  }

  var api = { normalize: normalize, parseAge: parseAge, answer: answer, toSpeech: toSpeech };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.MKSEngine = api;
  }
})(typeof window !== "undefined" ? window : this);
