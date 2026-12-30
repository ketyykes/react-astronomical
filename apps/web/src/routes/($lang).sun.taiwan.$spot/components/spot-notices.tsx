import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";
import type { SpotNotice } from "@/lib/sun-spots/notices";

/** 那一天去這個地點要注意的封閉、管制與開放時間 */
export function SpotNotices({ notices }: { notices: SpotNotice[] }) {
  const { t } = useTranslation("sun-spots");
  if (notices.length === 0) return null;

  return (
    <ul
      data-testid="spot-notices"
      className="max-w-prose space-y-2 text-lg leading-relaxed text-pretty"
    >
      {notices.map(({ id, access, source }) => (
        <li key={id} className={access === "closed" ? "font-bold" : undefined}>
          <Trans
            t={t}
            i18nKey={`notices.${id}.text`}
            components={{ official: <SourceLink href={source} /> }}
          />
        </li>
      ))}
    </ul>
  );
}
