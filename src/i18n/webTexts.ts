/*
 * Web-only wording. The texts in glossaryData.ts / i18nData.ts are generated
 * from the node's offline dashboard, which works without internet, gets a
 * reading every second and checks the alarm on 2 of the last 3 seconds. The
 * web app gets one reading per 2-s window from Firebase over the internet,
 * so these sentences are swapped (exact match, every language).
 */
export const WEB_REPLACE: [string, string][] = [
  // How to use this page
  [
    "The page works without internet. Your phone gets the data from the sensor through the Wi-Fi.",
    "The sensor sends its readings over the internet. This page shows a new reading about every 2 seconds.",
  ],
  [
    "Molihok ang page bisan walay internet. Makuha sa imong cellphone ang datos gikan sa sensor pinaagi sa Wi-Fi.",
    "Ipadala sa sensor ang mga reading pinaagi sa internet. Magpakita kini nga page og bag-ong reading matag 2 ka segundo.",
  ],
  [
    "Gumagana ang page kahit walang internet. Nakukuha ng iyong cellphone ang datos mula sa sensor sa pamamagitan ng Wi-Fi.",
    "Ipinapadala ng sensor ang mga reading sa internet. Nagpapakita ang page na ito ng bagong reading bawat 2 segundo.",
  ],
  // Alarm rule: 2 readings in a row (consecutive 2-s windows) instead of 2 of 3 seconds
  [
    "The alarm starts at PEIS IV, when the shaking continues for 2 of the last 3 seconds.",
    "The alarm starts at PEIS IV, when 2 readings in a row reach it. That is about 4 seconds of shaking.",
  ],
  [
    "Magsugod ang alarma sa PEIS IV, kung magpadayon ang pag-uyog sulod sa 2 sa miaging 3 ka segundo.",
    "Magsugod ang alarma sa PEIS IV, kung 2 ka sunod-sunod nga reading ang moabot niini. Mga 4 ka segundo kini sa pag-uyog.",
  ],
  [
    "Nagsisimula ang alarma sa PEIS IV, kapag tumagal ang pagyanig sa 2 sa huling 3 segundo.",
    "Nagsisimula ang alarma sa PEIS IV, kapag 2 magkasunod na reading ang umabot dito. Mga 4 na segundo ito ng pagyanig.",
  ],
  // Intensity history: 100 readings of 2 s
  [
    "This chart shows the intensity of each second, for the last 100 seconds.",
    "This chart shows the intensity of each reading, for the last 100 readings (about 3 minutes).",
  ],
  [
    "Kini nga chart nagpakita sa intensity sa matag segundo, sa miaging 100 ka segundo.",
    "Kini nga chart nagpakita sa intensity sa matag reading, sa miaging 100 ka reading (mga 3 ka minuto).",
  ],
  [
    "Ipinapakita ng chart na ito ang intensity ng bawat segundo, sa huling 100 segundo.",
    "Ipinapakita ng chart na ito ang intensity ng bawat reading, sa huling 100 reading (mga 3 minuto).",
  ],
  ["Each point is one second.", "Each point is one reading. The sensor sends one every 2 seconds."],
  ["Ang matag tuldok usa ka segundo.", "Ang matag tuldok usa ka reading. Magpadala ang sensor og usa matag 2 ka segundo."],
  ["Ang bawat tuldok ay isang segundo.", "Ang bawat tuldok ay isang reading. Nagpapadala ang sensor ng isa bawat 2 segundo."],
  // Connection
  [
    "LIVE or ONLINE: the sensor sends a new reading every second.",
    "LIVE or ONLINE: a new reading came from the sensor in the last minute.",
  ],
  [
    "LIVE o ONLINE: ang sensor nagpadala og bag-ong reading matag segundo.",
    "LIVE o ONLINE: adunay bag-ong reading gikan sa sensor sulod sa miaging minuto.",
  ],
  [
    "LIVE o ONLINE: nagpapadala ang sensor ng bagong reading bawat segundo.",
    "LIVE o ONLINE: may bagong reading mula sa sensor sa huling minuto.",
  ],
  [
    "OFFLINE: no new reading came. The sensor can be starting again, or your phone lost the Wi-Fi.",
    "OFFLINE: no new reading for more than 60 seconds. The sensor can be offline, or your phone lost the internet.",
  ],
  [
    "OFFLINE: walay bag-ong reading nga miabot. Basin nag-restart ang sensor, o nawad-an og Wi-Fi ang imong cellphone.",
    "OFFLINE: walay bag-ong reading sulod sa kapin 60 ka segundo. Basin offline ang sensor, o nawad-an og internet ang imong cellphone.",
  ],
  [
    "OFFLINE: walang bagong reading na dumating. Maaaring nagre-restart ang sensor, o nawalan ng Wi-Fi ang iyong cellphone.",
    "OFFLINE: walang bagong reading nang higit 60 segundo. Maaaring offline ang sensor, o nawalan ng internet ang iyong cellphone.",
  ],
  // "Right now" card, offline
  [
    "No new readings now. The page tries again automatically. Make sure that your phone is still on the Wi-Fi.",
    "No new readings now. The page tries again automatically. Make sure that your phone still has internet.",
  ],
  [
    "Walay bag-ong reading karon. Mosulay pag-usab ang page sa kaugalingon. Siguroha nga naka-Wi-Fi pa ang imong cellphone.",
    "Walay bag-ong reading karon. Mosulay pag-usab ang page sa kaugalingon. Siguroha nga adunay internet pa ang imong cellphone.",
  ],
  [
    "Walang bagong reading ngayon. Kusang susubok ulit ang page. Siguraduhing naka-Wi-Fi pa ang iyong cellphone.",
    "Walang bagong reading ngayon. Kusang susubok ulit ang page. Siguraduhing may internet pa ang iyong cellphone.",
  ],
  // Header lead
  [
    "Live readings of ground shaking from the sensor in this area. The page works without internet. Push (i) next to an item to learn what it means.",
    "Live readings of ground shaking from the sensor in Banaybanay, Davao Oriental. Push (i) next to an item to learn what it means.",
  ],
  [
    "Live nga mga reading sa pag-uyog sa yuta gikan sa sensor niini nga lugar. Molihok ang page bisan walay internet. Pindota ang (i) tupad sa usa ka butang aron masayran ang kahulogan niini.",
    "Live nga mga reading sa pag-uyog sa yuta gikan sa sensor sa Banaybanay, Davao Oriental. Pindota ang (i) tupad sa usa ka butang aron masayran ang kahulogan niini.",
  ],
  [
    "Live na mga reading ng pagyanig ng lupa mula sa sensor sa lugar na ito. Gumagana ang page kahit walang internet. Pindutin ang (i) sa tabi ng isang bagay para malaman ang kahulugan nito.",
    "Live na mga reading ng pagyanig ng lupa mula sa sensor sa Banaybanay, Davao Oriental. Pindutin ang (i) sa tabi ng isang bagay para malaman ang kahulugan nito.",
  ],
];

