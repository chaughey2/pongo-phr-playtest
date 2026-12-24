import {createBoundRunner} from './core/bound-runner.mjs';
import {createReferenceChannel} from './core/reference-channel.mjs';
import {InertCustodian} from './core/ownership.mjs';
import {bindBrowserProvider} from './core/provider.mjs';
import {TERMINAL,vector} from './core/ledger.mjs';
import {LiveLedger} from './live-ledger.mjs';
import {LIVE_FIXED,liveVariable,liveWorst,fits} from './live-accounting.mjs';
import {createDiagnostics} from './diagnostics.mjs';
import {registeredAcceptance} from './registration.mjs';
import {sourceIdentity} from './source-identity.mjs';

export const REFERENCE_BRIDGE_SHA256='14dd804eed8e3e27b4af5415a3f870e911e85da9d0aea73821f89a3a7a69e57e';
const identities=Object.freeze({
 worker:'e0eeac61296f9d3293aba61e931887da22284d7ffa679b36d504b0fa5eace14b',
 contract:'54ac29dee3c4812adebf3a3c616089d51f0c73eac166f72d14e39bd0901c4043'
});
// Candidate operational scope. User-agent checks are a compatibility filter, not attestation.
// One-time candidate bootstrap, covered by the existing startup scope block.
const mobileRealm=globalThis;
let mobileBootstrap=null;
function bootstrap(){
 if(mobileBootstrap!==null)return mobileBootstrap;
 try{
  const n=mobileRealm.navigator,u=n?.userAgent??'';
  return mobileBootstrap=mobileRealm.sessionStorage?.getItem('pongo.mob01.test.v1')==='enabled'&&
   u.length<=512&&/iPhone/.test(u)&&/AppleWebKit\//.test(u)&&
   !/(CriOS|FxiOS|EdgiOS|OPiOS|GSA)\//.test(u)&&
   (n?.standalone===true||(/Version\//.test(u)&&/Safari\//.test(u)))&&
   typeof mobileRealm.Worker==='function';
 }catch{mobileBootstrap=false;return false;}
}
export function scopeMatches(realm){
 const l=realm.location;
 return realm===mobileRealm&&bootstrap()&&realm.isSecureContext===true&&
  l?.origin==='https://chaughey2.github.io'&&l.pathname==='/pongo-phr-playtest/play.html'&&
  typeof realm.crypto?.getRandomValues==='function'&&typeof realm.crypto?.subtle?.digest==='function';
}
export function cryptoIdentity(realm){
 const c=realm.crypto,s=c?.subtle;
 return Object.freeze({realm,c,s,d:s?.digest,g:c?.getRandomValues});
}
export function sameCrypto(x,realm){
 return x.realm===realm&&realm.crypto===x.c&&x.c?.subtle===x.s&&x.s?.digest===x.d&&
  x.c?.getRandomValues===x.g&&typeof x.d==='function'&&typeof x.g==='function';
}
// A registered record must bind every source identity and both accepted
// prerequisite dispositions. Browser UA checks alone do not establish this.
function accepted(a){
 if(!a||a.direction!=='HAI-MOB-01'||a.resource!=='INHERITED_NE02'||
   a.host!=='CANDIDATE_PENDING_PHYSICAL'||a.provider!=='DIGIT10-U32-v1'||
   a.scope!=='iPhone-Safari-or-HomeScreen-PHR1'||!a.source)return false;
 return Object.keys(sourceIdentity).every(k=>a.source[k]===sourceIdentity[k]);
}
export function liveAvailable(realm=globalThis){return accepted(registeredAcceptance)&&scopeMatches(realm);}
export function openLiveHost(nativeBlob,realm=globalThis){
 const initial=new LiveLedger();
 if(!initial.apply('terminal',TERMINAL,'reserve')||!initial.apply('live fixed boundary',LIVE_FIXED))
  return {status:'CAP',host:null};
 const a=registeredAcceptance;
 if(!accepted(a))return {status:'AUTHORITY_WITHHELD',host:null};
 if(!scopeMatches(realm)||!(nativeBlob instanceof Blob)||nativeBlob.size!==sourceIdentity.nativeBytes)
  return {status:'HOST_OR_ROOT',host:null};
 const crypto=cryptoIdentity(realm);
 if(!sameCrypto(crypto,realm))return {status:'HOST_OR_ROOT',host:null};
 return {status:'BOUND',host:makeHost(()=>createReferenceWorker(nativeBlob),realm,crypto,true,initial)};
}
export function createReferenceWorker(nativeBlob){
 if(!(nativeBlob instanceof Blob)||nativeBlob.size!==sourceIdentity.nativeBytes)throw Error('native source binding');
 // Build-time concatenation preserves the exact native prefix and bridge bytes.
 // The original competitive worker remains a separate, unchanged instance.
 return new Worker(new URL('./native-assisted-worker.js',import.meta.url));
}
function nativeRequest(worker,wire,quarantine){
 return new Promise((resolve,reject)=>{
  const clean=()=>{worker.removeEventListener('message',message);worker.removeEventListener('error',error);
   worker.removeEventListener('messageerror',error);};
  const message=e=>{if(e.data?.id!==wire.id)return;clean();resolve(e.data);};
  const error=()=>{quarantine();clean();reject(Error('native worker transport fault'));};
  worker.addEventListener('message',message);worker.addEventListener('error',error);
  worker.addEventListener('messageerror',error);
  try{worker.postMessage(wire);}catch(err){quarantine();clean();reject(err);}
 });
}
function terminalSink(){
 let accepted=false;
 return {seal(bytes,root){
  if(accepted||!(bytes instanceof ArrayBuffer)||bytes.byteLength!==256)return false;
  const v=new DataView(bytes);
  if(v.getBigUint64(0,true)!==BigInt(root.decision)||v.getBigUint64(8,true)!==BigInt(root.epoch)||v.getUint8(36)!==root.actor)return false;
  for(let i=0;i<4;i++)if(v.getUint32(16+4*i,true)!==root.binding[i])return false;
  const status=v.getUint8(32),rank=v.getUint8(34),target=v.getUint8(35),flags=v.getUint8(37);
  if(status>2||v.getUint8(33)>19||(status===2?(rank!==255||target!==255||flags!==1):
    rank>=13||target>=6||target===root.actor||flags!==3))return false;
  accepted=true;return true;
 }};
}
// Direct construction is useful to the developer harness and never commits.
export function createHost(worker,realm=globalThis){
 return makeHost(()=>worker,realm,cryptoIdentity(realm),false);
}
function makeHost(makeWorker,realm,crypto,canCommit,initial=null){
 let lane=null,worker=null,workerFault=false,resume=null,reservation=null,lastAudit=null;
 const tokens=new WeakMap();
 let diagnostics=null,diagnosticMatch=null,previousDiagnostics=null;
 function retire(l,retain=false){
  if(lane!==l)return;
  if(retain&&l.sink.retained)lastAudit=l.sink;else l.sink.release();
  lane=null;const next=resume;resume=null;next?.();
 }
 function quarantine(){workerFault=true;}
 function reserve(eventCount,ownCount=13,seats=6,matchId=0){
  if(lane||reservation||workerFault)return {token:null,reason:workerFault?'WORKER_QUARANTINED':'LANE_BUSY'};
  const ledger=initial??new LiveLedger(), prepaid=initial!==null;initial=null;
  if(!prepaid&&!ledger.apply('terminal',TERMINAL,'reserve'))return {token:null,reason:'CAP'};
  const refuse=(reason,required)=>{
   ledger.apply('terminal',vector(),'consume');
   return {token:null,reason,required};
  };
  if(!prepaid&&!ledger.apply('live fixed boundary',LIVE_FIXED))return refuse('CAP');
  // Scope the request before structural refusal, without admitting an invalid
  // match identifier into the current or previous match's counters.
  if(!Number.isSafeInteger(matchId)||matchId<0)return refuse('STRUCTURAL_LIMIT');
  if(diagnosticMatch!==matchId){
   previousDiagnostics=diagnostics?.snapshot()??null;
   diagnostics=createDiagnostics();diagnosticMatch=matchId;
  }
  diagnostics.request();
  if(!Number.isInteger(eventCount)||eventCount<0||eventCount>512){
   diagnostics.preFailure();return refuse('STRUCTURAL_LIMIT');
  }
  if(!ledger.apply('live event boundary',liveVariable(eventCount))){
   diagnostics.preFailure();return refuse('CAP');
  }
  if(!Number.isInteger(ownCount)||ownCount<0||ownCount>13||!Number.isInteger(seats)||seats<2||seats>6){
   diagnostics.preFailure();return refuse('STRUCTURAL_LIMIT');
  }
  const maxRows=ownCount*(seats-1),required=liveWorst(eventCount,maxRows);
  if(!fits(required)){diagnostics.preFailure();return refuse('LIVE_ENVELOPE',required);}
  lastAudit?.release();lastAudit=null;
  const token=Object.freeze({});
  reservation={token,ledger,eventCount,maxRows,matchId};
  return {token};
 }
 async function prepare({admission,source,eventCount,produce,isCurrent,verifyCampaign}){
  // Direct harness calls can reserve here. The application reserves before
  // constructing its root and before reading the native observation.
  if(!admission){const q=reserve(eventCount,13,6,source?.binding?.[0]??0);if(!q.token)return {status:'WITHHELD',reason:q.reason,nativeDispatched:false};admission=q.token;}
  if(!reservation||reservation.token!==admission||reservation.eventCount!==eventCount)
   return {status:'WITHHELD',reason:'INVALID_RESERVATION',nativeDispatched:false};
  const {ledger,maxRows,matchId}=reservation;reservation=null;
  const fail=(reason,extra={})=>{
   ledger.apply('terminal',vector(),'consume');
   return {status:'WITHHELD',reason,nativeDispatched:false,...extra};
  };
  if(source?.binding?.[0]!==matchId){diagnostics.preFailure();return fail('INVALID_RESERVATION');}
  if(lane||workerFault||!scopeMatches(realm)||!sameCrypto(crypto,realm)||!isCurrent()){
   diagnostics.preFailure();return fail(lane?'LANE_BUSY':workerFault?'WORKER_QUARANTINED':'HOST_OR_ROOT');
  }
  const sink=new InertCustodian(),l={sink,revoked:false,nativeDispatched:false};lane=l;
  const current=()=>lane===l&&!l.revoked&&isCurrent()&&sameCrypto(crypto,realm);
  try{
   worker??=makeWorker();
   const reference=createReferenceChannel((_,w)=>{l.nativeDispatched=true;return nativeRequest(worker,w,quarantine);},REFERENCE_BRIDGE_SHA256);
   const services={identities,current,reference,maxRows,custodian:sink,inert:terminalSink(),
    verifyCampaign,provider:(_,root,debit)=>bindBrowserProvider(realm,root,debit)};
   const runner=createBoundRunner(source,services,ledger),port=runner.open('decision',eventCount);
   const ticket=port?produce(port):null;
   const r=await runner.run('decision',ticket);
   diagnostics.result(r);
   if(!current()||r.status==='FAILURE'||!r.action){
    retire(l);return fail(r.reason??'STALE',{nativeDispatched:l.nativeDispatched});
   }
   if(sink.retained){
    const states=['NOT_APPLICABLE','UNESTABLISHED','PROVED_DISPLACED','PROVED_NOT_DISPLACED'];
    if(!r.audit||!sink.verifyHeader(states.indexOf(r.audit.guard),r.audit.exceptions)){
     diagnostics.unknownFailure();retire(l);return fail('AUDIT_HEADER',{nativeDispatched:l.nativeDispatched});
    }
   }
   const token=Object.freeze({});
   l.token=token;tokens.set(token,{l,r,current,actor:source.actor,human:source.human,used:false});
   return {status:'STAGED',token,summary:r,nativeDispatched:l.nativeDispatched};
  }catch{
   diagnostics.unknownFailure();retire(l);return fail('HOST_FAULT',{nativeDispatched:l.nativeDispatched});
  }
 }
 function commit(token,dispatch){
  const t=tokens.get(token);
  if(!t||t.used)return false;
  t.used=true;tokens.delete(token);
  let accepted=false,settled=false;
  const join=outcome=>{
   if(settled||lane!==t.l)return false;
   settled=true;
   const valid=accepted&&!t.l.revoked&&outcome!==null;
   if(valid){
    if(!diagnostics.joined(outcome,t.actor,t.human)){
     diagnostics.joinFault();retire(t.l);return false;
    }
   }else if(accepted)diagnostics.joinFault();
   retire(t.l,valid);return valid;
  };
  try{
   if(!canCommit||!t.current()){diagnostics.withheld();return false;}
   accepted=true;
   if(dispatch(t.r.action,join)!==true){accepted=false;diagnostics.withheld();return false;}
   t.l.token=null;diagnostics.committed(t.r.status==='ASSISTED');
   return true;
  }catch{accepted=false;diagnostics.withheld();return false;}
  finally{if(!accepted)retire(t.l);}
 }
 function cancel(){
  if(reservation){reservation.ledger.apply('terminal',vector(),'consume');reservation=null;diagnostics?.preFailure();}
  if(!lane){const next=resume;resume=null;next?.();return;}
  lane.revoked=true;
  if(lane.token){diagnostics?.cancelled();tokens.delete(lane.token);retire(lane);}
  // Unsettled work retains its original lane until settlement.
 }
 return Object.freeze({reserve,prepare,commit,cancel,
  get busy(){return lane!==null||reservation!==null;},
  whenIdle(callback){if(!lane&&!reservation){callback();return;}resume=callback;},
  diagnostics:()=>({match:diagnosticMatch,current:diagnostics?.snapshot()??null,previous:previousDiagnostics})});
}
