import { useTranslation } from "react-i18next";

export default function ApiStatus() {
  const { t } = useTranslation("home");

  return (
    <section className="rounded-lg border p-4">
      <h2 className="mb-2 font-medium">{t("apiStatus")}</h2>
    </section>
  );
}
