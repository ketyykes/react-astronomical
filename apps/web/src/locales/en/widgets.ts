import type zhTW from "../zh-TW/widgets";

export default {
  meta: {
    title: "Free Moon phase and sky event widgets for your website",
    description:
      "Show today's Moon phase or the next sky events on your website. It's free, with no sign-up. Pick a city and a light or dark look, then paste one iframe.",
  },
  title: "Widgets for your website",
  intro:
    "Show today's Moon phase or the next sky events on your website. It's free, with no sign-up. Pick what to show and how it looks, then copy the code and paste it in.",
  names: { moon: "Moon phase today", events: "Coming up in the sky" },
  content: { label: "Content", moon: "Moon phase", events: "Sky events" },
  theme: { label: "Theme", auto: "Match device", light: "Light", dark: "Dark" },
  preview: "Preview",
  code: {
    title: "Code",
    note: "Paste it into your page where you want the widget to appear.",
    name: "HTML",
    wordpress:
      "In WordPress, add a Custom HTML block to your post or page and paste the code into it. Some WordPress.com plans don't allow iframes, so check that it shows up after you publish.",
    size: "The widget adjusts to the space it has, anywhere from 200 to 600 pixels wide. To let it grow wider, change max-width.",
    blocked:
      "If nothing shows up, your site may not allow content from other sites. Add this domain to the ones it allows: {{host}}.",
  },
  terms: {
    title: "Good to know",
    updates: "It updates every 10 minutes and uses local dates for the city you pick.",
    privacy: "It has no tracking, sets no cookies and runs no JavaScript.",
    commercial: "You can use it on personal and commercial websites.",
    credit: "Please keep the link back to this site.",
  },
  embed: {
    lit: "{{percent}}% lit",
  },
} satisfies typeof zhTW;
