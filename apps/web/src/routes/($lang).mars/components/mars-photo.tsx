import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";

/** 由探測器影像拼成的火星；桌面排在標題下方，手機排在答案後面 */
export function MarsPhoto() {
  const { t } = useTranslation("mars");

  return (
    <figure className="flex flex-wrap items-center gap-5 sm:flex-nowrap lg:col-start-1 lg:row-start-2">
      <img
        src="/mars.webp"
        alt={t("photo.alt")}
        width={480}
        height={480}
        className="size-32 shrink-0 sm:size-40 lg:size-48"
      />
      <figcaption className="min-w-32 flex-1 text-sm leading-relaxed text-pretty text-muted-foreground">
        <Trans
          t={t}
          i18nKey="photo.caption"
          components={{
            source: (
              <SourceLink href="https://science.nasa.gov/photojournal/global-color-views-of-mars/" />
            ),
          }}
        />
      </figcaption>
    </figure>
  );
}
