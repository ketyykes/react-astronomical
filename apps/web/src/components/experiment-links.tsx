import { useTranslation } from "react-i18next";

import { AdjacentLinks } from "@/components/adjacent-links";
import { EXPERIMENTS } from "@/components/experiments";
import "@/locales/texts/lab";

type ExperimentId = (typeof EXPERIMENTS)[number]["id"];

/** 每個實驗結尾的前後連結；順序和實驗室總覽相同，頭尾相接，做完最後一個會回到第一個 */
export function ExperimentLinks({ current }: { current: ExperimentId }) {
  const { t } = useTranslation("lab");
  const index = EXPERIMENTS.findIndex(({ id }) => id === current);
  const getItem = (offset: number, label: string) => {
    const { id, path } = EXPERIMENTS[(index + offset + EXPERIMENTS.length) % EXPERIMENTS.length];
    return { path, label, name: t(`experiments.${id}.name`) };
  };

  return (
    <AdjacentLinks
      label={t("adjacent.label")}
      previous={getItem(-1, t("adjacent.previous"))}
      next={getItem(1, t("adjacent.next"))}
    />
  );
}
