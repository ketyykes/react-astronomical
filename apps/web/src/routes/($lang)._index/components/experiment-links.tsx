import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ExperimentImage, EXPERIMENTS } from "@/components/experiments";
import { useCityPath } from "@/hooks/use-city-path";

/** 宇宙實驗室的入口，只放圖與名稱，說明留在實驗室頁 */
export function ExperimentLinks() {
  const { t } = useTranslation(["home", "lab"]);
  const getCityPath = useCityPath();
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="border-t pt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id={titleId} className="text-2xl font-bold">
          {t("lab:title")}
        </h2>
        <Link
          to={getCityPath("/lab")}
          className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("experiments.all")}
        </Link>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-6 lg:grid-cols-5">
        {EXPERIMENTS.map(({ id, path, image }) => (
          // 連結的點擊範圍涵蓋整個項目
          // 兩欄時若項目數為單數，最後一項橫跨兩欄，名稱改放在圖的右側
          <li
            key={id}
            className="group relative max-lg:last:odd:col-span-2 max-lg:last:odd:grid max-lg:last:odd:grid-cols-2 max-lg:last:odd:gap-x-4 sm:max-lg:last:odd:gap-x-6"
          >
            <ExperimentImage image={image} isLazy />
            <h3 className="mt-3 font-bold sm:text-lg">
              <Link
                to={getCityPath(path)}
                className="underline decoration-border underline-offset-4 outline-ring group-hover:decoration-current after:absolute after:inset-0 focus-visible:outline-2"
              >
                {t(`lab:experiments.${id}.name`)}
              </Link>
            </h3>
          </li>
        ))}
      </ul>
    </section>
  );
}
