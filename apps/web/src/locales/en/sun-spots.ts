import type zhTW from "../zh-TW/sun-spots";

export default {
  meta: {
    title: "Where to watch sunrise and sunset in Taiwan",
    description:
      "When you can really see the Sun from Alishan, Hehuanshan, Sun Moon Lake, Kenting, Gaomei Wetlands and 18 other places, with the mountains in front taken into account. Any date, including New Year's Day.",
  },
  name: "Sunrise and sunset spots",
  title: "Where to watch sunrise and sunset in Taiwan",
  spots: {
    alishan: { name: "Alishan", place: "Zhushan viewing platform" },
    hehuanshan: { name: "Hehuanshan", place: "the summit of the main peak" },
    wuling: { name: "Wuling", place: "the lookout" },
    yushan: { name: "Yushan", place: "the summit of the main peak" },
    taipingshan: { name: "Taipingshan", place: "the viewing deck near the villas" },
    "sun-moon-lake": { name: "Sun Moon Lake", place: "Zhaowu Pier" },
    erliao: { name: "Erliao", place: "the sunrise pavilion" },
    datunshan: { name: "Datunshan", place: "the deck by the navigation station" },
    sandiaojiao: { name: "Cape Sandiao", place: "beside the lighthouse" },
    waiao: { name: "Wai'ao", place: "the beach by the station" },
    qixingtan: { name: "Qixingtan", place: "the seafront" },
    sanxiantai: { name: "Sanxiantai", place: "the shore by the visitor area" },
    taimali: { name: "Taimali", place: "Millennium Dawn Memorial Park" },
    longpan: { name: "Longpan Park", place: "the edge of the grassland in Kenting" },
    ludao: { name: "Green Island", place: "Zhaori Hot Spring" },
    lanyu: { name: "Orchid Island", place: "Dongqing Bay" },
    tamsui: { name: "Tamsui", place: "Lover's Bridge at Fisherman's Wharf" },
    gaomei: { name: "Gaomei Wetlands", place: "the start of the boardwalk" },
    eryanping: { name: "Eryanping Trail", place: "the viewing deck about 1 km along the trail" },
    anping: { name: "Anping", place: "the Sunset Platform" },
    sizihwan: { name: "Sizihwan", place: "the beach" },
    guanshan: { name: "Guanshan", place: "the hillside in Hengchun" },
    penghu: { name: "Penghu", place: "Xiying Rainbow Bridge at Guanyinting" },
  },
  landmarks: {
    yushan: "Yushan Main Peak",
    "yushan-south": "Yushan South Peak",
    "yushan-north": "Yushan North Peak",
    jundashan: "Jundashan",
    mabolasishan: "Mabolasishan",
    "qilai-north": "Qilai North Peak",
    "hehuan-east": "Hehuan East Peak",
    shuishedashan: "Shuishedashan",
    dajianshan: "Dajianshan",
    ganzhuowanshan: "Ganzhuowanshan",
    beinanzhushan: "Beinanzhushan",
    chuyunshan: "Chuyunshan",
    guanshan: "Guanshan",
    qixingshan: "Qixingshan",
    guishandao: "Guishan Island",
    ludao: "Green Island",
    lanyu: "Orchid Island",
  },
  // 封閉、管制與開放時間；short 列在清單，text 寫在專頁
  notices: {
    alishanTrain: {
      short: "First sunrise train at 2:50 am",
      text: "On New Year's Day <official>the first sunrise train to Zhushan leaves Alishan Station at 2:50 am, and the first one back is at 7:15 am</official>. Online booking closes at noon on December 31; tickets are sold at Alishan Station from 1 to 5 pm that day, and any left go on sale at 2:20 am on New Year's Day.",
    },
    longpanNewYear: {
      short: "Possible traffic control on New Year's morning",
      text: "A road race and sunrise crowds are expected on New Year's morning, and <official>Provincial Highway 26 between Eluanbi and Fongchueisha may be controlled</official>. Check with the Hengchun police before you go.",
    },
    sandiaojiaoClosed: {
      short: "Closed, expected to reopen after August 1, 2027",
      text: "The Sandiaojiao Lighthouse area has been <official>closed since December 23, 2026, and the work is expected to last until August 1, 2027</official>. This includes the parking lot, the plaza and the trail to the easternmost viewing platform.",
    },
    hehuanSnow: {
      short: "Road may be closed before dawn when icy",
      text: "Until March 1, 2027, the road is <official>usually closed from 5 pm to 7 am when there is ice or snow on it</official>; the hours can change. You may not be able to get up there before sunrise, and snow chains may be required after it reopens. Closures are announced by 3 pm each day.",
    },
    hehuanNewYear: {
      short: "Snow possible January 1 to 4",
      text: "The Highway Bureau warns that <official>snow or ice is possible on the high part of Provincial Highway 14A from January 1 to 4, 2027</official>. It may close at night or be limited to vehicles with snow chains.",
    },
    hehuanCarpool: {
      short: "Carpool rule on weekends and holidays, midnight to 8 am",
      text: "On Provincial Highway 14A between Cuifeng and Dayuling, <official>a high-occupancy rule normally applies from midnight to 8 am on weekends and long holidays</official>, so cars need enough passengers to pass.",
    },
    yushanPermit: {
      short: "Permit required",
      text: "You must <official>apply for a permit in advance</official> to climb the main peak of Yushan.",
    },
    yushanSnow: {
      short: "Snow equipment required until the end of March",
      text: "From January 1 to March 31, 2027 it is snow season: <official>only teams with snow experience and full equipment can apply</official>, and single-day permits are suspended.",
    },
    taipingshanNewYear: {
      short: "Opens at 3 am on New Year's Day",
      text: "On New Year's Day 2027 the park <official>opens early, at 3 am</official>.",
    },
    taipingshanClosed: {
      short: "Closed on Lunar New Year's Eve",
      text: "Taipingshan is <official>closed all day on Lunar New Year's Eve</official>.",
    },
    taipingshanHours: {
      short: "Opens at 6 am on weekdays, 4 am on holidays and in summer",
      text: "Taipingshan <official>opens at 6 am on weekdays, and at 4 am on weekends, holidays and during the summer vacation</official>. When sunrise is soon after opening, you need to stay in the park the night before.",
    },
    ludaoHours: {
      short: "Hot spring not open in the morning",
      text: "The Zhaori Hot Spring <official>has opened only from 4 pm since December 2026</official>, so you cannot go in at dawn. Hours change with the season; check with the East Coast Administration before you go.",
    },
    sanxiantaiBridge: {
      short: "Arched bridge closed; the view is from the shore",
      text: "<official>The arched bridge is closed for repairs until the end of 2027</official>, so you cannot walk to the island. The times here are for the shore, which is not affected.",
    },
  },
  controls: {
    label: "Choose a date",
    date: "Go to a date",
    previous: "Previous day",
    next: "Next day",
    current: "Next one",
    submit: "Go",
    newYear: "New Year's Day {{year}}",
  },
  when: {
    today: "today",
    tomorrow: "tomorrow",
    date: "on {{date}}",
    withDate: "{{when}} ({{date}})",
  },
  list: {
    answer:
      "The first places to see the sunrise {{when}} are {{high}} in the mountains, at {{highTime}}, and {{low}} on low ground, at {{lowTime}}.",
    example:
      "These times take the mountains in front into account, so they are often later than the ones in the news. At Alishan, for example, the Sun does not appear until {{time}}, {{minutes}} minutes later than over a flat horizon.",
    sunrise: {
      title: "For sunrise",
      note: "When the Sun appears {{date}}, earliest first. All times are Taiwan time.",
    },
    sunset: {
      title: "For sunset",
      note: "When the Sun is last seen {{date}}, earliest first. All times are Taiwan time.",
    },
    late: "blocked, {{minutes}} min later",
    early: "blocked, {{minutes}} min earlier",
    highEarly: "high up, {{minutes}} min earlier",
    highLate: "high up, {{minutes}} min later",
    similar: "same as on flat land",
    cloud: "{{cover}}% cloud",
    noticeSeparator: " · ",
    // 那時候雲最少的地點，依雲量分三種說法
    clouds: {
      item: "{{name}} ({{cover}}%)",
      separator: ", ",
      clear: "Least cloud at that time: {{names}}, with a good chance of seeing the Sun.",
      mixed: "Most places have a fair amount of cloud. Least: {{names}}, so it is down to luck.",
      overcast: "Every place with a forecast looks overcast, so you may not see the Sun.",
      cloudy: "Most places look overcast. Least cloud: {{names}}, so you may not see the Sun.",
    },
  },
  direction: "{{direction}}, {{azimuth}}°",
  spot: {
    meta: {
      sunrise: {
        title: "{{name}} sunrise time: when you can see the Sun today",
        description:
          "Sunrise seen from {{name}} ({{place}}), with the mountains in front taken into account: when and where the Sun appears on any date, a table for the whole year and New Year's Day.",
      },
      sunset: {
        title: "{{name}} sunset time today",
        description:
          "Sunset seen from {{name}} ({{place}}): when and where the Sun goes down on any date, with a table for the whole year.",
      },
    },
    title: {
      sunrise: "When does the Sun appear at {{name}} {{when}}?",
      sunset: "When is sunset at {{name}} {{when}}?",
    },
    sunrise: {
      label: "The Sun appears",
      blocked:
        "Over a flat horizon at sea level, sunrise would be at {{flat}}. But the skyline in front is {{altitude}}° high, so it takes another {{minutes}} minutes for the Sun to appear.",
      high: "At {{elevation}} m above sea level you can see farther, so the Sun appears {{minutes}} minutes earlier than over a flat horizon.",
      similar: "This is within 4 minutes of sunrise over a flat horizon.",
      light:
        "The sky starts to light up at about {{time}}. To watch it change color, get there before then.",
    },
    sunset: {
      label: "The Sun is gone",
      blocked:
        "Over a flat horizon, sunset would be at {{flat}}. But the skyline in front is {{altitude}}° high, so the Sun disappears {{minutes}} minutes earlier.",
      high: "At {{elevation}} m above sea level you can see farther, so sunset is {{minutes}} minutes later than over a flat horizon.",
      similar: "This is within 4 minutes of sunset over a flat horizon.",
      light:
        "The light turns golden from {{golden}}, and the sky stays bright until about {{time}}.",
    },
    near: "{{direction}}, {{azimuth}}°, next to {{landmark}}",
    clouds: {
      clear:
        "The forecast is {{cover}}% cloud at that time, so you have a good chance of seeing the Sun.",
      mixed: "The forecast is {{cover}}% cloud at that time, so it is down to luck.",
      cloudy: "The forecast is {{cover}}% cloud at that time, so you may not see the Sun.",
      updated: "This cloud forecast was updated on {{date}} at {{time}}.",
      pending: "The cloud forecast is only available about two days ahead.",
    },
    skyline: {
      label: "The skyline seen from {{place}}. {{sun}} {{landmarks}}",
      sunrise:
        "The Sun appears at {{time}} in the {{direction}}, at {{azimuth}}°, {{altitude}}° up.",
      sunset:
        "The Sun disappears at {{time}} in the {{direction}}, at {{azimuth}}°, {{altitude}}° up.",
      landmarks: "Marked on the skyline: {{names}}.",
      caption: "The skyline seen from {{place}}, with compass bearings below.",
      hidden: "The dashed line is where the Sun is hidden behind the mountains.",
      after: "Once it appears, the Sun is drawn every 15 minutes.",
      before: "Before it disappears, the Sun is drawn every 15 minutes.",
      flat: "Flat horizon {{time}}",
    },
    year: {
      sunrise: "Sunrise at {{name}} in {{year}}",
      sunset: "Sunset at {{name}} in {{year}}",
      note: "When the Sun can be seen, for three days in each month. The same date usually differs by no more than a minute from year to year.",
      month: "Month",
      day: "{{day}}",
    },
    place: {
      title: "The exact spot",
      text: "{{place}}, {{elevation}} m above sea level, at {{latitude}}° N, {{longitude}}° E.",
      note: "Where mountains or an island are in front, a different spot can change the time by several minutes.",
      nearby: {
        wuling:
          "The two ends of the parking lot next to it are far apart in time. On New Year's Day 2027, the Sun appears at about 7:13 from the southwest corner, but not until about 7:32 from the northeast corner.",
        waiao:
          "On the beach by the Wai'ao visitor center, farther south, Guishan Island is not in the way around New Year. On New Year's Day 2027, the Sun appears there at 6:37.",
      },
      train:
        "Many people take the narrow-gauge train up to Zhushan for sunrise. Its departure follows the sunrise and changes daily; <train>the railway announces the next morning's times at about 4:30 pm</train>. Book ahead, as weekends fill up quickly.",
      all: "See all the places",
    },
    adjacent: { label: "Other places", previous: "Previous", next: "Next" },
  },
  faq: {
    title: "Common questions",
    first: {
      question: "Where in Taiwan is the first sunrise of the year?",
      answer:
        "<museum>According to the Taipei Astronomical Museum</museum>, the first sunrise of 2027 is at 6:28 on Maxishan in Hualien, 3,443 m high and hard to reach. Hongtoushan on Orchid Island follows at 6:29. The first on low ground on the main island is Longpan Park in Kenting, at 6:33. This page also includes the extra bending of light when you look down from a height, so Yushan comes out at 6:27. Maxishan would be about a minute earlier this way, too.",
    },
    news: {
      question: "Why are these times later than the ones in the news?",
      answer:
        "News reports usually allow for the altitude, but not for the mountains in front. For Alishan on New Year's Day 2027, <news>the reported time is 6:31</news>. But Yushan is in the way: <railway>the forest railway expects the Sun to appear at Zhushan at 7:05</railway>, the same as calculated here.",
    },
    arrive: {
      question: "How early should I get there?",
      answer:
        "The sky lights up 22 to 26 minutes before sunrise over a flat horizon. This is called first light. To watch it change color, get there before then. Where high mountains are in front, there is a long wait after that: at Sun Moon Lake on New Year's Day, the Sun appears almost an hour and a half after first light.",
    },
    safety: {
      question: "Is it safe to look at the rising Sun?",
      answer:
        "Do not stare at it, and never look at it through binoculars, a telephoto lens or a viewfinder without a solar filter: <nasa>that causes severe eye injury at once</nasa>.",
    },
  },
  sources: {
    title: "Sources and limits",
    terrain:
      "Skylines are calculated from the 30 m elevation data of the <dem>Copernicus DEM</dem>, including the curvature of the Earth and the bending of light. Checked against <railway>the forest railway's year-round table for Zhushan</railway>, using the middle day of each period, about 80% of the times are within 2 minutes and the largest difference is 5 minutes.",
    places:
      "Locations are from <osm>OpenStreetMap</osm> contributors, and mountain positions are from <wikidata>Wikidata</wikidata>.",
    clouds:
      "Cloud forecasts are from <met>MET Norway</met> (CC BY 4.0). They are averages over a wide area, so they cannot show clouds far out at sea, or tell whether clouds are above or below a summit.",
    limits:
      "Trees and buildings within 200 m are not included, nor are sudden road closures. Closures and rules were checked on December 30, 2026; they can change and may not be complete, so check local announcements before you go.",
    notice:
      "Elevation data notice: Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.",
  },
} satisfies typeof zhTW;
