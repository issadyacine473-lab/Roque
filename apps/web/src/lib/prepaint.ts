import { KNOWN_KEY } from './known';

export const VARS_KEY = 'roque:vars';
/** Runs before first paint: restores the board collection and sidebar width without a flash. */
export const PREPAINT = `try{var r=document.documentElement;if(localStorage.getItem('${KNOWN_KEY}'))r.dataset.known='';var s=JSON.parse(localStorage.getItem('${VARS_KEY}'));var a=s?s.appearance:'dark';r.dataset.theme=a==='light'||a==='system'&&matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';if(s&&s.palette)r.dataset.palette=s.palette;r.dataset.sidebar=innerWidth<1200?'collapsed':s?s.sidebar:'expanded';if(s){for(var k in s.vars)r.style.setProperty(k,s.vars[k]);r.dataset.motion=s.motion;r.dataset.tones=s.tones||'board'}}catch(e){}`;
