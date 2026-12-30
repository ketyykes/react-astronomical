import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useLocale } from "@/hooks/use-locale";
import { DESTINATIONS, type DestinationId } from "@/lib/physics/time-dilation";

import { formatLightYears } from "../dilation-format";
import type { DilationState } from "../use-dilation-params";

/** 目的地與距離，由近到遠 */
export function DestinationList({
  trip,
  getSearch,
}: {
  trip: DestinationId;
  getSearch: DilationState["getSearch"];
}) {
  const { t } = useTranslation("time-dilation");
  const { locale } = useLocale();

  return (
    <div>
      <p className="border-b pb-2 text-sm text-muted-foreground">{t("calculator.destination")}</p>
      <ul aria-label={t("calculator.destination")}>
        {DESTINATIONS.map(({ id, lightYears }) => (
          <li key={id} className="border-b">
            <Link
              to={{ search: getSearch({ trip: id }) }}
              replace
              preventScrollReset
              aria-current={trip === id ? "true" : undefined}
              className="group flex min-h-11 flex-wrap items-center justify-between gap-x-4 py-2 outline-ring hover:bg-secondary focus-visible:outline-2"
            >
              <span className="flex items-center gap-3 group-aria-[current=true]:font-bold">
                <span
                  aria-hidden
                  className="size-3 shrink-0 rounded-full border border-foreground/50 group-aria-[current=true]:border-primary group-aria-[current=true]:bg-primary"
                />
                {t(`destinations.${id}.name`)}
              </span>{" "}
              <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                {formatLightYears(t, lightYears, locale)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
