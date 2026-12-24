/** HAI-B immediate consequence policy. No RNG, host, or native diagnostics. */
export const RANKS=Object.freeze(['A','2','3','4','5','6','7','8','9','10','J','Q','K']);
export const STYLES=Object.freeze(['Greedy','Defensive','Disruptive','Opportunistic','Analytical','Adaptive']);
const held = (s,t,r) => s.facts[t*13+r]&3;
export function assess(s,a,h,r,t,reference=null){
  const state=held(s,t,r),cards=s.sizes[t],own=s.sizes[a];
  let winner=-1, mechanism=0, witness;
  if(state===2){mechanism=1;winner=cards===1?t:own===1?a:-1;}
  else if(s.deck===0&&state===1){mechanism=2;winner=t;}
  else if(s.deck===0&&cards===1){mechanism=3;winner=t;}
  else if(own===1&&reference&&reference.winner>=0&&reference.winner!==h&&s.deck===1&&t!==h&&cards>=3&&state===1&&s.pairs[r]===1){
    for(let j=0;j<s.seats;j++)if(j!==a&&j!==t&&held(s,j,r)===2){mechanism=4;witness=j;break;}
  }
  if(!mechanism)return null;
  const pair=mechanism===1,continuing=winner===-1,match=!continuing&&s.scores[winner]===1;
  const tier=continuing?(pair&&t===h?2:1):winner===h?(match?4:3):0;
  const rival=t!==h, exposure=continuing&&rival&&s.scores[t]===1&&(pair||mechanism===4);
  return {r,t,tier,winner,match,mechanism,witness,pair,continuing,
    newSingleton:continuing&&rival&&cards===2&&pair?1:0,
    upperReduction:continuing&&rival&&(pair||mechanism===4)?1:0,
    rivalLower:continuing&&rival?cards-1:0,exposure,
    resolved:mechanism===1||mechanism===2};
}
export function classify(s,a,h,ref,x){
  const j=ref.t;
  const direct=x.pair&&x.t===h&&(x.continuing||x.winner===h);
  const prevent=ref.winner>=0&&ref.winner!==h&&x.continuing;
  const disrupt=s.seats>2&&j!==h&&j!==a&&(ref.pair||ref.winner===j)&&x.t!==j;
  const sacrifice=(ref.winner===a&&x.winner!==a)||(ref.pair&&x.mechanism===4)||
    (ref.continuing&&ref.tier===1&&x.continuing&&x.pair&&x.t===h&&s.sizes[h]===2);
  const concession=x.winner===h&&ref.winner!==h;
  return (+direct)|(+prevent<<1)|(+disrupt<<2)|(+sacrifice<<3)|(+concession<<4);
}
export function admissible(profile,ref,x,h){
  return x!==null&&ref!==null&&ref.winner!==h&&x.tier>ref.tier&&
    !(profile==='Rookie'&&x.match&&x.winner===h)&&
    (x.tier!==1||(ref.tier===0&&x.t!==h&&x.continuing));
}
export function preference(style,s,a,h,ref,x,tags){
  if(style==='Adaptive')style=ref.match?'Defensive':s.deck===0?'Opportunistic':
    ref.winner>=0&&ref.winner!==a&&ref.winner!==h?'Disruptive':'Greedy';
  const next=(a+1)%s.seats;
  switch(style){
    case 'Greedy':return [+(x.pair&&x.t===h),+x.pair,0];
    case 'Defensive':return [+!x.exposure,x.rivalLower,0];
    case 'Disruptive':return [+(Boolean(tags&4)),+!(x.pair&&x.t!==h),+(x.r===ref.r)];
    case 'Opportunistic':return [+(x.mechanism===2&&x.winner===h),+(Boolean(tags&2)&&next===h),+(Boolean(tags&1))];
    case 'Analytical':return [+x.resolved,x.rivalLower,0];
    default:throw Error('style');
  }
}
export function comparison(x,y){
  // At most eight actual key comparisons. The tier is the first key.
  for(let i=0;i<8;i++)if(x[i]!==y[i])return {better:x[i]>y[i],basis:i};
  return {better:false,basis:-1};
}
export function key(x,p){return [x.tier,-x.newSingleton,-x.upperReduction,...p,-x.r,-x.t]}
