import { data, Outlet, type ShouldRevalidateFunctionArgs } from "react-router";

import { parseLocalePrefix } from "@/i18n/config";

import type { Route } from "./+types/($lang)";

// 不支援的語系前綴（例如 /fr/login）回傳 404
export function loader({ params }: Route.LoaderArgs) {
  if (parseLocalePrefix(params.lang) === null) throw data(null, { status: 404 });
  return null;
}

// 同語系換頁時不需要重新檢查，避免多一次伺服器請求
export function shouldRevalidate({ currentParams, nextParams }: ShouldRevalidateFunctionArgs) {
  return currentParams.lang !== nextParams.lang;
}

export default function LocaleLayout() {
  return <Outlet />;
}
