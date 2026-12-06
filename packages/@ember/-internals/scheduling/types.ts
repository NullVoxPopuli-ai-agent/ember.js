declare const WORK: unique symbol;

/**
 * A handle to work that a scheduler holds.
 * Only `cancel` reads it.
 */
export interface ScheduledWork {
  [WORK]: true;
}

/**
 * The queues of the classic run loop, flushed in this order.
 * `rsvpErrors` re-throws unhandled RSVP rejections
 * after everything else in the run loop.
 */
export type Queue = 'actions' | 'routerTransitions' | 'render' | 'destroy' | 'rsvpErrors';

export type RunLoopEvent = 'begin' | 'end';

/**
 * How Ember's own code schedules work.
 *
 * The framework schedules through this interface only,
 * never through backburner or `@ember/runloop`,
 * so a different scheduler (RFC 957) can replace the classic one
 * in `scheduler.ts`, with no change at the call sites.
 *
 * The names and the behavior are those of the classic run loop.
 * A scheduler without a run loop does not have that behavior:
 * it does not promise queue order or a flush when `run` returns.
 */
export interface FrameworkScheduler {
  /**
   * Runs `fn` in the current run loop, or in a new one if none is open.
   */
  join<T>(fn: () => T): T;

  /**
   * Runs `fn` in a new run loop, also when one is open.
   */
  run<T>(fn: () => T): T;

  hasRunLoop(): boolean;

  /**
   * Opens a run loop if none is open.
   * It ends after the current synchronous work.
   */
  ensureRunLoop(): void;

  schedule(queue: Queue, fn: () => void): void;
  schedule<A>(queue: Queue, fn: (arg: A) => void, arg: A): void;

  /**
   * Schedules once per run loop for each target and method.
   * The last arguments win.
   */
  scheduleOnce<T, A extends unknown[]>(
    queue: Queue,
    target: T,
    method: (this: T, ...args: A) => void,
    ...args: A
  ): ScheduledWork;

  next(fn: () => void): ScheduledWork;

  later(fn: () => void, wait: number): ScheduledWork;

  cancel(work: ScheduledWork | null | undefined): boolean;

  on(event: RunLoopEvent, fn: () => void): void;
  off(event: RunLoopEvent, fn: () => void): void;
}
