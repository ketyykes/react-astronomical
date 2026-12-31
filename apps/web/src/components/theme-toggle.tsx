import { Button } from "@react-astronomical/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@react-astronomical/ui/components/dropdown-menu";
import { EyeIcon, MoonIcon, SunIcon } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

import { setEffects, useEffects } from "@/hooks/use-effects";
import { NIGHT_THEME_COLOR, useNightMode } from "@/hooks/use-night-mode";

const THEMES = ["light", "dark", "system", "night"] as const;

export function ThemeToggle() {
  const { t } = useTranslation();
  const { theme, changeTheme } = useNightMode();
  const effects = useEffects();
  const id = useId();

  return (
    <DropdownMenu>
      {/* 由 React 放進 head；載入時沿用 root.tsx 行內腳本先加入的那一個 */}
      {theme === "night" && <meta name="theme-color" content={NIGHT_THEME_COLOR} />}
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("theme.label")}
            className="size-11 noscript:hidden"
          />
        }
      >
        {/* 圖示交給 CSS 切換：伺服器不知道主題，依 state 渲染會造成 hydration 不一致 */}
        <SunIcon className="dark:hidden" />
        <MoonIcon className="hidden dark:block [.night_&]:hidden" />
        <EyeIcon className="hidden [.night_&]:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 max-w-(--available-width)">
        <DropdownMenuRadioGroup value={theme} onValueChange={changeTheme}>
          {THEMES.map((value) => (
            <DropdownMenuRadioItem
              key={value}
              value={value}
              aria-labelledby={`${id}-${value}`}
              aria-describedby={value === "night" ? `${id}-note` : undefined}
              className="min-h-11 text-base"
            >
              <span>
                <span id={`${id}-${value}`}>{t(`theme.${value}`)}</span>
                {value === "night" && (
                  <span
                    id={`${id}-note`}
                    className="mt-1 block text-sm text-pretty text-muted-foreground"
                  >
                    {t("theme.nightNote")}
                  </span>
                )}
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          checked={effects === "on"}
          onCheckedChange={setEffects}
          aria-labelledby={`${id}-effects`}
          aria-describedby={`${id}-effects-note`}
          className="min-h-11 text-base"
        >
          <span>
            <span id={`${id}-effects`}>{t("effects.label")}</span>
            <span
              id={`${id}-effects-note`}
              className="mt-1 block text-sm text-pretty text-muted-foreground"
            >
              {t(`effects.note.${effects ?? "off"}`)}
            </span>
          </span>
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
