/** 天際線以下的山與海，亮色是深色的剪影，暗色與夜視比夜空亮一些 */
export function SkylineTerrain({ path }: { path: string }) {
  return (
    <path
      d={path}
      className="fill-[color-mix(in_oklab,var(--foreground)_86%,var(--background))] dark:fill-[color-mix(in_oklab,var(--foreground)_22%,var(--background))]"
    />
  );
}
