import { useTranslation } from "react-i18next";

import { parseMission } from "./format-launch";

/** 任務名稱（英文原文）；編號未定時另外註明，還沒公布時寫任務未公布 */
export function MissionName({ mission }: { mission: string | null }) {
  const { t } = useTranslation("launches");
  const { name, isUnnumbered } = parseMission(mission);
  if (name === null) return t("list.unknownMission");

  return (
    <>
      <span lang="en">{name}</span>
      {isUnnumbered && t("list.unnumbered")}
    </>
  );
}
