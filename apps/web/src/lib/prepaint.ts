import { KNOWN_KEY } from './known';

export const VARS_KEY = 'roque:vars';
/**
 * A script of the app that did not arrive leaves a page that looks dead: load it again, once.
 * This code waits for the styles, so a script may have failed before it listens: it also checks that the app did start.
 */
const RELOAD = `(function(){var again=function(){try{if(navigator.onLine&&Date.now()-sessionStorage.getItem('roque:reload')>3e4){sessionStorage.setItem('roque:reload',Date.now());location.reload()}}catch(x){}},ours=/_next\\/static\\/.*\\.js/;addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='SCRIPT'&&ours.test(t.src))again()},true);if(performance.getEntriesByType('resource').some(function(e){return e.responseStatus>=400&&ours.test(e.name)}))again();addEventListener('load',function(){setTimeout(function(){if(!self.__next_f||self.__next_f.push===Array.prototype.push)again()},3e3)})})()`;
/** Runs before first paint: restores the board collection and sidebar width without a flash. */
export const PREPAINT = `try{var r=document.documentElement;if(localStorage.getItem('${KNOWN_KEY}'))r.dataset.known='';var s=JSON.parse(localStorage.getItem('${VARS_KEY}'));var a=s?s.appearance:'dark';r.dataset.theme=a==='light'||a==='system'&&matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';if(s&&s.palette)r.dataset.palette=s.palette;r.dataset.sidebar=innerWidth<1200?'collapsed':s?s.sidebar:'expanded';if(s){for(var k in s.vars)r.style.setProperty(k,s.vars[k]);r.dataset.motion=s.motion;r.dataset.tones=s.tones||'board'}}catch(e){}${RELOAD}`;
