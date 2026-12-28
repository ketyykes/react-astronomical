import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

// 鍵對應語系檔答案中的標籤
const QUESTIONS = [
  {
    id: "ages",
    sources: {
      mercury: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html",
      neptune: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html",
    },
  },
  {
    id: "sunSign",
    sources: {
      ophiuchus:
        "https://iau.org/IAU/IAU/Astronomy-FAQs/FAQs.aspx?hkey=b39a794c-29ca-40aa-a156-f5a8e4ffa688",
      precession: "https://pwg.gsfc.nasa.gov/stargaze/Sprecess.htm",
    },
  },
  {
    id: "starlight",
    sources: { past: "https://spaceplace.nasa.gov/light-year/en/" },
  },
] as const;

export function BirthdayFaq() {
  const { t } = useTranslation("birthday");

  return (
    <ContentSection title={t("faq.title")}>
      <div className="space-y-8">
        {QUESTIONS.map(({ id, sources }) => (
          <div key={id}>
            <h3 className="text-lg font-bold text-balance">{t(`faq.${id}.question`)}</h3>
            <p className="mt-2 leading-relaxed text-pretty">
              <Trans
                t={t}
                i18nKey={`faq.${id}.answer`}
                components={Object.fromEntries(
                  Object.entries(sources).map(([tag, href]) => [tag, <SourceLink href={href} />]),
                )}
              />
            </p>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
