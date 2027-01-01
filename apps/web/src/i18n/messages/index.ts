import { analysis } from './fr/analysis';
import { core } from './fr/core';
import { play } from './fr/play';
import { settings } from './fr/settings';
import { training } from './fr/training';

/** French is the reference: other languages are typed against it, so a missing key fails the build. */
export const fr = { ...core, ...play, ...settings, ...analysis, ...training };
export type Messages = typeof fr;
