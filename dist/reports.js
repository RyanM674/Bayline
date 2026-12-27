
const sfKinds={sales:'Closed sales',leases:'Lease comparables',properties:'Properties',contacts:'Contacts',opportunities:'Opportunities',expiries:'Lease expiries'}
const sfFields={
 sfid:'Salesforce ID|record id|18 digit id|15 digit id|id',
 address:'Street address|property address|address|street|property street|property street address|building address|property name',
 city:'City|municipality|property city|market city|address city',
 area:'Building sf|building size|building size sf|square footage|building area|area|rentable area|total building area sf|building square feet|size sf|building area sf|total sf|rba',
 clear:'Clear height|clear height ft|clearance|ceiling height|clear',
 docks:'Truck-level doors|truck level|loading docks|docks|tl|dock doors|truck level shipping',
 drive:'Drive-in doors|drive ins|drive in|drive|di',
 site:'Site acres|site area ac|lot size acres|land area acres|acres|lot size ac|site ac|site',
 type:'Buyer type|purchaser type',buyer:'Buyer|purchaser|buyer name',seller:'Seller|vendor|seller name',
 price:'Sale price|sold price|sale amount|transaction price|sale price cad|sold for|purchase price|price',
 ask:'Original ask|original asking price|original list price',dom:'Days on market|DOM',outside:'Outside storage|outdoor storage',
 power:'Power amps|amperage|amps|power',trailer:'53 ft access|53 trailer access',lat:'Latitude|lat',lon:'Longitude|lon|lng',
 source:'Notes|comments|source|description',tenant:'Tenant|tenant name|lessee',owner:'Property owner|owner name|registered owner|landlord',
 net:'Net rent|net rent psf|base rent psf|net rate|net rent per sf|starting net rent|net',
 tmi:'TMI|TMI psf|additional rent psf|additional rent',years:'Term years|lease term years|years|term yrs',
 months:'Term months|lease term months',free:'Free rent months|free base months|rent free months|free',bump:'Annual escalation %|rent escalation|annual increase|bump',infl:'TMI growth %|infl',ti:'TI allowance psf|tenant improvement allowance psf|ti',
 name:'Contact name|full name|name',first:'First name|given name',last:'Last name|surname',company:'Account name|company|company name|account',email:'Email|email address|contact email',phone:'Phone|business phone|mobile phone|phone number|contact phone',title:'Job title|title|position',
 deal:'Opportunity name|deal name|opportunity|deal',stage:'Stage|stage name|deal stage',amount:'Amount|amount cad|deal value|opportunity amount',commission:'Commission|estimated commission|gross commission',prob:'Probability %|probability',expiry:'Lease expiry|lease expiration|lease expiry date|lease expiration date|lease end date|expiration date|expiry date',suite:'Suite|unit|unit number|suite number',contact:'Contact|primary contact'
}
const sfKeys={
 sales:'sfid address city date price area clear buyer seller docks drive site type ask dom outside power trailer lat lon source',
 leases:'sfid address city date area clear net years months tenant suite tmi free bump infl ti source',
 properties:'sfid address city area clear owner docks drive site outside power trailer lat lon source',
 contacts:'sfid name first last company title phone email source',
 opportunities:'sfid deal company stage amount date commission prob address source',
 expiries:'sfid address city tenant expiry suite area contact email phone source'}
