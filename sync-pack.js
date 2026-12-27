'use strict';
// Nén dữ liệu trước khi gửi lên Drive, không bỏ bớt nội dung nào. Trên Drive: data = {z:'<gzip, base64>'}.
// Dữ liệu cũ chưa nén vẫn đọc được.
const SyncPack=(()=>{
 const MAX_BYTES=100*1024*1024,ok=typeof CompressionStream==='function'&&typeof DecompressionStream==='function';
 const pipe=(bytes,stream)=>new Blob([bytes]).stream().pipeThrough(stream),packed=x=>typeof x?.z==='string';
 async function pack(data){
  if(!ok)return data;
  const b=new Uint8Array(await new Response(pipe(JSON.stringify(data),new CompressionStream('gzip'))).arrayBuffer());
  let t='';for(let i=0;i<b.length;i+=32768)t+=String.fromCharCode(...b.subarray(i,i+32768));return {z:btoa(t)};
 }
 // Thư mục ai có link cũng sửa được, nên giới hạn dung lượng sau khi giải nén.
 async function unpack(x){
  if(!packed(x))return x;if(!ok)throw Object.assign(Error('OLD_BROWSER'),{code:'OLD_BROWSER'});
  const reader=pipe(Uint8Array.from(atob(x.z),c=>c.charCodeAt(0)),new DecompressionStream('gzip')).getReader(),decoder=new TextDecoder();let text='',size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_BYTES){await reader.cancel();throw Error('BAD_FILE');}text+=decoder.decode(value,{stream:true});}
  return JSON.parse(text+decoder.decode());
 }
 return {ok,packed,pack,unpack};
})();
if(typeof module==='object')module.exports=SyncPack;
