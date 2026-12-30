import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { formatFullDate } from "@/lib/format-time";
import {
  FUTURE_MISSIONS,
  type FutureMissionId,
  MISSIONS_CHECKED_ON,
  type MissionTopic,
} from "@/lib/missions/future-missions";

const LINK_CLASS =
  "underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";
const TOPIC_PATHS = { moon: "/moon-landings", mars: "/mars", probes: "/probes" } as const;
const TOPICS = Object.keys(TOPIC_PATHS) as (keyof typeof TOPIC_PATHS)[];
const SAMPLE_RETURN_URL = "https://science.nasa.gov/mission/mars-sample-return/";

/** 接下來幾年的任務，月球、火星、探測器與發射頁共用；發射頁只列重點，並連到完整的清單 */
export function FutureMissions({ topic, ids }: { topic: MissionTopic; ids: FutureMissionId[] }) {
  const { t } = useTranslation("future-missions");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  if (ids.length === 0) return null;

  return (
    <ContentSection
      title={t(`title.${topic}`)}
      note={t("note", {
        date: formatFullDate(new Date(`${MISSIONS_CHECKED_ON}T12:00:00Z`), locale, "UTC"),
      })}
    >
      <ul className="border-t border-foreground">
        {ids.map((id) => {
          const { sourceUrl } = FUTURE_MISSIONS.find((mission) => mission.id === id)!;
          const name = t(`missions.${id}.name`);
          return (
            <li
              key={id}
              className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-x-6 border-b py-3 sm:grid-cols-[9rem_minmax(0,1fr)]"
            >
              <p className="text-sm text-muted-foreground tabular-nums sm:pt-0.5">
                {t(`missions.${id}.when`)}
              </p>
              <div>
                <h3 className="font-bold">{name}</h3>
                <p className="mt-0.5 max-w-prose text-pretty">
                  {t(`missions.${id}.text`)}{" "}
                  <SourceLink href={sourceUrl}>
                    {t("source")}
                    <span className="sr-only"> {name}</span>
                  </SourceLink>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      {(topic === "mars" || topic === "probes") && (
        <p className="mt-6 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
          <Trans
            t={t}
            i18nKey={`omitted.${topic}`}
            components={{ msr: <SourceLink href={SAMPLE_RETURN_URL} /> }}
          />
        </p>
      )}
      {topic === "launches" && (
        <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
          {TOPICS.map((other) => (
            <Link key={other} to={getCityPath(TOPIC_PATHS[other])} className={LINK_CLASS}>
              {t(`more.${other}`)}
            </Link>
          ))}
        </p>
      )}
    </ContentSection>
  );
}
