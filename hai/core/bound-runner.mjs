import {observationPort,producerCost,admissionCost} from './issued-observation.mjs';
import {CAPS,Ledger,TERMINAL,vector} from './ledger.mjs';
import {capture} from './capture.mjs';
import {guard} from './guard.mjs';
import {RANKS,STYLES,assess,admissible,classify,preference,comparison,key} from './policy.mjs';
import {shaDebit} from './provider.mjs';
import {OwnedLane} from './ownership.mjs';
import {auditWire,terminalWire} from './audit.mjs';

const owns=(x,k)=>Object.hasOwn(x,k);
const u32=x=>Number.isInteger(x)&&x>=0&&x<=0xffffffff;
const safe=x=>Number.isSafeInteger(x)&&x>=0;
const ids=x=>safe(x.decisionId)&&safe(x.ticketId)&&safe(x.epoch)&&Array.isArray(x.binding)&&x.binding.length===4&&x.binding.every(u32)&&Number.isInteger(x.actor)&&x.actor>=0&&x.actor<6;
const toRank=(r)=>typeof r==='string'&&r.length<=2?RANKS.indexOf(r):-1;
export const VERSION='Pongo-HAI-D-LI02/1.0';
export const costs=Object.freeze({
  admission:vector({scalar:512,elementary:1200}),
  nativeIn:(n)=>vector({input:8192+128*n,event:n,scalar:2200+24*n,elementary:4096+80*n}),
  reference:vector({input:512,scalar:640,elementary:2048}),
  ticket:vector({scalar:256,elementary:1024}),
  entropyService:vector({elementary:512}),
  rows:n=>vector({scalar:256*n+256,evidence:12*n,request:n,assessment:n,ordering:16*Math.max(0,n-1),elementary:620*n+1024}),
  digest:vector({input:32,scalar:256,elementary:1024}),
  digestService:n=>vector({elementary:shaDebit(n)}),
  audit:vector({scalar:9000,evidence:130,elementary:24000,output:2048})
});
// Single decision binding. The host owns routing and the private observation port.
// This module has no game-action callback or authority to commit.
// One app-owned decision per instance. The host creates the scalar binding and
// owns the lane. Observation admission still requires the private issued port.
export function createBoundRunner(source,services,suppliedLedger=null){
 const fixtures=Object.freeze({decision:source});
 const used=new Set(), decisions=new Set();
 let active=false,pending=null;
 if(Object.keys(fixtures).length>64)throw Error("synthetic roster exceeds 64");

 function begin(name){
   if(typeof name!=='string'||active||pending||services.custodian.retained||
     !owns(fixtures,name)||used.has(name))return null;
   const source=fixtures[name];
   if(!source)return null;
   const ledger=suppliedLedger??new Ledger();
   if(!suppliedLedger&&!ledger.apply('terminal',TERMINAL,'reserve'))throw Error('terminal reservation invariant');
   if(!ledger.apply('route',costs.admission))throw Error('route reservation invariant');
   if(!ids(source)||!Array.isArray(source.roles)||source.roles.length>6||decisions.has(source.decisionId))return null;
   used.add(name);decisions.add(source.decisionId);
   const {version,decisionId,ticketId,epoch,mode,campaignSlot,specialAdapter,profile,actor,human,style,treatment,referenceSeed}=source;
   const x=Object.freeze({version,decisionId,ticketId,epoch,mode,campaignSlot,specialAdapter,profile,actor,human,style,treatment,referenceSeed,
     binding:Object.freeze(source.binding.slice()),roles:Object.freeze(source.roles.slice())});
   const root=Object.freeze({decision:decisionId,ticket:ticketId,actor,epoch,binding:x.binding,
     worker:services.reference.workerIdentity,seed:referenceSeed,style});
   return {name,source,x,root,ledger,producer:null,fault:null};
 }

 function open(name,count){
   const session=begin(name);
   if(!session)return null;
   pending=session;
   if(!session.ledger.apply('ownership admission',admissionCost)){
     session.fault='CAP';return null;
   }
   if(!services.current(name,session.root)){session.fault='STALE';return null;}
   if(!Number.isInteger(count)||count<0||count>512){
     session.fault='INVALID_ROOT';return null;
   }
   if(!session.ledger.apply('closed observation emission and issue',producerCost(count))){
     session.fault='CAP';return null;
   }
   session.producer=observationPort(count,session.root);
   return session.producer.port;
 }

 async function run(name,offered){
   if(active||services.custodian.retained)return {status:'FAILURE',reason:'DENIED_ROUTE'};
   const session=pending??begin(name);
   if(!session)return {status:'FAILURE',reason:'DENIED_ROUTE'};
   pending=null;
   active=true;
   const {source,x,root,ledger}=session;
   const lane=new OwnedLane();
   let ref=null,trace=null,rows=[],cutoff=false,eligible=false,draw=false,considered=false;
   const current=()=>services.current(session.name,root);
   const pay=(phase,v)=>{const ok=ledger.apply(phase,v);if(!ok)cutoff=true;return ok};
   async function finish(status,reason,row=null){
     if(!ledger.apply('terminal',vector(),'consume'))return {status:'FAILURE',reason:'CAP',cutoff:true};
     if(!current()){if(trace){services.custodian.release();trace=null;}status=2;reason='STALE';row=null;}
     const w=terminalWire(x,status,reason,row);
     try{
       if(!services.inert.seal(w,root??x))throw Error('terminal refused');
     }catch{
       if(trace){services.custodian.release();trace=null;}
       status=2;reason='INTERRUPTION';row=null;
     }
     return {status:['REFERENCE','ASSISTED','FAILURE'][status],reason,
       action:row?{rank:RANKS[row.r],target:row.t}:null,eligible,draw,considered,
       assessed:rows.length,cutoff,used:ledger.used,trace:ledger.trace,audit:trace};
   }
   try{
    if(!session.producer){
      cutoff=session.fault==='CAP';
      return await finish(2,session.fault??'INVALID_ROOT');
    }
    const o=session.producer.take(offered);
    if(!current())return await finish(2,'STALE');
    if(name!==session.name||fixtures[name]!==source||
      source.decisionId!==x.decisionId||source.ticketId!==x.ticketId||
      source.actor!==x.actor||source.epoch!==x.epoch||
      source.referenceSeed!==x.referenceSeed||source.style!==x.style||
      source.mode!==x.mode||source.profile!==x.profile||source.human!==x.human||
      source.version!==x.version||source.campaignSlot!==x.campaignSlot||
      source.specialAdapter!==x.specialAdapter||source.treatment!==x.treatment||
      !Array.isArray(source.binding)||source.binding.length!==4||
      !x.binding.every((value,index)=>source.binding[index]===value)||
      !Array.isArray(source.roles)||source.roles.length!==x.roles.length||
      !x.roles.every((value,index)=>source.roles[index]===value)||
      root.worker!==services.reference.workerIdentity)return await finish(2,'INVALID_ROOT');
    if(!o)return await finish(2,'INVALID_ROOT');
    const n=o.playerCount,h=x.human,a=x.actor;
    if(x.version!==1||!o||!Number.isInteger(n)||n<2||n>6||!Array.isArray(x.roles)||x.roles.length!==n||!Number.isInteger(h)||h<0||h>=n||a>=n||a===h||
      !x.roles.every((role,i)=>role===(i===h?'Human':'Computer'))||!['Classic','Campaign'].includes(x.mode)||x.specialAdapter||x.treatment!=='NONE'||
      !['Noob','Rookie'].includes(x.profile)||!STYLES.includes(x.style)||!u32(x.referenceSeed)||a!==o.activePlayer||
      (x.mode==='Campaign'&&(n!==4||h!==0||o.openingHandSize!==3||!services.verifyCampaign(x))))return await finish(2,'DENIED_ROUTE');
    if(o.ownHand.length*(n-1)>(services.maxRows??65))return await finish(2,'INVALID_ROOT');
    if(o.roundNumber!==x.binding[1]||o.turnNumber!==x.binding[2])return await finish(2,'INVALID_ROOT');
    const nativeObservation=o;
    const wire={id:x.decisionId,observation:nativeObservation,configuration:{difficulty:'Beginner',style:x.style,experiment:'NONE'},seed:x.referenceSeed};
    if(!current())return await finish(2,'STALE');
    const nr=await lane.invoke('native transport and clone delta',ledger,costs.nativeIn(nativeObservation.publicEvents.length),()=>services.reference.request(name,wire,root),current,reply=>services.reference.discard(reply,root));
    if(nr.state!=='OK')return await finish(2,nr.state==='CAP'?'CAP':nr.state==='STALE'?'STALE':'NATIVE_ERROR');
    if(!pay('reference binding',costs.reference))return await finish(2,'CAP');
    const response=nr.value,d=response?.diagnostic;
    const provenance=services.reference.take(response,root);
    if(response?.error)return await finish(2,'NATIVE_ERROR');
    const r=toRank(response?.action?.rank),t=response?.action?.target;
    if(!provenance||response?.id!==x.decisionId||
      response?.action===undefined||Object.keys(response.action).length!==2||r<0||!o.ownHand.some(card=>typeof card==='string'&&card.slice(0,-1)===RANKS[r])||
      !Number.isInteger(t)||t<0||t>=n||t===a||d?.version!=='TACTICAL_ALPHA4A7'||d?.seed!==x.referenceSeed||
      d?.configuration?.difficulty!=='Beginner'||d?.configuration?.style!==x.style||
      typeof d?.selectionRationale?.fallback!=='boolean')return await finish(2,'INVALID_REFERENCE');
    ref={r,t};eligible=true;
    let provider;
    const debit=(service,count)=>service==='entropy'?pay('PA01 entropy',costs.entropyService):
      service==='digest'&&count===o.publicEvents.length&&pay('PA01 SHA-256',costs.digestService(count));
    const td=await lane.invoke('one digit ticket',ledger,costs.ticket,()=>{provider=services.provider(name,root,debit);return provider.digit(root);},current);
    if(td.state==='STALE')return await finish(2,'STALE');
    if(td.state==='CAP'||cutoff){cutoff=true;return await finish(0,'CAP',ref);}
    if(td.state!=='OK'||td.value?.root!==root||td.value?.digit===null||!u32(td.value?.word)||
      td.value.word>=4294967290||td.value.digit!==td.value.word%10)return await finish(0,'TICKET_FAULT',ref);
    draw=true;considered=td.value.digit<(x.profile==='Noob'?8:4);
    if(!considered)return await finish(0,'CLOSED',ref);
    if(d.selectionRationale.fallback)return await finish(0,'NATIVE_FALLBACK',ref);
    if(n===2&&o.deckCount===0)return await finish(0,'PARITY',ref);
    let snapshot;
    try{snapshot=capture(o,ledger)}catch{return await finish(0,'PROJECTION_INVALID',ref)}
    if(!snapshot){cutoff=true;return await finish(0,'CAP',ref);}
    const s=snapshot.state;
    const count=nativeObservation.ownHand.length*(n-1);
    if(!pay('all request cells, classification and ordering',costs.rows(count)))return await finish(0,'CAP',ref);
    const rf=assess(s,a,h,r,t);
    if(!rf)return await finish(0,'UNKNOWN_REFERENCE',ref);
    if(rf.winner===h)return await finish(0,'REFERENCE_AWARDS_H',ref);
    let chosen=null,styleBasis=-1,veto=false;
    for(let rank=0;rank<13;rank++)if(s.held[rank])for(let seat=0;seat<n;seat++)if(seat!==a){
      const same=r===rank&&t===seat;
      const fact=same?rf:assess(s,a,h,rank,seat,rf);
      const z={r:rank,t:seat,fact,tags:0,exceptions:0,veto:false,benefit:false,eligible:false};
      rows.push(z);
      if(same){ref=z;continue}
      if(!fact)continue;
      z.benefit=fact.tier>rf.tier;z.veto=x.profile==='Rookie'&&fact.match&&fact.winner===h;
      veto||=z.benefit&&z.veto;
      if(!admissible(x.profile,rf,fact,h))continue;
      z.eligible=true;z.tags=classify(s,a,h,rf,fact);
      z.exceptions=16|32|((z.tags&24)?1:0)|(rf.winner===a?(rf.match?2:8):0)|(fact.winner===h&&fact.match?4:0);
      z.key=key(fact,preference(x.style,s,a,h,rf,fact,z.tags));
      const order=chosen?comparison(z.key,chosen.key):null;
      if(!chosen||order.better){
        chosen=z;
        // A later canonical row can win an equal-common comparison only through style.
        // A higher common key starts a new comparison class.
        styleBasis=order?.basis??-1;
      }
    }
    if(!chosen)return await finish(0,veto?'ROOKIE_VETO':'NO_IMPROVEMENT',ref);
    let state={state:'NOT_APPLICABLE'};
    const nativeGuard=d.selectionRationale.safeguard;
    if(chosen.exceptions&4){
      state=guard(response,{id:x.decisionId,seed:x.referenceSeed,style:x.style,actor:a,human:h,seats:n,
        sameRoot:provenance,sameWorker:provenance,hyp:{rank:RANKS[chosen.r],target:chosen.t},
        legal:rows.map(z=>({rank:RANKS[z.r],target:z.t}))},ledger);
      if(state.state==='UNESTABLISHED')return await finish(0,'INVALID_SUBSTITUTE',ref);
    }
    if(chosen.exceptions&1 && !(chosen.tags&24))return await finish(0,'INVALID_SUBSTITUTE',ref);
    const dg=await lane.invoke('complete canonical SHA256',ledger,costs.digest,()=>snapshot.digestOnce(provider,root),current);
    if(dg.state==='STALE')return await finish(2,'STALE');
    if(dg.state==='CAP'||cutoff){cutoff=true;return await finish(0,'CAP',ref);}
    if(dg.state!=='OK'||dg.value?.byteLength!==32)return await finish(0,'AUDIT_FAULT',ref);
    if(!current())return await finish(2,'STALE');
    if(!admissible(x.profile,rf,chosen.fact,h)||!s.held[chosen.r]||chosen.t===a)return await finish(0,'INVALID_SUBSTITUTE',ref);
    if(!pay('single audit emission and transfer',costs.audit))return await finish(0,'CAP',ref);
    try{
      const audit=auditWire(x,dg.value,s,rows,ref,chosen,td.value.word,nativeGuard,state,ledger.used,services.identities,styleBasis);
      if(!services.custodian.seal(audit))return await finish(0,'AUDIT_FAULT',ref);
      trace={retained:true,byteLength:2048,exceptions:chosen.exceptions,mechanisms:chosen.tags,guard:state.state};
    }catch{return await finish(0,'AUDIT_FAULT',ref)}
    return await finish(1,'SELECTED',chosen);
   }finally{session.producer?.revoke();active=false}
 }
 return Object.freeze({open,run});
}
export {CAPS};
