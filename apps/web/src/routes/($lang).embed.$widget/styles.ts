import type { WidgetTheme } from "@/lib/embed/widgets";

// 與 packages/ui/src/styles/globals.css 的色票相同；月面三色與 MoonDisc 相同
const LIGHT =
  "color-scheme:light;--background:oklch(0.985 0.006 230);--foreground:oklch(0.23 0.045 262);--muted-foreground:oklch(0.47 0.04 258);--border:oklch(0.87 0.025 238);--ring:oklch(0.55 0.13 256);--sky:oklch(0.93 0.03 234);--moon:oklch(0.6 0.12 85);--lit:oklch(0.91 0.06 95);--unlit:color-mix(in oklab,var(--foreground) 78%,var(--sky));--rim:var(--unlit);--maria:var(--foreground)";
const DARK =
  "color-scheme:dark;--background:oklch(0.17 0.035 262);--foreground:oklch(0.95 0.012 235);--muted-foreground:oklch(0.75 0.03 240);--border:oklch(0.36 0.045 260);--ring:oklch(0.84 0.13 82);--sky:oklch(0.13 0.04 265);--moon:oklch(0.93 0.06 95);--lit:var(--moon);--unlit:color-mix(in oklab,var(--moon) 17%,var(--sky));--rim:color-mix(in oklab,var(--moon) 50%,transparent);--maria:var(--sky)";

const COLORS: Record<WidgetTheme, string> = {
  auto: `:root{${LIGHT}}@media(prefers-color-scheme:dark){:root{${DARK}}}`,
  light: `:root{${LIGHT}}`,
  dark: `:root{${DARK}}`,
};

const LAYOUT = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%}
body{display:flex;flex-direction:column;min-height:100vh;border:1px solid var(--border);background:var(--background);color:var(--foreground);font:14px/1.4 system-ui,"PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif;font-variant-numeric:tabular-nums}
main{flex:1;display:flex;flex-direction:column}
ul,ol{list-style:none}
a{color:inherit;text-decoration:none}
a:focus-visible{outline:2px solid var(--ring);outline-offset:-2px}
main a:hover .name{text-decoration:underline;text-underline-offset:4px}
.name{font-weight:700;line-height:1.3}
.name::first-letter{text-transform:uppercase}
.muted{color:var(--muted-foreground)}
footer{display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--border);font-size:13px;color:var(--muted-foreground)}
footer a{padding:9px 14px;text-decoration:underline;text-decoration-color:var(--border);text-underline-offset:4px}
footer a:hover{text-decoration-color:currentColor}
footer span{padding-right:14px}

.moon{flex:1;display:grid;align-content:space-evenly}
.moon svg{flex:none;width:64px}
.now{display:flex;align-items:center;gap:12px;padding:12px 14px}
.now .name{font-size:18px}
.next{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:0 14px;padding:10px 0;border-top:1px solid var(--border)}
.next p:first-child::first-letter{text-transform:uppercase}

h1{padding:10px 14px;font-size:14px;font-weight:400;color:var(--muted-foreground)}
ol{flex:1;display:grid}
li a{height:100%;display:flex;flex-direction:column;justify-content:center;padding:8px 14px;border-top:1px solid var(--border)}
li .name{font-size:15px}

@media(min-width:300px){
.moon svg{width:80px}
.now{gap:16px}
.now .name{font-size:20px}
li a{display:grid;grid-template-columns:6.5rem 1fr;align-items:center}
.count{display:block;font-size:18px}
}
@media(min-width:480px){
.moon{grid-template-columns:3fr 2fr;align-content:center;align-items:center}
.moon svg{width:120px}
.now .name{font-size:22px}
li .name{font-size:17px}
.next{padding:6px 0 6px 18px;border:0;border-left:1px solid var(--border)}
}`;

export function getWidgetStyles(theme: WidgetTheme): string {
  return COLORS[theme] + LAYOUT.replaceAll("\n", "");
}
