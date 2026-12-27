import type zhTW from "../zh-TW/common";

export default {
  nav: {
    home: "Home",
    dashboard: "Dashboard",
  },
  theme: {
    toggle: "Toggle theme",
    light: "Light",
    dark: "Dark",
    system: "System",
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
  },
  loading: "Loading...",
} satisfies typeof zhTW;
