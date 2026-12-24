import {vector} from './ledger.mjs';
const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const suits=['♣','♦','♥','♠'];
const kinds=[
 ['ROUND_STARTED',['starter','round']],['OPENING_COMPLETE',[]],['REQUEST_MADE',['player','target','r']],
 ['REQUEST_MISSED',['player','r']],['CARD_REVEALED',['player','card']],['CARD_RETAINED',['player','r']],
 ['CARD_REMOVED',['player','r']],['PAIR_COMPLETED',['cards']],['DECK_EXHAUSTED',[]],['TURN_COMPLETED',['player']]
];
const names=['player','target','r','card','starter','round','cards'];
export const captureCosts=n=>vector({input:2048+160*n,scalar:2000+72*n,event:n,evidence:78+4*n,card:65+2*n,elementary:8000+256*n});
function int(x,min,max){if(!Number.isInteger(x)||x<min||x>max)throw Error('invalid integer');return x}
function rank(x){if(typeof x!=='string'||x.length>2)throw Error('rank');return int(ranks.indexOf(x),0,12)}
function card(x){if(typeof x!=='string'||x.length<2||x.length>3)throw Error('card');return 4*rank(x.slice(0,-1))+int(suits.indexOf(x.at(-1)),0,3)}
function slots(v,x,offset,size,expected,decode) {
 if(!Array.isArray(x)||x.length!==expected||expected>size)throw Error('dense array');
 for(let i=0;i<size;i++)v.setUint8(offset+i,i<expected?decode(x[i]):255);
}
// Trusted fixture records only, same synchronous call and no callback/reentry.
// Native semantic replay and hostile objects are outside this synthetic adapter.
export function capture(root,ledger){
 if(!ledger.apply('capture admission',vector({scalar:12,elementary:24})))return null;
 if(!Array.isArray(root.publicEvents)||root.publicEvents.length>512)throw Error('event shape');
 const count=root.publicEvents.length;
 if(!ledger.apply('projection and evidence',captureCosts(count)))return null;
 const n=int(root.playerCount,2,6),seat=x=>int(x,0,n-1),a=seat(root.playerId);
 if(root.schemaVersion!==1||root.rulesVersion!=='1.2'||a!==root.activePlayer||typeof root.finalRequestActive!=='boolean'||root.finalRequestActive!==(root.deckCount===0)||![3,5].includes(root.openingHandSize)||n>4&&root.openingHandSize===5)throw Error('root shape');
 const b=new ArrayBuffer(128+16*count), v=new DataView(b),evidence=new Uint32Array(78);
 v.setUint32(0,0x4f494148,true);v.setUint32(4,0x31305342,true);
 let own=int(root.ownHand.length,0,13),pairs=int(root.pairPile.length,0,26);
 const pairsByRank=new Uint8Array(13);
 const unique=new Uint8Array(52), heldRanks=new Uint8Array(13);
 if(own!==root.handSizes[a]||root.handSizes.reduce((p,q)=>p+q,0)+root.deckCount+2*pairs!==52)throw Error('conservation');
 const record=id=>{if(unique[id])throw Error('duplicate card');unique[id]=1;return id};
 const h=[1,0,a,n,root.openingHandSize,int(root.deckCount,0,52),a,seat(root.roundStarter),+root.finalRequestActive,own,pairs];
 for(let i=0;i<h.length;i++)v.setUint8(8+i,h[i]);
 v.setUint16(20,count,true);v.setUint32(24,int(root.roundNumber,1,0xffffffff),true);v.setUint32(28,int(root.turnNumber,0,0xffffffff),true);
 slots(v,root.handSizes,32,6,n,x=>int(x,1,13));slots(v,root.turnOrder,38,6,n,seat);
 slots(v,root.matchScores,44,6,n,x=>int(x,0,1));slots(v,root.ownHand,50,13,own,x=>{const id=record(card(x)),r=id>>>2;if(heldRanks[r])throw Error('duplicate held rank');heldRanks[r]=1;return id});
 for(let j=0;j<26;j++){
   const pair=j<pairs?root.pairPile[j]:null;
   if(j<pairs&&(!Array.isArray(pair)||pair.length!==2))throw Error('pair');
   const l=pair?record(card(pair[0])):255,r=pair?record(card(pair[1])):255;
   if(pair){if((l>>>2)!==(r>>>2))throw Error('pair rank');pairsByRank[l>>>2]++;}
   v.setUint8(63+2*j,l);v.setUint8(64+2*j,r);
 }
 let opened=false;
 for(let i=0;i<count;i++){
   const row=root.publicEvents[i],off=128+16*i;
   const kind=kinds.findIndex(t=>t[0]===row.type);
   if(kind<0||row.seq!==i+1)throw Error('event identity');
   const fields=kinds[kind][1];
   // Fixed expected count and field presence on trusted own plain records.
   const has=k=>fields.includes(k);
   const p=has('player')?seat(row.player):255,r=has('r')?rank(row.r):255;
   v.setUint16(off,row.seq,true);v.setUint8(off+2,kind);v.setUint8(off+3,p);
   v.setUint8(off+4,has('target')?seat(row.target):255);v.setUint8(off+5,r);
   v.setUint8(off+6,has('card')?card(row.card):255);v.setUint8(off+7,has('starter')?seat(row.starter):255);
   v.setUint32(off+8,has('round')?int(row.round,1,0xffffffff):0,true);
   if(has('cards')&&(!Array.isArray(row.cards)||row.cards.length!==2))throw Error('event pair');
   v.setUint8(off+12,has('cards')?card(row.cards[0]):255);v.setUint8(off+13,has('cards')?card(row.cards[1]):255);
   let mask=0;for(let j=0;j<7;j++)if(has(names[j]))mask|=1<<j;v.setUint16(off+14,mask,true);
   if(kind===0&&i!==0)throw Error('round order');
   if(i===0&&kind!==0)throw Error('round start');
   if(kind===1){if(opened)throw Error('duplicate opening');evidence.fill(0);opened=true;}
   if(!opened&&kind!==0&&kind!==6&&kind!==7)throw Error('opening sequence');
   if(opened&&r!==255&&(kind===2||kind===3||kind===5||kind===6)){
     const idx=13*p+r,last=evidence[idx], next=(kind===2||kind===5)?2:1;
     const generation=(last>>>12)+Number(next===2&&(last&3)!==2);
     evidence[idx]=(generation<<12)|((i+1)<<2)|next;
   }
 }
 // Only by-value query functions escape. No writable DataView/ArrayBuffer alias.
 if(!opened)throw Error('opening absent');
 const sizes=Object.freeze(Array.from({length:n},(_,i)=>v.getUint8(32+i)));
 const scores=Object.freeze(Array.from({length:n},(_,i)=>v.getUint8(44+i)));
 let digested=false;
 return {size:b.byteLength, state:{deck:v.getUint8(13),seats:n,sizes,scores,facts:evidence,pairs:pairsByRank,held:heldRanks},
   digestOnce:async (provider,rootKey)=>{if(digested)throw Error("capture digest already attempted");digested=true;return provider.sha256(b,rootKey)}};
}
