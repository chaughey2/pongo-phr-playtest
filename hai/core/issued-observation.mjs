import {vector} from './ledger.mjs';

export const admissionCost=Object.freeze(vector({scalar:32,elementary:64}));
export const producerCost=count=>vector({
  input:8192+160*count,event:count,scalar:2400+56*count,elementary:10000+340*count
});

const freeze=Object.freeze;
const push=Function.prototype.call.bind(Array.prototype.push);
const integer=Number.isSafeInteger;
const symbolText=value=>typeof value==='string'&&value.length<=16;
const bounded=(value,min,max)=>integer(value)&&value>=min&&value<=max;
const absent=(a,b,c)=>a===undefined&&b===undefined&&c===undefined;

// Internal factory. Only the runner's private pending slot can admit its
// product. A port accepts scalar operations and never a supplied record.
export function observationPort(count, root){
  let ownHand=[], pairPile=[], publicEvents=[], handSizes=[], turnOrder=[], matchScores=[];
  let metadata=null, issued=null, identity=null, phase='BUILDING';

  function clear(){
    ownHand=pairPile=publicEvents=handSizes=turnOrder=matchScores=metadata=null;
  }
  function revoke(){
    phase='REVOKED';
    issued=identity=null;
    clear();
    return null;
  }

  const port=freeze({
    header(schemaVersion,rulesVersion,playerId,playerCount,openingHandSize,deckCount,
      activePlayer,roundStarter,roundNumber,turnNumber,finalRequestActive){
      if(phase!=='BUILDING')return false;
      if(arguments.length!==11||metadata||schemaVersion!==1||rulesVersion!=='1.2'||
        playerId!==root.actor||!bounded(playerCount,2,6)||!integer(openingHandSize)||
        !integer(deckCount)||!integer(activePlayer)||!integer(roundStarter)||
        roundNumber!==root.binding[1]||turnNumber!==root.binding[2]||
        typeof finalRequestActive!=='boolean')return revoke();
      metadata={schemaVersion,rulesVersion,playerId,playerCount,openingHandSize,deckCount,
        activePlayer,roundStarter,roundNumber,turnNumber,finalRequestActive};
      return true;
    },
    seat(size,order,score){
      if(phase!=='BUILDING')return false;
      if(arguments.length!==3||handSizes.length===6||!integer(size)||
        !integer(order)||!integer(score))return revoke();
      push(handSizes,size);push(turnOrder,order);push(matchScores,score);
      return true;
    },
    card(value){
      if(phase!=='BUILDING')return false;
      if(arguments.length!==1||ownHand.length===13||!symbolText(value))return revoke();
      push(ownHand,value);
      return true;
    },
    pair(left,right){
      if(phase!=='BUILDING')return false;
      if(arguments.length!==2||pairPile.length===26||!symbolText(left)||!symbolText(right))return revoke();
      push(pairPile,freeze([left,right]));
      return true;
    },
    event(seq,type,a,b,c){
      if(phase!=='BUILDING')return false;
      if(arguments.length<2||arguments.length>5||publicEvents.length===count||
        seq!==publicEvents.length+1)return revoke();
      let row;
      switch(type){
        case 'ROUND_STARTED':
          if(!integer(a)||!integer(b)||c!==undefined)return revoke();
          row={seq,type,starter:a,round:b};break;
        case 'OPENING_COMPLETE':
        case 'DECK_EXHAUSTED':
          if(!absent(a,b,c))return revoke();
          row={seq,type};break;
        case 'REQUEST_MADE':
          if(!integer(a)||!integer(b)||!symbolText(c))return revoke();
          row={seq,type,player:a,target:b,r:c};break;
        case 'REQUEST_MISSED':
        case 'CARD_RETAINED':
        case 'CARD_REMOVED':
          if(!integer(a)||!symbolText(b)||c!==undefined)return revoke();
          row={seq,type,player:a,r:b};break;
        case 'CARD_REVEALED':
          if(!integer(a)||!symbolText(b)||c!==undefined)return revoke();
          row={seq,type,player:a,card:b};break;
        case 'PAIR_COMPLETED':
          if(!symbolText(a)||!symbolText(b)||c!==undefined)return revoke();
          row={seq,type,cards:freeze([a,b])};break;
        case 'TURN_COMPLETED':
          if(!integer(a)||!absent(b,c,undefined))return revoke();
          row={seq,type,player:a};break;
        default:return revoke();
      }
      push(publicEvents,freeze(row));
      return true;
    },
    issue(){
      if(phase!=='BUILDING')return null;
      if(!metadata||metadata.playerCount!==handSizes.length||publicEvents.length!==count)return revoke();
      const m=metadata;
      issued=freeze({
        schemaVersion:m.schemaVersion,rulesVersion:m.rulesVersion,playerId:m.playerId,
        playerCount:m.playerCount,ownHand:freeze(ownHand),openingHandSize:m.openingHandSize,
        handSizes:freeze(handSizes),deckCount:m.deckCount,pairPile:freeze(pairPile),
        publicEvents:freeze(publicEvents),activePlayer:m.activePlayer,turnOrder:freeze(turnOrder),
        roundStarter:m.roundStarter,roundNumber:m.roundNumber,turnNumber:m.turnNumber,
        matchScores:freeze(matchScores),finalRequestActive:m.finalRequestActive
      });
      identity=freeze({});
      phase='ISSUED';
      clear();
      return identity;
    }
  });
  return {port, take(offered){
    const observation=phase==='ISSUED'&&offered===identity?issued:null;
    revoke();
    return observation;
  },revoke};
}
