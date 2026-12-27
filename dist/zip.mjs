// STORE-only ZIP writer for the text and XML parts of the editable deck.
export default class XmlArchive{
 parts=[]
 folder(){return this}
 file(name,content,options){if(typeof content!=='string')throw Error('Unsupported part');this.parts.push([name,content,options?.base64]);return this}
 async generateAsync(){
  const data=[],directory=[],enc=new TextEncoder()
  const word=n=>[n&255,n>>>8&255],long=n=>[...word(n),...word(n>>>16)]
  let size=0
  for(const [name,text,binary] of this.parts){
   const n=enc.encode(name),b=binary?Uint8Array.from(atob(text),c=>c.charCodeAt(0)):enc.encode(text)
   let crc=-1
   for(const v of b){crc^=v;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
   const meta=[20,0,0,8,0,0,0,0,33,0,...long(~crc),...long(b.length),...long(b.length),...word(n.length),0,0]
   const h=new Uint8Array([80,75,3,4,...meta,...n])
   data.push(h,b)
   directory.push(80,75,1,2,20,0,...meta,...Array(10).fill(0),...long(size),...n)
   size+=h.length+b.length
  }
  const count=word(this.parts.length)
  return new Blob([...data,new Uint8Array(directory),new Uint8Array([80,75,5,6,0,0,0,0,...count,...count,...long(directory.length),...long(size),0,0])],{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'})
 }
}
