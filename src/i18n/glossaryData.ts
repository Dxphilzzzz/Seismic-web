/*
 * GENERATED from the node's dashboard (SIM/web/ui/assets/js/utils/glossary.js) on 2026-12-18 so both
 * dashboards use the same words. Web-only changes live in webTexts.ts.
 * The Bisaya and Filipino texts are DRAFTS: a native speaker must check them.
 */
import type { GlossaryTerm, Lang } from "./types";

export const TERMS: Record<string, GlossaryTerm> = {
  "guide": {
    "title": "How to use this page",
    "short": "This page shows how strongly the ground shakes here, live.",
    "body": [
      "A sensor at this place measures the shaking of the ground every second.",
      "The page works without internet. Your phone gets the data from the sensor through the Wi-Fi.",
      "Look at the coloured box at the top first. It tells you what happens now and what to do.",
      "Green means calm. Yellow means strong shaking. Red means very strong shaking.",
      "Push the (i) button next to a word to learn what it means."
    ],
    "tech": [
      "The sensor is an ADXL355 3-axis MEMS accelerometer (500 samples/s, ±2 g), read over SPI by an Orange Pi One. Readings are stored on the node's SD card (SQLite) and, when internet is available, sent to Firebase for the web and mobile apps."
    ]
  },
  "peis": {
    "title": "Intensity (PEIS)",
    "short": "Intensity tells how strong the shaking is at this place. A higher number means stronger shaking.",
    "body": [
      "PEIS means PHIVOLCS Earthquake Intensity Scale. PHIVOLCS means Philippine Institute of Volcanology and Seismology.",
      "PEIS has 10 levels, from I to X. At level I, almost nobody feels it. At level X, almost all buildings fall.",
      "On the news you hear the magnitude, for example 'magnitude 6'. Magnitude is the size of the earthquake at its source.",
      "One earthquake has one magnitude. But the intensity is different at each place. It is usually stronger near the source.",
      "This page shows the intensity HERE. The table below tells what people feel at each level."
    ],
    "tech": [
      "PEIS is estimated from the band-limited PGA (0.1–25 Hz): PGA → MMI with Worden et al. (2012), the relation that USGS ShakeMap uses, then PEIS ≈ MMI (JICA–MMDA–PHIVOLCS 2004: PEIS VIII = MMI VIII–IX, IX = X–XI, X = XII). The estimate is ± about half a level.",
      "Lower PGA limit of each level (gal): II 0.8 · III 2.9 · IV 12.9 · V 44.5 · VI 83 · VII 155 · VIII 288 · IX 1000 · X ≈ 3470."
    ],
    "scale": true
  },
  "pga": {
    "title": "Ground acceleration (PGA)",
    "short": "PGA tells how hard the ground pushes at the strongest moment of each second.",
    "body": [
      "A bigger number means stronger shaking.",
      "The unit is gal. See 'gal' below.",
      "When there is no earthquake, the number stays below 1 gal. This small value comes from the sensor itself."
    ],
    "example": "People start to feel shaking at about 3 gal (PEIS III). The alarm starts at about 13 gal (PEIS IV).",
    "tech": [
      "PGA = peak ground acceleration: the largest vector magnitude of the 0.1–25 Hz band-passed X/Y/Z acceleration in each 1-second window, × 100 (m/s² → gal). The filter removes gravity and drift. There is no PGA for the first 5 s after a restart, while the filter settles."
    ]
  },
  "gal": {
    "title": "gal (unit)",
    "short": "gal is a unit for the strength of shaking.",
    "body": [
      "1 gal is a very small push. Gravity is about 978 gal.",
      "So 10 gal is about 1 % of the pull of gravity."
    ],
    "tech": [
      "1 gal = 1 cm/s² = 0.01 m/s². The name comes from Galileo Galilei."
    ]
  },
  "alarm": {
    "title": "Earthquake alarm",
    "short": "The page warns you with a sound when the shaking is strong.",
    "body": [
      "The alarm starts at PEIS IV, when the shaking continues for 2 of the last 3 seconds.",
      "One knock on the sensor does not start the alarm.",
      "At PEIS III, a small quiet message 'Shaking felt' shows. There is no sound.",
      "Your phone plays the sound only after you touch the page one time. Touch the page after you open it.",
      "When the alarm sounds: DROP, COVER and HOLD ON. Stay away from windows and heavy objects.",
      "When the shaking stops, go calmly to an open area."
    ],
    "figure": "cover",
    "steps": [
      [
        "DROP",
        "Go down on your hands and knees."
      ],
      [
        "COVER",
        "Go under a strong table. Protect your head."
      ],
      [
        "HOLD ON",
        "Hold the table leg until the shaking stops."
      ]
    ],
    "tech": [
      "Rule: 2 of the last 3 one-second readings ≥ PEIS IV (≥ 12.9 gal), checked only for live readings ≤ 30 s old by the node's clock. The modal closes 60 s after the last qualifying second; 'I'm safe' closes it until a higher level or 2 minutes later. Sound on/off is a node-wide admin setting."
    ]
  },
  "event": {
    "title": "Event (detected earthquake)",
    "short": "An event is shaking that continues long enough to look like an earthquake.",
    "body": [
      "The sensor compares the shaking now with the usual shaking.",
      "When the shaking stays strong for 3 seconds or more, the sensor saves an event.",
      "The sensor does not save short knocks, for example when a person hits the sensor.",
      "The Event Log shows when each event started, its intensity and how long it continued."
    ],
    "tech": [
      "Trigger: recursive STA/LTA (1 s / 30 s) on the 0.5–25 Hz signal energy; on at ≥ 4, off at < 1.5, LTA frozen during a trigger. Confirmed when ≥ 3 consecutive seconds have a median |a| ≥ max(level, 0.3 × strongest second's median) and the peak ≥ 0.5 gal.",
      "'Waveform (CSV)' downloads the 500 samples/s record from 30 s before to 60 s after the event."
    ]
  },
  "seismograph": {
    "title": "Live seismograph",
    "short": "The seismograph is a line that moves when the ground shakes.",
    "body": [
      "A flat line means calm. Tall spikes mean shaking.",
      "'Show' changes the lines. 'All 3' shows X, Y and Z. 'Z only' shows up-and-down shaking. 'Combined' shows all directions together.",
      "HNZ is up-and-down shaking (Z). HNN (Y) and HNE (X) are sideways shaking.",
      "'Time window' changes how many minutes you see.",
      "Drag the picture sideways to look back. Pinch to zoom in or out.",
      "Tap a point to read its time and value. Double-tap, or push 'Back to live', to see the newest shaking.",
      "The line becomes yellow at PEIS IV–V and red at PEIS VI or more."
    ],
    "tech": [
      "About 50 samples/s (mean of 10 samples at 500 Hz), 0.1–25 Hz band-passed, drawn as a min/max envelope per pixel; Combined = |a| of the band-passed vector, drawn ±. Each trace scales itself (±gal label). Time follows the node's clock.",
      "Channel codes (SEED style): H = high sample rate, N = accelerometer, Z / N / E = direction. A code such as BHZ is a broadband seismometer, which this node is not. HNN = Y and HNE = X are true north and east only if the board is mounted that way."
    ]
  },
  "bandpass": {
    "title": "0.1–25 Hz filter",
    "short": "The filter keeps earthquake shaking and removes other vibration.",
    "body": [
      "Hz (hertz) means vibrations per second.",
      "The earthquake shaking that people feel is mostly between 0.1 and 25 vibrations per second.",
      "The filter removes slower and faster vibration, for example from fans and motors. Then these do not look like an earthquake."
    ],
    "tech": [
      "Biquad band-pass 0.1–25 Hz on the 500 Hz samples, before PGA, the seismograph and detection (detection also high-passes at 0.5 Hz). The low cut removes gravity (DC)."
    ]
  },
  "axes": {
    "title": "Directions X, Y and Z",
    "short": "The sensor measures shaking in three directions at the same time.",
    "body": [
      "X and Y are the two sideways directions. Z is up and down.",
      "When the sensor is still, Z shows about 9.78. This is the pull of gravity. X and Y stay near 0.",
      "The unit is m/s² (metres per second squared). 1 m/s² is 100 gal."
    ],
    "tech": [
      "Calibrated X/Y/Z (six-position calibration) at the peak sample of each second, gravity included."
    ]
  },
  "history": {
    "title": "Intensity history",
    "short": "This chart shows the intensity of each second, for the last 100 seconds.",
    "body": [
      "Each point is one second.",
      "The dashed lines show PEIS III (people feel the shaking) and PEIS IV (the alarm starts)."
    ],
    "tech": [
      "Plotted value = MMI from the band-limited PGA (Worden et al. 2012), not rounded."
    ]
  },
  "peak": {
    "title": "Strongest event",
    "short": "The strongest earthquake that the sensor detected and recorded.",
    "body": [
      "It shows the intensity, the PGA and the date of that earthquake.",
      "Only shaking that the node confirms as an earthquake counts. A short knock on the sensor does not count.",
      "All the earthquakes are in the Event Log."
    ],
    "tech": [
      "Highest-PGA event among the events loaded from /api/events (STA/LTA trigger confirmed by ≥ 3 s of sustained shaking). Single-second spikes such as knocks are not events."
    ]
  },
  "total": {
    "title": "Total acceleration",
    "short": "All the push that the sensor feels, gravity included. When the sensor is still, it is about 9.78.",
    "body": [
      "This is NOT the magnitude of the earthquake.",
      "The online web and mobile apps use this number for their WEAK, MODERATE and STRONG labels."
    ],
    "tech": [
      "|a| = √(x² + y² + z²) in m/s², the peak of each second, gravity included. App labels: < 10.5 WEAK, 10.5 to < 12 MODERATE, ≥ 12 STRONG. Local gravity: 9.781 m/s² (GRS80 at 6.96° N)."
    ]
  },
  "health": {
    "title": "Connection (LIVE / OFFLINE)",
    "short": "This tells if the page gets new readings.",
    "body": [
      "LIVE or ONLINE: the sensor sends a new reading every second.",
      "OFFLINE: no new reading came. The sensor can be starting again, or your phone lost the Wi-Fi.",
      "The page tries again automatically."
    ],
    "tech": [
      "Decided by the node's own clock ('now' in each API answer), not the phone's clock. The page polls /api/latest every second."
    ]
  },
  "trend": {
    "title": "Activity overview",
    "short": "This chart shows how many events occurred in each day, week or month.",
    "body": [
      "Push 'Day', 'Week' or 'Monthly' to change the period.",
      "An empty chart is good news. It means that no events occurred."
    ],
    "tech": [
      "Counts the STA/LTA-confirmed events from /api/events, grouped by start time."
    ]
  },
  "analytics": {
    "title": "Analytics summary",
    "short": "Simple numbers about the recent readings and events.",
    "body": [
      "Average, Peak and Lowest PGA come from the readings on this page.",
      "Daily Event Count and Events Per Hour count the events.",
      "Most Frequent Intensity is the intensity that occurs most often among the events."
    ],
    "tech": [
      "PGA statistics over the loaded 1-second readings; event counts over /api/events."
    ]
  },
  "summary": {
    "title": "Period comparison",
    "short": "This table compares days, months or years.",
    "body": [
      "Recording: the part of the period when the sensor operated. After a power cut, it is less than 100 %.",
      "Per 30 days: the number of events for 30 days of recording. This lets you compare periods that had stops.",
      "W / M / S: events with the labels WEAK, MODERATE and STRONG from the apps.",
      "Noise: the usual small shaking, for example from traffic and wind."
    ],
    "tech": [
      "From the hourly table (kept forever). Coverage = seconds recorded ÷ seconds in the period; noise = mean of the hourly median PGA."
    ]
  },
  "events": {
    "title": "Total events / Last event",
    "short": "How many events the sensor saved, and when the newest one started.",
    "body": [
      "See 'Event' for what an event is."
    ],
    "tech": [
      "Rows of the events table (kept forever)."
    ]
  },
  "nodeStatus": {
    "title": "Node status",
    "short": "The condition of the sensor, the small computer and the network.",
    "body": [
      "ADXL355: the sensor. It shows how many readings it makes each second, and any lost readings.",
      "Orange Pi: the small computer. It shows temperature, memory, storage and the time since start.",
      "Access point and time: the Wi-Fi for the local page, the connected phones and the clock.",
      "The clock must be correct. Then the times of readings and events are correct."
    ],
    "tech": [
      "From /api/status every 5 s: acq.json, /proc, the NTP state (timedatectl) and seismic-net's state.json."
    ]
  },
  "specs": {
    "title": "Specifications & requirements",
    "short": "How this node compares with the 11 expert requirements.",
    "body": [
      "PASS: the node meets the requirement.",
      "GAP: the hardware cannot meet it. For example, the ADXL355 has a 20-bit converter, not 24-bit.",
      "PENDING: nobody tested it yet. REVIEW: a person must check it."
    ],
    "tech": [
      "From /api/admin/specs: live acq.json, noise.log, the newest timing-*.json, NTP/GPS state, WAN link speed, FTP/SSH listeners."
    ]
  },
  "location": {
    "title": "Node location",
    "short": "The place name that the public page shows.",
    "body": [
      "Select a saved place name, or add a new one.",
      "This changes only the label. It does not move the sensor."
    ]
  }
};

