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
 * Only `scheduler.ts` chooses the implementation.
 */
export interface FrameworkScheduler {
  /**
   * Every scheduler renders, so these three have no run loop meaning.
   */
  scheduleRender(state: { revalidate(): void }): void;

  /**
   * A tracked value changed: make sure that a render happens.
   */
  scheduleRevalidate(): void;

  renderSettled(): Promise<void>;

  /**
   * The rest is the classic run loop.
   * The comment on each method says what it is without a run loop.
   */

  /** Without a run loop: a plain call. */
  join<T>(fn: () => T): T;

  /** Without a run loop: a plain call. */
  run<T>(fn: () => T): T;

  /** Without a run loop: a microtask, with no queue order. */
  schedule(queue: Queue, fn: () => void): void;
  schedule<A>(queue: Queue, fn: (arg: A) => void, arg: A): void;

  /** Without a run loop: one microtask for each target and method. */
  scheduleOnce<T, A extends unknown[]>(
    queue: Queue,
    target: T,
    method: (this: T, ...args: A) => void,
    ...args: A
  ): ScheduledWork;

  /** Without a run loop: `setTimeout`. */
  next(fn: () => void): ScheduledWork;

  /** Without a run loop: `setTimeout`. */
  later(fn: () => void, wait: number): ScheduledWork;

  cancel(work: ScheduledWork | null | undefined): boolean;

  /** Without a run loop: never fires. */
  on(event: RunLoopEvent, fn: () => void): void;
  off(event: RunLoopEvent, fn: () => void): void;
}
