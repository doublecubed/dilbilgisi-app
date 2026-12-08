import type { TopicContent } from '../types.ts';
import data from '../data/buyuk-harf.json';
import type { Learner } from './sessions.ts';

/** The real topic content, for tests. */
export const CONTENT = data as TopicContent;

export const learner = (over: Partial<Learner> = {}): Learner => ({
  seenRules: new Set(),
  accuracy: () => null,
  mistakes: [],
  ...over,
});
