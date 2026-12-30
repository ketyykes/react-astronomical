import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import type { City } from "@/lib/cities";

import type { EclipseSummary, EclipseView } from "../eclipse-details.server";

/** 開頭的答案連到這裡 */
export const SAFETY_ID = "eye-safety";

/** 觀看時的安全提醒；日食與月食完全不同，日食一律顯示護眼方式 */
export function EclipseSafety({
  eclipse,
  view,
  city,
}: {
  eclipse: EclipseSummary;
  view: EclipseView | null;
  city: City;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);

  if (eclipse.type === "lunar") {
    return (
      <ContentSection title={t("detail.lunarSafety.title")}>
        <p className="text-lg leading-relaxed font-bold text-pretty">
          {t("detail.lunarSafety.rule")}
        </p>
        <p className="mt-2 leading-relaxed text-pretty">
          {t(`detail.lunarSafety.tip.${eclipse.kind}`)}
        </p>
      </ContentSection>
    );
  }

  let exception: "total" | "partial" | "none" = "none";
  if (view) {
    exception = view.type.kind === "total" ? "total" : "partial";
  }

  return (
    <div id={SAFETY_ID} className="scroll-mt-6">
      <ContentSection title={t("detail.solarSafety.title")}>
        <p className="text-lg leading-relaxed font-bold text-pretty">
          {t("detail.solarSafety.rule")}
        </p>
        <p className="mt-2 leading-relaxed text-pretty">
          {t(`detail.solarSafety.exception.${exception}`, { city: t(`cities:${city.id}`) })}
        </p>
        <div className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
          <div>
            <h3 className="font-bold">{t("detail.solarSafety.projection.title")}</h3>
            <p className="mt-1 text-sm leading-relaxed text-pretty">
              {t("detail.solarSafety.projection.text")}
            </p>
          </div>
          <div>
            <h3 className="font-bold">{t("detail.solarSafety.gear.title")}</h3>
            <p className="mt-1 text-sm leading-relaxed text-pretty">
              <Trans
                t={t}
                i18nKey="detail.solarSafety.gear.text"
                components={{
                  nasa: (
                    <a
                      href="https://science.nasa.gov/eclipses/safety/"
                      rel="noreferrer"
                      className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                    />
                  ),
                }}
              />
            </p>
          </div>
        </div>
      </ContentSection>
    </div>
  );
}
