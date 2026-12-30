import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { isDarkEnough, type SkyView } from "@/lib/astronomy/sky-view";
import { formatNumber } from "@/lib/format-number";

import { useBrightText } from "../use-bright-text";

/** 看起來最亮的幾顆行星與恆星 */
export function BrightestList({ view }: { view: SkyView }) {
  const { t } = useTranslation("sky-chart");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const getBrightText = useBrightText();

  return (
    <ContentSection title={t("brightest.title")} note={t("brightest.note")}>
      {isDarkEnough(view.light) ? (
        <ol data-testid="brightest" className="border-t border-foreground">
          {view.brightest.map((item) => {
            const { name, ...position } = getBrightText(item);
            return (
              <li
                key={item.id}
                className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 border-b py-3 leading-relaxed tabular-nums sm:grid-cols-[7rem_1fr_auto]"
              >
                <span className="font-bold">{name}</span>{" "}
                <span className="max-sm:order-1 max-sm:col-span-2">
                  {t("brightest.position", position)}
                </span>{" "}
                <span className="text-right text-muted-foreground">
                  {t("brightest.magnitude", { magnitude: formatNumber(item.magnitude, locale, 1) })}
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="leading-relaxed">{t("around.bright")}</p>
      )}
      <p className="mt-4 max-w-prose leading-relaxed text-pretty">
        <Trans
          t={t}
          i18nKey="brightest.moving"
          components={{
            iss: (
              <Link
                to={getCityPath("/iss")}
                className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
            tiangong: (
              <Link
                to={getCityPath("/iss/tiangong")}
                className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
          }}
        />
      </p>
    </ContentSection>
  );
}
