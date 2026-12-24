'use strict';
const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'], rank=c=>c.slice(0,-1);
function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296}}
function knowledge(o,publicOnly=false){const n=o.playerCount,a=o.playerId, k=Array.from({length:n},()=>({}));for(const e of o.publicEvents){if(e.type==='OPENING_COMPLETE')for(const x of k)for(const r of ranks)delete x[r];if(['REQUEST_MADE','CARD_RETAINED'].includes(e.type))k[e.player][e.r]=1;if(['REQUEST_MISSED','CARD_REMOVED'].includes(e.type))k[e.player][e.r]=0;}if(!publicOnly)for(const r of ranks)k[a][r]=+o.ownHand.some(c=>rank(c)===r);return k;}
// Enumerate feasible rank allocations using bounded randomized backtracking. Never read actual hidden cards.
function model(o){const k=knowledge(o), n=o.playerCount,a=o.playerId; if(o.ownHand.length!==o.handSizes[a]||o.handSizes.reduce((x,y)=>x+y,0)+o.deckCount+2*o.pairPile.length!==52)throw Error('Conservation');const rows=ranks.map(r=>{let count=4-2*o.pairPile.filter(p=>rank(p[0])===r).length,opts=[];for(let mask=0;mask<2**n;mask++){let h=Array.from({length:n},(_,j)=>(mask>>j)&1),d=count-h.reduce((x,y)=>x+y,0);if(d<0||d>o.deckCount||h.some((v,j)=>k[j][r]!==undefined&&k[j][r]!==v))continue;opts.push({h,d});}if(!opts.length)throw Error('Rank contradiction');return {r,opts};}).sort((x,y)=>x.opts.length-y.opts.length);return {k,rows};}
function sample(o,m,random,budget=20000){let left=[...o.handSizes,o.deckCount],out={},nodes=0;function walk(i){if(++nodes>budget)return false;if(i===m.rows.length)return left.every(x=>x===0);let {r,opts}=m.rows[i];let order=opts.map(v=>({v,z:random()})).sort((a,b)=>a.z-b.z);for(const {v} of order){let vals=[...v.h,v.d];if(vals.some((x,j)=>x>left[j]))continue;vals.forEach((x,j)=>left[j]-=x);let remaining=m.rows.slice(i+1);let ok=left.every((x,j)=>x>=remaining.reduce((s,row)=>s+Math.min(...row.opts.map(p=>j===o.playerCount?p.d:p.h[j])),0)&&x<=remaining.reduce((s,row)=>s+Math.max(...row.opts.map(p=>j===o.playerCount?p.d:p.h[j])),0));out[r]=v;if(ok&&walk(i+1))return true;vals.forEach((x,j)=>left[j]+=x);}return false;}return walk(0)?out:null;}
function evaluate(o,action,state){let a=o.playerId,t=action.target,r=action.rank,s=o.handSizes, result={};function add(code,p,da,dt){let x=result[code]??={p:0,da:0,dt:0};x.p+=p;x.da+=p*da;x.dt+=p*dt;}if(state[r].h[t])add(s[t]===1?(s[a]===1?'LOSS_SIMULTANEOUS':'LOSS_DIRECT'):s[a]===1?'WIN_DIRECT':'CONTINUE',1,-1,-1);else if(!o.deckCount)add('LOSS_FINAL_REQUEST',1,0,0);else {let d=Object.fromEntries(ranks.map(q=>[q,state[q].d])),held=new Set(ranks.filter(q=>state[q].h[t]));function reveal(p,depth,N,delta){if(!depth||!N){add('CONTINUE',p,0,delta);return;}for(const q of ranks){if(!d[q])continue;let w=p*d[q]/N;if(q===r){add(s[a]===1?'WIN_REQUESTED_REVEAL':'CONTINUE',w,-1,delta);continue;}let had=held.has(q),change=had?-1:1;if(s[t]+delta+change===0){add('LOSS_INTERNAL_REVEAL',w,0,delta+change);continue;}d[q]--;if(had)held.delete(q);else held.add(q);reveal(w,depth-1,N-1,delta+change);d[q]++;if(had)held.add(q);else held.delete(q);}}reveal(1,2,o.deckCount,0);}return result;}

