/** 范登堡的 SLC-4E 發射台 */
export const PAD = { latitude: 34.632, longitude: -120.6107 };

/** 地面的四張圖，由近到遠；reach 是圖的中心（發射台）到邊緣幾公里 */
export const GROUND_MAPS = [
  {
    name: "pad",
    reach: 15,
    size: 1024,
    layer: "HLS_L30_Nadir_BRDF_Adjusted_Reflectance",
    date: "2017-10-06",
  },
  {
    name: "valley",
    reach: 90,
    size: 1600,
    layer: "HLS_L30_Nadir_BRDF_Adjusted_Reflectance",
    date: "2017-10-06",
  },
  {
    name: "coast",
    reach: 400,
    size: 1600,
    layer: "VIIRS_SNPP_CorrectedReflectance_TrueColor",
    date: "2017-08-24",
  },
  {
    name: "far",
    reach: 4200,
    size: 2048,
    layer: "VIIRS_SNPP_CorrectedReflectance_TrueColor",
    date: "2017-08-24",
  },
];
