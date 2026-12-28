import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { StargazingNight } from "@/lib/astronomy/stargazing.server";
import type { City } from "@/lib/cities";
import { getNightWindow } from "@/lib/night-window";

/** 今晚的雲量判斷；天黑時段已過或預報不足時不顯示。來源與授權標示在連結的觀星預報頁 */
export function CloudLine({
  clouds: { date, rating, window, minCloud },
  city,
}: {
  clouds: Pick<StargazingNight, "date" | "rating" | "window" | "minCloud">;
  city: City;
}) {
  const { t } = useTranslation(["home", "sky"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();

  function getText(): string | null {
    if (rating === "poor" && minCloud !== null) {
      if (minCloud === 100) return t("cloud.overcast");
      return t("cloud.poor", { cloud: Math.floor(minCloud) });
    }
    if (!window || (rating !== "good" && rating !== "mixed")) {
      return null;
    }
    const { kind, values } = getNightWindow(window, date, locale, city.timeZone);
    return t(`cloud.${rating}`, {
      window: t(`sky:windows.${kind}`, values),
      cloud: Math.round(window.cloud),
    });
  }

  const text = getText();
  if (!text) {
    return null;
  }
  return (
    <p data-testid="cloud-line" className="leading-relaxed text-pretty tabular-nums">
      {text}
      {locale === "en" && " "}
      <Link
        to={getCityPath("/stargazing")}
        className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
      >
        {t("cloud.details")}
      </Link>
    </p>
  );
}