/** English technical notes that differ on the web (tech parts are English only). */
export const WEB_TECH: Record<string, string[]> = {
  alarm: [
    "Rule: the 2 newest Firebase readings, from consecutive 2-s windows (≤ 4.5 s apart), both ≥ PEIS IV (≥ 12.9 gal), checked only for new readings ≤ 30 s old. The node's own dashboard uses 2 of the last 3 one-second readings. The alarm closes 60 s after the last qualifying reading; 'I'm safe' closes it until a higher level or 2 minutes later.",
  ],
  seismograph: [
    "Drawn from the Firebase readings (one per 2-s window, the window's peak sample): each axis minus its mean over the window, so gravity drops out. The node's offline dashboard draws the real 0.1–25 Hz waveform at about 50 samples/s.",
  ],
  health: [
    "LIVE when the newest /readings timestamp is at most 60 s old (the same rule as the mobile app).",
  ],
  history: ["Plotted value = MMI from the band-limited PGA of each 2-s reading (Worden et al. 2012), not rounded."],
};

/** Web-only phrases (merged into the dictionary). */
export const WEB_DICT: Record<"en" | "ceb" | "fil", Record<string, string>> = {
  en: {
    "hero.nopga.title": "Waiting for intensity data",
    "hero.nopga.text": "The sensor is online. It does not send the intensity (PGA) to this website yet.",
  },
  ceb: {
    "hero.nopga.title": "Naghulat sa datos sa intensity",
    "hero.nopga.text": "Online ang sensor. Wala pa kini nagpadala og intensity (PGA) niini nga website.",
  },
  fil: {
    "hero.nopga.title": "Naghihintay ng datos ng intensity",
    "hero.nopga.text": "Online ang sensor. Hindi pa ito nagpapadala ng intensity (PGA) sa website na ito.",
  },
};
