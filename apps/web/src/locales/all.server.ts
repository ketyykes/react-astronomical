// 登記全部的文字，只給伺服器端與測試使用
import en from "./en";
import resources from "./index";
import zhTW from "./zh-TW";

Object.assign(resources["zh-TW"], zhTW);
Object.assign(resources.en, en);

export default resources;
