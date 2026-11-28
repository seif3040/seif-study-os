export function remainingSeconds(target: number | null, pausedSeconds: number, now: number) {
  return target === null ? Math.max(0, pausedSeconds) : Math.max(0, Math.ceil((target - now) / 1000));
}
export function restTarget(focusTarget: number | null, now: number) {
  return (focusTarget ?? now) + 15 * 60 * 1000;
}
