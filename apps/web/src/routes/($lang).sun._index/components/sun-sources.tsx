import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";

const SOURCES = {
  engine: "https://github.com/cosinekitty/astronomy",
  usno: "https://aa.usno.navy.mil/data/RS_OneDay",
  almanac:
    "https://tam.gov.taipei/News_Content.aspx?n=89DC897EDC5F95FF&sms=B7D30D34581B9714&s=459FA45D3346BEE4",
  cwa: "https://www.cwa.gov.tw/V8/C/K/astronomy_day.html",
  hko: "https://www.hko.gov.hk/en/gts/astron2028/files/2028simp-paths-sun.pdf",
  accuracy: "https://aa.usno.navy.mil/faq/RST_defs",
};
const PAGES = { tonight: "/", stargazing: "/stargazing", moon: "/moon" };

export function SunSources() {
  const { t } = useTranslation("sun");
  const getCityPath = useCityPath();
  const sources = Object.fromEntries(
    Object.entries(SOURCES).map(([key, href]) => [key, <SourceLink key={key} href={href} />]),
  );
  const pages = Object.fromEntries(
    Object.entries(PAGES).map(([key, path]) => [
      key,
      <Link
        key={key}
        to={getCityPath(path)}
        className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
      />,
    ]),
  );

  return (
    <ContentSection title={t("sources.title")}>
      <div className="max-w-prose space-y-3 leading-relaxed text-pretty">
        {(["engine", "limits"] as const).map((key) => (
          <p key={key}>
            <Trans t={t} i18nKey={`sources.${key}`} components={sources} />
          </p>
        ))}
        <p>
          <Trans t={t} i18nKey="sources.links" components={pages} />
        </p>
      </div>
    </ContentSection>
  );
}
