import { Button } from "@react-astronomical/ui/components/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@react-astronomical/ui/components/sheet";
import { MenuIcon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";

import { NAV_CATEGORIES } from "@/lib/navigation";

import { EffectsButton } from "./effects-button";
import { NavLinks } from "./nav-links";
import { NightModeButton } from "./night-mode-button";

// 與 Tailwind 的 lg 相同，改為顯示 MainNav 的寬度
const WIDE_SCREEN = "(width >= 64rem)";

/** 較窄螢幕的主導覽：漢堡按鈕與從右側滑出的選單，一次列出所有分類與頁面 */
export function MobileNav() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  // 按上一頁或下一頁換頁時也要關閉
  useEffect(() => setIsOpen(false), [pathname]);

  // 開啟時轉成寬螢幕，按鈕會消失，選單也要關閉，否則背景仍然不能捲動
  useEffect(() => {
    const media = window.matchMedia(WIDE_SCREEN);
    const close = () => setIsOpen(false);
    media.addEventListener("change", close);
    return () => media.removeEventListener("change", close);
  }, []);

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            aria-label={t("nav.menu")}
            className="size-11 lg:hidden noscript:hidden"
          />
        }
      >
        <MenuIcon className="size-5" />
      </SheetTrigger>
      <SheetContent className="overflow-y-auto overscroll-contain data-[side=right]:w-[calc(100%-3rem)]">
        <div className="flex items-center justify-between py-2 pr-2 pl-5">
          <SheetTitle className="text-lg font-bold">{t("nav.menu")}</SheetTitle>
          <SheetClose
            render={<Button variant="ghost" aria-label={t("nav.close")} className="size-11" />}
          >
            <XIcon className="size-5" />
          </SheetClose>
        </div>
        <div className="mx-5 mb-4 flex flex-wrap gap-2">
          <NightModeButton
            onToggle={() => setIsOpen(false)}
            className="grow justify-start font-bold"
          />
          <EffectsButton
            onToggle={() => setIsOpen(false)}
            className="grow justify-start font-bold"
          />
        </div>
        <nav aria-label={t("nav.label")} className="space-y-4 px-5 pb-6">
          {NAV_CATEGORIES.map((category) => (
            <section key={category.key}>
              <h3 className="border-b pb-1 text-muted-foreground">
                {t(`nav.categories.${category.key}`)}
              </h3>
              <NavLinks
                category={category}
                onNavigate={() => setIsOpen(false)}
                className="grid grid-cols-[repeat(auto-fill,minmax(max(6.5rem,40%),1fr))] gap-x-3"
                linkClassName="flex min-h-11 items-center py-1 font-bold decoration-primary decoration-2 underline-offset-4 -outline-offset-2 outline-ring focus-visible:outline-2 aria-[current=page]:underline"
              />
            </section>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
