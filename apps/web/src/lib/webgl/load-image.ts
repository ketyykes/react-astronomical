/** 下載貼圖；失敗時拋出錯誤 */
export async function loadImage(url: string): Promise<ImageBitmap> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} 回傳 ${response.status}`);
  return createImageBitmap(await response.blob());
}
