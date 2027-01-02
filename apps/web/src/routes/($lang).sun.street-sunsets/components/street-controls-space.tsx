import { useTranslation } from "react-i18next";

import type { StreetId } from "@/lib/astronomy/street-sunsets";

import { StreetControls } from "../live-street/street-controls";
import type { StreetDayKind } from "../live-street/street-scene";
import { useStreetTexts } from "../live-street/use-street-texts";

const KINDS: StreetDayKind[] = ["before", "first", "second", "third", "after"];
// 英文最長的月份是九月，中文是兩位數的月份
const LONG_DATES = ["2027-09-28", "2027-12-28"];
const getLongest = (texts: string[]) =>
  texts.reduce((longest, text) => (text.length > longest.length ? text : longest));

/** 看不見的控制項，只用來預留高度；文字取最長的一種，換日期與街道時版面都不動 */
export function StreetControlsSpace({ streets }: { streets: StreetId[] }) {
  const { t } = useTranslation("street-sunsets");
  const { getDayLabel, getTimeText } = useStreetTexts();

  return (
    <div aria-hidden inert className="invisible">
      <StreetControls
        time={getLongest(LONG_DATES.map((date) => getTimeText(date, Date.parse(date))))}
        state={t("view.states.right", { altitude: "10.0", offset: "8.8" })}
        minutes={0}
        isPlaying={false}
        days={KINDS.map((kind) => ({
          kind,
          label: getLongest(LONG_DATES.map((date) => getDayLabel({ kind, date }))),
        }))}
        kind="before"
        streets={streets}
        street={streets[0]}
      />
    </div>
  );
}