export const TR: Record<Exclude<Lang, "en">, Record<string, Partial<GlossaryTerm>>> = {
  "ceb": {
    "guide": {
      "title": "Unsaon paggamit niini nga page",
      "short": "Kini nga page nagpakita kung unsa kakusog ang pag-uyog sa yuta dinhi, karon dayon.",
      "body": [
        "Usa ka sensor dinhi nga lugar nagsukod sa pag-uyog sa yuta matag segundo.",
        "Molihok ang page bisan walay internet. Makuha sa imong cellphone ang datos gikan sa sensor pinaagi sa Wi-Fi.",
        "Tan-awa una ang kolor nga kahon sa ibabaw. Kini nagsulti kung unsa ang nahitabo karon ug unsa ang buhaton.",
        "Berde: kalma. Dalag: kusog nga pag-uyog. Pula: kusog kaayo nga pag-uyog.",
        "Pindota ang (i) nga button tupad sa usa ka pulong aron masayran ang kahulogan niini."
      ]
    },
    "peis": {
      "title": "Intensity (PEIS)",
      "short": "Ang intensity nagsulti kung unsa kakusog ang pag-uyog dinhi nga lugar. Mas taas nga numero, mas kusog nga pag-uyog.",
      "body": [
        "Ang PEIS nagpasabot og PHIVOLCS Earthquake Intensity Scale. Ang PHIVOLCS nagpasabot og Philippine Institute of Volcanology and Seismology.",
        "Ang PEIS adunay 10 ka lebel, gikan sa I hangtod X. Sa lebel I, halos walay makabati. Sa lebel X, halos tanang building mangatumba.",
        "Sa balita, madungog nimo ang magnitude, pananglitan 'magnitude 6'. Ang magnitude mao ang gidak-on sa linog sa gigikanan niini.",
        "Ang usa ka linog adunay usa ra ka magnitude. Apan lahi-lahi ang intensity sa matag lugar. Kasagaran mas kusog kini duol sa gigikanan.",
        "Kini nga page nagpakita sa intensity DINHI. Ang talaan sa ubos nagsulti kung unsa ang mabati sa mga tawo sa matag lebel."
      ]
    },
    "pga": {
      "title": "Ground acceleration (PGA)",
      "short": "Ang PGA nagsulti kung unsa kakusog ang tulod sa yuta sa pinakakusog nga higayon sa matag segundo.",
      "body": [
        "Mas dako nga numero, mas kusog nga pag-uyog.",
        "Ang yunit kay gal. Tan-awa ang 'gal' sa ubos.",
        "Kung walay linog, ang numero magpabilin ubos sa 1 gal. Kining gamay nga kantidad gikan sa sensor mismo."
      ],
      "example": "Magsugod mabati sa mga tawo ang pag-uyog sa mga 3 gal (PEIS III). Magsugod ang alarma sa mga 13 gal (PEIS IV)."
    },
    "gal": {
      "title": "gal (yunit)",
      "short": "Ang gal usa ka yunit sa kakusog sa pag-uyog.",
      "body": [
        "Ang 1 gal gamay kaayo nga tulod. Ang gravity mga 978 gal.",
        "Busa ang 10 gal mga 1 % sa bira sa gravity."
      ]
    },
    "alarm": {
      "title": "Alarma sa linog",
      "short": "Pahibaw-on ka niini nga page pinaagi sa tingog kung kusog ang pag-uyog.",
      "body": [
        "Magsugod ang alarma sa PEIS IV, kung magpadayon ang pag-uyog sulod sa 2 sa miaging 3 ka segundo.",
        "Ang usa ka tuktok sa sensor dili makapasugod sa alarma.",
        "Sa PEIS III, mogawas ang gamay nga mensahe nga 'Gibati ang pag-uyog'. Walay tingog.",
        "Mopatunog ang imong cellphone human nimo hikapa ang page makausa. Hikapa ang page human nimo kini ablihi.",
        "Kung motunog ang alarma: DROP, COVER and HOLD ON. Yukbo, tago ilalom sa lig-on nga lamesa, ug kupti kini.",
        "Paglayo sa mga bintana ug bug-at nga butang. Kung mohunong na ang pag-uyog, hinay-hinay nga adto sa bukas nga lugar."
      ],
      "steps": [
        [
          "DROP",
          "Luhod ug itukod ang imong mga kamot sa salog."
        ],
        [
          "COVER",
          "Sulod ilalom sa lig-on nga lamesa. Panalipdi ang imong ulo."
        ],
        [
          "HOLD ON",
          "Kupti ang tiil sa lamesa hangtod mohunong ang pag-uyog."
        ]
      ]
    },
    "event": {
      "title": "Event (nakit-an nga linog)",
      "short": "Ang event mao ang pag-uyog nga nagpadayon og igo nga gidugayon aron mahisama sa linog.",
      "body": [
        "Gikumpara sa sensor ang pag-uyog karon ug ang naandan nga pag-uyog.",
        "Kung magpabilin nga kusog ang pag-uyog sulod sa 3 ka segundo o labaw pa, magtipig ang sensor og event.",
        "Dili tipigan sa sensor ang mubo nga mga tuktok, pananglitan kung adunay tawo nga mopukpok sa sensor.",
        "Ang Event Log nagpakita kung kanus-a nagsugod ang matag event, ang intensity niini ug kung unsa kini kadugay."
      ]
    },
    "seismograph": {
      "title": "Live seismograph",
      "short": "Ang seismograph usa ka linya nga molihok kung mouyog ang yuta.",
      "body": [
        "Ang patag nga linya nagpasabot nga kalma. Ang tag-as nga mga tumoy nagpasabot og pag-uyog.",
        "Ang 'Show' mag-usab sa mga linya. Ang 'All 3' nagpakita sa X, Y ug Z. Ang 'Z only' nagpakita sa pag-uyog pataas ug paubos. Ang 'Combined' nagpakita sa tanang direksyon.",
        "Ang HNZ mao ang pag-uyog pataas ug paubos (Z). Ang HNN (Y) ug HNE (X) mao ang pag-uyog patagilid.",
        "Ang 'Time window' mag-usab kung pila ka minuto ang makita nimo.",
        "Iguyod patagilid ang hulagway aron tan-awon ang nangagi. Pinch aron mo-zoom.",
        "Hikapa ang usa ka punto aron makita ang oras ug kantidad. Hikapa kaduha, o pindota ang 'Back to live', para sa pinakabag-o.",
        "Mahimong dalag ang linya sa PEIS IV–V ug pula sa PEIS VI o labaw pa."
      ]
    },
    "bandpass": {
      "title": "0.1–25 Hz nga filter",
      "short": "Ang filter nagtipig sa pag-uyog sa linog ug nagtangtang sa ubang mga kurog.",
      "body": [
        "Ang Hz (hertz) nagpasabot og kurog matag segundo.",
        "Ang pag-uyog sa linog nga mabati sa tawo kasagaran tali sa 0.1 ug 25 ka kurog matag segundo.",
        "Gitangtang sa filter ang mas hinay ug mas paspas nga kurog, pananglitan gikan sa bentilador ug makina. Busa dili kini mahisama sa linog."
      ]
    },
    "axes": {
      "title": "Direksyon X, Y ug Z",
      "short": "Ang sensor nagsukod sa pag-uyog sa tulo ka direksyon dungan.",
      "body": [
        "Ang X ug Y mao ang duha ka direksyon sa kilid. Ang Z mao ang pataas ug paubos.",
        "Kung hilom ang sensor, ang Z nagpakita og mga 9.78. Kini ang bira sa gravity. Ang X ug Y magpabilin duol sa 0.",
        "Ang yunit kay m/s² (metro matag segundo squared). Ang 1 m/s² katumbas sa 100 gal."
      ]
    },
    "history": {
      "title": "Kasaysayan sa intensity",
      "short": "Kini nga chart nagpakita sa intensity sa matag segundo, sa miaging 100 ka segundo.",
      "body": [
        "Ang matag tuldok usa ka segundo.",
        "Ang mga putol-putol nga linya nagpakita sa PEIS III (mabati sa tawo ang pag-uyog) ug PEIS IV (magsugod ang alarma)."
      ]
    },
    "peak": {
      "title": "Pinakakusog nga linog",
      "short": "Ang pinakakusog nga linog nga nakita ug natala sa sensor.",
      "body": [
        "Gipakita niini ang intensity, ang PGA ug ang petsa sa maong linog.",
        "Ang pag-uyog lamang nga gikumpirma sa node isip linog ang maihap. Dili maihap ang mubo nga pagpukpok sa sensor.",
        "Ang tanang linog anaa sa Event Log."
      ]
    },
    "total": {
      "title": "Total acceleration",
      "short": "Ang tanang tulod nga mabati sa sensor, apil ang gravity. Kung hilom ang sensor, mga 9.78 kini.",
      "body": [
        "DILI kini ang magnitude sa linog.",
        "Ang online nga web ug mobile app naggamit niini nga numero para sa ilang WEAK, MODERATE ug STRONG nga label."
      ]
    },
    "health": {
      "title": "Koneksyon (LIVE / OFFLINE)",
      "short": "Kini nagsulti kung nakadawat ba ang page og bag-ong mga reading.",
      "body": [
        "LIVE o ONLINE: ang sensor nagpadala og bag-ong reading matag segundo.",
        "OFFLINE: walay bag-ong reading nga miabot. Basin nag-restart ang sensor, o nawad-an og Wi-Fi ang imong cellphone.",
        "Mosulay pag-usab ang page sa kaugalingon."
      ]
    },
    "trend": {
      "title": "Activity overview",
      "short": "Kini nga chart nagpakita kung pila ka event ang nahitabo matag adlaw, semana o bulan.",
      "body": [
        "Pindota ang 'Day', 'Week' o 'Monthly' aron usbon ang panahon.",
        "Maayong balita ang walay sulod nga chart. Nagpasabot kini nga walay event nga nahitabo."
      ]
    },
    "analytics": {
      "title": "Analytics summary",
      "short": "Yano nga mga numero bahin sa bag-o nga mga reading ug event.",
      "body": [
        "Ang Average, Peak ug Lowest PGA gikan sa mga reading niini nga page.",
        "Ang Daily Event Count ug Events Per Hour nag-ihap sa mga event.",
        "Ang Most Frequent Intensity mao ang intensity nga pinakakanunay sa mga event."
      ]
    },
    "summary": {
      "title": "Pagkumpara sa panahon",
      "short": "Kini nga talaan nagkumpara sa mga adlaw, bulan o tuig.",
      "body": [
        "Recording: ang bahin sa panahon nga naglihok ang sensor. Human sa brownout, ubos kini sa 100 %.",
        "Per 30 days: ang gidaghanon sa event para sa 30 ka adlaw nga recording. Busa makumpara nimo ang mga panahon nga adunay paghunong.",
        "W / M / S: mga event nga adunay label nga WEAK, MODERATE ug STRONG gikan sa mga app.",
        "Noise: ang naandan nga gamay nga pag-uyog, pananglitan gikan sa trapiko ug hangin."
      ]
    }
  },
  "fil": {
    "guide": {
      "title": "Paano gamitin ang page na ito",
      "short": "Ipinapakita ng page na ito kung gaano kalakas ang pagyanig ng lupa dito, ngayon mismo.",
      "body": [
        "May sensor sa lugar na ito na sumusukat sa pagyanig ng lupa bawat segundo.",
        "Gumagana ang page kahit walang internet. Nakukuha ng iyong cellphone ang datos mula sa sensor sa pamamagitan ng Wi-Fi.",
        "Tingnan muna ang may kulay na kahon sa itaas. Sinasabi nito kung ano ang nangyayari ngayon at kung ano ang dapat gawin.",
        "Berde: kalmado. Dilaw: malakas na pagyanig. Pula: napakalakas na pagyanig.",
        "Pindutin ang (i) na button sa tabi ng isang salita para malaman ang kahulugan nito."
      ]
    },
    "peis": {
      "title": "Intensity (PEIS)",
      "short": "Sinasabi ng intensity kung gaano kalakas ang pagyanig sa lugar na ito. Mas mataas na numero, mas malakas na pagyanig.",
      "body": [
        "Ang PEIS ay PHIVOLCS Earthquake Intensity Scale. Ang PHIVOLCS ay Philippine Institute of Volcanology and Seismology.",
        "May 10 antas ang PEIS, mula I hanggang X. Sa antas I, halos walang nakakaramdam. Sa antas X, halos lahat ng gusali ay gumuguho.",
        "Sa balita, naririnig mo ang magnitude, halimbawa 'magnitude 6'. Ang magnitude ay ang laki ng lindol sa pinagmulan nito.",
        "Iisa lang ang magnitude ng isang lindol. Pero iba-iba ang intensity sa bawat lugar. Kadalasan mas malakas ito malapit sa pinagmulan.",
        "Ipinapakita ng page na ito ang intensity DITO. Sinasabi ng talaan sa ibaba kung ano ang nararamdaman ng mga tao sa bawat antas."
      ]
    },
    "pga": {
      "title": "Ground acceleration (PGA)",
      "short": "Sinasabi ng PGA kung gaano kalakas ang tulak ng lupa sa pinakamalakas na sandali ng bawat segundo.",
      "body": [
        "Mas malaking numero, mas malakas na pagyanig.",
        "Ang yunit ay gal. Tingnan ang 'gal' sa ibaba.",
        "Kapag walang lindol, nananatili ang numero sa ilalim ng 1 gal. Galing sa sensor mismo ang maliit na halagang ito."
      ],
      "example": "Nagsisimulang maramdaman ng mga tao ang pagyanig sa mga 3 gal (PEIS III). Nagsisimula ang alarma sa mga 13 gal (PEIS IV)."
    },
    "gal": {
      "title": "gal (yunit)",
      "short": "Ang gal ay yunit ng lakas ng pagyanig.",
      "body": [
        "Napakaliit na tulak ang 1 gal. Ang gravity ay mga 978 gal.",
        "Kaya ang 10 gal ay mga 1 % ng hila ng gravity."
      ]
    },
    "alarm": {
      "title": "Alarma sa lindol",
      "short": "Binabalaan ka ng page na ito gamit ang tunog kapag malakas ang pagyanig.",
      "body": [
        "Nagsisimula ang alarma sa PEIS IV, kapag tumagal ang pagyanig sa 2 sa huling 3 segundo.",
        "Hindi nagsisimula ang alarma sa isang katok lang sa sensor.",
        "Sa PEIS III, lumalabas ang maliit na mensaheng 'Naramdaman ang pagyanig'. Walang tunog.",
        "Tumutunog lang ang iyong cellphone pagkatapos mong pindutin ang page nang isang beses. Pindutin ang page pagkabukas mo nito.",
        "Kapag tumunog ang alarma: DROP, COVER and HOLD ON. Yumuko, magtago sa ilalim ng matibay na mesa, at kumapit dito.",
        "Lumayo sa mga bintana at mabibigat na bagay. Kapag tumigil na ang pagyanig, mahinahong pumunta sa bukas na lugar."
      ],
      "steps": [
        [
          "DROP",
          "Lumuhod at itukod ang iyong mga kamay sa sahig."
        ],
        [
          "COVER",
          "Pumasok sa ilalim ng matibay na mesa. Protektahan ang iyong ulo."
        ],
        [
          "HOLD ON",
          "Hawakan ang paa ng mesa hanggang tumigil ang pagyanig."
        ]
      ]
    },
    "event": {
      "title": "Event (natukoy na lindol)",
      "short": "Ang event ay pagyanig na tumagal nang sapat para magmukhang lindol.",
      "body": [
        "Ikinukumpara ng sensor ang pagyanig ngayon sa karaniwang pagyanig.",
        "Kapag nanatiling malakas ang pagyanig nang 3 segundo o higit pa, nagse-save ang sensor ng event.",
        "Hindi sine-save ng sensor ang maiikling katok, halimbawa kapag may taong pumalo sa sensor.",
        "Ipinapakita ng Event Log kung kailan nagsimula ang bawat event, ang intensity nito at kung gaano ito katagal."
      ]
    },
    "seismograph": {
      "title": "Live seismograph",
      "short": "Ang seismograph ay linyang gumagalaw kapag yumayanig ang lupa.",
      "body": [
        "Ang patag na linya ay nangangahulugang kalmado. Ang matataas na tulis ay nangangahulugang may pagyanig.",
        "Binabago ng 'Show' ang mga linya. Ipinapakita ng 'All 3' ang X, Y at Z. Ipinapakita ng 'Z only' ang pagyanig pataas at pababa. Ipinapakita ng 'Combined' ang lahat ng direksyon.",
        "Ang HNZ ay ang pagyanig pataas at pababa (Z). Ang HNN (Y) at HNE (X) ay ang pagyanig patagilid.",
        "Binabago ng 'Time window' kung ilang minuto ang nakikita mo.",
        "I-drag nang patagilid ang larawan para makita ang nakaraan. I-pinch para mag-zoom.",
        "Pindutin ang isang punto para makita ang oras at halaga. Pindutin nang dalawang beses, o ang 'Back to live', para sa pinakabago.",
        "Nagiging dilaw ang linya sa PEIS IV–V at pula sa PEIS VI pataas."
      ]
    },
    "bandpass": {
      "title": "0.1–25 Hz na filter",
      "short": "Pinapanatili ng filter ang pagyanig ng lindol at inaalis ang ibang panginginig.",
      "body": [
        "Ang Hz (hertz) ay nangangahulugang panginginig bawat segundo.",
        "Ang pagyanig ng lindol na nararamdaman ng tao ay kadalasang nasa pagitan ng 0.1 at 25 na panginginig bawat segundo.",
        "Inaalis ng filter ang mas mabagal at mas mabilis na panginginig, halimbawa mula sa bentilador at makina. Kaya hindi ito nagmumukhang lindol."
      ]
    },
    "axes": {
      "title": "Direksyon X, Y at Z",
      "short": "Sinusukat ng sensor ang pagyanig sa tatlong direksyon nang sabay.",
      "body": [
        "Ang X at Y ay ang dalawang direksyon patagilid. Ang Z ay pataas at pababa.",
        "Kapag hindi gumagalaw ang sensor, nagpapakita ang Z ng mga 9.78. Ito ang hila ng gravity. Nananatili ang X at Y malapit sa 0.",
        "Ang yunit ay m/s² (metro bawat segundo squared). Ang 1 m/s² ay katumbas ng 100 gal."
      ]
    },
    "history": {
      "title": "Kasaysayan ng intensity",
      "short": "Ipinapakita ng chart na ito ang intensity ng bawat segundo, sa huling 100 segundo.",
      "body": [
        "Ang bawat tuldok ay isang segundo.",
        "Ipinapakita ng mga putol-putol na linya ang PEIS III (nararamdaman ng tao ang pagyanig) at PEIS IV (nagsisimula ang alarma)."
      ]
    },
    "peak": {
      "title": "Pinakamalakas na lindol",
      "short": "Ang pinakamalakas na lindol na natukoy at naitala ng sensor.",
      "body": [
        "Ipinapakita nito ang intensity, ang PGA at ang petsa ng lindol na iyon.",
        "Ang pagyanig lang na kinumpirma ng node bilang lindol ang kasama. Hindi kasama ang maikling pagpalo sa sensor.",
        "Nasa Event Log ang lahat ng lindol."
      ]
    },
    "total": {
      "title": "Total acceleration",
      "short": "Lahat ng tulak na nararamdaman ng sensor, kasama ang gravity. Kapag hindi gumagalaw ang sensor, mga 9.78 ito.",
      "body": [
        "HINDI ito ang magnitude ng lindol.",
        "Ginagamit ng online na web at mobile app ang numerong ito para sa kanilang WEAK, MODERATE at STRONG na label."
      ]
    },
    "health": {
      "title": "Koneksyon (LIVE / OFFLINE)",
      "short": "Sinasabi nito kung nakakatanggap ang page ng mga bagong reading.",
      "body": [
        "LIVE o ONLINE: nagpapadala ang sensor ng bagong reading bawat segundo.",
        "OFFLINE: walang bagong reading na dumating. Maaaring nagre-restart ang sensor, o nawalan ng Wi-Fi ang iyong cellphone.",
        "Kusang susubok ulit ang page."
      ]
    },
    "trend": {
      "title": "Activity overview",
      "short": "Ipinapakita ng chart na ito kung ilang event ang nangyari bawat araw, linggo o buwan.",
      "body": [
        "Pindutin ang 'Day', 'Week' o 'Monthly' para baguhin ang panahon.",
        "Magandang balita ang walang laman na chart. Ibig sabihin, walang event na nangyari."
      ]
    },
    "analytics": {
      "title": "Analytics summary",
      "short": "Mga simpleng numero tungkol sa mga bagong reading at event.",
      "body": [
        "Galing sa mga reading sa page na ito ang Average, Peak at Lowest PGA.",
        "Binibilang ng Daily Event Count at Events Per Hour ang mga event.",
        "Ang Most Frequent Intensity ay ang intensity na pinakamadalas sa mga event."
      ]
    },
    "summary": {
      "title": "Paghahambing ng panahon",
      "short": "Inihahambing ng talaang ito ang mga araw, buwan o taon.",
      "body": [
        "Recording: ang bahagi ng panahon na gumagana ang sensor. Pagkatapos ng brownout, mas mababa ito sa 100 %.",
        "Per 30 days: ang bilang ng event para sa 30 araw ng recording. Kaya maihahambing mo ang mga panahong may paghinto.",
        "W / M / S: mga event na may label na WEAK, MODERATE at STRONG mula sa mga app.",
        "Noise: ang karaniwang maliit na pagyanig, halimbawa mula sa trapiko at hangin."
      ]
    }
  }
};

