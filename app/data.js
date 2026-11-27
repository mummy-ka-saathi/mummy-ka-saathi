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
 *   - emergency topic is checked first and sends her straight to a doctor/hospital
 *
 * Keywords are written in Devanagari AND Roman (Hinglish) because mothers
 * speak and type both ways. They are matched as lowercase substrings.
 */
(function (root) {
  "use strict";

  var ACTIVITIES = [
    "घर की 4-5 कटोरियाँ और उनके ढक्कन अलग-अलग रखिए। बच्चे से कहिए, \"इस कटोरी का ढक्कन ढूँढो।\" इससे छोटा-बड़ा और आकार सीखते हैं।",
    "घर के मोज़ों की जोड़ी मिलाने का खेल खेलिए। सारे मोज़े एक ढेर में डालिए और बच्चे से जोड़ी ढूँढने को कहिए। 10 मिनट में हो जाएगा।",
    "घर की चप्पलों को छोटी से बड़ी लाइन में लगवाइए। फिर पूछिए, \"ये किसकी चप्पल है, मम्मी की या पापा की?\"",
    "दो कटोरियों में चने गिनने का खेल खेलिए। एक-एक चना उठाकर साथ में गिनिए, 1 से 10 तक।",
    "एक बर्तन में पानी रखिए और घर की छोटी चीज़ें डालकर देखिए, कौन डूबेगा और कौन तैरेगा। बच्चे से पहले अंदाज़ा लगवाइए।"
  ];

  var TOPICS = [
    {
      id: "emergency",
      emergency: true,
      keywords: [
        "saans nahi", "sans nahi", "saans lene", "sans lene", "saans ruk", "saans phool",
        "साँस नहीं", "सांस नहीं", "सांस लेने", "साँस लेने", "सांस रुक", "साँस रुक", "सांस फूल",
        "behosh", "बेहोश", "neela pad", "nila pad", "नीला पड़", "नीला हो",
        "daura", "दौरा", "jhatke", "झटके", "tez bukhar", "bahut bukhar", "तेज बुखार", "तेज़ बुखार", "बहुत बुखार",
        "khoon", "खून", "ulti ruk", "लगातार उल्टी", "bahut sust", "बहुत सुस्त", "uth nahi raha", "उठ नहीं रहा"
      ],
      support: "आप घबराइए मत, पर इसे इंतज़ार करने वाली बात न समझिए।",
      step: "अभी सबसे पहले अपने बच्चों के डॉक्टर के पास या नज़दीकी अस्पताल जाइए, या किसी को साथ बुलाइए।",
      doctor: "यह इमरजेंसी हो सकती है। घर पर कुछ आज़माने में समय मत लगाइए, तुरंत डॉक्टर या अस्पताल जाइए।"
    },
    {
      id: "fever",
      keywords: ["bukhar", "बुखार", "बुख़ार", "temperature", "garam hai", "गरम है", "तापमान"],
      support: "बच्चे को बुखार हो तो घबराना स्वाभाविक है। आप सही समय पर पूछ रही हैं।",
      step: "बच्चे को हल्के कपड़े पहनाइए, दूध या पानी पिलाते रहिए और थर्मामीटर से बुखार नापकर रखिए।",
      doctor: "तीन महीने से छोटे बच्चे को बुखार हो तो तुरंत डॉक्टर के पास जाइए। बड़े बच्चों में भी डॉक्टर को दिखाइए। अपने आप कोई दवाई मत दीजिए।"
    },
    {
      id: "low_milk",
      keywords: [
        "doodh kam", "dudh kam", "doodh nahi ban", "dudh nahi ban", "milk nahi", "milk kam", "low milk",
        "lactation", "latch", "stanpan", "breastfeed", "breast feed", "feeding problem", "feed kaise",
        "दूध कम", "दूध नहीं बन", "दूध नही बन", "स्तनपान", "लैक्टेशन", "लैच", "ब्रेस्टफीड", "फीडिंग"
      ],
      support: "आप अकेली नहीं हैं। बहुत सी माओं को शुरू में दूध पिलाने में यही दिक्कत आती है, और इसमें मदद मिल सकती है।",
      step: "बच्चे को अपने पास सटाकर, आराम से बैठकर पिलाइए और देखिए कि वह निप्पल के साथ आस-पास का हिस्सा भी मुँह में ले रहा है या नहीं।",
      doctor: "एक लैक्टेशन कंसल्टेंट या बच्चों के डॉक्टर से मिलिए। कई अस्पतालों में यह मदद मिलती है, वहाँ पूछिए। फॉर्मूला शुरू करने से पहले उनसे ज़रूर बात कीजिए।"
    },
    {
      id: "not_feeding",
      keywords: [
        "doodh nahi pi", "dudh nahi pi", "nahi pi raha", "nahi pee raha", "nahi pita", "feed nahi le", "doodh se mana",
        "दूध नहीं पी", "दूध नही पी", "नहीं पी रहा", "नहीं पी रही", "दूध से मना"
      ],
      support: "जब बच्चा दूध न पिए तो चिंता होती है। आप अकेले नहीं सँभाल रही हैं, हम साथ में देखते हैं।",
      step: "शांत और कम रोशनी वाली जगह पर बैठिए, बच्चे को सीधा पकड़िए और थोड़ी देर बाद फिर से पिलाने की कोशिश कीजिए।",
      doctor: "अगर बच्चा कई घंटे से कुछ नहीं पी रहा, बहुत सुस्त है या पेशाब बहुत कम हुआ है, तो तुरंत डॉक्टर को दिखाइए।"
    },
    {
      id: "honey",
      keywords: [
        "shehd", "shahad", "sahad", "chatana", "chatane", "ghutti", "gutti", "gudh", "mithai chatana",
        "शहद", "चटाना", "चटाने", "घुट्टी", "गुट्टी", "गुड़"
      ],
      support: "घर के बड़े प्यार से ऐसा कहते हैं, और आपका पहले पूछना बहुत समझदारी की बात है।",
      step: "एक साल से छोटे बच्चे को शहद या घुट्टी देने से पहले अपने बच्चों के डॉक्टर से पूछिए। तब तक मत दीजिए।",
      doctor: "एक साल से छोटे बच्चे के खाने-पीने के बारे में हमेशा पहले डॉक्टर से बात कीजिए।",
      family: "आप प्यार से कह सकती हैं, \"मैं पहले डॉक्टर से पूछ लेती हूँ, फिर जैसा वो कहेंगे वैसा करेंगे।\""
    },
    {
      id: "family_pressure",
      keywords: [
        "saas", "sasu", "nanad", "jethani", "ghar wale", "ghar walo", "taane", "tane", "taana", "judge", "rishtedar", "padosi", "pados wali",
        "log kehte", "logon ne kaha", "sab bolte", "bol rahe hain ki", "galat kar rahi",
        "सास", "ननद", "जेठानी", "घर वाले", "घरवाले", "ताने", "ताना", "रिश्तेदार", "पड़ोस", "लोग कहते", "लोगों ने कहा", "सब बोलते", "गलत कर रही"
      ],
      support: "आप अपने बच्चे के लिए जो कर रही हैं वह काफ़ी है। ताने सुनना बहुत थका देता है।",
      step: "एक लंबी साँस लीजिए और शांति से एक छोटी-सी लाइन बोलिए। सफ़ाई देने की ज़रूरत नहीं है।",
      doctor: "सेहत से जुड़ी कोई भी बात हो तो अपने डॉक्टर की सलाह को ही आधार बनाइए।",
      family: "आप कह सकती हैं, \"आपका अनुभव मेरे काम आएगा। पर मैं अभी डॉक्टर की सलाह के हिसाब से चलना चाहती हूँ।\""
    },
    {
      id: "elder_child",
      keywords: [
        "bada bachcha", "bada bacha", "bada beta", "badi beti", "badi didi", "bade ko", "jealous", "jalan", "chhote ko dekhkar",
        "बड़ा बच्चा", "बड़ा बेटा", "बड़ी बेटी", "बड़ी दीदी", "बड़े को", "जलन", "जेलस", "छोटे को देखकर", "बड़ा बच्चा चिड़चिड़ा"
      ],
      support: "बड़ा बच्चा भी अभी छोटा ही है। उसे भी प्यार और आपका समय चाहिए, इसमें आप बुरी माँ नहीं हैं।",
      step: "रोज़ सिर्फ़ 10 मिनट बड़े बच्चे के लिए रखिए, जिसमें मोबाइल दूर हो और आप उसकी पसंद का एक खेल खेलें।",
      doctor: "अगर बड़ा बच्चा कई दिनों से बहुत गुमसुम या गुस्सैल है, तो बच्चों के डॉक्टर से बात कीजिए।",
      activity: true
    },
    {
      id: "screen",
      keywords: [
        "mobile", "phone chahiye", "phone maang", "screen", "cartoon", "youtube", "tv dekhna", "mobile ki aadat",
        "मोबाइल", "फोन चाहिए", "फ़ोन चाहिए", "फोन माँग", "स्क्रीन", "कार्टून", "यूट्यूब", "टीवी", "मोबाइल की आदत"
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
        "चिल्ला", "गुस्सा", "चिड़चिड़", "थक गई", "थक गयी", "थकी", "रोना आता", "रोना आ रहा", "अकेली", "टेंशन", "परेशान", "कुछ समझ नहीं"
      ],
      support: "आप बहुत कुछ सँभाल रही हैं। थकना और गुस्सा आना इंसानी बात है, इसमें शर्म की कोई बात नहीं।",
      step: "बच्चे को सुरक्षित जगह बैठाकर एक मिनट के लिए दूर जाइए, पानी पीजिए और पाँच गहरी साँसें लीजिए।",
      doctor: "अगर उदासी, गुस्सा या थकान कई दिनों से बनी हुई है, तो अपने डॉक्टर से बात कीजिए। आप मदद की हक़दार हैं।"
    },
    {
      id: "sleep",
      keywords: ["neend", "sota nahi", "soti nahi", "raat ko jag", "raat bhar", "jagta", "नींद", "सोता नहीं", "सोती नहीं", "रात को जाग", "रात भर", "जागता"],
      support: "नींद पूरी न होना बहुत थकाता है। यह हर माँ के साथ होता है, आप अकेली नहीं हैं।",
      step: "रोज़ सोने का एक ही समय रखिए, कमरे में हल्की रोशनी और शांति रखिए, और सोने से पहले हल्की लोरी या थपकी दीजिए।",
      doctor: "अगर बच्चा बहुत ज़्यादा रोता है, साँस की आवाज़ अजीब है या खाना कम हो गया है, तो डॉक्टर को दिखाइए।"
    },
    {
      id: "crying",
      keywords: ["rota hai", "rota rehta", "bahut rota", "rona band", "colic", "pet dard", "gas", "रोता है", "रोता रहता", "बहुत रोता", "रोना बंद", "पेट दर्द", "गैस"],
      support: "बच्चे का लगातार रोना किसी भी माँ को परेशान कर देता है। आप अपना सबसे अच्छा कर रही हैं।",
      step: "बच्चे को कंधे पर रखकर हल्के से थपथपाइए, और देखिए कि डायपर, भूख या नींद की वजह तो नहीं है।",
      doctor: "अगर रोने के साथ बुखार, उल्टी या सुस्ती हो, या रोना किसी तरह चुप न हो, तो तुरंत डॉक्टर को दिखाइए।"
    }
  ];

  var FALLBACK = {
    id: "unclear",
    support: "मैं आपके साथ हूँ, पर मुझे बात पूरी तरह समझ नहीं आई।",
    step: "कृपया एक बार और बोलिए, जैसे \"बच्चा दूध नहीं पी रहा\" या \"बेटी मोबाइल माँगती है।\"",
    doctor: "अगर बात सेहत से जुड़ी है और चिंता हो रही है, तो अपने डॉक्टर से ज़रूर पूछिए।"
  };

  var SAMPLES = [
    "बच्चा दूध नहीं पी रहा",
    "सास ने शहद चटाने को कहा",
    "बेटी मोबाइल माँगती है",
    "बड़ा बच्चा चिड़चिड़ा हो गया है",
    "मुझे बहुत गुस्सा आता है"
  ];

  var data = { ACTIVITIES: ACTIVITIES, TOPICS: TOPICS, FALLBACK: FALLBACK, SAMPLES: SAMPLES };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = data;
  } else {
    root.MKSData = data;
  }
})(typeof window !== "undefined" ? window : this);
