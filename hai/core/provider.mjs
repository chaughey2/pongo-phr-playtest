/** Browser-facing WebCrypto adapter; registration is separate. */
export const PROVIDER='DIGIT10-U32-v1';
export const shaDebit=events=>256+128*Math.ceil((137+16*events)/64);
export const convertWord=word=>Number.isInteger(word)&&word>=0&&word<4294967290?word%10:null;
function bind(root,draw,hash,synthetic,debit){
 if(typeof debit!=='function')throw Error('precharge callback required');
 let drew=false,hashed=false;
 return Object.freeze({
  identity:PROVIDER,operational:false,
  async digit(key){
    if(root!==key||drew)throw Error('unbound or spent ticket');
    drew=true;if(!debit('entropy'))throw Error('entropy debit refused');
    const word=draw();
    return Object.freeze({root,word,digit:convertWord(word),synthetic});
  },
  async sha256(bytes,key){
    if(root!==key||!drew||hashed||!(bytes instanceof ArrayBuffer)||bytes.byteLength<128||bytes.byteLength>8320||(bytes.byteLength-128)%16)throw Error('unbound digest');
    hashed=true;if(!debit('digest',(bytes.byteLength-128)/16))throw Error('digest debit refused');
    return new Uint8Array(await hash(bytes));
  }
 });
}
const issued=new WeakSet();
export function bindBrowserProvider(realm,root,debit){
 if(issued.has(root))throw Error('root already issued');
 if(realm.isSecureContext!==true)throw Error('secure realm required');
 const c=realm.crypto, s=c?.subtle, d=s?.digest,g=c?.getRandomValues;
 if(typeof d!=='function'||typeof g!=='function')throw Error('unsupported WebCrypto realm');
 issued.add(root);
 return bind(root,()=>g.call(c,new Uint32Array(1))[0],b=>d.call(s,'SHA-256',b),false,debit);
}
export function engineeringProvider(realm,word,root,debit){
 if(!Number.isInteger(word)||word<0||word>0xffffffff)throw Error('synthetic word required');
 const s=realm.crypto.subtle,d=s.digest;
 return bind(root,()=>word,b=>d.call(s,'SHA-256',b),true,debit);
}