export const FELT: Record<Lang, string[]> = {
  "en": [
    "Almost nobody feels it. Only a few people who rest in a quiet place feel it.",
    "A few people indoors feel it. Hanging objects swing a little.",
    "Many people indoors feel it. It feels like a light truck that passes.",
    "Most people indoors feel it. Dishes and windows rattle. Some people wake up.",
    "Almost all people feel it. Some people are afraid. Small objects can fall.",
    "Many people run outside. Heavy furniture moves. Weak buildings get small damage.",
    "It is difficult to stand. Old or weak buildings get much damage.",
    "People panic. Good buildings get damage. Landslides and cracks in the ground occur.",
    "The shaking throws people to the ground. Many buildings fall down.",
    "Almost all structures break. Very large landslides occur."
  ],
  "ceb": [
    "Halos walay makabati. Pipila lang ka tawo nga nagpahulay sa hilom nga lugar.",
    "Pipila ka tawo sulod sa balay ang makabati. Mouyog og gamay ang mga gibitay nga butang.",
    "Daghang tawo sulod sa balay ang makabati. Morag naay gamay nga trak nga miagi.",
    "Kadaghanan sa tawo sulod sa balay makabati. Mokalagkag ang mga plato ug bintana. Ang uban mamata.",
    "Halos tanan makabati. Ang uban mahadlok. Mahulog ang gagmay nga butang.",
    "Daghang tawo modagan pagawas. Molihok ang bug-at nga muebles. Gamay nga kadaot sa huyang nga building.",
    "Lisod mobarog. Dakong kadaot sa daan o huyang nga building.",
    "Mag-panic ang mga tawo. Madaot ang maayong mga building. Adunay landslide ug liki sa yuta.",
    "Matumba ang mga tawo sa yuta. Daghang building ang mangalumpag.",
    "Halos tanang istruktura maguba. Adunay dagkong landslide."
  ],
  "fil": [
    "Halos walang nakakaramdam. Iilang taong nagpapahinga sa tahimik na lugar lang.",
    "Ilang tao sa loob ng bahay ang nakakaramdam. Bahagyang umuuga ang mga nakasabit na bagay.",
    "Maraming tao sa loob ng bahay ang nakakaramdam. Parang may dumaang maliit na trak.",
    "Karamihan sa tao sa loob ng bahay ay nakakaramdam. Kumakalansing ang mga plato at bintana. Nagigising ang ilan.",
    "Halos lahat ay nakakaramdam. Natatakot ang ilan. Nahuhulog ang maliliit na bagay.",
    "Maraming tao ang tumatakbo palabas. Gumagalaw ang mabibigat na muwebles. Bahagyang nasisira ang mahihinang gusali.",
    "Mahirap tumayo. Malaking sira sa luma o mahihinang gusali.",
    "Nagpa-panic ang mga tao. Nasisira ang matitibay na gusali. May landslide at bitak sa lupa.",
    "Natutumba ang mga tao sa lupa. Maraming gusali ang gumuguho.",
    "Halos lahat ng istruktura ay nawawasak. May malalaking landslide."
  ]
};

export const ORDER: string[] = ["guide","peis","pga","gal","alarm","event","seismograph","bandpass","axes","history","peak","total","health","trend","analytics","summary","events","nodeStatus","specs","location"];
