import { Button } from "@react-astronomical/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@react-astronomical/ui/components/dropdown-menu";
import { MoonIcon, SunIcon } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

import { useNightMode } from "@/hooks/use-night-mode";

const THEMES = ["light", "dark", "system", "night"] as const;

export function ThemeToggle() {
  const { t } = useTranslation();
  const { theme, changeTheme } = useNightMode();
  const id = useId();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label={t("theme.label")} />}
      >
        {/* 圖示交給 CSS 切換：伺服器不知道主題，依 state 渲染會造成 hydration 不一致 */}
        <SunIcon className="dark:hidden" />
        <MoonIcon className="hidden dark:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuRadioGroup value={theme} onValueChange={changeTheme}>
          {THEMES.map((value) => (
            <DropdownMenuRadioItem
              key={value}
              value={value}
              aria-labelledby={`${id}-${value}`}
              aria-describedby={value === "night" ? `${id}-note` : undefined}
            >
              <span>
                <span id={`${id}-${value}`}>{t(`theme.${value}`)}</span>
                {value === "night" && (
                  <span id={`${id}-note`} className="mt-1 block text-muted-foreground">
                    {t("theme.nightNote")}
                  </span>
                )}
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
