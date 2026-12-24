import {REASONS} from './core/audit.mjs';
// Fixed-size, controller-local counters. These describe staging until dispatch is
// separately authorized. No hand, seed, intent or card data is retained.
export function createDiagnostics(){
 const keys=['requests','preEligibilityFailures','unclassifiedFaults','eligible','validDigits','streamFaults',
  'gateOpens','gateClosed','assessedRows','vetoDecisions','referenceProposed','assistanceProposed',
  'failed','postEligibilityCancellation','withheld','committedReference','committedChange','joinedOutcomes','joinFaults'];
 const physicalKeys=['directPairs','requestedPairs','internalPairs','reveals','continuing','humanRoundWins','rivalRoundWins','matchWins'];
 const values=new Float64Array(keys.length),causes=new Float64Array(REASONS.length),physical=new Float64Array(physicalKeys.length);
 let overflow=false;
 const add=(a,i,n=1)=>{if(i<0||!Number.isSafeInteger(n)||n<0||a[i]>Number.MAX_SAFE_INTEGER-n){overflow=true;return;}a[i]+=n;};
 const inc=(k,n=1)=>add(values,keys.indexOf(k),n);
 return Object.freeze({
  request(){inc('requests');},
  preFailure(){inc('preEligibilityFailures');inc('failed');},
  unknownFailure(){inc('unclassifiedFaults');inc('failed');},
  result(r){
   if(r.eligible){inc('eligible');if(r.draw){inc('validDigits');inc(r.considered?'gateOpens':'gateClosed');}
    else if(r.reason==='TICKET_FAULT')inc('streamFaults');
    if(r.status==='FAILURE'&&r.reason==='STALE')inc('postEligibilityCancellation');
   }else if(r.status==='FAILURE')inc('preEligibilityFailures');
   inc('assessedRows',r.assessed??0);
   if(r.reason==='ROOKIE_VETO')inc('vetoDecisions');
   if(r.status==='REFERENCE')inc('referenceProposed');
   else if(r.status==='ASSISTED')inc('assistanceProposed');
   else inc('failed');
   if(r.status==='REFERENCE')add(causes,REASONS.indexOf(r.reason));
  },
  withheld(){inc('withheld');},
  cancelled(){inc('withheld');inc('postEligibilityCancellation');},
  joinFault(){inc('joinFaults');},
  committed(changed){inc(changed?'committedChange':'committedReference');},
  // Only a separately correlated engine settlement may call this.
  joined(o,actor,human){
   if(!o||!Number.isSafeInteger(o.reveals)||o.reveals<0||o.reveals>2||
    !Number.isSafeInteger(o.directPairs)||o.directPairs<0||o.directPairs>1||
    !Number.isSafeInteger(o.requestedPairs)||o.requestedPairs<0||o.requestedPairs>1||
    !Number.isSafeInteger(o.internalPairs)||o.internalPairs<0||o.internalPairs>2||
    !(o.winner===null||Number.isInteger(o.winner)&&o.winner>=0&&o.winner<6)||typeof o.match!=='boolean'){
     inc('unclassifiedFaults');return false;
   }
   inc('joinedOutcomes');
   const v=[o.directPairs,o.requestedPairs,o.internalPairs,o.reveals,+(o.winner===null),
    +(o.winner===human),+(o.winner!==null&&o.winner!==human),+o.match];
   for(let i=0;i<v.length;i++)add(physical,i,v[i]);
   return true;
  },
  snapshot(){
   const counts=Object.fromEntries(keys.map((k,i)=>[k,values[i]]));
   const opensPerEligible=counts.eligible?counts.gateOpens/counts.eligible:null;
   const opensPerValid=counts.validDigits?counts.gateOpens/counts.validDigits:null;
   return {counts,fallbacks:Object.fromEntries(REASONS.map((k,i)=>[k,causes[i]])),
    physical:Object.fromEntries(physicalKeys.map((k,i)=>[k,physical[i]])),opensPerEligible,opensPerValid,overflow};
  }
 });
}
