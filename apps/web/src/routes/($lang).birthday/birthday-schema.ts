import z from "zod";

import { getBirthdayError } from "@/lib/astronomy/birthday";
import { resolveCity } from "@/lib/cities";

/** 表單的驗證；規則與 loader 相同，都是 getBirthdayError。錯誤訊息為 BirthdayError 的代稱，由表單翻譯 */
export const birthdaySchema = z
  .object({ date: z.string(), city: z.string() })
  .superRefine(({ date, city }, context) => {
    const error = getBirthdayError(date, resolveCity(city), new Date());
    if (error) {
      context.addIssue({ code: "custom", path: ["date"], message: error });
    }
  });
