/**
 * Set once something has been played or solved here. Pages then keep quiet while they read the
 * history, instead of showing for an instant what a first visitor sees.
 */
export const KNOWN_KEY = 'roque:known';
export function known(): boolean { try { return localStorage.getItem(KNOWN_KEY) !== null; } catch { return true; } }
export function remember(): void { try { localStorage.setItem(KNOWN_KEY, '1'); } catch { /* private browsing */ } }
