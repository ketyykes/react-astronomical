import { useId, useState } from "react";
import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { EARTH_MODELS, type EarthModel, shrinkNeighbors } from "@/lib/physics/cosmic-scale";
import { formatLength } from "@/lib/physics/cosmic-scale-format";

const MODELS = Object.keys(EARTH_MODELS) as EarthModel[];

/** 把地球縮成彈珠等物品，換算其他天體的大小與距離 */
export function ShrunkEarth() {
  const { t } = useTranslation("scale");
  const { locale } = useLocale();
  const labelId = useId();
  const [model, setModel] = useState<EarthModel>("marble");
  const { meters } = EARTH_MODELS[model];

  return (
    <ContentSection title={t("shrunk.title")} note={t("shrunk.note")}>
      <div data-md-skip className="mb-6 noscript:hidden">
        <p id={labelId} className="text-sm text-muted-foreground">
          {t("shrunk.label")}
        </p>
        <div role="group" aria-labelledby={labelId} className="mt-2 flex max-[22.4rem]:flex-wrap">
          {MODELS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={model === id}
              onClick={() => setModel(id)}
              className="h-11 cursor-pointer border border-input px-4 outline-ring not-first:-ml-px hover:bg-secondary focus-visible:z-10 focus-visible:outline-2 aria-pressed:z-10 aria-pressed:border-foreground aria-pressed:font-bold"
            >
              {t(`shrunk.models.${id}`)}
            </button>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="tabular-nums">
        {t("shrunk.basis", {
          model: t(`shrunk.models.${model}`).toLocaleLowerCase(locale),
          size: formatLength(t, meters, locale, 2),
        })}
      </p>
      <dl className="mt-3 border-t border-foreground tabular-nums">
        {shrinkNeighbors(meters).map(({ id, from, size, distance }) => (
          <div
            key={id}
            className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 border-b py-3 max-[22.4rem]:grid-cols-1 sm:grid-cols-[1fr_1fr_1.2fr]"
          >
            <dt className="text-lg font-bold">{t(`shrunk.neighbors.${id}`)}</dt>
            <dd className="text-2xl max-sm:text-right">{formatLength(t, size, locale, 2)}</dd>{" "}
            <dd className="text-muted-foreground max-sm:col-span-2 max-sm:text-sm sm:text-right">
              {t(`shrunk.distance.${from}`, { distance: formatLength(t, distance, locale, 3) })}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm leading-relaxed text-pretty text-muted-foreground">
        <Trans
          t={t}
          i18nKey="shrunk.caption"
          components={{
            proxima: <SourceLink href="https://en.wikipedia.org/wiki/Proxima_Centauri" />,
            nasa: <SourceLink href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/" />,
            marble: <SourceLink href={EARTH_MODELS.marble.source} />,
            baseball: <SourceLink href={EARTH_MODELS.baseball.source} />,
            basketball: <SourceLink href={EARTH_MODELS.basketball.source} />,
          }}
        />
      </p>
    </ContentSection>
  );
}
