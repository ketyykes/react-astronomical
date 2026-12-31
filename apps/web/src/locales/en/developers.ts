import type zhTW from "../zh-TW/developers";

export default {
  meta: {
    title: "For developers and AI | Astronomy API, Markdown and MCP",
    description:
      "Free astronomy data with no API key: tonight's sky, sunrise and sunset, eclipses, meteor showers, Moon phases, planets, ISS passes, asteroids, the aurora, stargazing conditions, rocket launches, deep space probes, Mars, space history and constellations. Copy ready-made examples for the JSON API, Markdown, MCP and calendar subscription.",
  },
  title: "For developers and AI",
  intro:
    "Your programs and AI agents can read all the astronomy data on this site directly. There is no key and no sign-up: copy an example below and it works.",
  api: {
    note: "For people who write code. It is read-only, and browsers can call it from any other site.",
    request: "Tonight's sky with curl",
    response: "Part of the response",
  },
  endpoints: {
    title: "Endpoints",
    openapi:
      "Every field is described in the <openapi>OpenAPI document</openapi>, which you can import into an API tool or use to generate code.",
    parameters: "Parameters: ",
    page: "Web page: ",
    descriptions: {
      tonight:
        "Tonight's sunset, darkness and sunrise, the Moon phase and the planets you can see.",
      sky: "The sky at a given moment: how dark it is, whether the Moon is up, and the planets, bright stars and constellations above the horizon, with altitude and direction, plus the five that look brightest. Terrain, light pollution and weather are not included.",
      events:
        "The next events you can see, in time order: eclipses, meteor showers, full moons, planet conjunctions, the Moon passing a planet, and Mars, Jupiter and Saturn oppositions.",
      eclipses:
        "The next solar and lunar eclipse you can see, plus what the city sees of every eclipse in the next 10 years and the next total and annular solar eclipse there before 2100.",
      "meteor-showers":
        "The next peak of 13 major meteor showers, with the best viewing hours, meteors per hour and moonlight.",
      moon: "When the Moon is up on any night: phase, illumination, Chinese lunar date, moonrise and moonset, and the planets and bright stars beside it, plus the Moon right now, the next principal phases, and a calendar for one month. Terrain and weather are not included.",
      "full-moons":
        "Every full and new moon of one year from 2026 to 2050, with time, lunar date and distance, and with supermoons, blue moons, the largest and smallest full moon, the Mid-Autumn Festival and eclipses marked.",
      sun: "Sunrise, sunset, day length, twilight, golden hour and blue hour on any date, with the direction of the rising and setting Sun, plus the length of the noon shadow, the days it is shortest, and the current and next of the 24 solar terms. Times are rounded to the nearest minute and do not account for terrain or elevation.",
      "sun-spots":
        "When the Sun can be seen from 23 sunrise and sunset spots in Taiwan on any date, accounting for the mountains in front and the height of the viewpoint but not the weather, closures or opening hours; each has an official page. Use spot for a single place; there is no city parameter.",
      "street-sunsets":
        "The days on which the setting Sun lines up with 8 streets in Taiwan in any year from 2025 to 2050: two events of three days per street, with times and the direction of the street. Calculated from the position of the Sun; the dates match the Central Weather Administration forecasts for 2025 to 2027 and may differ by one day in other years. The weather is not included. There is no city parameter.",
      planets:
        "When and where to see each of the seven planets tonight or on any other night, with altitude, brightness and equipment, plus oppositions, elongations and conjunctions in the next 12 months and whether you can see them, the next nights when the Moon passes a planet, and planetary alignments up to 2035 (periods when four or more naked-eye planets are up at once, and the next time all five are).",
      "solar-system":
        "Where the eight planets are around the Sun on any day from 1900 to 2100, with their distances from the Sun and Earth and the light time.",
      asteroids:
        "Known asteroids that will come within 10 times the distance to the Moon in the next 60 days, with the time of closest approach, distance, speed and estimated size, all with uncertainties. The data comes from NASA JPL and is updated at most about every 12 hours. An empty list means none is known, not that none will come.",
      exoplanets:
        "How many exoplanets are confirmed, the nearest ones, and those closest to Earth in size and starlight, from the NASA Exoplanet Archive. It does not say whether any of them has air, water or life.",
      iss: "Passes of the International Space Station or Tiangong (choose with station) visible to the naked eye in the next 7 days, with times, directions and altitudes, plus where the station is now. Responses may be cached for up to 5 minutes, so read the position as of currentPosition.asOf.",
      aurora:
        "Aurora forecast for 18 popular destinations: the chance on each of the next three nights with darkness, clouds and moonlight, the Kp index now and for three days, warnings in effect, the aurora probability for the coming hour and a 27-day outlook, plus the season, monthly cloud cover and Kp needed for planning a trip. Compiled from NOAA Space Weather Prediction Center and other public data; not an official forecast. Choose with place; there is no city parameter.",
      launches:
        "Upcoming rocket launches worldwide, with the time, rocket, mission and launch site.",
      probes: "Current distance, signal time and speed of the Voyagers, Pioneers and New Horizons.",
      mars: "The current distance and brightness of Mars, its next oppositions and the next launch windows.",
      "landing-sites":
        "Every soft landing on the Moon or Mars: date, agency, coordinates, place, outcome and current status. Choose with body, moon or mars. Crashes and failed missions are not included; the list is kept by hand and was last checked on dataDate.",
      history:
        "What happened in space on a given month and day, with the year, a description and the source. The list is a selection: when nothing is listed for the day, events is empty, and next gives the following day that has events.",
      birthday:
        "The sky on the night of a birthday: Moon phase, visible planets and the constellation the Sun was in, plus ages on seven planets and a birthday star. The date is required.",
      constellations:
        "Whether you can see each of the 88 constellations from the city, the best months, and when and where each is highest tonight or on the night of date. Pass id for a single one to also get its bright stars, nearby constellations, area and the latitudes that can see it.",
      "milky-way":
        "Whether the brightest part of the Milky Way, its center, is visible on a night: hours, direction, altitude and moonlight, the reason if it is not, and the next night when it is. Weather and light pollution are not included.",
      stargazing:
        "Whether tonight and the next two nights are good for stargazing: rating, clearest time, dark hours, moonlight, and hourly cloud cover from sunset to sunrise. The cloud forecast is based on data from MET Norway (CC BY 4.0) and the ratings are ours. Light pollution and how clear the air is are not included.",
      "stargazing-spots":
        "Rating, clearest period and average cloud cover for tonight and the next two nights at 16 stargazing spots in Taiwan, with an official page for each; opening hours and closures are not checked. The rating rules are the same as in stargazing. Light pollution is not compared.",
    },
  },
  parameters: {
    title: "Parameters",
    note: "All of them are optional except date for birthday. A misspelled name or code returns 400 instead of falling back to a default.",
    descriptions: {
      city: "Observing city, taipei by default. Available codes: {{cities}}. Launches, probes, Mars, asteroids, exoplanets, landing sites and space history list the same things for every city, but times are still given in local time for it.",
      place:
        "Aurora destination, yellowknife by default; others include tromso, reykjavik and hobart. The OpenAPI document lists every code. Times are given in local time for it.",
      spot: "Sunrise or sunset spot, such as alishan, sun-moon-lake or gaomei. Leave it out for every place; the codes are in the id field of the response.",
      body: "Which world landing-sites covers, moon (default) or mars.",
      lang: "Language of the names and of the page to cite: zh-TW (default) or en.",
      id: "Constellation id: the IAU abbreviation in lowercase, such as ori for Orion. Leave it out for a summary of all 88.",
      station: "Which station iss covers: iss (International Space Station, default) or tiangong.",
      limit: "How many events to list, from 1 to 20. The default is 5.",
      month:
        "Month of the calendar as YYYY-MM, from 1900-01 to 2100-12. The default is the month of date, or the current month in the city without a date.",
      time: "Time for sky as HH:MM on a 24-hour clock. Use it with date; the default is 21:00.",
      year: "Year for full-moons, from 2026 to 2050. The default is the current year in the city. For street-sunsets, from 2025 to 2050, defaulting to the year of the next event.",
      date: "Date as YYYY-MM-DD, from 1900-01-01. For birthday it is the date of birth: required, no later than today in the city. For sun it is the local date and for solar-system the date of the planet positions: both up to 2100-12-31, defaulting to today in the city. For sun-spots it is the date in Taiwan, also up to 2100-12-31, defaulting to the next sunrise or sunset at each place. For moon, planets and constellations it is the night that starts on that date, up to 2100-12-31, defaulting to tonight. For sky it is the date of the moment, defaulting to now. For milky-way it is the night to check: from tonight to 365 days later, defaulting to tonight. For history it is only the month and day as MM-DD, also defaulting to today in the city.",
    },
  },
  format: {
    title: "Response format",
    success:
      "On success, <code>data</code> holds the data and <code>meta</code> holds the time it was generated, the matching web page and the sources. Times in <code>data</code> are ISO 8601 in the selected city's local time (the selected place's for the aurora, and Taiwan time for sun-spots and street-sunsets) with the UTC offset, such as <code>2026-12-28T18:06:51+09:00</code>, so you can quote them as they are. Launch times known only to the day are the exception and stay in UTC (<code>+00:00</code>).",
    error:
      "On failure there is only <code>error</code>, with a code, a message and details. Invalid parameters return 400, an unknown endpoint 404 and a failed calculation 500. If the external source for launches, the space station, the aurora, asteroids or clouds has no data for now, you get 503 with a <code>Retry-After</code> header in seconds, which does not mean there are no launches, passes, auroras, asteroids or clouds. The aurora has three sources: if only some of them fail you still get 200, with <code>null</code> for what is missing.",
    example: "A 400 error",
  },
  markdown: {
    note: "For letting an AI read a whole page, or for saving it as notes.",
    description:
      "Every public page has a Markdown version. It has the same content without the navigation and graphics, and starts with the title, URL and time of retrieval.",
    query: "With a URL parameter",
    header: "With an Accept header",
  },
  mcp: {
    note: "For AI assistants and agents, so they can look things up while answering.",
    description:
      "The MCP server offers the same data as the endpoints above, with one read-only tool per endpoint. It uses Streamable HTTP and needs no sign-in.",
    url: "Server URL",
    claudeCode: "Claude Code, run in a terminal",
    vsCode: "GitHub Copilot in VS Code, saved as .mcp.json in the project root",
    claude:
      "In Claude on the web, open the <connectors>connectors page</connectors>, click “+ Add”, then “Add custom connector”. Paste the server URL, click “Continue”, choose “No sign-in”, then click “Add”. On Team and Enterprise plans, an admin adds it in the organization settings.",
    others: "Any other client that supports Streamable HTTP only needs the server URL.",
    webMcp:
      "In browsers with WebMCP, which is still experimental, every page on this site offers the same tools.",
  },
  calendar: {
    title: "Calendar",
    note: "For seeing sky events in the calendar on your phone or computer.",
    description:
      "In your calendar app, choose to subscribe by URL and paste the address below. It lists a year of eclipses, meteor showers, full moons, planet conjunctions, the Moon passing a planet, and Mars, Jupiter and Saturn oppositions for the city and keeps itself up to date. Change city and lang in the address for another city or language. The city codes are the same as for the API above, but the calendar falls back to Taipei for a wrong code, whereas the API returns 400.",
    url: "Subscription URL",
  },
  widgets: {
    title: "Website widgets",
    note: "For showing the Moon phase or sky events on your own website.",
    description:
      "No programming needed: choose a city and a theme on the <widgets>widgets page</widgets>, then copy the code and paste it in.",
  },
  usage: {
    title: "Usage and citation",
    cache:
      "Successful API responses can be cached for 5 minutes. Please reuse the same result during that time instead of requesting it again every few seconds.",
    rateLimit:
      "The JSON API and MCP together allow about 60 requests per minute per IP address. Beyond that you get 429; wait for the number of seconds in the <code>Retry-After</code> header before trying again. People on the same network may share one IP address and are counted together. Each message in an MCP batch counts as one request. Web pages are not limited. Our code only uses the address for counting and does not log or store it; Cloudflare, which hosts this site, may keep IP addresses in its system logs for a short time.",
    cite: "When you use the data, please link to the <code>meta.url</code> in the response. It is the web page that shows the same data, so readers can check it themselves.",
  },
  sources: {
    title: "Sources and limits",
    limits:
      "Event times are calculated and do not account for weather, terrain or buildings; stargazing provides cloud cover separately. Launch schedules can change at any time, and space station passes shift when it adjusts its orbit, so fetch the data again before you rely on it. Aurora forecasts change often, and clouds can hide the aurora. Launch windows to Mars are ideal estimates; real missions usually differ by a few weeks.",
  },
} satisfies typeof zhTW;
