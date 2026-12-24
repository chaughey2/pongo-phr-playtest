import {vector,LATE} from './ledger.mjs';
// Admitting a service also reserves the original settlement. Revocation
// cancels intent, not opaque host work. The method waits for actual settlement.
export class OwnedLane {
 #held=false;
 async invoke(name,ledger,cost,work,current,discard){
   if(this.#held||!ledger.apply('settlement',LATE,'reserve'))return {state:'CAP'};
   if(!ledger.apply(name,cost)){ledger.apply('settlement',vector(),'release');return {state:'CAP'};}
   this.#held=true;
   let value,state='OK';
   try{value=await work();if(!current())state='STALE';}
   catch{state=current()?'FAULT':'STALE';}
   if(!ledger.apply('settlement',vector(),'consume'))return {state:'QUARANTINED'};
   this.#held=false;
   if(state!=='OK'&&discard)discard(value);
   return {state,value:state==='OK'?value:undefined};
 }
}
export class InertCustodian {
 #payload=null;
 seal(buffer){
   if(this.#payload||!(buffer instanceof ArrayBuffer)||buffer.byteLength!==2048)return false;
   // Platform transfer invalidates the writer's view. Only this custodian
   // owns the result; evidence consumers get bounded by-value probes.
   this.#payload=structuredClone(buffer,{transfer:[buffer]});
   return buffer.byteLength===0;
 }
 verifyHeader(guard,permissions){
   if(!this.#payload)return false;
   const v=new DataView(this.#payload);
   if(v.getUint8(241)!==guard||v.getUint8(242)!==permissions)return false;
   for(let i=424;i<488;i++)if(v.getUint8(i)!==0)return false;
   return true;
 }
 get retained(){return this.#payload!==null}
 probe(i){return this.#payload&&Number.isInteger(i)&&i>=0&&i<2048?new DataView(this.#payload).getUint8(i):undefined}
 release(){if(!this.#payload)return false;this.#payload=null;return true}
}
