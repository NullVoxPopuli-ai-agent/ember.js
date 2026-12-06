import { classicScheduler } from './classic';
import type { FrameworkScheduler } from './types';

export type { FrameworkScheduler, ScheduledWork } from './types';

/**
 * The scheduler that all framework code uses.
 * Choosing a different scheduler happens here and nowhere else.
 */
export const scheduler: FrameworkScheduler = classicScheduler;
