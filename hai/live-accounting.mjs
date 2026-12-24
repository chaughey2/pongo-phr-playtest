import {LIVE_CAPS as CAPS,LIVE_TOTAL as TOTAL} from './live-limits.mjs';
import {shaDebit} from './core/provider.mjs';

// Fixed boundary precharge includes the maximum 65-row native reply bridge.
// The schedule is unchanged. NE-02 limits apply only to this live adapter.
export const LIVE_FIXED=Object.freeze([1280,5928,0,0,0,0,0,0,31872,0]);
export const liveVariable=e=>[56*e,32*e,0,0,0,0,0,0,64*e,0];
export const add=(a,b)=>a.map((x,i)=>x+b[i]);
export const liveCost=e=>add(LIVE_FIXED,liveVariable(e));
export function inheritedWorst(e,m=65){
 const d=65-m,order=16*Math.max(0,m-1);
 return [23200+448*e,48200+152*e-256*d,3*e,988+4*e-12*d,65+2*e,m,m,order,
  119044+676*e+shaDebit(e)-620*d,2304];
}
export function liveWorst(e,m=65){return add(inheritedWorst(e,m),liveCost(e));}
export function fits(v){
 return v.length===CAPS.length&&v.every((x,i)=>Number.isSafeInteger(x)&&x>=0&&x<=CAPS[i])&&
  v.reduce((a,b)=>a+b,0)<=TOTAL;
}
