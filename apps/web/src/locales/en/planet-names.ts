// planets 與 solar-system 共用的名稱；獨立成檔，用到其中一個的頁面才不會載入另一個
import sky from "./sky";

export default {
  ...sky.planets,
  uranus: "Uranus",
  neptune: "Neptune",
};
