/** 從登陸地點看：這一刻的時間，以及天體在哪裡；播放中不逐一播報 */
export function MomentText({
  text: { time, places },
  isPlaying = false,
}: {
  // 每個位置通常只有一句；預留高度時把各種說法疊在一起
  text: { time: string; places: string[][] };
  isPlaying?: boolean;
}) {
  return (
    <div aria-live={isPlaying ? "off" : "polite"} className="mt-3 tabular-nums">
      <p className="text-xl font-bold sm:text-2xl">{time}</p>
      {places.map((choices, index) => (
        <div
          key={index}
          className="mt-1 grid grid-cols-1 leading-relaxed text-pretty *:[grid-area:1/1]"
        >
          {choices.map((choice) => (
            <p key={choice}>{choice}</p>
          ))}
        </div>
      ))}
    </div>
  );
}
