// The issuer owns the provenance brand. A payload cannot attest itself.
export function createReferenceChannel(send,workerIdentity){
 const provenance=new WeakMap();
 let active=false;
 return Object.freeze({
  async request(name,wire,root){
    if(active||wire.id!==root.decision||wire.observation.playerId!==root.actor||wire.seed!==root.seed||
      wire.configuration.style!==root.style||root.worker!==workerIdentity)throw Error('unbound native request');
    active=true;
    try{
      const reply=await send(name,wire);
      if(!reply||typeof reply!=='object'||reply.id!==root.decision||provenance.has(reply))throw Error('unbound native reply');
      provenance.set(reply,root);
      return reply;
    }finally{active=false;}
  },
  take(reply,root){
    if(provenance.get(reply)!==root)return false;
    return provenance.delete(reply);
  },
  discard(reply,root){if(provenance.get(reply)===root)provenance.delete(reply);},
  workerIdentity
 });
}
