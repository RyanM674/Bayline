
const reportFields={client:'Prepared for',author:'Broker / team',location:'Location and highway access',market:'Market overview and sources',competition:'Competing listings and positioning',targets:'Target purchasers',experience:'Relevant transaction experience',fees:'Proposed fees and scope',next:'Next steps'}
function setupReport(){
 const first=el('subject').closest('.split')
 first.insertAdjacentHTML('beforebegin',`<div class="flex"><select id="profiles" aria-label="Saved valuations"><option value="">Saved valuations</option></select><button class="mini" id="snapshot">Save a copy</button><button class="mini" id="newSubject">New valuation</button></div>`)
 first.insertAdjacentHTML('afterend','<div id="analysis"></div>')
 const report=db.report
 db.profiles??=[]
 const fill=()=>{
 el('profiles').innerHTML='<option value="">Saved valuations ('+db.profiles.length+')</option>'+db.profiles.map((p,i)=>`<option value="${i}">${esc(p.subject.address)} · ${esc(p.subject.date)} #${i+1}</option>`).join('')
 }
 fill()
 el('snapshot').onclick=()=>{
 if(!updateBov(false)||!value(db.subject,db.sales))return alert('Complete the subject and weight your comparables first.')
 db.profiles.push(structuredClone({subject:db.subject,report,notes:db.notes,sales:db.sales.filter(s=>s.weight>0)}));fill();save()
 }
 el('profiles').onchange=e=>{
 if(e.target.value==='')return
 const p=db.profiles[Number(e.target.value)]
 if(!confirm('Load this copy using current sale details? The active draft and weights will be replaced.'))return fill()
 Object.assign(db,structuredClone({subject:p.subject,report:p.report,notes:p.notes}))
 let matched=0
 db.sales.forEach(s=>{const prev=p.sales.find(r=>recordId(s)===recordId(r));if(prev)matched++;s.weight=prev?.weight||0})
 save();go(1);if(matched<p.sales.length)alert('Some saved sales are missing. Check the weights.')
 }
 el('newSubject').onclick=()=>{
 if(!confirm('Clear the current subject, narrative and weights? Save a copy first if needed.'))return
 db.subject=seed(false).subject;db.notes={};db.report={};db.sales.forEach(s=>s.weight=0);save();go(1)
 }
 page.insertAdjacentHTML('beforeend',`<section class="panel"><h2>Presentation details</h2><p>Attach permitted photos and branding. Leave optional sections empty to omit them. The deck uses editable text with a clean white layout.</p><div class="cols" id="photos"></div><div id="outline"></div><div class="fields">${Object.entries(reportFields).map(([k,name])=>`<label>${name}<textarea rows="${['client','author'].includes(k)?1:4}" maxlength="${['client','author'].includes(k)?80:450}" id="report-${k}">${esc(report[k])}</textarea></label>`).join('')}</div><button class="primary" onclick="el('ppt').click()">Export valuation to PowerPoint</button></section>`)
 for(const k in reportFields)el('report-'+k).oninput=e=>{report[k]=e.target.value;save()}
 imageFields('photos',report,['photo','aerial','logo'],k=>{if(k==='aerial')report.points=[];save();outlineEditor()})
 outlineEditor()
}
function outlineEditor(){
 const r=db.report,b=el('outline')
 b.innerHTML='';if(!isImage(r.aerial))return
 b.innerHTML='<p>Tap corners of the property on the aerial. The red boundary closes at three points.</p><canvas id="trace" style="width:100%;max-width:740px;display:block;cursor:crosshair"></canvas><button id="undo" class="mini">Undo corner</button> <button id="empty" class="mini">Clear boundary</button>'
 const img=new Image(),canvas=el('trace')
 r.points??=[]
 const draw=()=>{canvas.width=img.width;canvas.height=img.height;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);ctx.strokeStyle='#cf2929';ctx.lineWidth=Math.max(3,img.width/300);ctx.beginPath();for(const [x,y] of r.points)ctx.lineTo(x*img.width,y*img.height);if(r.points.length>=3)ctx.closePath();ctx.stroke()
 ctx.fillStyle='#cf2929';for(const [x,y] of r.points){ctx.beginPath();ctx.arc(x*img.width,y*img.height,ctx.lineWidth,0,Math.PI*2);ctx.fill()}}
 img.onload=draw;img.src=r.aerial
 canvas.onclick=e=>{const rect=canvas.getBoundingClientRect();r.points.push([(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height]);draw();save()}
 el('undo').onclick=()=>{r.points.pop();draw();save()};el('empty').onclick=()=>{r.points=[];draw();save()}
}
function reviewValue(a,v){
 const holder=el('analysis')
 holder.innerHTML=`<section class="panel"><h2>Pricing scenarios</h2><div class="grid3 scenarios">${[['Lower range',v.low],['Indicated midpoint',v.base],['Proposed ask',v.ask]].map(([k,x])=>`<div><small>${k}</small><b>${cash(x)}</b><small> ${cash(x/a.area,2)} / sf incl. land</small></div>`).join('')}</div>
 <details open><summary>Valuation adjustment grid</summary>${matrix(v.chosen)}</details>
 <details><summary>Comparable commentary</summary>${v.chosen.map(s=>'<h3>'+esc(s.address)+'</h3><p>'+esc(compareText(a,s))+'</p>').join('')}</details></section>`
}
