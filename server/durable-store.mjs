// A per-match Durable Object serializes the entire read/modify/write operation,
// including asynchronous authentication. Storage is committed before replying.
export class DurableMatchStore {
 constructor(storage){this.storage=storage;this.tail=Promise.resolve();}
 transact(id,callback){
  const work=this.tail.then(async()=>{
   const record=await this.storage.get('match:'+id);
   const result=await callback(record);
   if(result.record!==undefined)await this.storage.put('match:'+id,result.record);
   return result.response;
  });
  this.tail=work.catch(()=>{});
  return work;
 }
}
