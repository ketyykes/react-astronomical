import type { Locale } from "@/i18n/config";

import en from "./en";
import zhTW from "./zh-TW";

export default { "zh-TW": zhTW, en } satisfies Record<Locale, typeof zhTW>;
