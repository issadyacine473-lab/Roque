import type { Messages } from '../index';
import { analysis } from './analysis';
import { arena } from './arena';
import { core } from './core';
import { play } from './play';
import { settings } from './settings';
import { social } from './social';
import { training } from './training';

export const en: Messages = { ...core, ...play, ...settings, ...analysis, ...training, ...social, ...arena };
