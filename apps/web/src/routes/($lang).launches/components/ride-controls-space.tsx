import { RideControls } from "../live-ride/ride-controls";

/** 看不見的控制項，只用來預留高度；數字取最長的一種，播放時版面不動 */
export function RideControlsSpace() {
  return (
    <div aria-hidden inert className="invisible">
      <RideControls time={658} isPlaying={false} />
    </div>
  );
}
