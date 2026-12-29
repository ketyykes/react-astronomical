import { useTheme } from "next-themes";

// 切到夜視前的主題選項，關閉夜視後清除
const PREVIOUS_THEME_KEY = "theme-before-night";

/** 切換主題；切到夜視模式時記住原本的選項，關閉後才回得去 */
export function useNightMode() {
  const { theme = "system", setTheme } = useTheme();

  function changeTheme(next: string) {
    try {
      if (next !== "night") {
        localStorage.removeItem(PREVIOUS_THEME_KEY);
      } else if (theme !== "night") {
        localStorage.setItem(PREVIOUS_THEME_KEY, theme);
      }
    } catch {
      // 瀏覽器不允許使用儲存空間時照樣切換，只是關閉後改為跟隨系統
    }
    setTheme(next);
  }

  function toggleNightMode() {
    changeTheme(theme === "night" ? getPreviousTheme() : "night");
  }

  return { theme, changeTheme, toggleNightMode };
}

function getPreviousTheme(): string {
  try {
    return localStorage.getItem(PREVIOUS_THEME_KEY) ?? "system";
  } catch {
    return "system";
  }
}
