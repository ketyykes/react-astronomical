import regularFont from "@fontsource/b612/files/b612-latin-400-normal.woff2?url";
import boldFont from "@fontsource/b612/files/b612-latin-700-normal.woff2?url";
import { useTranslation } from "react-i18next";
import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
} from "react-router";

import "./index.css";
import type { Route } from "./+types/root";
import { DeferredToaster } from "./components/deferred-toaster";
import { RelatedPages } from "./components/related-pages";
import { ALL_PAGES_ID, SiteFooter } from "./components/site-footer";
import { SiteHeader } from "./components/site-header";
import { ThemeProvider } from "./components/theme-provider";
import { WebMcp } from "./components/web-mcp";
import { useCityPath } from "./hooks/use-city-path";
import { EFFECTS_SCRIPT } from "./hooks/use-effects";
import { NIGHT_THEME_COLOR } from "./hooks/use-night-mode";
import { CITY_SCRIPT, useHasCity } from "./hooks/use-remembered-city";
import { stripLocalePrefix } from "./i18n/config";
import { i18nextMiddleware } from "./i18n/middleware";
import { getCurrentPage, NAV_CATEGORIES, type NavPageKey } from "./lib/navigation";

export const middleware: Route.MiddlewareFunction[] = [i18nextMiddleware];

export const links: Route.LinksFunction = () => [
  // 等樣式表解析完才開始下載會太晚，提前載入可減少換字
  ...[regularFont, boldFont].map((href) => ({
    rel: "preload",
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous" as const,
    href,
  })),
  { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
];

// next-themes 的行內腳本在 body 內，瀏覽器可能先畫出亮色的空白頁，因此提前到 head 套用主題。
// "theme" 與 "system" 要與 next-themes 的 storageKey、defaultTheme 同步。
// 夜視時一併宣告瀏覽器介面的顏色，之後由 ThemeToggle 接手
const THEME_SCRIPT = `try{const t=localStorage.getItem("theme")||"system",c=t==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):t,d=document.documentElement;d.classList.add(c);if(c!=="night")d.style.colorScheme=c;else{const m=document.createElement("meta");m.name="theme-color";m.content="${NIGHT_THEME_COLOR}";document.head.append(m)}}catch{}`;

/** 網站來源供各頁的 meta 組絕對網址 */
export function loader({ request }: Route.LoaderArgs) {
  return { origin: new URL(request.url).origin };
}

// 網站來源不會改變，換頁時不必重新取得
export function shouldRevalidate() {
  return false;
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { t, i18n } = useTranslation();
  const hasCity = useHasCity();

  return (
    <html lang={i18n.language} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        {/* 換頁時不可以新增 script，因此一律保留，沒有城市的頁面內容是空的 */}
        <script dangerouslySetInnerHTML={{ __html: hasCity ? CITY_SCRIPT : "" }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT + EFFECTS_SCRIPT }} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="flex min-h-dvh flex-col">
        <ThemeProvider
          attribute="class"
          themes={["light", "dark", "night"]}
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <a
            href="#content"
            className="sr-only bg-primary text-sm text-primary-foreground focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:outline-2 focus:outline-offset-2 focus:outline-ring sm:focus:left-1/2 sm:focus:-translate-x-1/2"
          >
            {t("skipToContent")}
          </a>
          <SiteHeader />
          {/* 全站唯一的 main，頁面內不要再加；tabIndex 讓跳至主要內容連結能移動焦點 */}
          {/* 首頁的井壁與滿版的區塊（data-bleed、data-wide）比內容寬，超出左右的部分裁掉；其他頁不裁，才看得出不該有的溢出 */}
          <div className="flex flex-1 flex-col has-[[data-well],[data-bleed],[data-wide]]:overflow-x-clip">
            <main
              id="content"
              tabIndex={-1}
              className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none sm:px-6"
            >
              {children}
            </main>
          </div>
          <SiteFooter />
          <DeferredToaster />
        </ThemeProvider>
        <WebMcp />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <>
      <Outlet />
      <RelatedPages />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const { t } = useTranslation();
  const getCityPath = useCityPath();
  const { pathname, search } = useLocation();
  // 網址打錯子頁時，建議回到那一類的頁面
  const parentPath = getCurrentPage(stripLocalePrefix(pathname));
  const parent = NAV_CATEGORIES.flatMap<{ path: string; key: NavPageKey }>(({ pages }) => [
    ...pages,
  ]).find(({ path }) => path === parentPath);
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;
  const isBusy = isRouteErrorResponse(error) && error.status >= 500;
  let message = t("error.title");
  let details = t("error.unexpected");
  let stack: string | undefined;
  if (isNotFound) {
    message = t("error.notFoundTitle");
    details = t("error.notFound");
  } else if (isBusy) {
    details = t("error.busy");
  } else if (isRouteErrorResponse(error)) {
    details = error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }
  return (
    <div className="py-8 sm:py-16">
      {/* 發生錯誤時不會套用各頁的 meta，由 React 放進 head */}
      <title>{t(isNotFound ? "error.notFoundPageTitle" : "error.pageTitle")}</title>
      <h1 className="text-4xl font-bold sm:text-5xl">{message}</h1>
      <p className="mt-4">{details}</p>
      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
        {/* 不帶錨點，否則瀏覽器只會捲動而不重新載入 */}
        {isBusy && (
          <Link
            to={{ pathname, search }}
            reloadDocument
            className="text-primary underline underline-offset-4 outline-ring focus-visible:outline-2"
          >
            {t("error.reload")}
          </Link>
        )}
        <Link
          to={getCityPath("/")}
          className="text-primary underline underline-offset-4 outline-ring focus-visible:outline-2"
        >
          {t("error.backHome")}
        </Link>
        {isNotFound && (
          <>
            {parent && (
              <Link
                to={getCityPath(parent.path)}
                className="text-primary underline underline-offset-4 outline-ring focus-visible:outline-2"
              >
                {t(`nav.pages.${parent.key}.name`)}
              </Link>
            )}
            <a
              href={`#${ALL_PAGES_ID}`}
              className="text-primary underline underline-offset-4 outline-ring focus-visible:outline-2"
            >
              {t("nav.allPages")}
            </a>
          </>
        )}
      </div>
      {stack && (
        <pre className="mt-8 w-full overflow-x-auto border p-4 text-sm">
          <code>{stack}</code>
        </pre>
      )}
    </div>
  );
}
