export type StudySpan = { start: number; end: number };
export type StudyClock = { spans: StudySpan[]; openedAt?: number };
export const videoHeartbeatTimeout = 15_000;

// A background tab may delay the next heartbeat while its video keeps playing.
// Recover that gap only when media progress proves continuous playback; a seek
// or a paused player must never turn idle wall time into study time.
export function continuousPlaybackGap(previousPosition: number | null, position: number, elapsedMs: number, rate: number) {
  if (previousPosition === null || !Number.isFinite(position) || !Number.isFinite(rate)
    || rate < 0.25 || rate > 4 || elapsedMs <= videoHeartbeatTimeout) return false;
  const expected = elapsedMs / 1000 * rate;
  const progress = position - previousPosition;
  return progress >= expected * 0.9 - 3 && progress <= expected * 1.1 + 3;
}

export function transitionStudyClock(clocks: Record<string, StudyClock>, key: string, endedAt: number, openedAt?: number, legacy?: StudySpan) {
  const clock = clocks[key] ??= { spans: legacy && legacy.end > legacy.start ? [legacy] : [] };
  if (clock.openedAt !== undefined && endedAt > clock.openedAt) {
    clock.spans.push({ start: clock.openedAt, end: endedAt });
  }
  if (openedAt === undefined) delete clock.openedAt;
  else clock.openedAt = openedAt;
}

export function studyClockSpans(clock: StudyClock, until?: number): StudySpan[] {
  return until !== undefined && clock.openedAt !== undefined && until > clock.openedAt
    ? [...clock.spans, { start: clock.openedAt, end: until }]
    : clock.spans;
}
