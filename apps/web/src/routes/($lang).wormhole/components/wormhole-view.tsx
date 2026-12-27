import { useTranslation } from "react-i18next";

/** 蟲洞的模擬畫面；靜態圖由伺服器輸出，不執行 JavaScript 也看得到 */
export function WormholeView() {
  const { t } = useTranslation("wormhole");

  return (
    <figure>
      <img
        src="/wormhole.webp"
        alt={t("view.alt")}
        width={1280}
        height={720}
        fetchPriority="high"
        className="block h-auto w-full"
      />
      <figcaption className="mt-3 text-sm leading-relaxed text-pretty text-muted-foreground">
        {t("view.caption")}
      </figcaption>
    </figure>
  );
}
