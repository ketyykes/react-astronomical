import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useLocale } from "@/hooks/use-locale";
import type { CityId } from "@/lib/cities";

/** 城市名稱的清單，點選後切換觀測城市 */
export function CityLinks({ ids }: { ids: CityId[] }) {
  const { t } = useTranslation("cities");
  const { locale } = useLocale();
  const parts = new Intl.ListFormat(locale).formatToParts(ids.map((id) => t(id)));
  let index = 0;

  return parts.map(({ type, value }) => {
    if (type === "literal") {
      return <Fragment key={`literal-${index}`}>{value}</Fragment>;
    }
    const id = ids[index++];
    return (
      <Link
        key={id}
        to={{ search: `?city=${id}` }}
        className="font-bold underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
      >
        {value}
      </Link>
    );
  });
}
