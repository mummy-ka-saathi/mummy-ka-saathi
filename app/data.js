/*
 * Mummy ka Saathi - knowledge base
 * Every answer has the same shape so the mother always hears the same calm pattern:
 *   support  -> one warm line ("aap akeli nahi hain")
 *   step     -> ONE clear thing to try right now
 *   doctor   -> when to see a doctor / lactation consultant
 *   family   -> (optional) a respectful line for family pressure
 *   activity -> (optional) a 10-minute home activity instead of a screen
 *
 * Safety rules baked into the data:
 *   - no medicines, no doses, no home remedies for illness
 *   - every health topic ends with a doctor line
 *   - emergency topics are checked first and send her straight to a doctor/hospital
 *   - answers can change with the child's age (ageRules). Games with a choking or
 *     water risk are offered only when the child's age is known and old enough.
 *
 * Keywords are written in Devanagari AND Roman (Hinglish), and also the way Chrome
 * writes English words in Hindi mode ("हाई फीवर"), because mothers speak mixed.
 * They are matched as lowercase substrings. A keyword with spaces around it
 * (" ulti ") matches only the whole word.
 */
(function (root) {
  "use strict";

  // Home games for the 10-minute "instead of a screen" card.
  //   minMonths : youngest age the game suits
  //   askFirst  : choking or water risk, so it is offered ONLY when age is known and old enough
  //   care      : one safety sentence, shown and read out together with the game
  var ACTIVITIES = [
    {
      minMonths: 12,
      text: "घर की 4-5 कटोरियाँ और उनके ढक्कन अलग-अलग रखिए। बच्चे से कहिए, \"इस कटोरी का ढक्कन ढूँढो।\" इससे छोटा-बड़ा और आकार सीखते हैं।",
      care: "बच्चा आपकी नज़र के सामने खेले और टूटने वाली चीज़ें हटा दीजिए।"
    },
    {
      minMonths: 12,
      text: "घर के सॉक्स की जोड़ी मिलाने का खेल खेलिए। सारे सॉक्स एक ढेर में डालिए और बच्चे से जोड़ी ढूँढने को कहिए। 10 मिनट में हो जाएगा।",
      care: "बच्चा सॉक्स मुँह में न डाले, इसके लिए आप साथ बैठिए।"
    },
    {
      minMonths: 18,
      text: "घर की चप्पलों को छोटी से बड़ी लाइन में लगवाइए। फिर पूछिए, \"ये किसकी चप्पल है, मम्मी की या पापा की?\"",
      care: "साफ़ चप्पलें लीजिए और खेल के बाद बच्चे के हाथ धुलवाइए।"
    },
    {
      minMonths: 36,
      askFirst: true,
      text: "दो कटोरियों में चने गिनने का खेल खेलिए। एक-एक चना उठाकर साथ में गिनिए, 1 से 10 तक।",
      care: "चने मुँह या नाक में जाकर अटक सकते हैं, इसलिए आप पूरे समय साथ बैठिए। बच्चा चीज़ें मुँह में डालता हो तो चने की जगह कटोरी-चम्मच जैसी बड़ी चीज़ें गिनिए।"
    },
    {
      minMonths: 24,
      askFirst: true,
      text: "एक बर्तन में थोड़ा-सा पानी रखिए और घर की बड़ी चीज़ें (चम्मच, कटोरी, चप्पल) डालकर देखिए, कौन डूबेगा और कौन तैरेगा। बच्चे से पहले अंदाज़ा लगवाइए।",
      care: "बच्चे को एक पल भी अकेला मत छोड़िए, मुँह में जाने लायक छोटी चीज़ें मत लीजिए और खेल के बाद पानी तुरंत फेंक दीजिए।"
    }
  ];

  // The child's age is optional. "months" is the LOW end of the range, so answers stay on the careful side.
  var AGES = [
    { label: "0–3 माह", months: 0 },
    { label: "3–12 माह", months: 3 },
    { label: "1–2 साल", months: 12 },
    { label: "2–3 साल", months: 24 },
    { label: "3+ साल", months: 36 }
  ];

  var TOPICS = [
    {
      id: "emergency",
      emergency: true,
      keywords: [
        // Hinglish (Roman letters)
        "saans nahi", "sans nahi", "saans lene", "sans lene", "saans ruk", "saans phool", "dum ghut", "gala ghut",
        "gale me atak", "gale mein atak", "gale me phans", "gale mein phans", "gale me kuch", "gale mein kuch",
        "atak gaya", "atak gayi", "nigal liya", "nigal li",
        "behosh", "neela pad", "nila pad", "neele pad", "nile pad", "hont neele", "daura", "jhatke",
        "fits aa", "fits pad", "fit aa", "fit pad", "tez bukhar", "bahut bukhar", "tez fever", "bahut fever",
        "khoon", "ulti ruk", "bahut sust", "uth nahi raha", "uth nahi rahi", "hanf raha", "hanf rahi",
        // English
        "difficulty breathing", "difficulty in breathing", "trouble breathing", "breathing problem",
        "breathing difficulty", "not breathing", "can't breathe", "cant breathe", "cannot breathe",
        "unable to breathe", "breathless", "gasping", "seizure", "convulsion", "unconscious", "not waking",
        "won't wake", "wont wake", "unresponsive", "turning blue", "blue lips", "choking", "choked",
        "swallowed", "high fever", "very high fever", "bleeding",
        // Hindi (Devanagari)
        "साँस नहीं", "सांस नहीं", "सांस लेने", "साँस लेने", "सांस रुक", "साँस रुक", "सांस फूल", "साँस फूल",
        "दम घुट", "गला घुट", "गले में अटक", "गले में फँस", "गले में कुछ", "अटक गया", "अटक गई",
        "निगल लिया", "निगल ली", "बेहोश", "नीला पड़", "नीले पड़", "नीला हो", "नीले हो", "होंठ नीले",
        "दौरा", "झटके", "तेज बुखार", "तेज़ बुखार", "बहुत बुखार", "खून", "लगातार उल्टी", "बहुत सुस्त",
        "उठ नहीं रहा", "उठ नहीं रही", "हाँफ", "हांफ",
        // English words as Chrome writes them in Hindi mode
        "ब्रीदिंग", "डिफिकल्टी", "सीज़र", "सीजर", "कन्वल्शन", "फिट्स", "फिट आ", "अनकॉन्शियस",
        "चोकिंग", "चोक हो", "हाई फीवर", "तेज फीवर", "तेज़ फीवर", "बहुत फीवर", "ब्लीडिंग"
      ],
      support: "आप घबराइए मत, पर इसे इंतज़ार करने वाली बात न समझिए।",
      step: "अभी सबसे पहले अपने बच्चों के डॉक्टर के पास या नज़दीकी अस्पताल जाइए, या किसी को साथ बुलाइए।",
      doctor: "यह इमरजेंसी हो सकती है। घर पर कुछ आज़माने में समय मत लगाइए, तुरंत डॉक्टर या अस्पताल जाइए। ज़रूरत हो तो 112 पर फ़ोन कीजिए।"
    },
    {
      id: "mother_crisis",
      emergency: true,
      keywords: [
        "jeene ka man nahi", "jeene ka mann nahi", "jine ka man nahi", "jeena nahi chahti", "jeena mushkil",
        "mar jana chahti", "mar jaana chahti", "mar jaun", "marna chahti", "suicide", "khud ko khatam",
        "khud ko nuksan", "aatmhatya", "jaan de dun", "jaan dena chahti",
        "जीने का मन नहीं", "जीना नहीं चाहती", "जीना मुश्किल", "मर जाना चाहती", "मर जाऊं", "मरना चाहती",
        "सुसाइड", "खुद को खत्म", "खुद को नुकसान", "आत्महत्या", "जान दे दूं", "जान देना चाहती"
      ],
      support: "आप जो महसूस कर रही हैं, वह बहुत भारी है। आप अकेली नहीं हैं, और इसमें मदद मिल सकती है।",
      step: "अभी किसी भरोसे के इंसान को अपने पास बुलाइए, जैसे पति, माँ या कोई दोस्त। बच्चे को सुरक्षित जगह रखकर किसी के साथ रहिए।",
      doctorTitle: "अभी किसी से बात कीजिए",
      doctor: "Tele-MANAS पर 14416 नंबर पर मुफ़्त बात कीजिए, यह 24 घंटे चलता है। जान को ख़तरा लगे तो 112 पर फ़ोन कीजिए या पास के अस्पताल जाइए।"
    },
    {
      id: "fever",
      askAge: true,
      keywords: ["bukhar", "bukhaar", "बुखार", "बुख़ार", "fever", "फीवर", "temperature", "टेम्परेचर", "garam hai", "गरम है", "तापमान"],
      support: "बच्चे को बुखार हो तो घबराना स्वाभाविक है। आप सही समय पर पूछ रही हैं।",
      step: "बच्चे को हल्के कपड़े पहनाइए, दूध पिलाते रहिए (छह महीने से बड़ा हो तो पानी भी थोड़ा-थोड़ा) और थर्मामीटर से बुखार नापकर रखिए।",
      doctor: "तीन महीने से छोटे बच्चे को बुखार हो तो तुरंत डॉक्टर के पास जाइए। बड़े बच्चों में भी डॉक्टर को दिखाइए। अपने आप कोई दवाई मत दीजिए।",
      ageRules: [
        {
          maxMonths: 3,
          emergency: true,
          support: "आप घबराइए मत, पर तीन महीने से छोटे बच्चे का बुखार इंतज़ार करने वाली बात नहीं है।",
          step: "अभी बच्चे के डॉक्टर के पास या नज़दीकी अस्पताल जाइए, या किसी को साथ बुला लीजिए।",
          doctor: "तीन महीने से छोटे बच्चे को बुखार हो तो तुरंत डॉक्टर को दिखाना ज़रूरी है। घर पर कुछ आज़माने में समय मत लगाइए और अपने आप कोई दवाई मत दीजिए।"
        }
      ]
    },
    {
      id: "cough_cold",
      askAge: true,
      keywords: ["khansi", "khasi", "sardi", "jukam", "zukam", "naak band", "naak beh", " cough ", " cold ", "खांसी", "खाँसी", "सर्दी", "जुकाम", "ज़ुकाम", "नाक बंद", "नाक बह", "कफ"],
      support: "बच्चे को खाँसी-ज़ुकाम हो तो फ़िक्र होना स्वाभाविक है। आप सही समय पर पूछ रही हैं।",
      step: "बच्चे को सीधा गोद में पकड़िए, कमरा साफ़ और हवादार रखिए और दूध पिलाते रहिए (छह महीने से बड़ा हो तो पानी भी थोड़ा-थोड़ा)।",
      doctor: "साँस तेज़ चल रही हो, पसलियाँ अंदर धँस रही हों, बुखार हो या बच्चा दूध न पी रहा हो, तो तुरंत डॉक्टर को दिखाइए। अपने आप कोई दवाई मत दीजिए।",
      ageRules: [
        {
          maxMonths: 3,
          doctor: "तीन महीने से छोटे बच्चे को खाँसी-ज़ुकाम हो तो भी आज ही डॉक्टर को दिखाइए। अपने आप कोई दवाई मत दीजिए।"
        }
      ]
    },
    {
      id: "loose_motions",
      askAge: true,
      keywords: ["dast", "loose motion", "potty patli", "patli potty", "paani jaisi potty", "pani jaisi potty", "diarrhea", "diarrhoea", "दस्त", "लूज़ मोशन", "लूज मोशन", "पतली पॉटी", "पॉटी पतली", "पानी जैसी पॉटी", "डायरिया"],
      support: "बच्चे को दस्त हों तो घबराना स्वाभाविक है। आप अकेली नहीं हैं।",
      step: "बच्चे को दूध थोड़ा-थोड़ा बार-बार पिलाइए (छह महीने से बड़े को साफ़ पानी भी) और गिनकर रखिए कि कितनी बार पॉटी हुई।",
      doctor: "पेशाब बहुत कम हो, बच्चा बहुत सुस्त हो, पॉटी में खून हो या बार-बार उल्टी हो, तो तुरंत डॉक्टर को दिखाइए। अपने आप कोई दवाई मत दीजिए।",
      ageRules: [
        {
          maxMonths: 6,
          doctor: "छह महीने से छोटे बच्चे को दस्त हों तो आज ही डॉक्टर को दिखाइए। अपने आप कोई दवाई मत दीजिए।"
        }
      ]
    },
    {
      id: "vomiting",
      askAge: true,
      keywords: [" ulti ", "vomit", "उल्टी", "उलटी", "वोमिट", "वॉमिट"],
      support: "बच्चे को उल्टी हो तो डर लगना स्वाभाविक है। आप सही समय पर पूछ रही हैं।",
      step: "बच्चे को सीधा बैठाइए या करवट से लिटाइए और थोड़ी-थोड़ी देर में थोड़ा-थोड़ा दूध पिलाइए (छह महीने से बड़े को पानी भी)।",
      doctor: "उल्टी में हरा रंग या खून हो, बच्चा बहुत सुस्त हो, पेट बहुत फूला हो या कई घंटे से कुछ न पिया हो, तो तुरंत डॉक्टर को दिखाइए। अपने आप कोई दवाई मत दीजिए।"
    },
    {
      id: "rash",
      askAge: true,
      keywords: ["daane", " dane ", " rash ", "chakatte", "lal nishan", "दाने", "रैश", "रेश", "चकत्ते", "लाल निशान"],
      support: "बच्चे की त्वचा पर दाने देखकर चिंता होना स्वाभाविक है।",
      step: "उस जगह को साफ़ और सूखा रखिए, बच्चे को ढीले सूती कपड़े पहनाइए और देखिए कि दाने बढ़ रहे हैं या नहीं।",
      doctor: "दानों के साथ बुखार हो, दाने तेज़ी से फैल रहे हों या बच्चा बहुत सुस्त हो, तो तुरंत डॉक्टर को दिखाइए। अपने आप कोई दवाई या क्रीम मत लगाइए।"
    },
    {
      id: "fall_injury",
      keywords: ["gir gaya", "gir gayi", "gir pada", "gir padi", "sar par chot", "sir par chot", "chot lag", "fell down", "fell off", "head injury", "गिर गया", "गिर गई", "गिर पड़ा", "गिर पड़ी", "सिर पर चोट", "सर पर चोट", "चोट लग"],
      support: "बच्चे के गिरने पर डर लगना स्वाभाविक है। एक गहरी साँस लीजिए, आप सँभाल लेंगी।",
      step: "बच्चे को गोद में लेकर शांत कीजिए और देखिए कि वह होश में है, ठीक से रो रहा है और हाथ-पैर सामान्य तरह से हिला रहा है।",
      doctor: "सिर पर चोट लगी हो और उल्टी हो, बहुत नींद आए, बच्चा बेहोश लगे, खून बहे या अजीब बर्ताव करे, तो तुरंत अस्पताल जाइए।"
    },
    {
      id: "low_milk",
      keywords: [
        "doodh kam", "dudh kam", "doodh nahi ban", "dudh nahi ban", "milk nahi", "milk kam", "low milk",
        "lactation", "latch", "stanpan", "breastfeed", "breast feed", "feeding problem", "feed kaise",
        "milk supply", "breast milk", "milk nahi aa", "dudh nahi aa", "doodh nahi aa", "doodh nahi utar", "dudh nahi utar",
        "दूध कम", "दूध नहीं बन", "दूध नही बन", "स्तनपान", "लैक्टेशन", "लैच", "ब्रेस्टफीड", "फीडिंग",
        "मिल्क सप्लाई", "ब्रेस्ट मिल्क", "मिल्क कम", "मिल्क नहीं बन", "दूध नहीं आ", "दूध नहीं उतर"
      ],
      support: "आप अकेली नहीं हैं। बहुत सी माओं को शुरू में दूध पिलाने में यही दिक्कत आती है, और इसमें मदद मिल सकती है।",
      step: "बच्चे को अपने पास सटाकर, आराम से बैठकर पिलाइए और देखिए कि वह निप्पल के साथ आस-पास का हिस्सा भी मुँह में ले रहा है या नहीं।",
      doctor: "एक लैक्टेशन कंसल्टेंट या बच्चों के डॉक्टर से मिलिए। कई अस्पतालों में यह मदद मिलती है, वहाँ पूछिए। फॉर्मूला शुरू करने से पहले उनसे ज़रूर बात कीजिए।"
    },
    {
      id: "not_feeding",
      askAge: true,
      keywords: [
        "doodh nahi pi", "dudh nahi pi", "nahi pi raha", "nahi pee raha", "nahi pita", "feed nahi le", "doodh se mana",
        "not drinking", "refusing milk", "refusing feed", "not feeding", "doodh nahi le", "dudh nahi le", "milk nahi pi",
        "दूध नहीं पी", "दूध नही पी", "नहीं पी रहा", "नहीं पी रही", "दूध से मना",
        "मिल्क नहीं पी", "दूध नहीं ले", "फीड नहीं ले", "नहीं ले रहा दूध"
      ],
      support: "जब बच्चा दूध न पिए तो चिंता होती है। आप अकेले नहीं सँभाल रही हैं, हम साथ में देखते हैं।",
      step: "शांत और कम रोशनी वाली जगह पर बैठिए, बच्चे को सीधा पकड़िए और थोड़ी देर बाद फिर से पिलाने की कोशिश कीजिए।",
      doctor: "अगर बच्चा कई घंटे से कुछ नहीं पी रहा, बहुत सुस्त है या पेशाब बहुत कम हुआ है, तो तुरंत डॉक्टर को दिखाइए।"
    },
    {
      id: "honey",
      askAge: true,
      keywords: [
        "shehd", "shahad", "sahad", "chatana", "chatane", "ghutti", "gutti", "gudh", "mithai chatana", "honey", "gripe water",
        "शहद", "चटाना", "चटाने", "घुट्टी", "गुट्टी", "गुड़", "हनी", "ग्राइप वाटर"
      ],
      support: "घर के बड़े प्यार से ऐसा कहते हैं, और आपका पहले पूछना बहुत समझदारी की बात है।",
      step: "एक साल से छोटे बच्चे को शहद या घुट्टी देने से पहले अपने बच्चों के डॉक्टर से पूछिए। तब तक मत दीजिए।",
      doctor: "एक साल से छोटे बच्चे के खाने-पीने के बारे में हमेशा पहले डॉक्टर से बात कीजिए।",
      family: "आप प्यार से कह सकती हैं, \"मैं पहले डॉक्टर से पूछ लेती हूँ, फिर जैसा वो कहेंगे वैसा करेंगे।\"",
      ageRules: [
        {
          maxMonths: 12,
          step: "एक साल से छोटे बच्चे को शहद नहीं दिया जाता। डॉक्टर से पूछे बिना उसे कुछ भी चटाइए मत।"
        },
        {
          minMonths: 12,
          step: "एक साल के बाद थोड़ा शहद आमतौर पर ठीक माना जाता है, फिर भी अपने बच्चों के डॉक्टर से एक बार पूछ लीजिए।"
        }
      ]
    },
    {
      id: "vaccine",
      keywords: ["tika", "teeka", "vaccine", "vaccination", "टीका", "टीकाकरण", "वैक्सीन", "वैक्सिनेशन", "इंजेक्शन"],
      support: "बच्चे के टीकों के बारे में पूछना बहुत समझदारी की बात है।",
      step: "बच्चे का टीकाकरण कार्ड निकालिए और देखिए कि अगला टीका किस तारीख़ को है। तारीख़ न पता हो तो पास के स्वास्थ्य केंद्र या बच्चों के डॉक्टर से पूछिए।",
      doctor: "टीके के बाद तेज़ बुखार हो, बच्चा बहुत रोता रहे, बहुत सुस्त हो या सूजन बढ़ती जाए, तो डॉक्टर को बताइए।"
    },
    {
      id: "family_pressure",
      keywords: [
        "saas", "sasu", "sasur", "nanad", "jethani", "ghar wale", "ghar walo", " taane ", " tane ", "taana", "judge", "rishtedar", "padosi", "pados wali",
        "log kehte", "logon ne kaha", "sab bolte", "bol rahe hain ki", "galat kar rahi",
        "mother in law", "inlaws", "in laws",
        "सास", "ससुर", "ननद", "जेठानी", "घर वाले", "घरवाले", "ताने", "ताना", "रिश्तेदार", "पड़ोस", "लोग कहते", "लोगों ने कहा", "सब बोलते", "गलत कर रही",
        "मदर इन लॉ", "इन लॉज", "इनलॉज"
      ],
      support: "आप अपने बच्चे के लिए जो कर रही हैं वह काफ़ी है। ताने सुनना बहुत थका देता है।",
      step: "एक लंबी साँस लीजिए और शांति से एक छोटी-सी लाइन बोलिए। सफ़ाई देने की ज़रूरत नहीं है।",
      doctor: "सेहत से जुड़ी कोई भी बात हो तो अपने डॉक्टर की सलाह को ही आधार बनाइए।",
      family: "आप कह सकती हैं, \"आपका अनुभव मेरे काम आएगा। पर मैं अभी डॉक्टर की सलाह के हिसाब से चलना चाहती हूँ।\""
    },
    {
      id: "elder_child",
      askAge: true,
      keywords: [
        "bada bachcha", "bada bacha", "bada beta", "badi beti", "badi didi", "bade ko", "jealous", "jalan", "chhote ko dekhkar",
        "elder one", "elder child", "elder son", "elder daughter", "bada wala", "badi wali",
        "बड़ा बच्चा", "बड़ा बेटा", "बड़ी बेटी", "बड़ी दीदी", "बड़े को", "जलन", "जेलस", "छोटे को देखकर", "बड़ा बच्चा चिड़चिड़ा",
        "एल्डर", "बड़ा वाला", "बड़ी वाली"
      ],
      support: "बड़ा बच्चा भी अभी छोटा ही है। उसे भी प्यार और आपका समय चाहिए, इसमें आप बुरी माँ नहीं हैं।",
      step: "रोज़ सिर्फ़ 10 मिनट बड़े बच्चे के लिए रखिए, जिसमें मोबाइल दूर हो और आप उसकी पसंद का एक खेल खेलें।",
      doctor: "अगर बड़ा बच्चा कई दिनों से बहुत गुमसुम या गुस्सैल है, तो बच्चों के डॉक्टर से बात कीजिए।",
      activity: true
    },
    {
      id: "screen",
      askAge: true,
      keywords: [
        "mobile", "phone chahiye", "phone maang", "phone", "tablet", "reels", "screen", "cartoon", "youtube", "tv dekhna", "mobile ki aadat",
        "मोबाइल", "फोन चाहिए", "फ़ोन चाहिए", "फोन माँग", "फोन देख", "टैबलेट", "रील", "स्क्रीन", "कार्टून", "यूट्यूब", "टीवी", "मोबाइल की आदत"
      ],
      support: "आजकल बहुत सी माएँ इसी से जूझ रही हैं। आप अकेली नहीं हैं और आप गलत नहीं हैं।",
      step: "मोबाइल देने की जगह अभी 10 मिनट का एक घर का खेल शुरू कीजिए। बच्चा मना करे तो भी शांति से एक बार कोशिश कीजिए।",
      doctor: "अगर बच्चा मोबाइल के बिना बहुत चिड़चिड़ा हो जाता है या बात करना कम हो गया है, तो बच्चों के डॉक्टर से बात कीजिए।",
      activity: true
    },
    {
      id: "mother_tired",
      keywords: [
        "chilla", "chillati", "gussa", "chidchid", "thak gayi", "thaki", "rona aata", "rona aa raha", "akeli", "akele", "tension", "pareshan", "kuch samajh nahi",
        "tired", "frustrat", "stress", "overwhelm", "irritat", "angry", "ro rahi hoon",
        "चिल्ला", "गुस्सा", "चिड़चिड़", "थक गई", "थक गयी", "थकी", "रोना आता", "रोना आ रहा", "अकेली", "टेंशन", "परेशान", "कुछ समझ नहीं",
        "टायर्ड", "फ्रस्ट्रेट", "स्ट्रेस", "ओवरव्हेल्म", "इरिटेट", "एंग्री", "ऐंग्री", "रो रही हूँ"
      ],
      support: "आप बहुत कुछ सँभाल रही हैं। थकना और गुस्सा आना इंसानी बात है, इसमें शर्म की कोई बात नहीं।",
      step: "बच्चे को सुरक्षित जगह बैठाकर एक मिनट के लिए दूर जाइए, पानी पीजिए और पाँच गहरी साँसें लीजिए।",
      doctor: "अगर उदासी, गुस्सा या थकान कई दिनों से बनी हुई है, तो अपने डॉक्टर से बात कीजिए। आप मदद की हक़दार हैं।"
    },
    {
      id: "sleep",
      askAge: true,
      keywords: [
        "neend", "sota nahi", "soti nahi", "raat ko jag", "raat bhar", "jagta", "sleep", "so nahi raha", "so nahi rahi",
        "नींद", "सोता नहीं", "सोती नहीं", "रात को जाग", "रात भर", "जागता", "स्लीप", "सो नहीं रहा", "सो नहीं रही"
      ],
      support: "नींद पूरी न होना बहुत थकाता है। यह हर माँ के साथ होता है, आप अकेली नहीं हैं।",
      step: "रोज़ सोने का एक ही समय रखिए, कमरे में हल्की रोशनी और शांति रखिए, और सोने से पहले हल्की लोरी या थपकी दीजिए।",
      doctor: "अगर बच्चा बहुत ज़्यादा रोता है, साँस की आवाज़ अजीब है या खाना कम हो गया है, तो डॉक्टर को दिखाइए।"
    },
    {
      id: "crying",
      askAge: true,
      keywords: [
        "rota hai", "rota rehta", "bahut rota", "rona band", "colic", "pet dard", " gas ", "crying", "cries", "chup nahi",
        "रोता है", "रोता रहता", "बहुत रोता", "रोना बंद", "पेट दर्द", "गैस", "क्राई", "क्राइंग", "चुप नहीं", "रो रहा", "रो रही"
      ],
      support: "बच्चे का लगातार रोना किसी भी माँ को परेशान कर देता है। आप अपना सबसे अच्छा कर रही हैं।",
      step: "बच्चे को कंधे पर रखकर हल्के से थपथपाइए, और देखिए कि डायपर, भूख या नींद की वजह तो नहीं है।",
      doctor: "अगर रोने के साथ बुखार, उल्टी या सुस्ती हो, या रोना किसी तरह चुप न हो, तो तुरंत डॉक्टर को दिखाइए।"
    }
  ];

  var FALLBACK = {
    id: "unclear",
    support: "मैं आपके साथ हूँ, पर मुझे बात पूरी तरह समझ नहीं आई।",
    step: "कृपया एक बार और बोलिए, जैसे \"बच्चे को बुखार है\" या \"बेटी मोबाइल माँगती है।\" आप नीचे लिखकर भी पूछ सकती हैं।",
    doctor: "अगर बात सेहत से जुड़ी है और चिंता हो रही है, तो अपने डॉक्टर से ज़रूर पूछिए।"
  };

  var SAMPLES = [
    "बच्चा दूध नहीं पी रहा",
    "सास ने शहद चटाने को कहा",
    "बेटी मोबाइल माँगती है",
    "बड़ा बच्चा चिड़चिड़ा हो गया है",
    "मुझे बहुत गुस्सा आता है",
    "2 महीने के बच्चे को बुखार है"
  ];

  var data = { ACTIVITIES: ACTIVITIES, AGES: AGES, TOPICS: TOPICS, FALLBACK: FALLBACK, SAMPLES: SAMPLES };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = data;
  } else {
    root.MKSData = data;
  }
})(typeof window !== "undefined" ? window : this);
