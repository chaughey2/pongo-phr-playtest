// The frozen worker's full diagnostic stays in its original realm. Only the
// contract's structural fields cross the new candidate channel.
export function referenceView(raw){
  if(raw?.error!==undefined)return {id:raw.id,error:true};
  const d=raw?.diagnostic, q=d?.selectionRationale;
  if(!d||!q||!Array.isArray(d.candidates)||d.candidates.length>65)throw Error('invalid structural view');
  const candidates=[];
  for(const r of d.candidates)candidates.push({rank:r.rank,target:r.target,exclusion:r.exclusion,
    certainty:{matchWinner:r.certainty.matchWinner,matchTerminal:r.certainty.matchTerminal,immediateWinner:r.certainty.immediateWinner}});
  return {id:raw.id,action:{rank:raw.action.rank,target:raw.action.target},diagnostic:{
    version:d.version,seed:d.seed,configuration:{difficulty:d.configuration.difficulty,style:d.configuration.style},
    selectionRationale:{safeguard:q.safeguard,safeguardInvoked:q.safeguardInvoked,
      safeguardRestrictedPool:q.safeguardRestrictedPool,legalCandidateCount:q.legalCandidateCount,
      eligibleCandidateCount:q.eligibleCandidateCount,excludedCount:q.excludedCount,fallback:q.fallback},candidates}};
}


// Appends a transport adapter after the exact native worker bytes. Only the
// dedicated assisted worker uses this bridge. Competitive dispatch is unchanged.
export function bridgeSource(){
 return '\n;{const post=self.postMessage.bind(self);const view=('+referenceView.toString()+');'+
  'self.postMessage=raw=>post(view(raw));}\n';
}
