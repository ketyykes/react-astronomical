import { useTranslation } from "react-i18next";

// 來源以「TBD?」表示編號還沒公布，例如「SatNet LEO Group TBD?」
const UNNUMBERED = /\s*\bTBD\?*$/;

/** 任務名稱（英文原文）；編號未定時另外註明 */
export function MissionName({ mission }: { mission: string }) {
  const { t } = useTranslation("launches");
  const name = mission.replace(UNNUMBERED, "");
  if (name === mission) return <span lang="en">{mission}</span>;
  if (name === "") return t("list.unknownMission");

  return (
    <>
      <span lang="en">{name}</span>
      {t("list.unnumbered")}
    </>
  );
}
