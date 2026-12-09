/** 空闲时再执行，避免与首屏图片 / RSC 抢带宽 */
export function scheduleIdle(
  fn: () => void,
  options?: { timeout?: number; delay?: number },
): () => void {
  const timeout = options?.timeout ?? 4000;
  const delay = options?.delay ?? 0;

  let cancelled = false;
  let idleId: number | undefined;
  let delayId: number | undefined;

  const run = () => {
    if (cancelled) return;
    if (typeof requestIdleCallback !== 'undefined') {
      idleId = requestIdleCallback(() => {
        if (!cancelled) fn();
      }, { timeout });
    } else {
      delayId = window.setTimeout(() => {
        if (!cancelled) fn();
      }, Math.max(delay, 800));
    }
  };

  if (delay > 0) {
    delayId = window.setTimeout(run, delay);
  } else {
    run();
  }

  return () => {
    cancelled = true;
    if (idleId != null && typeof cancelIdleCallback !== 'undefined') {
      cancelIdleCallback(idleId);
    }
    if (delayId != null) window.clearTimeout(delayId);
  };
}
