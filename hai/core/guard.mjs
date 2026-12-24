import {vector} from './ledger.mjs';
const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
export const guardCosts=vector({input:4096,scalar:3500,elementary:14336});
const unknown=()=>({state:'UNESTABLISHED'});
export function guard(reply,c,ledger){
 if(!ledger.apply('native structural guard view',guardCosts))return unknown();
 const d=reply?.diagnostic, q=d?.selectionRationale, rows=d?.candidates;
 if(reply?.id!==c.id||d?.version!=='TACTICAL_ALPHA4A7'||d?.seed!==c.seed||
 d?.configuration?.difficulty!=='Beginner'||d?.configuration?.style!==c.style||
 q?.fallback!==false||!Array.isArray(rows)||rows.length!==c.legal.length||rows.length>65||
 !c.sameRoot||!c.sameWorker)return unknown();
 const branch=q.safeguard;
 if(!['TAKE_CERTAIN_MATCH_WIN','TAKE_CERTAIN_WIN','MATCH_PRESERVATION','NONE'].includes(branch)||
   q.safeguardInvoked!==(branch!=='NONE')||typeof q.safeguardRestrictedPool!=='boolean')return unknown();
 const seen=new Uint8Array(78), legal=new Uint8Array(78);
 const key=(r,t)=>{const k=ranks.indexOf(r);return k>=0&&Number.isInteger(t)&&t>=0&&t<6&&t!==c.actor?6*k+t:-1};
 for(const x of c.legal){const k=key(x.rank,x.target);if(k<0||legal[k])return unknown();legal[k]=1;}
 const ref=key(reply.action?.rank,reply.action?.target),hyp=key(c.hyp.rank,c.hyp.target);
 if(ref<0||hyp<0||!legal[ref]||!legal[hyp]||ref===hyp)return unknown();
 let excluded=0,preserving=-1,witnessKind=0,hit=-1,ownMatch=false,ownRound=false;
 for(const row of rows){
   const {rank,target,exclusion,certainty}=row;
   const k=key(rank,target),w=certainty?.matchWinner,t=certainty?.matchTerminal,i=certainty?.immediateWinner;
   if(k<0||!legal[k]||seen[k]||!(t===true||t===false||t===null)||!(w===null||(Number.isInteger(w)&&w>=0&&w<c.seats)))return unknown();
   if(i!==null&&(!Number.isInteger(i)||i<0||i>=c.seats))return unknown();
   seen[k]=1;ownMatch||=w===c.actor;ownRound||=i===c.actor;
   const gone=exclusion==='COMMON_TERMINAL_SAFEGUARD';
   const expected=branch==='TAKE_CERTAIN_MATCH_WIN'?w!==c.actor:branch==='TAKE_CERTAIN_WIN'?i!==c.actor:
     branch==='MATCH_PRESERVATION'?w===target:false;
   if((!gone&&exclusion!==null)||gone!==expected||(gone&&k===ref))return unknown();
   if(gone)excluded++;
   if(!gone&&(t===false||w===c.actor)){preserving=k;witnessKind=t===false?1:2;}
   if(k===hyp)hit=gone&&w===c.human&&target===c.human?1:gone?2:0;
 }
 const expectedBranch=ownMatch?'TAKE_CERTAIN_MATCH_WIN':ownRound?'TAKE_CERTAIN_WIN':preserving>=0?'MATCH_PRESERVATION':'NONE';
 if(branch!==expectedBranch||q.legalCandidateCount!==rows.length||q.excludedCount!==excluded||
 q.eligibleCandidateCount!==rows.length-excluded||q.safeguardRestrictedPool!==(excluded>0))return unknown();
 if(branch!=='MATCH_PRESERVATION')return {state:'NOT_APPLICABLE'};
 if(hit===0)return {state:'PROVED_NOT_DISPLACED'};
 return hit===1?{state:'PROVED_DISPLACED',candidate:hyp,witness:preserving,witnessKind}:unknown();
}
