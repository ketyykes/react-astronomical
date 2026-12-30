/** 今年的日期不寫年份，所以比對時年份可有可無；其餘文字必須完全相同 */
export function optionalYear(text: string) {
  const pattern = text
    .replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replaceAll(/\d{4}年/g, (year) => `(?:${year})?`);
  return new RegExp(`^${pattern}$`);
}
