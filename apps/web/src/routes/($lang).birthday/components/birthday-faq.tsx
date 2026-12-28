import { FaqSection } from "@/components/faq-section";

const QUESTIONS = {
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
};

export function BirthdayFaq() {
  return <FaqSection namespace="birthday" questions={QUESTIONS} />;
}
