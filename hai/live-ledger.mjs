// Same metering and reservation semantics as the isolated ledger, with NE-02 live limits.
import {KEYS,METER,vector} from './core/ledger.mjs';
import {LIVE_CAPS,LIVE_TOTAL} from './live-limits.mjs';
export class LiveLedger {
  #used=METER.slice(); #hold=new Map(); #steps=0; #trace=[];
  get trace(){return Object.freeze(this.#trace.slice())}
  get used(){return this.#used.slice()}
  apply(name,v,mode='pay'){
    if(this.#steps===24)return false;
    this.#steps++;
    if(v.length!==10||v.some(x=>!Number.isSafeInteger(x)||x<0))throw Error('invalid internal debit');
    const old=this.#hold.get(name);
    if((mode==='reserve'&&(old||this.#hold.size===2))||((mode==='release'||mode==='consume')&&!old))return false;
    const held=vector();
    for(const q of this.#hold.values())for(let j=0;j<10;j++)held[j]+=q[j];
    const delta=(mode==='pay'||mode==='reserve')?v:vector();
    const next=this.#used.map((x,i)=>x+held[i]+delta[i]);
    const hit=next.findIndex((x,i)=>x>LIVE_CAPS[i]);
    if(hit!==-1||next.reduce((a,b)=>a+b,0)>LIVE_TOTAL){
      this.#trace.push(Object.freeze({step:this.#steps,name,mode,admitted:false,category:KEYS[hit]??'aggregate',required:Object.freeze(next)}));
      return false;
    }
    if(mode==='reserve')this.#hold.set(name,v.slice());
    if(mode==='pay')this.#used=this.#used.map((x,i)=>x+v[i]);
    if(mode==='release'||mode==='consume') {
      if(mode==='consume')this.#used=this.#used.map((x,i)=>x+old[i]);
      this.#hold.delete(name);
    }
    this.#trace.push(Object.freeze({step:this.#steps,name,mode,admitted:true,used:Object.freeze(this.used)}));
    return true;
  }
}
