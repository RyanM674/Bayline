
const rackExtras={system:'Selective',office:0,columnX:0,columnY:0,pad:2,stack:2,move:0,install:0,extra:0,doors:4,fork:'Custom',useType:'Ambient'}
Object.assign(rackSpec,{
 system:['Storage system',['Selective','Double deep','Floor stack']],office:['Office / other excluded sf',0,25000000],columnX:['Column spacing across (ft)',0,5000],columnY:['Column spacing deep (ft)',0,5000],pad:['Column exclusion width (ft)',0,30],stack:['Stack limit (layers)',1,40,1],
 move:['Moving cost ($)',0],install:['Install per gross position ($)',0],extra:['Extra annual expenses ($)',0],doors:['Dock doors',0,150,1],fork:['Aisle preset',['Custom','Standard · 12 ft','Narrow · 9 ft','VNA · 6 ft']],useType:['Storage use',['Ambient','Refrigerated','Mezzanine on site']]
})
let view3d=false,spin=32
function capacity(){
 page.innerHTML=title('Warehouse capacity','<button onclick="window.print()">Print report</button><button class="primary" onclick="exportCapacity()">Export CSV</button>')+
 `<section class="panel flex"><label>Required usable pallets &nbsp;<input id="target" type="number" min="1" max="10000000" required step="1" style="width:128px" value="${db.target}"></label><div class="push toggle"><button id="planView">Floor plan</button><button id="isoView">3D racks</button></div><label id="rotation" hidden>Rotate <input type="range" id="angle" min="-180" max="180" value="${spin}"></label></section>
 <div id="compare"></div><div class="cols">${[0,1].map(i=>`<section class="panel"><div class="flex"><h2>Warehouse ${i?'B':'A'}</h2><small class="push" id="size${i}"></small></div><canvas width="960" height="560" class="viz" id="viz${i}"></canvas><div id="info${i}"></div></section>`).join('')}</div>
 <section class="panel"><h2>Required footprint</h2><p>Minimum length at the entered width, configuration and utilization, including office and staging.</p><div id="reverse"></div></section>
 <div id="layoutForms" class="cols">${db.layouts.map((s,i)=>`<section class="panel"><h2>Warehouse ${i?'B':'A'} assumptions</h2><div id="rack${i}">${fields(rackSpec,s,'r'+i,'width depth clear cost system useType fork aisle use doors'.split(' '))}
 <details open><summary>Racks and pallet loads</summary>${fields(rackSpec,s,'r'+i,'rack gap bay pallets load beam top stack'.split(' '))}<small>For floor stacking, rack depth is the slot pitch in both directions. Each side holds one pallet per slot per layer. Aisle presets are illustrative.</small></details>
 <details open><summary>Staging, columns and office</summary>${fields(rackSpec,s,'r'+i,'front back side office columnX columnY pad'.split(' '))}<small>Leave both spacings at zero for no columns. Columns start one spacing from the rear and left walls. Office area is modeled as a full-width strip. Include mezzanine obstructions in exclusions.</small></details>
 <details><summary>Occupancy and one-time costs</summary>${fields(rackSpec,s,'r'+i,'install move extra'.split(' '))}<small>Include cooling, maintenance and other annual costs outside gross rent. No automatic temperature or mezzanine adjustment.</small></details></div><details><summary>Overlay a measured plan</summary><div id="plan${i}"></div><small>Use a cropped rectangular floor plan, docks at bottom. The image is stretched to your dimensions. Type measurements manually.</small></details></section>`).join('')}</div>
 <section class="panel"><h2>Model limits</h2><p>Each module pairs two rack faces with a working aisle and a gap. Gross positions exclude bays intersecting the column buffer. Usable positions include the utilization allowance. Door symbols are illustrative. Set staging depths separately. Columns in aisles, egress, rack loads, fire protection, mezzanines and truck movements require site-specific review.</p></section>`
 for(let i=0;i<2;i++){
 const media={plan:db.layouts[i].plan}
 imageFields('plan'+i,media,['plan'],()=>{db.layouts[i].plan=media.plan||'';draw()})
 el('rack'+i).oninput=e=>{
 const p='r'+i,kind=el(p+'fork')
 if(e.target===kind&&kind.selectedIndex)el(p+'aisle').value=[0,12,9,6][kind.selectedIndex]
 if(e.target===el(p+'aisle'))kind.value='Custom'
 draw()
 }
 }
 el('target').oninput=draw
 el('planView').onclick=()=>{view3d=false;draw()}
 el('isoView').onclick=()=>{view3d=true;draw()}
 el('angle').oninput=e=>{spin=+e.target.value;draw(false)}
 draw()
}
function draw(persist=true){
 const out=el('compare')
 try{
 if(!el('target').checkValidity())throw Error('Enter a whole pallet target from 1 to 10,000,000.')
 const sets=[0,1].map(i=>({...read(rackSpec,'r'+i),plan:db.layouts[i].plan||''}))
 for(const s of sets){
 if((s.columnX&&s.columnX<5)||(s.columnY&&s.columnY<5)||!!s.columnX!==!!s.columnY)throw Error('Enter both column spacings, at least 5 ft, or set both to zero.')
 if(s.front+s.back+s.office/s.width>=s.depth||s.side*2>=s.width)throw Error('Allow some clear floor area after staging, office and setbacks.')
 if(s.rack<1||s.bay<1||s.columnX&&s.width*s.depth>2500000)throw Error('Divide very large warehouses into smaller zones for column modelling.')
 }
 db.layouts=sets;db.target=+el('target').value;if(persist)save()
 el('rotation').hidden=!view3d;el('planView').classList.toggle('selected',!view3d);el('isoView').classList.toggle('selected',view3d)
 const results=sets.map(s=>scheme(s)),[a,b]=results
 out.innerHTML=stats([['A · annual / position',a.unit==null?'—':cash(a.unit,2)],['B · annual / position',b.unit==null?'—':cash(b.unit,2)],['B less A · positions',num(b.usable-a.usable)]])+
 '<p class="signal">'+(a.annual===b.annual?'Both have equal recurring cost.':(a.annual<b.annual?'A':'B')+' costs '+cash(Math.abs(a.annual-b.annual))+' less annually.')+' '+(Math.min(a.usable,b.usable)>=db.target?'Both meet your target.':Math.max(a.usable,b.usable)<db.target?'Neither meets your target.':'Only '+(a.usable>=db.target?'A':'B')+' meets your target.')+'</p>'
 const rows=[]
 sets.forEach((s,i)=>{
 const o=results[i],req=reverse(s,db.target)
 el('size'+i).textContent=num(s.width*s.depth)+' sf · '+s.clear+' ft clear'
 el('info'+i).innerHTML=`<div class="rackdata">${[['Usable',num(o.usable)],['Gross',num(o.count)],['Target gap',num(o.usable-db.target)],['Annual',cash(o.annual)],['One-time',cash(o.setup)],['Monthly / slot',o.unit==null?'—':cash(o.unit/12,2)]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')}</div><small>${o.modules} aisles · ${o.bays} bays / face · ${o.levels} levels · ${o.blocked.size} blocked face bays<br>${cash(o.annual/(s.width*s.depth*s.clear),3)} / gross cubic ft annually</small>`
 paintModel(el('viz'+i),s,o,i)
 rows.push(`<tr><td>${i?'B':'A'} · ${esc(s.system)}</td><td>${num(s.width)} ft</td><td>${req?num(Math.ceil(req.depth*10-1e-5)/10)+' ft':'—'}</td><td>${req?num(Math.ceil(req.area-1e-5))+' sf':'No fit ≤ 5,000 ft'}</td><td>${req?num(req.available):'—'}</td></tr>`)
 })
 el('reverse').innerHTML=table(['Configuration','Fixed width','Min. depth','Min. area','Usable slots'],rows.join(''))
 }catch(e){out.innerHTML='<div class="warn">'+esc(e.message)+'</div>';el('reverse').textContent='Check assumptions below.';for(let i=0;i<2;i++){el('info'+i).innerHTML=el('size'+i).innerHTML='';el('viz'+i).width=960}}
}
function exportCapacity(){
 if(el('compare').querySelector('.warn'))return alert('Check assumptions first.')
 const lines=['Metric,A,B',...Object.keys(rackSpec).map(k=>rackSpec[k][0]+','+db.layouts.map(s=>s[k]).join(',')),'Target,'+db.target+','+db.target]
 for(const k of ['count','usable','levels','modules','annual','unit','setup'])lines.push(k+','+db.layouts.map(s=>scheme(s)[k]??'').join(','))
 lines.push('Minimum area sf,'+db.layouts.map(s=>reverse(s,db.target)?.area??'').join(','))
 dl(lines.join('\r\n'),'Bayline-capacity.csv','text/csv')
}
function paintModel(c,s,o,index){
 const ctx=c.getContext('2d'),W=c.width,H=c.height
 const rad=spin*Math.PI/180,co=Math.cos(rad),si=Math.sin(rad)
 const w=s.width,d=s.depth,z=s.clear
 const scale=Math.min((W-100)/(view3d?Math.abs(w*co)+Math.abs(d*si):w),(H-110)/(view3d?.51*(Math.abs(w*si)+Math.abs(d*co))+z:d))
 const xy=(x,y,h)=>{x-=w/2;y-=d/2;return [W/2+scale*(view3d?x*co-y*si:x),H/2-6+scale*(view3d?(x*si+y*co)*.51+z/2-h:y)]}
 const poly=(points,color,line)=>{ctx.beginPath();for(const p of points)ctx.lineTo(...p);ctx.closePath();ctx.fillStyle=color;ctx.fill();if(line){ctx.strokeStyle=line;ctx.lineWidth=1;ctx.stroke()}}
 const panel=(x,y,a,b,h,col,line)=>poly([[x,y],[x+a,y],[x+a,y+b],[x,y+b]].map(t=>xy(...t,h)),col,line)
 const token=c.generation=(c.generation||0)+1
 const render=pic=>{
 if(c.generation!==token)return
 ctx.clearRect(0,0,W,H)
 panel(0,0,w,d,0,'#dae4e9','#618294')
 if(pic){ctx.globalAlpha=.55;ctx.drawImage(pic,...xy(0,0,0),w*scale,d*scale);ctx.globalAlpha=1}
 panel(0,d-o.office-s.front,w,s.front,0,'#f1d99fcc');panel(0,d-o.office,w,o.office,0,'#acbdcc')
 for(let j=0;j<s.doors;j++)panel((j+.14)*w/s.doors,d-Math.min(d,2),.72*w/s.doors,Math.min(d,2),0,'#1c3d50')
 if(s.columnX)for(let x=s.columnX;x<w;x+=s.columnX)for(let y=s.columnY;y<d;y+=s.columnY)panel(x-s.pad/2,y-s.pad/2,s.pad,s.pad,0,'#8d492e')
 const racks=[],base=index?'#5287a9':'#22806d',light=index?'#8ebad6':'#75c3ac',dark=index?'#315975':'#155548'
 const step=Math.max(1,Math.ceil(o.modules*o.bays/1800))
 for(let i=0;i<o.modules;i++)for(let j=0;j<2;j++){
 const a=s.rack*o.deep,x=s.side+i*o.moduleWidth+j*(a+s.aisle)
 for(let b=0;b<o.bays;b+=step){
 const y=s.back+b*o.pitch,len=Math.min(step,o.bays-b)*o.pitch
 if(!o.levels||o.blocked.has(i+':'+j+':'+b))continue
 if(!view3d)panel(x,y,a,len,0,base,'#e9f6f3')
 else racks.push({x,y,a,len,order:(x+a/2)*si+(y+len/2)*co})
 }
 }
 for(const {x,y,a,len} of racks.sort((a,b)=>a.order-b.order)){
 const t=Math.min(18,o.levels),maxH=o.levels*s.load+(o.levels-1)*(s.system==='Floor stack'?0:s.beam)
 for(let l=0;l<t;l++){
 const h=l*maxH/t,h2=(l+1)*maxH/t
 const u=si>0?x+a:x,v=co>0?y+len:y
 poly([xy(u,y,h),xy(u,y+len,h),xy(u,y+len,h2),xy(u,y,h2)],base,'#ffffff66')
 poly([xy(x,v,h),xy(x+a,v,h),xy(x+a,v,h2),xy(x,v,h2)],dark,'#ffffff66')
 }
 panel(x,y,a,len,maxH,light,'#ffffff77')
 }
 ctx.font='500 21px Arial';ctx.fillStyle='#36556a';ctx.textAlign='center';ctx.fillText(num(w)+' × '+num(d)+' ft   ·   '+(view3d?'Conceptual rack volume':'Gold = staging   ·   Navy = dock doors')+(step>1?'   ·   simplified':''),W/2,H-13)
 }
 render(null)
 if(!view3d&&isImage(s.plan)){const pic=new Image();pic.onload=()=>render(pic);pic.src=s.plan}
}
