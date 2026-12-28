import type zhTW from "../zh-TW/common";

export default {
  site: {
    name: "Skywell",
    tagline: "The whole sky, from the bottom of the well",
  },
  skipToContent: "Skip to main content",
  nav: {
    label: "Main",
    tonight: "Tonight",
    eclipses: "Eclipses",
    meteors: "Meteors",
    aurora: "Aurora",
    moon: "Moon",
    planets: "Planets",
    iss: "ISS",
    launches: "Launches",
    probes: "Probes",
    mars: "Mars",
    lab: "Lab",
  },
  cityPicker: {
    label: "Observing city",
    submit: "Update",
  },
  copy: {
    idle: "Copy",
    copied: "Copied",
    failed: "Copy failed",
  },
  breadcrumbs: "Breadcrumbs",
  directions: {
    n: "north",
    ne: "northeast",
    e: "east",
    se: "southeast",
    s: "south",
    sw: "southwest",
    w: "west",
    nw: "northwest",
  },
  footer: {
    developers: "For developers and AI",
    widgets: "Website widgets",
    catalog: "Star catalog",
    catalogSource: "d3-celestial (BSD-3-Clause)",
    computation: "Astronomical calculations",
    computationSource: "Astronomy Engine",
    note: "Times come from astronomical algorithms and do not account for terrain or weather.",
  },
  theme: {
    label: "Change theme",
    light: "Light",
    dark: "Dark",
    system: "System",
    night: "Night vision (red)",
    nightNote: "Red light is gentler on dark-adapted eyes; dim your screen too",
  },
  liveView: {
    unsupported:
      "Your browser can't show the live view, which needs WebGL 2. The image above is a still of the same scene.",
  },
  userMenu: {
    signIn: "Sign In",
    myAccount: "My Account",
    signOut: "Sign Out",
  },
  error: {
    title: "Oops!",
    unexpected: "An unexpected error occurred.",
    notFound: "The requested page could not be found.",
    backHome: "Back to home",
  },
  loading: "Loading...",
} satisfies typeof zhTW;