function validate(o){
 const n=o.playerCount,a=o.playerId, valid=c=>typeof c==='string'&&ranks.includes(rank(c))&&'♠♥♣♦'.includes(c.slice(-1));
 if(!Number.isInteger(n)||n<2||n>6||!Number.isInteger(a)||a<0||a>=n||!Array.isArray(o.handSizes)||o.handSizes.length!==n||o.handSizes.some(h=>!Number.isInteger(h)||h<1||h>13)||!Number.isInteger(o.deckCount)||o.deckCount<0||o.deckCount>52)throw Error('Invalid observation counts');
 if(!Array.isArray(o.ownHand)||!Array.isArray(o.pairPile)||!Array.isArray(o.publicEvents)||o.pairPile.some(p=>!Array.isArray(p)||p.length!==2||!p.every(valid)||rank(p[0])!==rank(p[1])))throw Error('Invalid cards or events');
 let cards=[...o.ownHand,...o.pairPile.flat()];if(!cards.every(valid)||new Set(cards).size!==cards.length||new Set(o.ownHand.map(rank)).size!==o.ownHand.length)throw Error('Duplicate or invalid cards');
 if(o.matchScores&&(o.matchScores.length!==n||o.matchScores.some(x=>x!==0&&x!==1)))throw Error('Invalid scores');
 for(let [i,e] of o.publicEvents.entries()){if(e.seq!==undefined&&e.seq!==i+1)throw Error('Invalid event sequence');if(['REQUEST_MADE','REQUEST_MISSED','CARD_RETAINED','CARD_REMOVED'].includes(e.type)&&(!Number.isInteger(e.player)||e.player<0||e.player>=n||!ranks.includes(e.r)))throw Error('Invalid rank evidence');}
 const k=knowledge({...o,playerId:-1},true);for(const r of ranks)if(k[a]?.[r]!==undefined&&k[a][r]!==+o.ownHand.some(c=>rank(c)===r))throw Error('Own hand contradicts public evidence');
}
function validateSchema(o){
 const fields=['schemaVersion','rulesVersion','playerId','playerCount','ownHand','openingHandSize','handSizes','deckCount','pairPile','publicEvents','activePlayer','turnOrder','roundStarter','roundNumber','turnNumber','matchScores','finalRequestActive'];
 if(Object.keys(o).some(k=>!fields.includes(k)))throw Error('Unexpected observation field');
 if(o.schemaVersion===undefined)return; // historical fixture compatibility; production worker requires version
 if(o.schemaVersion!==1||o.rulesVersion!=='1.2'||fields.some(k=>!(k in o))||o.activePlayer!==o.playerId||o.finalRequestActive!==!o.deckCount||![3,5].includes(o.openingHandSize)||o.openingHandSize===5&&o.playerCount>4||!Number.isInteger(o.roundNumber)||o.roundNumber<1||!Number.isInteger(o.turnNumber)||o.turnNumber<0||!Array.isArray(o.turnOrder)||o.turnOrder.length!==o.playerCount||o.turnOrder.some((x,i)=>x!==i)||!o.matchScores)throw Error('Invalid schema');
 replay(o);
}
function replay(o){
 let n=o.playerCount,h=Array(n).fill(o.openingHandSize),d=52-n*o.openingHandSize,p=[],active=o.roundStarter,turns=0,i=0,discarded=new Set(),revealed=new Set(),owners=new Map();
 const fail=()=>{throw Error('Invalid semantic public replay at event '+(i+1))};
 const ev=o.publicEvents, valid=c=>typeof c==='string'&&ranks.includes(rank(c))&&'♠♥♣♦'.includes(c.slice(-1));
 function take(type,fields){let e=ev[i++];if(!e||e.type!==type||e.seq!==i||Object.keys(e).length!==2+Object.keys(fields).length||Object.entries(fields).some(([k,v])=>v!==undefined?e[k]!==v:!(k in e)))fail();return e;}
 function remove(j,r){take('CARD_REMOVED',{player:j,r});if(--h[j]<0)fail();}
 function pair(r,holders,draw=null){let e=take('PAIR_COMPLETED',{cards:undefined}),c=e.cards;if(!Array.isArray(c)||c.length!==2||c.some(x=>!valid(x)||rank(x)!==r||discarded.has(x))||c[0]===c[1]||draw&&!c.includes(draw))fail();let held=c.filter(x=>x!==draw);if(held.length!==holders.length)fail();if(holders.length===2&&holders[0]!==holders[1]){if(!held.every((x,k)=>!owners.has(x)||owners.get(x)===holders[k])&&!held.every((x,k)=>!owners.has(x)||owners.get(x)===holders[1-k]))fail();}else if(held.some(x=>owners.has(x)&&owners.get(x)!==holders[0]))fail();for(let x of c){discarded.add(x);owners.delete(x);}p.push(c);}
 if(!Number.isInteger(active)||active<0||active>=n)fail();take('ROUND_STARTED',{starter:active,round:o.roundNumber});
 while(ev[i]?.type==='CARD_REMOVED'){let {player:j,r}=ev[i];if(!Number.isInteger(j)||j<0||j>=n||!ranks.includes(r))fail();remove(j,r);remove(j,r);pair(r,[j,j]);}take('OPENING_COMPLETE',{});
 let facts=Array.from({length:n},()=>({}));
 while(i<ev.length){let e=take('REQUEST_MADE',{player:active,target:undefined,r:undefined}),t=e.target,r=e.r;if(!Number.isInteger(t)||t<0||t>=n||t===active||!ranks.includes(r)||facts[active][r]===0)fail();facts[active][r]=1;turns++;
 if(ev[i]?.type==='REQUEST_MISSED'){take('REQUEST_MISSED',{player:t,r});if(!d||facts[t][r]===1)fail();facts[t][r]=0;for(let k=0;k<2&&d;k++){let c=take('CARD_REVEALED',{player:t,card:undefined}).card;if(!valid(c)||discarded.has(c)||revealed.has(c))fail();revealed.add(c);if(!--d)take('DECK_EXHAUSTED',{});let q=rank(c);if(q===r){remove(active,r);pair(r,[active],c);facts[active][r]=0;break;}take('CARD_RETAINED',{player:t,r:q});h[t]++;owners.set(c,t);if(ev[i]?.type==='CARD_REMOVED'){if(facts[t][q]===0)fail();remove(t,q);remove(t,q);pair(q,[t,t]);facts[t][q]=0;}else{if(facts[t][q]===1)fail();facts[t][q]=1;}if(h.some(x=>x<=0))fail();}}
 else{if(facts[t][r]===0)fail();remove(active,r);remove(t,r);pair(r,[active,t]);facts[active][r]=facts[t][r]=0;}
 if(h.some(x=>x<=0))fail();take('TURN_COMPLETED',{player:active});active=(active+1)%n;}
 if(active!==o.activePlayer||turns!==o.turnNumber||d!==o.deckCount||h.some((x,j)=>x!==o.handSizes[j])||JSON.stringify(p)!==JSON.stringify(o.pairPile)||o.ownHand.some(c=>owners.has(c)&&owners.get(c)!==o.playerId)||[...owners].some(([c,j])=>j===o.playerId&&!o.ownHand.includes(c)))fail();
}
function search(o,rows,limit=20000,effort=null){let left=[...o.handSizes,o.deckCount],memo=new Set(),nodes=0,cut=false;const vals=v=>[...v.h,v.d];let bounds=Array.from({length:rows.length+1},()=>left.map(()=>[0,0]));for(let i=rows.length-1;i>=0;i--)for(let j=0;j<left.length;j++){let v=rows[i].opts.map(x=>vals(x)[j]);bounds[i][j]=[bounds[i+1][j][0]+Math.min(...v),bounds[i+1][j][1]+Math.max(...v)];}function walk(i){if(++nodes>limit){cut=true;return false;}if(left.some((x,j)=>x<bounds[i][j][0]||x>bounds[i][j][1]))return false;if(i===rows.length)return true;let key=i+':'+left.join(',');if(memo.has(key))return false;for(let v of rows[i].opts){let z=vals(v);z.forEach((x,j)=>left[j]-=x);let ok=walk(i+1);z.forEach((x,j)=>left[j]+=x);if(ok)return true;if(cut)return false;}memo.add(key);return false;}let status=walk(0)?'FEASIBLE':cut?'UNKNOWN':'IMPOSSIBLE';if(effort){effort.calls++;effort.nodes+=nodes;effort.cutoffs+=+cut;}return status;}
function propagate(o,m){let rows=m.rows.map(r=>({...r,opts:[...r.opts]}));let effort={calls:0,nodes:0,cutoffs:0};let initial=search(o,rows,20000,effort);if(initial==='IMPOSSIBLE')throw Error('Globally contradictory evidence');let unknown=0,removed=0;for(let row of rows){let keep=[];for(let v of row.opts){let status=search(o,rows.map(r=>r===row?{...r,opts:[v]}:r),20000,effort);if(status==='IMPOSSIBLE')removed++;else {keep.push(v);if(status==='UNKNOWN')unknown++;}}row.opts=keep;if(!keep.length)throw Error('No feasible rank');}let k=m.k.map(x=>({...x}));for(let row of rows)for(let j=0;j<o.playerCount;j++)if(row.opts.every(v=>v.h[j]===row.opts[0].h[j]))k[j][row.r]=row.opts[0].h[j];return {...m,k,rows,proof:{initial,removed,unknown,...effort}};}
// Exhaustive enumeration only when bounded; never certify from a truncated traversal.
function enumerate(o,m,limit=10000){let left=[...o.handSizes,o.deckCount],states=[],out={},nodes=0,complete=true;function walk(i){if(++nodes>limit){complete=false;return;}if(i===m.rows.length){if(left.every(x=>x===0))states.push({...out});return;}let row=m.rows[i];for(let v of row.opts){let z=[...v.h,v.d];if(z.some((x,j)=>x>left[j]))continue;z.forEach((x,j)=>left[j]-=x);out[row.r]=v;walk(i+1);z.forEach((x,j)=>left[j]+=x);if(!complete)return;}}walk(0);return {states,complete,nodes};}

