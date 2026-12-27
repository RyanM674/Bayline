
const navigation=[
 ['sales','Sales','M3 21V5h12v16M15 10h6v11M7 9h4M7 13h4M7 17h4M2 21h20'],
 ['bov','Valuation','M4 3h16v18H4zM8 17v-4m4 4V7m4 10v-7'],
 ['capacity','Warehouse','M2 21V8l10-5 10 5v13H2M6 21V11h12v10M6 14h12M6 17h12'],
 ['leases','Leases','M6 3h12v18H6zM9 8h6M9 12h6M9 16h3'],
 ['calculators','Calculators','M5 2h14v20H5zM8 6h8M8 11h1m3 0h1m3 0h1M8 16h1m3 0h1m3 0h1'],
 ['overview','Overview','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
 ['salesforce','Salesforce','M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6']
]
const leaseSpec={address:spec.address,city:spec.city,date:['Lease date','date'],area:spec.area,clear:spec.clear,net:['Net $/sf/year',0],tmi:['TMI $/sf/year',0],years:['Years',1,50,1],bump:['Net increase (%)',0,100],infl:['TMI growth (%)',0,100],free:['Free base months',0,600,1],ti:['TI allowance $/sf',0],source:spec.source}
const recordId=s=>[s.address,s.city,s.date].join('|').toLowerCase().replace(/[\s.,-]+/g,'')
let storeDB,saving=0,saleView='List',currentMap,showRoads=false
function upgrade(d,demo){
 const initial=!d.version
 d.version=3
 d.sales=d.sales.map((s,i)=>({...defaults,...s}))
 d.subject={...defaults,...d.subject}
 if(demo&&initial){
 const coords=[[43.777,-79.246],[43.826,-79.326],[43.802,-79.191],[43.837,-79.079],[43.851,-79.287]]
 d.sales.forEach((s,i)=>{if(s.source==='Fictional example'&&s.lat===''&&coords[i])[s.lat,s.lon]=coords[i]})
 if(d.subject.address==='18 Example Court'&&d.subject.lat===''){d.subject.lat=43.786;d.subject.lon=-79.23}
 }
 d.layouts=d.layouts.map(s=>({...rackExtras,...s}))
 d.report??={}
 d.target??=3000
 d.leases??=demo?[{address:'30 Sample Way',city:'Scarborough',date:'2026-07-01',area:44000,clear:24,net:16.5,tmi:4,years:5,bump:3,infl:3,free:2,ti:3,source:'Fictional example'}]:[]
 return d
}
function save(){
 volatile[space]=db
 const n=++saving
 const status=t=>{if(n===saving)el('status').textContent=t}
 if(storeDB){
 try{const tx=storeDB.transaction('work','readwrite');tx.objectStore('work').put(db,space)
 tx.oncomplete=()=>status('Saved on this device only')
 tx.onabort=()=>status('Save failed · Download a backup now')
 return}catch{status('Save failed · Download a backup now');return}
 }
 try{localStorage.setItem(key+space,JSON.stringify(db));status('Saved in this browser only')}
 catch{status('Temporary session · Back up now')}
}
async function startStudio(){
 el('nav').innerHTML=[5,0,3,1,2,4,6].map(i=>{
 const [slug,name,path]=navigation[i]
 return `<button id="nav${i}" onclick="go(${i})"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>${name}</button>`
 }).join('')
 el('space').disabled=true
 try{
 storeDB=await new Promise((resolve,reject)=>{const req=indexedDB.open('bayline3',1);req.onupgradeneeded=()=>req.result.createObjectStore('work');req.onsuccess=()=>resolve(req.result);req.onerror=reject})
 }catch{}
 for(const id of ['sample','mine']){
 let src
 if(storeDB)src=await new Promise((resolve,reject)=>{const q=storeDB.transaction('work').objectStore('work').get(id);q.onsuccess=()=>resolve(q.result);q.onerror=reject})
 if(!src)try{src=JSON.parse(localStorage.getItem(key+id))}catch{}
 volatile[id]=upgrade(src||seed(id==='sample'),id==='sample')
 }
 const route=()=>{const index=navigation.findIndex(n=>n[0]===location.hash.slice(1));return index<0?5:index}
 mode=route()
 const switchSpace=()=>{showRoads=false;space=el('space').value;db=volatile[space];filter={};saleView='List';save();go(mode)}
 el('space').disabled=false;el('space').onchange=switchSpace
 switchSpace()
 window.onhashchange=()=>go(route())
 el('restore').onchange=async e=>{
 try{
 const raw=JSON.parse(await e.target.files[0].text())
 if(raw.workspace&&raw.workspace!==space)throw Error('Switch to the matching workspace.')
 const d=upgrade(raw,space==='sample')
 if(!Array.isArray(d.profiles||[]))throw Error('Invalid saved valuations')
 for(const profile of d.profiles||[]){validate(subjectSpec,profile.subject,subjectKeys);profile.sales.forEach(s=>validate(spec,s));if(!profile.report||!profile.notes)throw Error('Invalid report')}
 if(!d.subject.address)d.subject=seed(false).subject
 if(!Array.isArray(d.leases)||d.layouts.length!==2||!d.notes||!Number.isInteger(d.target)||d.target<1)throw Error('Invalid backup')
 d.sales.forEach(s=>validate(spec,s));d.leases.forEach(l=>validate(leaseSpec,l));d.layouts.forEach(s=>{validate(rackSpec,s);if(s.columnX&&s.columnX<5||s.columnY&&s.columnY<5||s.columnX&&s.width*s.depth>2500000)throw Error('Check column spacing.')})
 if(d.subject.address)validate(subjectSpec,d.subject,subjectKeys)
 if(confirm('Replace the current workspace with these records?')){db=d;filter={};save();go(mode)}
 }catch(err){alert('Restore failed. '+err.message)}finally{e.target.value=''}
 }
}
function go(i){
 if(!db)return
 if(currentMap){currentMap.remove();currentMap=null}
 if(i!==mode)showRoads=false
 mode=i
 history.replaceState(null,'','#'+navigation[i][0])
 navigation.forEach((n,k)=>el('nav'+k).classList.toggle('on',i===k))
 ;[salesPage,bovPage,capacity,leases,()=>page.innerHTML='<iframe title="Financial calculators" src="calculators.html" style="width:100%;height:82vh;border:0"></iframe>',overview,reports][i]()
 window.scrollTo(0,0)
}
function overview(){
 const a=db.subject,v=a.area?value(a,db.sales):null
 const rates=db.sales.map(adjusted).sort((a,b)=>a-b),n=rates.length
 page.innerHTML=title('Portfolio overview','<button onclick="go(1)">Build a BOV</button><button class="primary" onclick="go(0);edit()">＋ Add sale</button>')+
 (space==='sample'?'<div class="signal">You’re exploring fictional transactions. Switch to <b>My deals</b> above for your own records.</div>':'')+
 stats([['Closed sales',n],['Median adjusted $/sf',n?cash((rates[Math.floor(n/2)]+rates[Math.floor((n-1)/2)])/2,2):'—'],['Lease comparables',db.leases.length]])+
 `<div class="cols"><section class="panel"><div class="flex"><h2>Adjusted sale prices</h2><button class="push link" onclick="go(0)">Sales register →</button></div><p>Most recent sales · CAD per sf</p>${[...db.sales].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6).map(s=>`<button class="link chartrow" style="width:100%" onclick="go(0);edit(${db.sales.indexOf(s)})"><span>${esc(s.address)}</span><div><i style="width:${adjusted(s)/rates[n-1]*100}%"></i></div><b>${cash(adjusted(s))}</b></button>`).join('')||'Add a sale or import a CSV to start.'}</section><section class="panel dark"><small>Current valuation · ${esc(a.date)}</small><h2 style="margin:14px 0">${esc(a.address||'Set a subject property')}</h2><div class="big">${v?cash(v.base):'—'}</div><p>${v?v.chosen.length+' weighted sales · '+cash(v.rate,2)+' per sf before excess land':'Add a subject and assign comparable weights.'}</p><button onclick="go(1)">Open valuation →</button></section></div>
 <section class="panel"><div class="flex"><h2>Warehouse comparison</h2><button class="link push" onclick="go(2)">Model capacity →</button></div><p>Target of ${num(db.target)} usable pallet positions</p>${table(['Facility','Area','Clear','Usable','Surplus / shortfall','Annual / position'],db.layouts.map((s,i)=>{const o=scheme(s);return `<tr><td>${i?'B':'A'} · ${esc(s.system)}</td><td>${num(s.width*s.depth)} sf</td><td>${s.clear}′</td><td>${num(o.usable)}</td><td>${num(o.usable-db.target)}</td><td>${o.unit==null?'—':cash(o.unit,2)}</td></tr>`}).join(''))}</section>`
}
function groupSale(obj){
 return [['Property','address city date price area clear docks drive site outside type dom lat lon'],['Transaction & history','buyer seller ask priceHistory'],['Building details','side401 possession power officePct trailer environment'],['Land & adjustments','excess land adjust '+Object.keys(components).join(' ')+' weight source']].map(([title,list])=>'<h3>'+title+'</h3>'+fields(spec,obj,'s',list.split(' '))).join('')
}
function setupSales(options){
 const filters=el('filters'),box=filters.parentNode
 const bar=document.createElement('div');bar.className='searchbar'
 for(const k of ['q','type','sort'])bar.append(el('f'+k).parentNode)
 bar.insertAdjacentHTML('beforeend','<button onclick="el(\'filters\').hidden=!el(\'filters\').hidden">More filters</button><div id="switch" class="toggle"></div>')
 box.insertBefore(bar,filters);filters.hidden=!Object.keys(filter).some(k=>filter[k]&&filter[k]!=='All'&&!['q','type','sort'].includes(k))
}
function renderSales(rows){
 el('switch').innerHTML=['List','Map','Adjustments'].map(v=>`<button class="${saleView===v?'selected':''}" onclick="saleView='${v}';showSales()">${v}</button>`).join('')
 if(currentMap){currentMap.remove();currentMap=null}
 if(saleView==='Map')return mapSales(rows)
 if(saleView==='Adjustments'){el('list').innerHTML=matrix(rows);return}
 el('list').querySelectorAll('tbody tr').forEach((tr,i)=>{
 const s=rows[i];if(isImage(s.photo))tr.cells[0].insertAdjacentHTML('afterbegin',`<img class="thumb" alt="" src="${s.photo}"><br>`)
 tr.insertAdjacentHTML('beforeend',`<td>${esc(s.buyer||'—')}</td><td>${esc(s.seller||'—')}</td><td>${s.ask?cash(s.ask):'—'}</td><td>${s.ask?((s.price/s.ask-1)*100).toFixed(1)+'%':'—'}</td>`)
 })
 el('list').querySelector('thead tr')?.insertAdjacentHTML('beforeend','<th>Buyer name</th><th>Seller</th><th>Original ask</th><th>vs. ask</th>')
}
function mapSales(rows){
 const points=[db.subject,...rows].filter(s=>s.lat!==''&&s.lon!==''&&s.address)
 el('list').innerHTML=`<p>${points.length} locations including any mapped subject. Enter latitude and longitude to add pins. Click a pin for details.</p><div id="map" class="mapbox"></div><p><button class="mini" id="roads">${showRoads?'Hide':'Show'} street map</button> <small>Optional street tiles share the viewed area with OpenStreetMap. Grid mode stays local.</small></p><div id="locations"></div>`
 const map=currentMap=L.map('map',{scrollWheelZoom:false,attributionControl:true,maxZoom:19})
 map.attributionControl.setPrefix(false)
 if(showRoads)L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',maxZoom:19}).addTo(map).once('tileerror',()=>{if(el('roads'))el('roads').textContent='Tiles unavailable · Return to grid'})
 el('roads').onclick=()=>{showRoads=!showRoads;showSales()}
 const coords=points.map(s=>[s.lat,s.lon])
 if(coords.length)map.fitBounds(coords,{padding:[38,38],maxZoom:15});else map.setView([43.8,-79.25],10)
 L.control.scale({imperial:false}).addTo(map)
 points.forEach((s,i)=>{
 const sub=s===db.subject,tag=sub?'S':rows.indexOf(s)+1
 const marker=L.marker(coords[i],{icon:L.divIcon({className:'mapbadge'+(sub?' subject':''),iconSize:[30,30],html:String(tag)})}).addTo(map)
 marker.bindPopup(`<b>${esc(s.address)}</b><br>${esc(s.city)} · ${num(s.area)} sf<br>${sub?'Subject':cash(adjusted(s),2)+' / sf adjusted'}`)
 const b=document.createElement('button');b.className='mini';b.textContent=tag+' · '+s.address;b.onclick=()=>{map.panTo(coords[i]);marker.openPopup()};el('locations').append(b)
 })
}
function matrix(rows){
 return '<p>Signed changes in CAD per sf, applied after the land deduction and percentage adjustment. Edit signed adjustments below. Changes apply to this sale across valuations.</p>'+table(['Sale','Raw','Land','Other % impact',...Object.values(components),'Adjusted'],rows.map(s=>{
 const r=bridge(s);return `<tr><td><button class="link" onclick="go(0);edit(${db.sales.indexOf(s)})">${esc(s.address)}</button></td>${[r.raw,r.land,r.pct,...Object.keys(components).map(k=>s[k]),r.rate].map((x,i)=>i>=3&&i<9?'<td><input class="weight" type="number" required step="any" min="-5000" max="5000" aria-label="'+esc(s.address)+' '+Object.values(components)[i-3]+'" value="'+x+'" onchange="changeAdj(this,'+db.sales.indexOf(s)+','+(i-3)+')"></td>':'<td>'+cash(x,2)+'</td>').join('')}</tr>`
 }).join(''))
}
function leases(){
 page.innerHTML=title('Lease comparables','<button onclick="leaseCSV()">Export CSV</button><button class="primary" onclick="leaseEdit()">＋ Add lease</button>')+
 '<section class="panel"><input type="search" placeholder="Address or city" aria-label="Search leases" id="leaseQ"><div id="leaseResults"></div><p>Effective net rent is straight-line net rent less free base rent and tenant improvements. Occupancy cost includes escalating TMI. No discounting or commissions.</p></section>'
 const draw=()=>{const rows=db.leases.filter(l=>(l.address+' '+l.city).toLowerCase().includes(el('leaseQ').value.toLowerCase()))
 el('leaseResults').innerHTML=stats([['Matches',rows.length],['Leased area',num(rows.reduce((t,x)=>t+x.area,0))+' sf'],['Area-weighted effective / sf',rows.length?cash(rows.reduce((t,x)=>t+leaseCost(x).effective*x.area,0)/rows.reduce((t,x)=>t+x.area,0),2):'—']])+table(['Property','Lease date','Area','Clear','Net / sf','Term','Free','Effective / sf','Avg annual cost'],rows.map(l=>`<tr><td><button class="link" onclick="leaseEdit(${db.leases.indexOf(l)})">${esc(l.address)}</button><small>${esc(l.city)}</small></td><td>${l.date}</td><td>${num(l.area)}</td><td>${l.clear}′</td><td>${cash(l.net,2)}</td><td>${l.years} yr</td><td>${l.free} mo</td><td>${cash(leaseCost(l).effective,2)}</td><td>${cash(leaseCost(l).annual)}</td></tr>`).join(''))}
 el('leaseQ').oninput=draw;draw()
}
function leaseEdit(i=-1){
 modal.innerHTML='<form id="leaseForm"><h2>Lease details</h2>'+fields(leaseSpec,db.leases[i]||{date:today(),years:5,bump:3,infl:3,free:0,ti:0},'l')+'<p class="warn" id="leaseError"></p><button class="primary">Save lease</button> <button type="button" onclick="modal.close()">Cancel</button>'+(i>=0?'<button type="button" id="removeLease">Delete</button>':'')+'</form>'
 modal.showModal()
 if(i>=0)el('removeLease').onclick=()=>{if(confirm('Delete lease?')){db.leases.splice(i,1);save();modal.close();leases()}}
 el('leaseForm').onsubmit=e=>{e.preventDefault();try{const l=read(leaseSpec,'l');if(l.free>l.years*12)throw Error('Free months exceed the term.');db.leases[i<0?db.leases.length:i]={...db.leases[i],...l};save();modal.close();leases()}catch(e){el('leaseError').textContent=e.message}}
}
function leaseCSV(){
 const keys=Object.keys(leaseSpec)
 const row=a=>a.map(x=>'"'+String(x).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')
 dl([row([...keys,'effectivePSF','avgAnnual']),...db.leases.map(l=>row([...keys.map(k=>l[k]),leaseCost(l).effective,leaseCost(l).annual]))].join('\r\n'),'Leases.csv','text/csv')
}


const isImage=v=>typeof v==='string'&&/^data:image\/(?:jpeg|png);base64,[\w+/=]+$/.test(v)
async function canvasFile(file,limit=1600){
 const pic=await createImageBitmap(file)
 const c=document.createElement('canvas'),scale=Math.min(1,limit/Math.max(pic.width,pic.height))
 c.width=pic.width*scale;c.height=pic.height*scale
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(pic,0,0,c.width,c.height);pic.close();return c
}
function imageFields(id,media,keys,change=()=>{}){
 const parent=el(id)
 for(const key of keys){
 const box=document.createElement('div');box.className='imagebox'
 parent.append(box)
 const paint=()=>{
 box.innerHTML=`<label>${{photo:'Property photo',aerial:'Aerial',logo:'Authorized logo',plan:'Floor plan underlay'}[key]}<input type="file" accept="image/jpeg,image/png"></label>`+(isImage(media[key])?`<img src="${media[key]}" alt="Uploaded ${key}"><button class="mini" type="button">Remove</button>`:'')
 box.querySelector('input').onchange=async e=>{try{const canvas=await canvasFile(e.target.files[0]);media[key]=canvas.toDataURL('image/jpeg',.87);paint();change(key)}catch{alert('Choose a JPEG or PNG image.')}}
 const remove=box.querySelector('button');if(remove)remove.onclick=()=>{delete media[key];paint();change(key)}
 };paint()
 }
}
async function readFlyer(file,review){
 if(/\.txt$/i.test(file.name))return file.text()
 let worker,doc
 const ocr=async c=>{
 if(!worker){
 if(!window.Tesseract)await new Promise((res,rej)=>{const script=document.createElement('script');script.src='vendor/tesseract.min.js';script.onload=res;script.onerror=rej;document.head.append(script)})
 const dir=new URL('./vendor/',location.href).href
 worker=await Tesseract.createWorker('eng',1,{workerPath:dir+'worker.min.js',workerBlobURL:false,corePath:dir+'tesseract-core-lstm.js',langPath:dir.slice(0,-1),gzip:false,cacheMethod:'none',logger:e=>{review.textContent='Local OCR · '+e.status+' '+Math.round(e.progress*100)+'%'}})
 }
 return (await worker.recognize(c)).data.text
 }
 try{
 if(!/\.pdf$/i.test(file.name))return await ocr(await canvasFile(file,2500))
 const pdf=await import('./vendor/pdf.min.mjs');pdf.GlobalWorkerOptions.workerSrc='./vendor/pdf.worker.min.mjs'
 doc=await pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise
 let text=''
 for(let p=1;p<=Math.min(doc.numPages,15);p++){
 if(!review.isConnected)break
 const pg=await doc.getPage(p);let body=(await pg.getTextContent()).items.map(t=>t.str).join(' ')
 if(body.trim().length<60){
 const c=document.createElement('canvas'),v=pg.getViewport({scale:1}),viewport=pg.getViewport({scale:Math.min(2.5,2300/Math.max(v.width,v.height))})
 c.width=viewport.width;c.height=viewport.height
 await pg.render({canvasContext:c.getContext('2d'),viewport}).promise
 body+='\n'+await ocr(c)
 }
 text+=body+'\n'
 }
 return text.trim()
 }finally{if(worker)await worker.terminate();if(doc)await doc.destroy()}
}


function changeAdj(input,index,col){
 const s=db.sales[index],k=Object.keys(components)[col],next=input.valueAsNumber
 if(!input.checkValidity()||adjusted({...s,[k]:next})<=0){input.value=s[k];alert('Enter an adjustment between −5000 and 5000 that leaves a positive adjusted rate.');return}
 const pos=input.closest('.scroll').scrollLeft
 s[k]=next;save()
 if(mode===1)updateBov(true);else showSales()
 const scroller=el(mode===1?'analysis':'list').querySelector('.scroll')
 if(scroller)scroller.scrollLeft=pos
}
