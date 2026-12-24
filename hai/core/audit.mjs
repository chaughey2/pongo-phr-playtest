import {RANKS,STYLES} from './policy.mjs';
const GUARDS=['NONE','TAKE_CERTAIN_MATCH_WIN','TAKE_CERTAIN_WIN','MATCH_PRESERVATION'];
const GS=['NOT_APPLICABLE','UNESTABLISHED','PROVED_DISPLACED','PROVED_NOT_DISPLACED'];
export const REASONS=['SELECTED','DENIED_ROUTE','INVALID_ROOT','NATIVE_ERROR','INVALID_REFERENCE','STALE','TICKET_FAULT','CLOSED','NATIVE_FALLBACK','PARITY','PROJECTION_INVALID','UNKNOWN_REFERENCE','REFERENCE_AWARDS_H','NO_IMPROVEMENT','ROOKIE_VETO','CAP','INTERRUPTION','INVALID_SUBSTITUTE','AUDIT_FAULT','UNASSESSED'];
function binding(v,id,epoch,b,base){
 v.setBigUint64(base,BigInt(id),true);v.setBigUint64(base+8,BigInt(epoch),true);
 for(let i=0;i<4;i++)v.setUint32(base+16+4*i,b[i],true);
}
export function terminalWire(x, status,reason,row){
 const b=new ArrayBuffer(256),v=new DataView(b);binding(v,x.decisionId,x.epoch,x.binding,0);
 v.setUint8(32,status);v.setUint8(33,REASONS.indexOf(reason));v.setUint8(34,row?.r??255);
 v.setUint8(35,row?.t??255);v.setUint8(36,x.actor);v.setUint8(37,row?3:1);
 return b;
}
const hex=s=>Uint8Array.from(s.match(/../g),x=>Number.parseInt(x,16));
export function auditWire(x,digest,s,rows,ref,best,word,guard,state,usage,identities,basis){
 const b=new ArrayBuffer(2048),v=new DataView(b),u=new Uint8Array(b);
 u.set(digest,0);u.set(hex(identities.worker),32);u.set(hex(identities.contract),64);
 binding(v,x.decisionId,x.epoch,x.binding,128);
 u.set([+(x.mode==='Campaign'),x.actor,x.human,+(x.profile==='Rookie'),STYLES.indexOf(x.style),0,x.actor,0],160);
 u.set(s.scores,168);
 u.set([0,0,word%10,2],192);v.setUint32(196,word,true);
 v.setBigUint64(200,BigInt(x.ticketId),true);v.setBigUint64(208,BigInt(x.decisionId),true);
 for(let i=0;i<3;i++)v.setUint32(216+4*i,x.binding[i],true);
 u[228]=x.actor;u[232]=1;u[233]=0;
 u.set([ref.r,ref.t,best.r,best.t],236);
 u[240]=GUARDS.indexOf(guard);u[241]=GS.indexOf(state.state);
 u[242]=best.exceptions;u[243]=best.tags;
 u[244]=[4,0,1,2,3].find(i=>best.tags&(1<<i))??255;
 u.fill(255,245,248);
 for(let i=0;i<10;i++)v.setUint32(256+4*i,usage[i],true);
 let unknown=0,vetoed=0,eligible=0,refIndex=-1,bestIndex=-1;
 for(let i=0;i<rows.length;i++){const z=rows[i];if(!z.fact)unknown++;if(z.veto)vetoed++;if(z.eligible)eligible++;if(z===ref)refIndex=i;if(z===best)bestIndex=i;}
 v.setUint16(234,0x89f|((basis>=3&&basis<=5)?32:0)|(vetoed>0?1024:0),true);
 const counts=[1,0,1,1,0,1,0,rows.length,unknown,vetoed,0,1,0,0];
 for(let i=0;i<14;i++)v.setUint32(296+i*4,counts[i],true);
 u.set([rows.length,rows.length,counts[8],counts[9],eligible,refIndex,bestIndex,rows.length],352);
 v.setUint32(416,1,true);v.setUint32(420,0xbf7,true);
 for(let i=0;i<rows.length;i++){
  const z=rows[i],f=z.fact,p=488+i*24,k=z.key;
  const consequence=!f?0:f.continuing?1:f.winner===x.human?(f.match?3:2):(f.match?5:4);
  u.set([z.r,z.t,consequence,f?.tier??255,z.tags,z.exceptions,
   5|(+!!f<<1)|(+z.veto<<3)|(+z.benefit<<4)|(+z.eligible<<5)|(+ (z===best&&basis>=3&&basis<=5)<<6)|(+ (z===ref)<<7),
   z===best?0:z.veto?14:13],p);
  const cell=s.facts[z.t*13+z.r], other=f?.witness===undefined?0:s.facts[f.witness*13+z.r];
  v.setUint16(p+8,((cell>>>2)&1023)||65535,true);
  v.setUint16(p+10,((other>>>2)&1023)||65535,true);
  v.setUint16(p+12,cell>>>12,true);v.setUint16(p+14,other>>>12,true);
  if(k)v.setUint32(p+16,(k[3]<<12)|(k[4]<<6)|k[5],true);
  u[p+20]=(+!!f?.pair)|(+ (f?.mechanism===2)<<1)|(+Boolean(z.tags&4)<<2)|
   (+ (Boolean(z.tags&2)&&(x.actor+1)%s.seats===x.human)<<3)|(+!!(f?.pair&&z.t!==x.human)<<4)|
   (+!!f?.resolved<<5)|(+!!(ref.fact?.pair&&f?.mechanism===4)<<6)|
   (+!!(ref.fact?.tier===1&&f?.continuing&&f?.pair&&z.t===x.human&&s.sizes[x.human]===2)<<7);
  u[p+21]=f?+f.exposure:255;u[p+22]=f?f.rivalLower:255;u[p+23]=f?.mechanism??0;
 }
 return b;
}