const weights={Greedy:[5,2,1,0,3,1],Defensive:[2,5,2,1,4,2],Disruptive:[2,3,5,1,3,2],Opportunistic:[2,2,1,5,3,3],Analytical:[2,3,1,2,5,3],Adaptive:[3,3,3,3,4,3]};
const budgets={Beginner:4,Intermediate:16,Advanced:128};
function matchValue(scores,a){if(scores[a]>=2)return 1;if(scores.some(x=>x>=2))return 0;return scores.reduce((v,_,j)=>v+matchValue(scores.map((x,i)=>x+(i===j)),a),0)/scores.length;}
function legalActions(o){return o.ownHand.flatMap(c=>Array.from({length:o.playerCount},(_,t)=>t).filter(t=>t!==o.playerId).map(target=>({rank:rank(c),target})));}
function evaluateActions(o,configuration={},seed=1,testing={}){
 validate(o);validateSchema(o);const difficulty=configuration.difficulty||'Intermediate';if(!budgets[difficulty])throw Error('Unsupported difficulty');const a=o.playerId,n=o.playerCount,scores=o.matchScores||Array(n).fill(0),parity=n===2&&!o.deckCount;
 if(parity&&(o.handSizes[0]!==o.handSizes[1]||o.pairPile.length+o.handSizes[a]!==26))throw Error('Parity invariant');
 let full=propagate(o,model(o)),random=rng(seed^0x85ebca6b),states=[],attempts=0;
 // Full public evidence is a hard constraint; restricted memory only orders options.
 let recent=knowledge({...o,publicEvents:o.publicEvents.slice(-12)}), sampling={...full,rows:full.rows.map(row=>({...row,opts:[...row.opts]}))};
 if(difficulty==='Beginner')sampling.rows.sort((x,y)=>{const score=r=>recent.reduce((v,k)=>v+ +(k[r.r]!==undefined),0);return score(y)-score(x)||x.opts.length-y.opts.length;});
 if(!parity)for(let i=0;i<budgets[difficulty];i++){attempts++;let st=sample(o,sampling,random,testing.sampleLimit??20000);if(st)states.push(st);}
 let exhaustive=parity?{complete:false,states:[],nodes:0}:enumerate(o,full), fallback=!parity&&!states.length;
 if(exhaustive.complete&&!exhaustive.states.length)throw Error('Globally contradictory evidence');
 const winner=(code,t)=>code.startsWith('WIN')?a:code.startsWith('LOSS')?t:null;
 const same=xs=>xs.length&&xs.every(x=>x===xs[0])?xs[0]:null;
 let candidates=legalActions(o).map(action=>{let {target:t,rank:r}=action, present=full.k[t][r]===1,absent=full.k[t][r]===0;
 let direct=parity||present, code=direct?(o.handSizes[t]===1?(o.handSizes[a]===1?'LOSS_SIMULTANEOUS':'LOSS_DIRECT'):o.handSizes[a]===1?'WIN_DIRECT':'CONTINUE'):absent&&!o.deckCount?'LOSS_FINAL_REQUEST':null;
 let exactBranches=exhaustive.complete?exhaustive.states.map(st=>evaluate(o,action,st)):[], codes=code?[code]:[...new Set(exactBranches.flatMap(Object.keys))];
 let certain=same(codes), immediateWinner=same(codes.map(c=>winner(c,t))),terminal=same(codes.map(c=>c!=='CONTINUE')),matchWinner=same(codes.map(c=>{let j=winner(c,t);return j!==null&&scores[j]===1?j:null}));
 let certainty={mechanism:certain,terminal,immediateWinner,matchWinner,matchTerminal:same(codes.map(c=>{let j=winner(c,t);return j!==null&&scores[j]===1})),possibleMechanisms:codes.length?codes:null};
 let outcomes={},da=null,dt=null, branches=states.map(st=>evaluate(o,action,st)),kind='estimated';
 if(direct||code==='LOSS_FINAL_REQUEST'){outcomes[code]=1;da=dt=direct?-1:0;kind='exact';}
 else {if(!branches.length&&exactBranches.length){branches=exactBranches;kind='estimated-unweighted-feasible-states';}if(branches.length){da=dt=0;for(let b of branches)for(let [c,x] of Object.entries(b)){outcomes[c]=(outcomes[c]||0)+x.p/branches.length;da+=x.da/branches.length;dt+=x.dt/branches.length;}}else if(certain){outcomes[certain]=1;kind='exact';}else{outcomes=null;kind='unavailable';}if(certain&&outcomes){outcomes={[certain]:1};kind='exact';}}
 let roundWinnerProbabilities=outcomes?Array(n).fill(0):null;if(roundWinnerProbabilities)for(let [c,p] of Object.entries(outcomes)){let j=winner(c,t);if(j!==null)roundWinnerProbabilities[j]+=p;}if(immediateWinner!==null){roundWinnerProbabilities=Array(n).fill(0);roundWinnerProbabilities[immediateWinner]=1;}else if(terminal===false)roundWinnerProbabilities=Array(n).fill(0);
 let matchWinProbabilities=certainty.matchTerminal===false?Array(n).fill(0):roundWinnerProbabilities?.map((p,j)=>scores[j]===1?p:0)??null, eventualForcedWinner=parity?(o.handSizes[a]%2?t:a):immediateWinner;
 let mv=roundWinnerProbabilities?roundWinnerProbabilities.reduce((v,p,j)=>v+p*matchValue(scores.map((x,i)=>x+(i===j)),a),0)+(1-roundWinnerProbabilities.reduce((x,y)=>x+y,0))*matchValue(scores,a):null;if(eventualForcedWinner!==null)mv=matchValue(scores.map((x,i)=>x+(i===eventualForcedWinner)),a);
 let defense=dt===null||!roundWinnerProbabilities?null:dt/2-roundWinnerProbabilities[t];let features={hand:da===null?null:-da,defense:defense===null?null:Math.max(-1,Math.min(1,defense)),disrupt:dt===null?null:dt/2,bank:null,match:mv,info:null,decay:null,insurance:null,leverage:null,knownSafeMatch:present&&o.handSizes[t]>1,otherSafeOpportunity:legalActions(o).some(x=>x.rank!==r&&full.k[x.target][x.rank]===1&&o.handSizes[x.target]>1)};
 const modelVersion='TACTICAL_ALPHA4A7';
 const deltaBasis=direct||code==='LOSS_FINAL_REQUEST'?'EXACT':'ESTIMATED';
 const provenance=(value,basis,horizon,model)=>({value,basis:value===null?'UNAVAILABLE':basis,implementationVersion:modelVersion,modelVersion:value===null?null:model,horizon:value===null?null:horizon});
 const roundExact=immediateWinner!==null||terminal===false||direct||code==='LOSS_FINAL_REQUEST';
 const matchExact=certainty.matchTerminal===false||matchWinner!==null||roundExact;
 const deltaModel=deltaBasis==='EXACT'?'RULE_MATERIAL_DELTA_V1':fallback?'UNWEIGHTED_FEASIBLE_MATERIAL_V1':'SAMPLED_MATERIAL_V1';
 const probabilityModel=kind==='exact'?'CERTIFIED_OUTCOME_V1':fallback?'UNWEIGHTED_FEASIBLE_OUTCOMES_V1':'SAMPLED_OUTCOMES_V1';
 const featureProvenance={hand:provenance(features.hand,deltaBasis,'CURRENT_REQUEST',deltaModel),defense:provenance(features.defense,'PROXY','CURRENT_REQUEST','DEFENSE_CLAMPED_DELTA_RISK_V1'),disrupt:provenance(features.disrupt,'PROXY','CURRENT_REQUEST','DISRUPTION_HALF_DELTA_V1'),match:provenance(mv,eventualForcedWinner!==null&&scores[eventualForcedWinner]===1?'EXACT':'PROXY','MATCH_CONTINUATION',eventualForcedWinner!==null&&scores[eventualForcedWinner]===1?'CERTIFIED_MATCH_RESULT_V1':'NEUTRAL_EQUAL_ROUND_WINNERS_V1'),knownSafeMatch:provenance(features.knownSafeMatch,'EXACT','CURRENT_POSITION','CERTIFIED_SAFE_MATCH_PREDICATE_V1'),otherSafeOpportunity:provenance(features.otherSafeOpportunity,'EXACT','CURRENT_POSITION','CERTIFIED_OTHER_OPPORTUNITY_PREDICATE_V1')};
 for(const key of ['bank','info','decay','insurance','leverage'])featureProvenance[key]=provenance(null,'UNAVAILABLE',null,null);
 const quantityProvenance={outcomes:provenance(outcomes,kind==='exact'?'EXACT':'ESTIMATED','CURRENT_REQUEST',probabilityModel),roundWinnerProbabilities:provenance(roundWinnerProbabilities,roundExact?'EXACT':'ESTIMATED','CURRENT_REQUEST',roundExact?'CERTIFIED_ROUND_VECTOR_V1':probabilityModel),matchWinProbabilities:provenance(matchWinProbabilities,matchExact?'EXACT':'ESTIMATED','CURRENT_REQUEST',matchExact?'CERTIFIED_MATCH_VECTOR_V1':probabilityModel),ownHandChange:provenance(da,deltaBasis,'CURRENT_REQUEST',deltaModel),targetHandChange:provenance(dt,deltaBasis,'CURRENT_REQUEST',deltaModel),rawDefense:provenance(defense,'PROXY','CURRENT_REQUEST','DEFENSE_DELTA_RISK_V1'),eventualForcedWinner:provenance(eventualForcedWinner,'EXACT','EVENTUAL_ROUND',parity?'TWO_PLAYER_PARITY_V1':'CERTIFIED_IMMEDIATE_WINNER_V1'),parityWinner:provenance(parity?eventualForcedWinner:null,'EXACT','EVENTUAL_ROUND','TWO_PLAYER_PARITY_V1')};
 return {...action,outcomes,certain,certainty,certaintyBasis:codes.length?(parity?'exact parity':code?'global rank constraints':'exhaustive feasible allocations and reveal branches'):null,eventualForcedWinner,parityWinner:parity?eventualForcedWinner:null,roundWinnerProbabilities,matchWinProbabilities,expectedHandChanges:[da,dt],features,featureProvenance,quantityProvenance,rawFeatures:{...features,defense,ownHandChange:da,targetHandChange:dt},normalizedFeatures:{...features},probabilityKind:kind};});
 return {candidates,samples:states.length,successfulSamples:states.length,allocationAttempts:attempts,proof:full.proof,knowledge:full.k,exhaustive:{complete:exhaustive.complete,nodes:exhaustive.nodes},difficulty,fallback,probabilityMethod:'biased feasible allocations; proof constraints enforced'};
}
function classifyOutcome(c,a){const codes=c.certainty.possibleMechanisms;if(c.certainty.immediateWinner===a)return 'CERTIFIED_ACTION_WIN';if(c.certainty.immediateWinner!==null)return 'CERTIFIED_ACTION_LOSS';if(c.certainty.terminal===false)return 'CERTIFIED_CONTINUATION';if(codes?.length&&codes.every(x=>x==='CONTINUE'||x.startsWith('WIN')))return 'CERTIFIED_NON_LOSS';return 'OUTCOME_UNRESOLVED';}
function classifyPosition(actions){const L=actions.filter(x=>x==='CERTIFIED_ACTION_LOSS').length,U=actions.filter(x=>x==='OUTCOME_UNRESOLVED').length,S=actions.length-L-U;return L===actions.length?'POSITION_FORCED_IMMEDIATE_DEFEAT':S===actions.length?'NO_IMMEDIATE_DEFEAT_POSSIBLE':L&&S?'DEMONSTRABLY_AVOIDABLE_IMMEDIATE_DEFEAT':S?'CERTIFIED_SAFE_ACTION_AVAILABLE':'UNRESOLVED_FORCEDNESS';}
function chooseMove(o,configuration={},seed=1,testing={}){let style=configuration.style||'Adaptive';if(!weights[style])throw Error('Unsupported style');if(configuration.experiment&&configuration.experiment!=='NONE')throw Error('Experimental override deferred');let evaluation=evaluateActions(o,configuration,seed,testing),a=o.playerId,scores=o.matchScores||Array(o.playerCount).fill(0),random=rng(seed),w=[...weights[style]];if(style==='Adaptive'){if(o.handSizes.some((h,i)=>i!==a&&h===1))w[1]+=2;if(o.deckCount<=4)w[4]+=2;}let candidates=evaluation.candidates;for(let c of candidates){c.score=null; c.tie=random();c.exclusion=null;}let ownMatch=candidates.filter(c=>c.certainty.matchWinner===a);let roundWins=candidates.filter(c=>c.certainty.immediateWinner===a);let preserves=candidates.filter(c=>!(c.certainty.matchWinner===c.target));let certifiedPreserving=candidates.filter(c=>c.certainty.matchTerminal===false||c.certainty.matchWinner===a);let pool=ownMatch.length?ownMatch:roundWins.length?roundWins:certifiedPreserving.length?preserves: candidates;for(let c of candidates)if(!pool.includes(c))c.exclusion='COMMON_TERMINAL_SAFEGUARD';const terms=[['hand',0],['defense',1],['disrupt',2],['match',4]];const scoringFeatures=terms.filter(([k,i])=>w[i]!==0&&pool.every(c=>Number.isFinite(c.features[k])));for(const c of pool){if(scoringFeatures.length)c.score=scoringFeatures.reduce((v,[k,i])=>v+w[i]*c.features[k],0);}pool.sort((x,y)=>(scoringFeatures.length?y.score-x.score:0)||y.tie-x.tie);let chosen=pool[0];const outcomeClassification={action:classifyOutcome(chosen,a),forcedness:classifyPosition(candidates.map(c=>classifyOutcome(c,a))),eventualRound:chosen.parityWinner!==null?(chosen.parityWinner===a?'EXACT_PARITY_WIN':'PARITY_FORCED_DEFEAT'):chosen.eventualForcedWinner===a?'CERTIFIED_EVENTUAL_WIN':chosen.eventualForcedWinner!==null?'CERTIFIED_EVENTUAL_LOSS':'OUTCOME_UNRESOLVED'};const selectionRationale={safeguard:ownMatch.length?'TAKE_CERTAIN_MATCH_WIN':roundWins.length?'TAKE_CERTAIN_WIN':certifiedPreserving.length?'MATCH_PRESERVATION':'NONE',safeguardInvoked:!!(ownMatch.length||roundWins.length||certifiedPreserving.length),safeguardRestrictedPool:pool.length<candidates.length,legalCandidateCount:candidates.length,eligibleCandidateCount:pool.length,excludedCount:candidates.filter(c=>c.exclusion!==null).length,scoringMode:scoringFeatures.length===0?'SEEDED_LEGAL_TIE':scoringFeatures.length===terms.filter(([k,i])=>w[i]!==0).length?'FULL_AVAILABLE':'COMMON_AVAILABLE_SUBSET',tieBreakApplied:pool.length>1&&(!scoringFeatures.length||pool[0].score===pool[1].score),fallback:evaluation.fallback};return {action:{rank:chosen.rank,target:chosen.target},diagnostic:{version:'TACTICAL_ALPHA4A7',seed,configuration:{difficulty:evaluation.difficulty,style},observation:o,...evaluation,weights:w,scoringFeatures:scoringFeatures.map(([k])=>k),scoringMode:scoringFeatures.length===0?'SEEDED_LEGAL_TIE':scoringFeatures.length===terms.filter(([k,i])=>w[i]!==0).length?'FULL_AVAILABLE':'COMMON_AVAILABLE_SUBSET',outcomeClassification,selectionRationale,reason:ownMatch.length?'TAKE_CERTAIN_MATCH_WIN':chosen.parityWinner!==null?(chosen.parityWinner===a?'EXACT_PARITY_WIN':'PARITY_FORCED_DEFEAT'):roundWins.length?'TAKE_CERTAIN_WIN':candidates.every(c=>c.eventualForcedWinner!==null&&c.eventualForcedWinner!==a)?'POSITION_FORCED_DEFEAT':chosen.certainty.immediateWinner!==null&&chosen.certainty.immediateWinner!==a?'CERTIFIED_ACTION_LOSS':evaluation.fallback?'PROOF_OR_LEGAL_FALLBACK':'STYLE_SCORE'}};}
// Strict array shape: dense indexed elements only, recursively including event card arrays.
function validateArrayShape(value){
 if(!value||typeof value!=='object')return;
 if(Array.isArray(value)){
  const keys=Reflect.ownKeys(value);
  if(keys.length!==value.length+1)throw Error('Invalid array shape');
  for(let i=0;i<value.length;i++)if(!Object.hasOwn(value,String(i)))throw Error('Invalid array index');
 }
 for(const key of Object.keys(value))validateArrayShape(value[key]);
}
function validateEnvelope(x){
 const exact=(v,required,optional=[])=>{if(!v||typeof v!=='object'||Array.isArray(v)||required.some(k=>!Object.prototype.hasOwnProperty.call(v,k))||Object.keys(v).some(k=>!required.includes(k)&&!optional.includes(k)))throw Error('Invalid wire fields');};
 exact(x,['id','observation','configuration','seed']);
 exact(x.configuration,['difficulty','style'],['experiment']);
 if(!Number.isSafeInteger(x.id)||x.id<0||!Number.isInteger(x.seed)||x.seed<0||x.seed>4294967295||!Object.prototype.hasOwnProperty.call(budgets,x.configuration.difficulty)||!Object.prototype.hasOwnProperty.call(weights,x.configuration.style)||('experiment' in x.configuration&&x.configuration.experiment!=='NONE'))throw Error('Invalid wire values');
 if(x.observation?.schemaVersion!==1)throw Error('Production schema required');
 validateArrayShape(x.observation);
}
if(typeof self!=='undefined')self.onmessage=e=>{try{validateEnvelope(e.data);self.postMessage({id:e.data.id,...chooseMove(e.data.observation,e.data.configuration,e.data.seed)})}catch(err){self.postMessage({id:e.data?.id,error:String(err)})}};
if(typeof module!=='undefined')module.exports={classifyOutcome,classifyPosition,chooseMove,evaluateActions,legalActions,knowledge,model,sample,evaluate,rng,matchValue,weights,budgets,validate,search,propagate,enumerate,validateSchema,replay};

