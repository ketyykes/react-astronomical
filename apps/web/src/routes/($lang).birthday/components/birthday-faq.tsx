import { FaqSection } from "@/components/faq-section";
import { useLocale } from "@/hooks/use-locale";
import type { Locale } from "@/i18n/config";

const getQuestions = (locale: Locale) => ({
  sameDay: {
    metonic: "https://aa.usno.navy.mil/faq/calendars",
    leap: `https://www.hko.gov.hk/${locale === "en" ? "en" : "tc"}/gts/time/calendarinfo.htm`,
  },
  ages: {
    mercury: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html",
    neptune: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html",
  },
  sunSign: {
    ophiuchus:
      "https://iau.org/IAU/IAU/Astronomy-FAQs/FAQs.aspx?hkey=b39a794c-29ca-40aa-a156-f5a8e4ffa688",
    precession: "https://pwg.gsfc.nasa.gov/stargaze/Sprecess.htm",
  },
  starlight: { past: "https://spaceplace.nasa.gov/light-year/en/" },
});

export function BirthdayFaq() {
  const { locale } = useLocale();
  return <FaqSection namespace="birthday" questions={getQuestions(locale)} />;
}
