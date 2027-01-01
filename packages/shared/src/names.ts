/** 3-20 characters, letters first; compared case-insensitively. */
export const USERNAME = /^[A-Za-z][A-Za-z0-9_-]{2,19}$/;
const RESERVED = new Set(['admin', 'administrator', 'roque', 'moderator', 'mod', 'support', 'system', 'guest', 'anonymous', 'root', 'staff', 'official', 'null', 'undefined', 'me', 'settings']);
export const isUsernameAllowed = (name: string): boolean => USERNAME.test(name) && !RESERVED.has(name.toLowerCase()) && !/^(guest|roque)[-_]/i.test(name);