// Experimental MoP adapter, v0.1. Frozen worker unchanged above.
const legacyHandler=self.onmessage;
self.onmessage=e=>{const x=e.data;if(x?.configuration?.style!=='MoP')return legacyHandler(e);try{
 const o=x.observation, random=rng(x.seed^0x4d6f5001), styles=['Greedy','Defensive','Disruptive','Opportunistic','Analytical','Adaptive'];
 const style=styles[Math.floor(random()*styles.length)], cfg={difficulty:x.configuration.difficulty,style};
 validateEnvelope({...x,configuration:cfg});validate(o);validateSchema(o);
 const u=random(), mode=u<.30?'Confused':u<.55?'Distracted':'Inconsistent';
 let action, underlying=null;const legal=legalActions(o);
 if(mode==='Confused')action=legal[Math.floor(random()*legal.length)];
 else if(mode==='Distracted'){
 const targets=[...new Set(legal.map(a=>a.target))], target=targets[Math.floor(random()*targets.length)];
 const result=chooseMove(o,cfg,x.seed);underlying=result.diagnostic;
 const candidates=underlying.candidates.filter(c=>c.target===target);const eligible=candidates.filter(c=>c.exclusion===null);const pool=eligible.length?eligible:candidates;
 pool.sort((a,b)=>(b.score??0)-(a.score??0)||b.tie-a.tie);action={rank:pool[0].rank,target};
 }else{const result=chooseMove(o,cfg,x.seed);action=result.action;underlying=result.diagnostic;}
 self.postMessage({id:x.id,action,diagnostic:{version:'MOP_EXPERIMENTAL_0.1',seed:x.seed,configuration:x.configuration,observation:o,mode,adoptedStyle:mode==='Confused'?null:style,action,underlying}});
 }catch(err){self.postMessage({id:x?.id,error:String(err)})}};

;{const post=self.postMessage.bind(self);const view=(function referenceView(raw){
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
});self.postMessage=raw=>post(view(raw));}
