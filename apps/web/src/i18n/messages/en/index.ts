import type { Messages } from '../index';
import { analysis } from './analysis';
import { core } from './core';
import { play } from './play';
import { settings } from './settings';

export const en: Messages = { ...core, ...play, ...settings, ...analysis };
