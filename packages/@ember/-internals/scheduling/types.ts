declare const WORK: unique symbol;

/**
 * A handle to work that a scheduler holds.
 * Only `cancel` reads it.
 */
export interface ScheduledWork {
  [WORK]: true;
}

/**
 * How Ember's own code schedules work.
 *
 * The framework schedules through this interface only,
 * never through backburner or `@ember/runloop`.
 * A different scheduler (RFC 957) can then replace the classic one
 * in one place, with no change at the call sites.
 *
 * A batch is a unit of synchronous work.
 * Work scheduled during a batch runs before the batch ends,
 * in this order: tasks, router transitions, render, destroy, after-batch.
 */
export interface FrameworkScheduler {
  /**
   * Runs `fn` in the current batch.
   * If no batch is open, `fn` runs in a new batch.
   */
  batch<T>(fn: () => T): T;

  /**
   * Runs `fn` in a new batch, also when a batch is open.
   */
  newBatch<T>(fn: () => T): T;

  /**
   * True while a batch is open.
   */
  inBatch(): boolean;

  /**
   * Opens a batch if none is open.
   * The batch ends after the current synchronous work.
   */
  ensureBatch(): void;

  task(fn: () => void): void;
  task<A>(fn: (arg: A) => void, arg: A): void;

  /**
   * Schedules a task once per batch for each target and method.
   * The last arguments win.
   */
  taskOnce<T, A extends unknown[]>(
    target: T,
    method: (this: T, ...args: A) => void,
    ...args: A
  ): ScheduledWork;

  /**
   * Like `taskOnce`, but after all tasks.
   * A route transition that settles in a task can still cancel it.
   */
  transitionOnce<T, A extends unknown[]>(
    target: T,
    method: (this: T, ...args: A) => void,
    ...args: A
  ): ScheduledWork;

  /**
   * Schedules a render once per batch for each target and method.
   */
  render<T>(target: T, method: (this: T) => void): void;

  destroy(fn: () => void): void;
  destroy<A>(fn: (arg: A) => void, arg: A): void;

  /**
   * Runs `fn` last in the batch, after destroy.
   */
  afterBatch(fn: () => void): void;

  /**
   * Runs `fn` in a new batch, in a later task.
   */
  next(fn: () => void): ScheduledWork;

  /**
   * Runs `fn` in a new batch after `wait` milliseconds.
   */
  later(fn: () => void, wait: number): ScheduledWork;

  cancel(work: ScheduledWork | null | undefined): boolean;

  onBatchStart(fn: () => void): void;
  onBatchEnd(fn: () => void): void;
  offBatchEnd(fn: () => void): void;
}
