export interface Motion {
  position: number;
  velocity: number;
}

/** 臨界阻尼的彈簧：從目前的速度平順地加速，到達目標時剛好停下，中途換目標也不會頓挫。seconds 是經過的時間 */
export function stepSpring(
  { position, velocity }: Motion,
  target: number,
  stiffness: number,
  seconds: number,
): Motion {
  const offset = position - target;
  const change = velocity + stiffness * offset;
  const decay = Math.exp(-stiffness * seconds);
  return {
    position: target + (offset + change * seconds) * decay,
    velocity: (velocity - stiffness * change * seconds) * decay,
  };
}
