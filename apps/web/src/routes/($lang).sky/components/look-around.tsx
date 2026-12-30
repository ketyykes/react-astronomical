import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { isDarkEnough, SKY_SIDES, type SkyItem, type SkyView } from "@/lib/astronomy/sky-view";

/** 依方位列出看得到的行星、月亮、亮星與星座 */
export function LookAround({ view }: { view: SkyView }) {
  const { t } = useTranslation(["sky-chart", "sky"]);
  const getCityPath = useCityPath();

  function getName(item: SkyItem): string {
    if (item.kind === "planet") return t(`sky:planets.${item.id}`);
    if (item.kind === "star") return t(`sky:stars.${item.id}`);
    if (item.kind === "constellation") return t(`sky:constellations.${item.id}`);
    return t("sky:moon");
  }

  return (
    <ContentSection title={t("around.title")} note={t("around.note")}>
      {isDarkEnough(view.light) ? (
        <dl className="border-t border-foreground">
          {SKY_SIDES.map((side) => (
            <div key={side} className="grid gap-x-6 gap-y-1 border-b py-4 sm:grid-cols-[7rem_1fr]">
              <dt className="font-bold">{t(`around.sides.${side}`)}</dt>
              <dd className="flex flex-wrap gap-x-4 gap-y-1 leading-relaxed tabular-nums">
                {view.sides[side].length === 0 && (
                  <span className="text-muted-foreground">{t("around.empty")}</span>
                )}
                {view.sides[side].map((item) => {
                  const text = t("around.item", {
                    name: getName(item),
                    altitude: Math.round(item.altitude),
                  });
                  if (item.kind === "constellation") {
                    return (
                      <Link
                        key={item.id}
                        to={getCityPath(`/constellations/${item.id}`)}
                        className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                      >
                        {text}
                      </Link>
                    );
                  }
                  return (
                    <span key={item.id} className={item.kind === "star" ? undefined : "font-bold"}>
                      {text}
                    </span>
                  );
                })}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="leading-relaxed">{t("around.bright")}</p>
      )}
    </ContentSection>
  );
}
