import { _backburner, _getCurrentRunLoop, _rsvpErrorQueue, type Timer } from '@ember/runloop';
import type { FrameworkScheduler, Queue, ScheduledWork } from './types';

function work(timer: Timer): ScheduledWork {
  return timer as unknown as ScheduledWork;
}

/**
 * Backburner knows the RSVP error queue by a generated name.
 */
function queueName(queue: Queue): string {
  return queue === 'rsvpErrors' ? _rsvpErrorQueue : queue;
}

/**
 * The scheduler of Ember today: backburner's run loop.
 * Backburner is an implementation detail of this file.
 */
export const classicScheduler: FrameworkScheduler = {
  join<T>(fn: () => T): T {
    return _backburner.join(fn) as T;
  },

  run<T>(fn: () => T): T {
    return _backburner.run(fn) as T;
  },

  hasRunLoop(): boolean {
    return _getCurrentRunLoop() !== null;
  },

  ensureRunLoop(): void {
    _backburner.ensureInstance();
  },

  schedule(queue: Queue, fn: (arg?: unknown) => void, arg?: unknown): void {
    if (arguments.length > 2) {
      _backburner.schedule(queueName(queue), null, fn, arg);
    } else {
      _backburner.schedule(queueName(queue), null, fn);
    }
  },

  scheduleOnce(queue, target, method, ...args) {
    return work(_backburner.scheduleOnce(queueName(queue), target, method, ...args));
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

  on(event, fn): void {
    _backburner.on(event, fn);
  },

  off(event, fn): void {
    _backburner.off(event, fn);
  },
};
