import { ENV } from '@ember/-internals/environment/lib/env';
import { renderers } from '@ember/-internals/glimmer/lib/renderers';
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

const NO_OP = () => {};

/**
 * The scheduler of Ember today: backburner's run loop.
 * Backburner is an implementation detail of this file.
 */
export const classicScheduler: FrameworkScheduler = {
  scheduleRender(state): void {
    _backburner.scheduleOnce('render', state, state.revalidate);
  },

  /**
   * A new run loop renders at `begin` (see `loopBegin`).
   */
  scheduleRevalidate(): void {
    _backburner.ensureInstance();
  },

  renderSettled,

  join<T>(fn: () => T): T {
    return _backburner.join(fn) as T;
  },

  run<T>(fn: () => T): T {
    return _backburner.run(fn) as T;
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

/**
 * The render loop of the classic scheduler:
 *
 *   begin ───► loopBegin   each renderer schedules `revalidate`
 *     │                    in the `render` queue
 *     ▼
 *   queues flush           `revalidate` renders the roots,
 *     │                    if a tracked value changed
 *     ▼
 *   end ─────► loopEnd     is every renderer valid?
 *
 *                            yes → resolve `renderSettled()`
 *                            no  → start one more run loop, back to `begin`
 *
 * The answer is "no" when code that ran after the `render` queue
 * changed a tracked value.
 */
function loopBegin(): void {
  for (let renderer of renderers) {
    renderer.rerender();
  }
}

/**
 * The number of run loops in a row that `loopEnd` started.
 */
let loops = 0;

function loopEnd() {
  for (let renderer of renderers) {
    if (!renderer.isValid()) {
      if (loops > ENV._RERENDER_LOOP_LIMIT) {
        loops = 0;
        // TODO: do something better
        renderer.destroy();
        throw new Error('infinite rendering invalidation detected');
      }
      loops++;
      return _backburner.join(null, NO_OP);
    }
  }
  loops = 0;
  resolveRenderPromise();
}

_backburner.on('begin', loopBegin);
_backburner.on('end', loopEnd);

interface RenderSettledDeferred {
  promise: Promise<void>;
  resolve: () => void;
}

let renderSettledDeferred: RenderSettledDeferred | null = null;

/**
 * Rendering is settled when every renderer is valid at the end of a run loop.
 * All callers that wait at the same time get the same promise.
 */
function renderSettled(): Promise<void> {
  if (renderSettledDeferred === null) {
    let resolve!: () => void;
    let promise = new Promise<void>((r) => (resolve = r));
    renderSettledDeferred = { promise, resolve };

    /**
     * Only the `end` event of a run loop resolves the promise.
     * With no run loop open, start one.
     */
    if (!_getCurrentRunLoop()) {
      _backburner.schedule('actions', null, NO_OP);
    }
  }

  return renderSettledDeferred.promise;
}

function resolveRenderPromise() {
  if (renderSettledDeferred !== null) {
    let resolve = renderSettledDeferred.resolve;
    renderSettledDeferred = null;

    _backburner.join(null, resolve);
  }
}