const required={sales:'address city date price area clear',leases:'address city date area clear net years',properties:'address city',contacts:'name',opportunities:'deal',expiries:'address tenant expiry'}
const sfDates={sales:'Sale date|sold date|closing date|close date|date sold|transaction date|sale closing date|date',leases:'Lease date|lease start date|lease commencement date|commencement date|execution date|date',opportunities:'Close date|expected close date|closing date'}
const sfIds={sales:'sale id|transaction id|sales comp id|sale comp id',leases:'lease id|lease comp id',properties:'property id|building id',contacts:'contact id',opportunities:'opportunity id|deal id',expiries:'lease id|lease expiry id'}
const norm=x=>String(x??'').toLowerCase().replace(/__c$/,'').replace(/[^a-z0-9]/g,'')
const sfLabel=(kind,k)=>(k==='date'?sfDates[kind]:sfFields[k]).split('|')[0]
const sfColumns=kind=>sfKeys[kind].split(' ')
function sfMap(kind,headers){
 const out={},used=new Set()
 for(const k of sfColumns(kind)){
  const names=(k==='date'?sfDates[kind]:k==='sfid'?sfIds[kind]+'|'+sfFields.sfid:sfFields[k]).split('|').map(norm)
  let idx=-1
  for(const n of names){
   const hits=headers.flatMap((h,i)=>!used.has(i)&&norm(h)===n?[i]:[])
   if(hits.length===1){idx=hits[0];break}
  }
  if(idx<0&&k!=='sfid'){
   const hits=headers.flatMap((h,i)=>!used.has(i)&&names.includes(norm(String(h).split(':').pop()))?[i]:[])
   if(hits.length===1)idx=hits[0]
  }
  if(idx>=0){out[k]=idx;used.add(idx)}
 }
 return out
}
function sfDetect(rows){
 let best={score:-1,row:0,kind:'sales'}
 rows.slice(0,35).forEach((headers,row)=>{
  if(headers.length<2)return
  for(const kind in sfKinds){
   const map=sfMap(kind,headers)
   const score=Object.keys(map).length+required[kind].split(' ').filter(k=>k in map).length*2+['price','net','expiry','deal','owner','email'].filter(k=>k in map).length*3
   if(score>best.score)best={score,row,kind}
  }
 })
 return best
}
function sfDate(v,order,old){
 let iso
 if(/^\d{4,5}(?:\.\d+)?$/.test(v))iso=new Date((Math.floor(+v)-(old?24107:25569))*86400000).toISOString().slice(0,10)
 else{
 const m=v.match(/^(\d{1,4})[./-](\d\d?)[./-](\d{1,4})(?:[ T].*)?$/)
 if(!m)throw Error('Use a numeric date with a four-digit year')
 const [year,month,day]=m[1].length===4?[m[1],m[2],m[3]]:[m[3],m[order==='DMY'?2:1],m[order==='DMY'?1:2]]
 iso=year+'-'+month.padStart(2,'0')+'-'+day.padStart(2,'0')
 }
 if(!/^\d{4}-\d\d-\d\d$/.test(iso)||!isFinite(Date.parse(iso))||new Date(iso).toISOString().slice(0,10)!==iso)throw Error('Invalid date')
 return iso
}
function sfNumber(v,k){
 let text=String(v).trim().replace(/^(?:CAD|C\$|\$)\s*/i,'').replace(/^\$/,'').replace(/\s*(?:CAD|sf|sq\.? ft\.?|ft|′|'|acres?|amps?|%|yrs?|years?|months?)$/i,'').trim()
 if(!/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(text))throw Error('Check '+sfFields[k].split('|')[0])
 const n=Number(text.replaceAll(',',''))
 if(!Number.isFinite(n)||n<0&&!['lat','lon'].includes(k))throw Error('Invalid number')
 return n
}
const sfNumeric=new Set('price area clear docks drive site ask dom power lat lon net years months free bump infl ti amount commission prob'.split(' '))
function sfPatch(row,kind,map,order,old){
 const patch={}
 for(const [k,i] of Object.entries(map)){
 const cell=String(row[i]??'').trim()
 if(!cell)continue
 if(['date','expiry'].includes(k))patch[k]=sfDate(cell,order,old)
 else if(sfNumeric.has(k))patch[k]=sfNumber(cell,k)
 else if(['outside','trailer'].includes(k)){
 const val={yes:'Yes',true:'Yes',y:'Yes',1:'Yes',no:'No',false:'No',n:'No',0:'No',unknown:'Unknown'}[norm(cell)]
 if(!val)throw Error('Check '+sfLabel(kind,k));patch[k]=val
 }else if(k==='type'){
 patch[k]={owneruser:'Owner-user',owneroccupier:'Owner-user',user:'Owner-user',investment:'Investment',investor:'Investment',unknown:'Unknown'}[norm(cell)]
 if(!patch[k])throw Error('Check buyer type')
 }else patch[k]=cell
 }
 if(kind==='contacts'&&!patch.name)patch.name=[patch.first,patch.last].filter(Boolean).join(' ')||undefined
 if(!patch.name)delete patch.name
 if(patch.months!=null){if(patch.years!=null&&patch.months!==patch.years*12)throw Error('Conflicting terms');patch.years=patch.months/12;delete patch.months}
 if(patch.sfid&&!/^[A-Za-z0-9]{15}(?:[A-Za-z0-9]{3})?$/.test(patch.sfid))throw Error('Expected a 15 or 18 character Salesforce ID')
 return patch
}
function natural(kind,s){
 const cols={sales:['address','city','date'],leases:['address','city','date','suite','tenant'],contacts:['email'],properties:['address','city'],opportunities:['deal','company','date'],expiries:['address','suite','tenant','expiry']}[kind]
 if(cols.some(k=>k!=='suite'&&k!=='tenant'&&!s[k]))return ''
 return cols.map(k=>String(s[k]||'').trim().toLowerCase().replace(/\s+/g,' ')).join('|')
}
function sfPlan(kind,existing,rows,head,map,order,old){
 const byId=new Map(),byKey=new Map(),seen=new Set(),locked=new Set(),plan=[]
 const id=s=>s.sfid?.slice(0,15)||''
 const index=(table,key,i)=>{if(key)table.set(key,table.has(key)?-1:i)}
 existing.forEach((r,i)=>{index(byId,id(r),i);index(byKey,natural(kind,r),i)})
 for(let i=head+1;i<rows.length;i++){
 const row=rows[i],line=row.line||i+1
 if(!row.some(Boolean))continue
 try{
 const p=sfPatch(row,kind,map,order,old),key=natural(kind,p),uid=id(p)
 const label=p.address||p.deal||p.name||uid||'—'
 const byRecord=byId.get(uid),byDetails=byKey.get(key)
 if(byRecord===-1||byDetails===-1&&byRecord==null||byRecord!=null&&byDetails!=null&&byDetails!==byRecord)throw Error('Ambiguous match. Review existing records')
 const idx=byRecord??byDetails,prev=existing[idx]
 if(prev&&uid&&id(prev)&&uid!==id(prev))throw Error('Matching details with different IDs')
 if(!uid&&!key)throw Error(kind==='contacts'?'Need Contact ID or email':kind==='opportunities'?'Need ID or name, company and close date':'Missing match fields or record ID')
 if(kind==='contacts'&&prev&&(!('name' in map)||!row[map.name])&&(p.first||p.last)){
 if(prev.name&&(!prev.first&&!prev.last)&&!(p.first&&p.last))throw Error('Provide a complete name for this update')
 p.name=[p.first||prev.first,p.last||prev.last].filter(Boolean).join(' ')
 }
 const init=kind==='sales'?{...blank,date:''}:kind==='leases'?{free:0,ti:0,tmi:0,bump:0,infl:0,source:''}:{}
 const next={...init,...prev,...p}
 for(const field of required[kind].split(' '))if(next[field]==null||next[field]==='')throw Error('Missing '+sfLabel(kind,field))
 if(kind==='sales')validate(spec,next)
 if(kind==='leases'){validate(leaseSpec,next);if(next.free>next.years*12)throw Error('Free rent exceeds term')}
 if(next.prob>100)throw Error('Probability exceeds 100%')
 if(uid&&seen.has(uid)||key&&locked.has(key)||prev&&seen.has(idx)){plan.push({line,label,status:'Duplicate',detail:'Repeated in file'});continue}
 if(uid)seen.add(uid);if(key)locked.add(key);if(prev)seen.add(idx)
 const changed=Object.keys(p).filter(k=>p[k]!==prev?.[k])
 plan.push({line,label,status:prev?(changed.length?'Update':'Unchanged'):'New',idx,next,detail:changed.map(k=>sfLabel(kind,k)+' '+(prev&&prev[k]!=null?prev[k]+' → ':'')+p[k]).join(' · ')})
 }catch(e){plan.push({line,label:String(row[map.address??map.name??map.deal??0]||'—'),status:'Review',detail:e.message})}
 }
 return plan
}
if(typeof module!=='undefined')module.exports={sfDate,sfNumber,sfDetect,sfMap,sfPlan,sfPatch}


function reports(){
 db.crm??={}
 const current=db
 const collection=k=>['sales','leases'].includes(k)?current[k]:(current.crm[k]??=[])
 const kinds=Object.keys(sfKinds)
 const options=kinds.map(k=>`<option value="${k}">${sfKinds[k]}</option>`).join('')
 page.innerHTML=title('Salesforce reports')+
 `<div class="signal">File import only. Records stay in this browser. Nothing is sent to Salesforce or GitHub.</div>
 <section class="panel"><h2>Import a report</h2><p>${space==='sample'?'<b>Switch to My deals above before choosing your own file.</b> ':''}Choose a Salesforce details export with one record per row. Use CSV or XLSX with CAD amounts and square feet. Include record IDs for reliable updates.</p>
 <div class="flex"><input type="file" id="sfFile" aria-label="Salesforce report" accept=".csv,.tsv,.xlsx,.txt"><button class="mini" id="sfDemo">Try sample report</button></div>
 <p id="sfMessage" role="status"></p>
 <div id="sfConfig" hidden><div class="fields">
 <label>Sheet<select id="sfSheet"></select></label><label>Report type<select id="sfKind">${options}</select></label>
 <label>Header row<select id="sfHead"></select></label><label>Numeric date order<select id="sfOrder"><option value="MDY">Month / day / year</option><option value="DMY">Day / month / year</option></select></label></div>
 <details id="mapping"><summary id="mapTitle">Column mapping</summary><div class="fields" id="sfFields"></div></details>
 <div id="preview"></div></div></section>
 <section class="panel"><div class="flex"><h2>Saved records</h2><select aria-label="View saved records" id="sfBrowse">${options}</select><input placeholder="Find a record" aria-label="Find a record" type="search" id="sfSearch"></div><div id="records"></div></section>`
 const message=el('sfMessage'),config=el('sfConfig'),preview=el('preview'),browse=el('sfBrowse')
 let sheets=[],rows=[],head=0,kind='sales',plan=[],pending=0,onlyDemo=false
 const active=()=>current===db&&message.isConnected
 function list(){
 const k=browse.value,all=collection(k),q=el('sfSearch').value.trim().toLowerCase()
 const cols=sfColumns(k).filter(c=>all.some(r=>r[c]!==undefined&&r[c]!==''))
 const matches=all.map((r,i)=>({r,i})).filter(({r})=>!q||cols.some(c=>String(r[c]??'').toLowerCase().includes(q)))
 if(k==='expiries')matches.sort((a,b)=>a.r.expiry.localeCompare(b.r.expiry))
 let pos=0
 function paint(){
 const integrated=k==='leases'||k==='sales'
 el('records').innerHTML=`<div class="flex" style="margin:12px 0"><small>${matches.length?pos+1:0}–${Math.min(matches.length,pos+50)} of ${matches.length}</small><button class="mini" id="prevRec" ${pos?'':'disabled'}>Previous</button><button class="mini" id="nextRec" ${pos+50<matches.length?'':'disabled'}>Next</button>${integrated?`<button class="link push" onclick="go(${k==='sales'?0:3})">Open register →</button>`:''}</div>`+(matches.length?table([...cols.map(c=>esc(sfLabel(k,c))),...(integrated?[]:[''])],matches.slice(pos,pos+50).map(({r,i})=>'<tr>'+cols.map(c=>'<td>'+esc(r[c]??'—')+'</td>').join('')+(integrated?'':`<td><button class="mini" data-remove="${i}">Remove</button></td>`)+'</tr>').join('')):'<p>No matching records.</p>')
 el('prevRec').onclick=()=>{pos-=50;paint()};el('nextRec').onclick=()=>{pos+=50;paint()}
 el('records').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{if(confirm('Remove this record from Bayline only?')){all.splice(Number(b.dataset.remove),1);save();list()}})
 }
 paint()
 }
 browse.onchange=list;el('sfSearch').oninput=list;list()
 function reset(){config.hidden=true;preview.innerHTML='';message.textContent='Reading report locally…';plan=[]}
 const fail=e=>{config.hidden=true;message.textContent=e.message||'Check the file and try again.'}
 async function loadSheet(){
 const seq=++pending;reset()
 try{
 const sheet=sheets[el('sfSheet').value];const data=await sheet.read()
 if(!active()||seq!==pending)return
 rows=data
 if(rows.length<2)throw Error('Select a worksheet with a header and at least one detail row.')
 const guess=sfDetect(rows)
 el('sfHead').innerHTML=rows.slice(0,100).map((r,i)=>`<option value="${i}">${r.line||i+1} · ${esc(r.filter(Boolean).slice(0,3).join(' / ').slice(0,80))}</option>`).join('')
 el('sfKind').value=guess.kind;el('sfHead').value=String(guess.row)
 config.hidden=false;message.textContent='Check the report type, date order and column assignments before importing.'
 mapping()
 }catch(e){if(seq===pending){fail(e);if(sheets.length>1){config.hidden=false;el('sfFields').innerHTML='';rows=[]}}}
 }
 function mapping(){
 kind=el('sfKind').value;head=Number(el('sfHead').value)
 if(!rows[head])return
 const headers=rows[head],map=sfMap(kind,headers)
 el('sfFields').innerHTML=sfColumns(kind).map(k=>`<label>${esc(sfLabel(kind,k))}${required[kind].split(' ').includes(k)?' *':''}<select data-key="${k}"><option value="">Ignore</option>${headers.map((h,i)=>h?`<option value="${i}" ${map[k]===i?'selected':''}>${i+1} · ${esc(h.slice(0,100))}</option>`:'').join('')}</select></label>`).join('')
 el('mapping').open=true
 previewRows()
 }
 function previewRows(){
 const map={}
 el('sfFields').querySelectorAll('select').forEach(s=>{if(s.value!=='')map[s.dataset.key]=+s.value})
 const cols=Object.values(map)
 el('mapTitle').textContent='Column mapping · '+cols.length+' assigned'
 if(!cols.length||new Set(cols).size!==cols.length){preview.textContent='Map at least one column. Use each column only once.';return}
 plan=sfPlan(kind,collection(kind),rows,head,map,el('sfOrder').value,sheets[el('sfSheet').value].old)
 const count=t=>plan.filter(p=>p.status===t).length
 let offset=0
 const extras=kind==='sales'?'Unknown door counts and site area default to zero on new sales. New sales have zero BOV weight.':kind==='leases'?'Whole-year terms only. Missing TMI, rent growth and incentives default to zero.':''
 preview.innerHTML=`<p>* Required for new records. Names can come from first and last name. Blank cells preserve existing values. ${extras}</p>
 ${stats([['New',count('New')],['Possible updates',count('Update')],['Needs review',count('Review')]])}
 <div class="flex"><select id="sfFilter" aria-label="Filter preview"><option value="">All rows</option>${['New','Update','Review','Unchanged','Duplicate'].map(t=>`<option value="${t}">${t} (${count(t)})</option>`).join('')}</select><button id="sfPrev" class="mini">Previous</button><span id="sfPos"></span><button id="sfNext" class="mini">Next</button></div>
 <div id="sfGrid"></div><p>Review, duplicate and unchanged rows are skipped. The first valid row for a repeated record wins.</p>
 <p><label><input type="checkbox" id="sfUpdate" ${count('Update')?'':'disabled'}> Apply ${count('Update')} updates to existing Bayline records</label></p>
 <div class="flex"><button class="primary" id="sfApply"></button><button onclick="backup()">Back up first</button><button id="sfCancel">Cancel</button></div>`
 function draw(){
 const show=plan.filter(p=>!el('sfFilter').value||el('sfFilter').value===p.status)
 el('sfGrid').innerHTML=table(['Row','Status','Record','Mapped values / changes'],show.slice(offset,offset+30).map(p=>`<tr><td>${p.line}</td><td>${p.status}</td><td>${esc(p.label)}</td><td>${esc(p.detail)}</td></tr>`).join(''))
 el('sfPos').textContent=(show.length?offset+1:0)+'–'+Math.min(offset+30,show.length)+' of '+show.length
 el('sfPrev').disabled=!offset;el('sfNext').disabled=offset+30>=show.length
 }
 el('sfPrev').onclick=()=>{offset-=30;draw()};el('sfNext').onclick=()=>{offset+=30;draw()};el('sfFilter').onchange=()=>{offset=0;draw()};draw()
 const btn=el('sfApply'),check=el('sfUpdate')
 function state(){
 const n=count('New')+(check.checked?count('Update'):0)
 btn.disabled=!n||onlyDemo||space==='sample'
 btn.textContent=onlyDemo?'Sample preview only':space==='sample'?'Switch to My deals and reopen the file':'Import '+n+' into My deals'
 }
 check.onchange=state;state()
 el('sfCancel').onclick=()=>reports()
 btn.onclick=()=>{
 if(!active()||space!=='mine'||onlyDemo||btn.disabled)return
 const add=count('New'),updates=check.checked?count('Update'):0
 if(updates&&!confirm('Update '+updates+' existing records and add '+add+' new records in My deals?'))return
 const records=collection(kind)
 for(const p of plan){if(p.status==='New')records.push(p.next);else if(p.status==='Update'&&check.checked)records[p.idx]=p.next}
 btn.disabled=true;save();filter={};browse.value=kind;el('sfSearch').value='';list()
 config.hidden=true;preview.innerHTML='';el('sfFile').value=''
 message.textContent=add+' added · '+updates+' updated · '+(plan.length-add-updates)+' skipped. Check the save status above.'
 plan=[];rows=[];sheets=[]
 }
 }
 async function openFile(file,demo){
 const seq=++pending;reset();onlyDemo=demo
 try{
 const result=await readReport(file)
 if(seq!==pending||!active())return
 if(!result.length)throw Error('No visible worksheets.')
 sheets=result;el('sfSheet').innerHTML=sheets.map((s,i)=>`<option value="${i}">${esc(s.name)}</option>`).join('')
 await loadSheet()
 }catch(e){if(seq===pending)fail(e)}
 }
 el('sfFile').onchange=e=>{if(e.target.files[0])openFile(e.target.files[0],false)}
 el('sfDemo').onclick=()=>{el('sfFile').value='';openFile(new File(['Property Address,City,Sale Date,Sale Price,Building Size (SF),Clear Height,Buyer\n33 Example Rd,Markham,2026-06-20,"$12,000,000","45,000",24,Demo Inc\n33 Example Rd,Markham,2026-06-20,12000000,45000,24,Demo Inc\n55 Sample Dr,Pickering,2026-07-21,14500000,50000,,Sample Co'],'Example.csv'),true)}
 el('sfSheet').onchange=loadSheet;el('sfKind').onchange=mapping;el('sfHead').onchange=mapping
 el('sfOrder').onchange=()=>{if(rows.length)previewRows()};el('sfFields').onchange=previewRows
}

