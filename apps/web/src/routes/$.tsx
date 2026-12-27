import { data } from "react-router";

// 沒有符合的路由時不會執行 root middleware，錯誤頁會拿不到翻譯，因此用 splat route 接住
export function loader() {
  throw data(null, { status: 404 });
}

export default function NotFound() {
  return null;
}
