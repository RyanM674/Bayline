
// Read only workbook cells. No formulas, hyperlinks, macros or external links run.
async function readReport(file){
 if(!file||file.size>20*1024*1024)throw Error('Select a CSV or XLSX file under 20 MB.')
 const bytes=new Uint8Array(await file.arrayBuffer())
 if(bytes[0]!==80||bytes[1]!==75){
  if(!/\.(csv|txt|tsv)$/i.test(file.name))throw Error('Export the report as .xlsx or .csv. Legacy .xls is unsupported.')
  let data
  try{data=new TextDecoder(bytes[0]===255?'utf-16le':bytes[0]===254?'utf-16be':'utf-8',{fatal:true}).decode(bytes)}
  catch{data=new TextDecoder('windows-1252').decode(bytes)}
  data=data.replace(/\r\n?/g,'\n')
  const options=[',','\t',';'].map(sep=>{const rows=parseCSV(data.slice(0,40000).split('\n').slice(0,-1).join('\n')||data,sep,true);return {sep,n:Math.max(0,...rows.slice(0,40).map(r=>r.length))}})
  const rows=parseCSV(data,options.sort((a,b)=>b.n-a.n)[0].sep)
  if(rows.length>30000||rows.some(r=>r.length>500))throw Error('Split the report into smaller exports (30,000 rows, 500 columns).')
  return [{name:file.name,read:async()=>rows}]
 }
 const view=new DataView(bytes.buffer),u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true)
 let end=bytes.length-22
 while(end>=0&&u32(end)!==0x06054b50)end--
 if(end<0)throw Error('Unreadable workbook. Save an unencrypted .xlsx copy.')
 const entries=new Map(),decode=b=>new TextDecoder().decode(b)
 let p=u32(end+16),total=0
 for(let i=0;i<u16(end+10);i++){
  if(u32(p)!==0x02014b50)throw Error('Invalid workbook directory.')
  const name=decode(bytes.subarray(p+46,p+46+u16(p+28)))
  entries.set(name,{size:u32(p+24),len:u32(p+20),offset:u32(p+42),method:u16(p+10)})
  p+=46+u16(p+28)+u16(p+30)+u16(p+32)
 }
 async function xml(name){
  const part=entries.get(name)
  if(!part)throw Error('Missing spreadsheet data. Try a CSV export.')
  const {size,len,offset,method}=part
  if(size>36000000||![0,8].includes(method))throw Error('Sheet too large or unsupported. Use a smaller CSV.')
  const pos=offset+30+u16(offset+26)+u16(offset+28)
  let data=bytes.subarray(pos,pos+len)
  if(method===8){
   const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
   let at=0;data=new Uint8Array(size)
   for(;;){const {done,value}=await reader.read();if(done)break
    if(at+value.length>size){reader.cancel();throw Error('Invalid sheet size.')}
    data.set(value,at);at+=value.length
   }
   if(at!==size)throw Error('Incomplete worksheet.')
  }
  const str=decode(data)
  if(/<!DOCTYPE/i.test(str))throw Error('Unsupported workbook markup.')
  const doc=new DOMParser().parseFromString(str,'application/xml')
  if(doc.querySelector('parsererror'))throw Error('Invalid worksheet XML.')
  return doc
 }
 const all=(o,k)=>Array.from(o.getElementsByTagNameNS('*',k))
 const book=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels')
 const links=new Map(all(rels,'Relationship').filter(r=>r.getAttribute('TargetMode')!=='External').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]))
 const old=/^(true|1)$/.test(all(book,'workbookPr')[0]?.getAttribute('date1904'))
 const strings=entries.has('xl/sharedStrings.xml')?all(await xml('xl/sharedStrings.xml'),'si').map(s=>all(s,'t').map(t=>t.textContent).join('')):[]
 return all(book,'sheet').filter(s=>!['hidden','veryHidden'].includes(s.getAttribute('state'))).map(s=>({
 name:s.getAttribute('name'),old,
 async read(){
 const target=links.get(s.getAttribute('r:id'))
 if(!target)throw Error('Unsupported sheet. Try CSV.')
 const doc=await xml(target.startsWith('/')?target.slice(1):'xl/'+target)
 const rows=[]
 for(const row of all(doc,'row')){
  const values=[]
  for(const cell of all(row,'c')){
   const letters=cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0]
   const col=letters?[...letters].reduce((n,l)=>n*26+l.charCodeAt(0)-64,0)-1:values.length
   if(col>499)throw Error('Select a report with at most 500 columns.')
   const type=cell.getAttribute('t'),val=all(cell,'v')[0]?.textContent||''
   values[col]=(type==='s'?strings[Number(val)]||'':type==='inlineStr'?all(cell,'t').map(t=>t.textContent).join(''):type==='b'?(val==='1'?'Yes':'No'):val).trim()
  }
  if(values.some(Boolean)){values.line=+row.getAttribute('r')||rows.length+1;rows.push(Array.from({length:values.length},(_,i)=>values[i]||''));rows.at(-1).line=values.line}
  if(rows.length>30000)throw Error('Split sheets larger than 30,000 rows.')
 }
 return rows
 }}))
}

