import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import resources from "@/locales";

import type { Route } from "./+types/route";
import ApiStatus from "./components/api-status";
import TitleBanner from "./components/title-banner";

export function meta({ params }: Route.MetaArgs) {
  const { meta } = resources[parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE].home;

  return [{ title: meta.title }, { name: "description", content: meta.description }];
}

export default function Home() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-2">
      <TitleBanner />
      <div className="grid gap-6">
        <ApiStatus />
      </div>
    </div>
  );
}
