import { useId } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";

import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { BLACK_HOLES, getFallFacts } from "@/lib/physics/black-hole-fall";

import { formatDuration, formatRough, formatTide } from "../fall-format";
import { getSizeReference } from "../size-reference";
import { SizeComparison } from "./size-comparison";

const DEFAULT_HOLE = "sagittarius-a";
// 沒有特定天體的典型例子，說明質量範圍的來源
const STELLAR_SOURCE = "https://science.nasa.gov/universe/black-holes/types/";

/** 選一個黑洞，看掉進去會怎樣；選擇寫在網址，所有選項都是連結，沒有 JavaScript 也能用 */
export function FallSection() {
  const { t } = useTranslation("black-hole");
  const { locale } = useLocale();
  const titleId = useId();
  const [searchParams] = useSearchParams();
  const requested = searchParams.get("hole");
  const hole =
    BLACK_HOLES.find(({ id }) => id === requested) ??
    BLACK_HOLES.find(({ id }) => id === DEFAULT_HOLE)!;

  const facts = getFallFacts(hole.solarMasses);
  const horizonKm = facts.horizonRadius / 1000;
  const reference = getSizeReference(horizonKm);
  const ratio =
    reference.id === "taiwan"
      ? reference.ratio.toLocaleString(locale, { style: "percent" })
      : formatRough(reference.ratio, locale);
  const tide = formatTide(t, facts.horizonTide, locale);
  const time = formatDuration(t, facts.maxTimeToCenter, locale);

  const rows = [
    {
      key: "size",
      value: t("fall.units.kilometers", { value: formatRough(2 * horizonKm, locale) }),
      note: t(`fall.size.${reference.id}`, { ratio }),
    },
    { key: "tide", value: tide, note: t("fall.tide.note") },
    { key: "time", value: t("fall.time.value", { time }), note: t("fall.time.note") },
  ] as const;

  function getSearch(id: string): string {
    const next = new URLSearchParams(searchParams);
    next.set("hole", id);
    return next.toString();
  }

  return (
    <section aria-labelledby={titleId} className="space-y-6 border-t pt-8">
      <h2 id={titleId} className="text-2xl font-bold">
        {t("fall.title")}
      </h2>
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr]">
        <div>
          <p className="border-b pb-2 text-sm text-muted-foreground">{t("fall.choose")}</p>
          <ul aria-label={t("fall.choose")}>
            {BLACK_HOLES.map(({ id, solarMasses }) => (
              <li key={id} className="border-b">
                <Link
                  to={{ search: getSearch(id) }}
                  replace
                  preventScrollReset
                  aria-current={id === hole.id ? "true" : undefined}
                  className="group flex min-h-11 items-center gap-3 py-2 outline-ring hover:bg-secondary focus-visible:outline-2"
                >
                  <span
                    aria-hidden
                    className="size-3 shrink-0 rounded-full border border-foreground/50 group-aria-[current=true]:border-primary group-aria-[current=true]:bg-primary"
                  />
                  <span>
                    <span className="group-aria-[current=true]:font-bold">
                      {t(`fall.holes.${id}.name`)}
                    </span>{" "}
                    <span className="block text-sm text-muted-foreground tabular-nums">
                      {t("fall.mass", {
                        note: t(`fall.holes.${id}.note`),
                        value: formatRough(solarMasses, locale),
                      })}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-8">
          <div className="max-w-prose space-y-4">
            <p aria-live="polite" className="text-xl leading-relaxed text-pretty">
              {t(facts.isIntactAtHorizon ? "fall.answer.intact" : "fall.answer.torn", {
                action: t(`fall.holes.${hole.id}.action`),
                breakup: t("fall.units.kilometers", {
                  value: formatRough(facts.breakupRadius / 1000, locale, 1),
                }),
                tide,
                time,
              })}
            </p>
            <p className="leading-relaxed text-pretty text-muted-foreground">
              <Trans
                t={t}
                i18nKey={`fall.holes.${hole.id}.description`}
                values={{ lightYears: hole.lightYears && formatRough(hole.lightYears, locale) }}
                components={{
                  // 不可命名為 source，會被當成沒有內容的 HTML 標籤
                  paper: <SourceLink href={hole.sources[0] ?? STELLAR_SOURCE} />,
                }}
              />
            </p>
          </div>
          <div className="grid items-center gap-x-12 gap-y-8 sm:grid-cols-[2fr_3fr]">
            <SizeComparison horizonKm={horizonKm} reference={reference.id} />
            <dl className="border-t">
              {rows.map(({ key, value, note }) => (
                <div key={key} className="border-b py-4">
                  <dt className="text-sm text-muted-foreground">{t(`fall.${key}.label`)}</dt>
                  <dd className="mt-1">
                    <span className="text-xl font-bold tabular-nums">{value}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-pretty">{note}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
            <Trans
              t={t}
              i18nKey="fall.note"
              components={{
                limit: (
                  <SourceLink href="https://daily.jstor.org/spaghettification-how-black-holes-stretch-objects-into-oblivion/" />
                ),
              }}
            />
          </p>
        </div>
      </div>
    </section>
  );
}
