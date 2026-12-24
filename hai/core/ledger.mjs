export const KEYS=['input','scalar','event','evidence','card','request','assessment','ordering','elementary','output'];
export const CAPS=Object.freeze([252576,126024,1536,4096,3380,65,65,1024,482180,2304]);
export const TOTAL=869899;
export const vector=(entries={})=>KEYS.map(k=>entries[k]??0);
// Charge this conservative meter allowance for each attempted debit, including refusal.
// At most 24 transactions. Their allocation is paid on admission, separately
// from phase allowances. Trace serialization is test-only external evidence.
export const METER=vector({scalar:8192,elementary:8192});
export const TERMINAL=vector({input:128,scalar:1536,elementary:2048,output:256});
export const LATE=vector({scalar:256,elementary:384});
export class Ledger {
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
    const hit=next.findIndex((x,i)=>x>CAPS[i]);
    if(hit!==-1||next.reduce((a,b)=>a+b,0)>TOTAL){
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
