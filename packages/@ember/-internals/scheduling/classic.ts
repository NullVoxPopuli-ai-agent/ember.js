import { _backburner, _getCurrentRunLoop, _rsvpErrorQueue, type Timer } from '@ember/runloop';
import type { FrameworkScheduler, ScheduledWork } from './types';

function work(timer: Timer): ScheduledWork {
  return timer as unknown as ScheduledWork;
}

/**
 * The scheduler of Ember today: each batch is a backburner run loop.
 * Backburner is an implementation detail of this file.
 */
export const classicScheduler: FrameworkScheduler = {
  batch<T>(fn: () => T): T {
    return _backburner.join(fn) as T;
  },

  newBatch<T>(fn: () => T): T {
    return _backburner.run(fn) as T;
  },

  inBatch(): boolean {
    return _getCurrentRunLoop() !== null;
  },

  ensureBatch(): void {
    _backburner.ensureInstance();
  },

  task(fn: (arg?: unknown) => void, arg?: unknown): void {
    if (arguments.length > 1) {
      _backburner.schedule('actions', null, fn, arg);
    } else {
      _backburner.schedule('actions', null, fn);
    }
  },

  taskOnce(target, method, ...args) {
    return work(_backburner.scheduleOnce('actions', target, method, ...args));
  },

  transitionOnce(target, method, ...args) {
    return work(_backburner.scheduleOnce('routerTransitions', target, method, ...args));
  },

  render(target, method): void {
    _backburner.scheduleOnce('render', target, method);
  },

  destroy(fn: (arg?: unknown) => void, arg?: unknown): void {
    if (arguments.length > 1) {
      _backburner.schedule('destroy', null, fn, arg);
    } else {
      _backburner.schedule('destroy', null, fn);
    }
  },

  afterBatch(fn: () => void): void {
    _backburner.schedule(_rsvpErrorQueue, null, fn);
  },

  next(fn: () => void): ScheduledWork {
    return work(_backburner.later(fn, 1));
  },

  later(fn: () => void, wait: number): ScheduledWork {
    return work(_backburner.later(fn, wait));
  },

  cancel(scheduled: ScheduledWork | null | undefined): boolean {
    return _backburner.cancel(scheduled);
  },

  onBatchStart(fn: () => void): void {
    _backburner.on('begin', fn);
  },

  onBatchEnd(fn: () => void): void {
    _backburner.on('end', fn);
  },

  offBatchEnd(fn: () => void): void {
    _backburner.off('end', fn);
  },
};
