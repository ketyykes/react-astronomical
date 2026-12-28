import type { BetterFetchOption } from "better-auth/client";
import { useTranslation } from "react-i18next";
import { redirect } from "react-router";

import { getLocaleFromPathname, localizePath } from "@/i18n/config";
import { authClient } from "@/lib/auth-client";
import "@/locales/texts/dashboard";

import type { Route } from "./+types/route";

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
  const fetchOptions = {
    signal: request.signal,
    throw: true,
  } satisfies BetterFetchOption;
  const session = await authClient.getSession({ fetchOptions });
  if (!session) {
    const locale = getLocaleFromPathname(new URL(request.url).pathname);
    throw redirect(localizePath("/login", locale));
  }
  return { user: session.user };
}

export function HydrateFallback() {
  const { t } = useTranslation();

  return <div>{t("loading")}</div>;
}

export default function Dashboard({ loaderData }: Route.ComponentProps) {
  const { user } = loaderData;
  const { t } = useTranslation("dashboard");

  return (
    <div>
      <h1>{t("title")}</h1>
      <p>{t("welcome", { name: user.name })}</p>
    </div>
  );
}
