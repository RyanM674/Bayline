const el=id=>document.getElementById(id), esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=n=>n.toLocaleString('en-CA',{maximumFractionDigits:1}),cash=(n,d=0)=>n.toLocaleString('en-CA',{style:'currency',currency:'CAD',minimumFractionDigits:d,maximumFractionDigits:d})
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Toronto'})
const types=['Owner-user','Investment','Unknown'], yes=['Unknown','Yes','No']
const spec={
 address:['Street address','text'],city:['Municipality','text'],date:['Sale date','date'],price:['Sale price ($)',1],area:['Building (sf)',1],clear:['Clear height (ft)',1,200],docks:['Truck-level doors',0,9999,1],drive:['Drive-in doors',0,9999,1],site:['Site (ac)',0],outside:['Outside storage',yes],type:['Buyer type',types],dom:['Days on market','optional',10000],excess:['Excess land (ac)',0],land:['Value per excess acre ($)',0],adjust:['Other adjustment (%)',-99,500],lat:['Latitude','optional',90],lon:['Longitude','optional',180],source:['Source / adjustment notes','notes'],weight:['Weight (points)',0,100]}
const subjectSpec={...spec,date:['Valuation date','date'],band:['Range ± (%)',0,99],premium:['Asking premium (%)',0,100]}
const subjectKeys='address city date type area clear docks drive site outside excess land lat lon band premium'.split(' ')
const rackSpec={width:['Inside width (ft)',1,5000],depth:['Inside length (ft)',1,5000],clear:['Clear height (ft)',1,200],cost:['Gross rent ($/sf/yr)',0],front:['Staging depth (ft)',0],back:['Rear & cross aisles (ft)',0],side:['Each side setback (ft)',0],rack:['Rack depth (ft)',1],gap:['Back-to-back gap (ft)',0],aisle:['Working aisle (ft)',1],bay:['Bay pitch (ft)',1],pallets:['Pallets per bay per level',1,10,1],load:['Loaded pallet height (ft)',.5],beam:['Beam & lift gap (ft)',0],top:['Top clearance (ft)',0],use:['Target utilization (%)',0,100]}
const blank={address:'',city:'',date:today(),price:'',area:'',clear:'',docks:0,drive:0,site:0,outside:'Unknown',type:'Unknown',dom:'',excess:0,land:0,adjust:0,lat:'',lon:'',source:'',weight:0}
const rack={width:200,depth:250,clear:24,cost:20,front:45,back:15,side:5,rack:4,gap:1,aisle:12,bay:9,pallets:2,load:5,beam:1,top:2,use:85}
function seed(demo){
 const subject={...blank,type:'Owner-user',band:5,premium:4,...(demo?{address:'18 Example Court',city:'Scarborough',area:50000,clear:24,site:2.7,docks:4,drive:1,excess:.25,land:2000000,outside:'Yes'}:{})}
 const sales=demo?[['14 Sample Drive','Scarborough',46500,15900000,24,4,.2,40],['62 Example Way','Markham',52800,19100000,26,5,.5,35],['9 Demo Road','Scarborough',49200,14800000,20,3,0,25],['87 Sample Court','Pickering',64000,21700000,28,6,.3,0],['25 Example Lane','Markham',38500,13200000,18,1,0,0]].map(([address,city,area,price,clear,docks,excess,weight],i)=>({...blank,address,city,area,price,clear,docks,excess,weight,type:i===3?'Investment':'Owner-user',land:2000000,drive:1,dom:45+i*15,site:3,outside:i%2?'No':'Yes',date:'2026-0'+(9-i)+'-15',source:'Fictional example'})):[]
 return {sales,subject,layouts:[{...rack},{...rack,width:175,depth:240,clear:32,cost:22}],notes:{}}
}
const key='bayline.v2.',page=el('page'),modal=el('modal')
let mode=0,db,space='sample',filter={},volatile={}
function save(){
 volatile[space]=db
 try{localStorage.setItem(key+space,JSON.stringify(db));el('status').textContent='Saved in this browser only · Back up before switching devices'}
 catch{el('status').textContent='Temporary session only · Download a backup before leaving'}
}
function loadSpace(){
 space=el('space').value
 try{db=volatile[space]||JSON.parse(localStorage.getItem(key+space))||seed(space==='sample')}catch{db=volatile[space]||seed(space==='sample')}
 filter={};save();go(mode)
}
function go(m){mode=m;document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('on',i===m));[salesPage,bovPage,capacity][m]();window.scrollTo(0,0)}
function dl(data,name,type='text/plain'){const a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function backup(){dl(JSON.stringify({...db,workspace:space},null,2),'Bayline-'+space+'-'+today()+'.json','application/json')}
function field(k,s,obj,prefix=''){
 const [name,t,max=1e10,step='any']=s[k],v=esc(obj[k]),id=prefix+k
 const inp=Array.isArray(t)?'<select id="'+id+'">'+t.map(o=>'<option '+(o===v?'selected':'')+'>'+o+'</option>').join('')+'</select>':t==='notes'?'<textarea id="'+id+'" maxlength="500" rows="3">'+v+'</textarea>':'<input id="'+id+'" value="'+v+'" '+(t==='text'||t==='date'?'type="'+t+'" maxlength="90" required':'type="number" step="'+step+'" min="'+(t==='optional'?(k==='dom'?0:-max):t)+'" max="'+max+'" '+(t==='optional'?'':'required'))+'>'
 return '<label class="'+(t==='notes'?'full':'')+'">'+name+inp+'</label>'
}
function fields(s,obj,prefix='',keys=Object.keys(s)){return '<div class="fields">'+keys.map(k=>field(k,s,obj,prefix)).join('')+'</div>'}
function read(s,prefix='',keys=Object.keys(s)){
 let obj={}
 for(const k of keys){
  const f=el(prefix+k)
  if(!f.checkValidity()||(f.required&&!f.value.trim()))throw Error('Check '+s[k][0].toLowerCase()+'.')
  obj[k]=f.type==='number'&&f.value!==''?f.valueAsNumber:f.value.trim()
 }
 if(obj.excess>obj.site)throw Error('Excess land exceeds the site area.')
 if(obj.price&&obj.excess*obj.land>=obj.price)throw Error('The land deduction must be below the sale price.')
 if((obj.lat==='')!==(obj.lon===''))throw Error('Enter both coordinates or leave both blank.')
 return obj
}
function validate(s,obj,keys=Object.keys(s)){
 for(const k of keys){
  const [title,t,max=1e10,step]=s[k],v=obj[k]
  let ok=Array.isArray(t)?t.includes(v):t==='text'||t==='notes'?typeof v==='string'&&(t==='notes'||v.trim().length>0)&&v.length<=(t==='notes'?500:90):t==='date'?/^\d{4}-\d\d-\d\d$/.test(v)&&isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v):t==='optional'&&v===''||Number.isFinite(v)&&v>=(t==='optional'?(k==='dom'?0:-max):t)&&v<=max&&(!step||Number.isInteger(v))
  if(!ok)throw Error('Check '+title)
 }
 if(obj.excess>obj.site||obj.price&&obj.excess*obj.land>=obj.price||(obj.lat==='')!==(obj.lon===''))throw Error('Check site, land deduction or coordinates')
}
el('restore').onchange=async e=>{
 try{const d=JSON.parse(await e.target.files[0].text());if(d.workspace&&d.workspace!==space)throw Error('Switch to the matching workspace first.');d.sales.forEach(x=>validate(spec,x));if(d.subject.address)validate(subjectSpec,d.subject,subjectKeys);else d.subject=seed(false).subject;if(d.layouts.length!==2||!d.notes||typeof d.notes!=='object')throw Error('Invalid backup');d.layouts.forEach(x=>validate(rackSpec,x));if(confirm('Replace the current workspace with this backup?')){db=d;save();go(mode)}}
 catch(err){alert('Restore failed. '+err.message)}e.target.value=''
}
function stats(items){return '<div class="stats">'+items.map(([label,n])=>'<div><span>'+label+'</span><b>'+esc(n)+'</b></div>').join('')+'</div>'}
function table(headers,body){return '<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>'}
function title(name,buttons=''){return '<div class="flex"><h1>'+name+'</h1><div class="push flex">'+buttons+'</div></div>'}
function salesPage(){
 page.innerHTML=title('Comparable sales','<button onclick="importer()">Import CSV</button><button onclick="csv()">Export CSV</button><button class="primary" onclick="edit()">＋ Add sale</button>')+
 '<div id="summary"></div><div class="panel"><div class="flex"><h2>Sales register</h2><button class="push link" onclick="filter={};salesPage()">Clear filters</button></div><div class="filters" id="filters"></div><div id="list"></div></div><details><summary>How adjustments work</summary><p>Adjusted $/sf = (sale price − excess acres × land value per acre) ÷ building area × (1 + other adjustment % ÷ 100). Use a positive adjustment for an inferior comparable. Document adjustments in the source field. Distances are straight-line kilometres from the BOV subject and require coordinates on both records.</p></details>'
 const options={q:['Address or city','text'],min:['Min sf',0],max:['Max sf',0],clear:['Min clear (ft)',0],docks:['Min TL',0],drive:['Min DI',0],type:['Buyer',['All',...types]],outside:['Outside storage',['All',...yes]],from:['Sold since','date'],to:['Sold through','date'],radius:['Radius (km)',0],sort:['Sort by',['Newest','Adjusted $/sf','Building sf','Nearest']]}
 el('filters').innerHTML=Object.keys(options).map(k=>field(k,options,filter,'f')).join('').replaceAll('required','')
 el('filters').oninput=()=>{for(const k in options)filter[k]=el('f'+k).value;showSales()};showSales()
}
function filtered(){
 const f=filter,km=s=>distance(db.subject,s)
 return db.sales.filter(s=>(s.address+' '+s.city).toLowerCase().includes((f.q||'').toLowerCase())&&s.area>=+(f.min||0)&&(!f.max||s.area<=+f.max)&&s.clear>=+(f.clear||0)&&s.docks>=+(f.docks||0)&&s.drive>=+(f.drive||0)&&['outside','type'].every(k=>!f[k]||f[k]==='All'||s[k]===f[k])&&(!f.from||s.date>=f.from)&&(!f.to||s.date<=f.to)&&(!f.radius||km(s)!=null&&km(s)<=+f.radius)).sort((a,b)=>f.sort==='Adjusted $/sf'?adjusted(b)-adjusted(a):f.sort==='Building sf'?b.area-a.area:f.sort==='Nearest'?(km(a)??Infinity)-(km(b)??Infinity):b.date.localeCompare(a.date))
}
function showSales(){
 const rows=filtered(),rates=rows.map(adjusted).sort((a,b)=>a-b),n=rates.length
 el('summary').innerHTML=stats([['Matching sales',n+' / '+db.sales.length],['Median adjusted $/sf',n?cash((rates[Math.floor(n/2)]+rates[Math.floor((n-1)/2)])/2,2):'—'],['Total sale volume',cash(rows.reduce((t,r)=>t+r.price,0))]])
 el('list').innerHTML=(filter.radius&&db.subject.lat===''?'<p class="warn">Set subject coordinates in BOV generator to use radius.</p>':'')+(n?table(['Property / sale date','Building','Clear','TL / DI','Price','$/sf','Adjusted / sf','Buyer','Excess ac','Storage','DOM','km'],rows.map(s=>{
 const km=distance(db.subject,s)
 return '<tr><td><button class="link" onclick="edit('+db.sales.indexOf(s)+')">'+esc(s.address)+'</button><small>'+esc(s.city)+' · '+s.date+'</small></td><td>'+num(s.area)+' sf</td><td>'+s.clear+'′</td><td>'+s.docks+' / '+s.drive+'</td><td>'+cash(s.price)+'</td><td>'+cash(s.price/s.area,2)+'</td><td><b class="pill">'+cash(adjusted(s),2)+'</b></td><td>'+s.type+'</td><td>'+s.excess+'</td><td>'+s.outside+'</td><td>'+(s.dom===''?'—':s.dom)+'</td><td>'+(km==null?'—':num(km))+'</td></tr>'
 }).join('')):'<p>No sales match. Add a sale, import records or clear filters.</p>')+'<p>Click a property to edit it. TL and DI are truck-level and drive-in doors.</p><button class="primary" onclick="go(1)">Build a valuation →</button>'
}
function edit(i=-1){
 const obj=db.sales[i]||{...blank,date:''}
 modal.innerHTML='<div class="flex"><h2>'+(i<0?'Add a sale':'Edit sale')+'</h2><button class="push" onclick="modal.close()">Cancel</button></div><form id="sale">'+(i<0?'<details open><summary>Read a flyer</summary><p>Upload a text PDF (first 15 pages) or paste listing text. Confirm all fields, including dates, sale price and units. Scans need manual entry.</p><input type="file" id="pdf" accept=".pdf,.txt"><textarea id="raw" placeholder="Paste flyer text here"></textarea><button type="button" id="extract">Suggest fields</button><p id="review"></p></details>':'')+fields(spec,obj,'s')+'<p id="error" class="warn"></p><div class="flex"><button class="primary">Save sale</button>'+(i>=0?'<button class="push" type="button" id="delete">Delete sale</button>':'')+'</div></form>'
 modal.showModal();modal.scrollTop=0
 el('sale').onsubmit=e=>{e.preventDefault();try{let o=read(spec,'s');validate(spec,o);if(i<0)db.sales.push(o);else db.sales[i]=o;save();modal.close();showSales()}catch(err){el('error').textContent=err.message}}
 if(i>=0){el('delete').onclick=()=>{if(confirm('Delete this sale?')){db.sales.splice(i,1);save();modal.close();showSales()}};return}
 const review=el('review'),raw=el('raw'),extract=el('extract')
 extract.onclick=()=>{const o=suggest(raw.value);for(const k in o)if(el('s'+k))el('s'+k).value=o[k];review.textContent=Object.keys(o).length+' field suggestions. Review before saving. Verify the sale price independently.'}
 el('pdf').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
 review.textContent='Reading locally…'
 if(file.name.toLowerCase().endsWith('.txt'))raw.value=await file.text()
 else{
 const pdf=await import('./vendor/pdf.min.mjs');pdf.GlobalWorkerOptions.workerSrc='./vendor/pdf.worker.min.mjs'
 const doc=await pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise
 let text=''
 for(let p=1;p<=Math.min(doc.numPages,15);p++){const pg=await doc.getPage(p);text+=(await pg.getTextContent()).items.map(x=>x.str).join(' ')+'\n'}
 await doc.destroy();raw.value=text.trim()
 }
 if(!modal.open||raw!==el('raw'))return
 if(raw.value)extract.click();else review.textContent='No text detected. Enter sale details manually.'
 }catch{review.textContent='Unable to read this file. Paste text or enter the sale manually.'}
 }
}
const keys=Object.keys(spec)
function csv(rows=filtered()){
 const line=arr=>arr.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')
 dl([line([...keys,'rawPSF','adjustedPSF']),...rows.map(s=>line([...keys.map(k=>typeof s[k]==='string'&&/^[=+@-]/.test(s[k])?"'"+s[k]:s[k]),(s.price/s.area).toFixed(2),adjusted(s).toFixed(2)]))].join('\r\n'),'Bayline-sales.csv','text/csv')
}
function importer(){
 modal.innerHTML='<h2>Import sales</h2><p>Use the template column names. Include address, city, date (YYYY-MM-DD), price, area and clear. Omitted weights start at zero. Existing address and date matches are skipped.</p><button onclick="csv([])">Download template</button><p><input type="file" id="upload" accept=".csv"></p><p id="report"></p><div class="flex"><button onclick="modal.close()">Cancel</button><button class="primary" id="add" disabled>Import</button></div>'
 modal.showModal()
 el('upload').onchange=async e=>{
 const add=el('add'),report=el('report');add.disabled=true
 try{
 const [head,...rows]=parseCSV(await e.target.files[0].text())
 const id=s=>[s.address,s.city,s.date].join('|').toLowerCase(),existing=new Set(db.sales.map(id)),batch=[]
 for(const [i,row] of rows.entries()){
 const s={...blank,date:''}
 for(const k of keys){let v=row[head.indexOf(k)];if(v==null||v==='')continue
 const t=spec[k][1];s[k]=typeof t==='number'||t==='optional'?Number(v.replace(/[$,]/g,'')):v}
 try{validate(spec,s)}catch(err){throw Error('Row '+(i+2)+' — '+err.message)}
 if(!existing.has(id(s))){batch.push(s);existing.add(id(s))}
 }
 report.textContent=batch.length+' new sales · '+(rows.length-batch.length)+' duplicates skipped'
 add.disabled=!batch.length;add.onclick=()=>{db.sales.push(...batch);save();modal.close();showSales()}
 }catch(err){report.textContent=err.message}
 }
}
function bovPage(){
 page.innerHTML=title('Broker opinion of value','<button class="primary" id="ppt">Download PowerPoint</button>')+
 '<div class="split"><section class="panel"><h2>Subject property</h2><div id="subject">'+fields(subjectSpec,db.subject,'a',subjectKeys)+'</div><small>Enter the land you consider excess. The range and asking premium are your assumptions. Coordinates are optional.</small></section><div><div id="result"></div><section class="panel"><div class="flex"><h2>Comparable selection</h2><button class="push mini" id="auto">Suggest weights</button><button class="mini" id="zero">Clear</button></div><p>Set zero to exclude a sale. Positive points are normalized to 100%. Later sales are excluded.</p><div id="choices"></div><details><summary>Scoring method</summary><p>Up to 35 points for size, 20 for clear height, 20 for proximity or the same municipality, 15 for recency, 5 for buyer type and 5 for matching dock availability. Suggestions select up to five highest scores with the same buyer type. Review before use.</p></details></section></div></div><section class="panel"><div class="flex"><h2>Review the draft</h2><button class="push mini" id="refresh">Regenerate text</button></div><p>Edited paragraphs stay fixed until regenerated. Review all assumptions before sharing.</p><div class="fields" id="notes"></div></section>'
 el('subject').oninput=()=>{if(!updateBov(true))el('status').textContent='Complete the property details to save changes'}
 el('zero').onclick=()=>{db.sales.forEach(s=>s.weight=0);save();updateBov(true)}
 el('auto').onclick=()=>{
 if(!updateBov(false))return
 const a=db.subject,top=db.sales.filter(s=>s.date<=a.date&&s.type===a.type).sort((s,t)=>score(a,t)-score(a,s)).slice(0,5)
 if(!top.length)return alert('No matching buyer type. Select weights manually.')
 db.sales.forEach(s=>s.weight=top.includes(s)?score(a,s):0);save();updateBov(true)
 }
 el('refresh').onclick=()=>{if(!Object.keys(db.notes).length||confirm('Replace your edited text with updated suggestions?')){db.notes={};save();updateBov(false)}}
 el('ppt').onclick=async()=>{
 if(!updateBov(false))return
 const button=el('ppt');button.disabled=true
 try{const a=db.subject,v=value(a,db.sales),notes=narrative.map((_,i)=>el('note'+i).value)
 if(!v)return
 const blob=await buildDeck(a,v,notes,space==='sample');dl(blob,'Bayline-BOV-'+a.address.replace(/[^a-z0-9]+/ig,'-')+'.pptx')}
 catch(err){alert('Export failed. '+err.message)}finally{button.disabled=false}
 }
 updateBov(true)
}
function updateBov(rebuild){
 const r=el('result');el('ppt').disabled=true
 let a
 try{a=read(subjectSpec,'a',subjectKeys);validate(subjectSpec,a,subjectKeys);db.subject=a;save()}
 catch(err){r.innerHTML='<p class="warn">'+esc(err.message)+'</p>';el('choices').innerHTML='';el('notes').innerHTML='';return false}
 if(rebuild||!el('choices').children.length){
 el('choices').innerHTML=db.sales.length?table(['Property','Match','Adj. / sf','Points','Share'],[...db.sales].sort((s,t)=>score(a,t)-score(a,s)).map(s=>{
 const i=db.sales.indexOf(s)
 return '<tr id="row'+i+'"><td>'+esc(s.address)+'<small>'+s.date+' · '+s.type+'</small></td><td>'+score(a,s)+'</td><td>'+cash(adjusted(s),2)+'</td><td><input aria-label="Weight for '+esc(s.address)+'" class="weight" type="number" min="0" max="100" step="any" required id="w'+i+'" value="'+s.weight+'" '+(s.date>a.date?'disabled':'')+'></td><td id="pct'+i+'"></td></tr>'
 }).join('')):'<button onclick="go(0)">Add comparable sales</button>'
 el('choices').oninput=()=>updateBov(false)
 }
 for(let i=0;i<db.sales.length;i++)if(!el('w'+i).checkValidity()){r.innerHTML='<p class="warn">Weights must be between 0 and 100.</p>';return false}
 db.sales.forEach((s,i)=>s.weight=+el('w'+i).value);save()
 const v=value(a,db.sales)
 db.sales.forEach((s,i)=>{const pct=v&&s.date<=a.date?100*s.weight/v.total:0;el('pct'+i).textContent=pct.toFixed(1)+'%';el('row'+i).className=pct?'activeRow':''})
 el('notes').innerHTML=''
 if(!v){r.innerHTML='<div class="panel">Choose at least one sale with a positive weight.</div>';return true}
 r.innerHTML=stats([['Building / sf',cash(v.rate,2)],['Midpoint',cash(v.base)],['Suggested ask',cash(v.ask)]])+'<div class="panel"><small>Indicated sale range · '+v.chosen.length+' sales</small><h2 class="big">'+cash(v.low)+' – '+cash(v.high)+'</h2><p>'+num(a.area)+' sf × '+cash(v.rate,2)+' per sf plus '+cash(a.excess*a.land)+' of excess land.</p></div>'
 el('notes').innerHTML=draft(a,v).map((t,i)=>'<label class="'+(i===4?'full':'')+'">'+narrative[i]+'<textarea maxlength="350" rows="4" id="note'+i+'">'+esc(db.notes[i]??t)+'</textarea></label>').join('')
 el('notes').oninput=e=>{db.notes[e.target.id.slice(4)]=e.target.value;save()};el('ppt').disabled=false;return true
}
function capacity(){
 page.innerHTML=title('Warehouse capacity','<button onclick="window.print()">Print comparison</button>')+
 '<p>Compare selective racking in two rectangular storage areas. Enter all dimensions in feet.</p><div id="compare"></div><div class="cols">'+db.layouts.map((s,i)=>'<section class="panel"><h2>Warehouse '+(i?'B':'A')+'</h2><div id="draw'+i+'"></div><div id="rack'+i+'">'+fields(rackSpec,s,'r'+i)+'</div></section>').join('')+'</div><section class="panel"><h2>Planning assumptions</h2><p>Each module has one working aisle between two single-deep rack faces, with a gap allowance between modules. Levels include floor storage. The cost per usable position divides annual rent on the full rectangle by occupied positions at the target utilization. Include office depth in staging where applicable.</p><p>These are conceptual estimates. Columns, obstructions, egress, equipment turning, sprinkler clearances, fire protection and structural limits require a site-specific review. Defaults are illustrative.</p></section>'
 for(let i=0;i<2;i++)el('rack'+i).oninput=draw
 draw()
}
function draw(){
 try{
 const layouts=[0,1].map(i=>read(rackSpec,'r'+i)),results=layouts.map(layout)
 db.layouts=layouts;save()
 results.forEach((o,i)=>{
 const s=layouts[i],w=460,h=173,scale=Math.min((w-20)/s.width,(h-10)/s.depth),x=(w-s.width*scale)/2
 const rect=(l,t,a,b,c)=>'<rect x="'+(x+l*scale)+'" y="'+(5+t*scale)+'" width="'+a*scale+'" height="'+b*scale+'" fill="'+c+'"/>'
 let plan=rect(0,0,s.width,s.depth,'#dfe8ed')
 for(let m=0;m<o.modules;m++)for(let r=0;r<2;r++){
 const left=s.side+m*o.moduleWidth+r*(s.rack+s.aisle)
 plan+=rect(left,s.back,s.rack,o.bays*s.bay,i?'#436f99':'#137965')
 }
 el('draw'+i).innerHTML='<svg class="diagram" viewBox="0 0 460 205" role="img" aria-label="Conceptual rack plan">'+plan+'<text x="230" y="195" font-size="12" text-anchor="middle" fill="#38566c">'+o.modules+' aisles · '+o.bays+' bays per face · '+o.levels+' levels</text></svg><div class="flex"><b class="big">'+num(o.usable)+' usable</b><span class="push">'+num(o.count)+' gross positions</span></div><p>'+num(s.width*s.depth)+' sf · '+cash(o.annual)+' annual cost · '+(o.unit==null?'No usable positions':cash(o.unit,2)+' / position')+'</p>'
 })
 const [a,b]=results
 el('compare').innerHTML=stats([['A · per position / yr',a.unit==null?'—':cash(a.unit,2)],['B · per position / yr',b.unit==null?'—':cash(b.unit,2)],['B less A · positions',(b.usable>a.usable?'+':'')+num(b.usable-a.usable)]])+(a.unit==null||b.unit==null?'<p class="warn">At least one layout has no usable positions. Check dimensions and utilization.</p>':'<p>Warehouse B '+(b.annual===a.annual?'has the same annual cost as A.':'costs '+cash(Math.abs(a.annual-b.annual))+(b.annual<a.annual?' less':' more')+' per year than A.')+' Its cost per usable position is '+(b.unit===a.unit?'the same.':cash(Math.abs(a.unit-b.unit),2)+(b.unit<a.unit?' lower.':' higher.'))+'</p>')
 }catch(err){el('compare').textContent=err.message;el('draw0').innerHTML=el('draw1').innerHTML=''}
}
el('space').onchange=loadSpace
loadSpace()
