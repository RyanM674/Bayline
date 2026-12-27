const $=q=>document.querySelector(q)
const fields={
 years:['Term (years)',5,1,40],infl:['Annual cost growth (%)',3],area:['Building area (sf)',25000,1],rate:['Net rent ($/sf/yr)',16],tmi:['TMI ($/sf/yr)',4.25],step:['Annual rent bump (%)',3],free:['Free base months',2],fit:['Upfront tenant cost ($)',50000],allow:['Allowance ($/sf)',5],acres:['Site (acres)',2.5,.0001],cover:['Target coverage (%)',45,.01,100],price:['Purchase price ($)',8000000,1],landPrice:['Land ($/acre)',2000000],down:['Down payment (%)',30,0,100],interest:['Loan rate (%)',5.5],amort:['Amortization (years)',25,1,50],close:['Closing & fit-out ($)',180000],op:['Owner costs ($/sf/yr)',4.25],growth:['Appreciation (%/yr)',3,-100],sell:['Sale fees (%)',4,0,100],discount:['Discount rate (%)',7]}
;['area','rate','tmi','step','free','fit'].forEach((k,i)=>fields[i?k+'B':'sizeB']=[fields[k][0],[26500,15.5,4,3,1,75000][i],fields[k][2]])
const lease='rate tmi step free fit'
const tabs=[
 ['Lease comparison','Compare two spaces over the same lease term.','Shared terms|years infl','Option A|area '+lease,'Option B|sizeB rateB tmiB stepB freeB fitB'],
 ['Net effective rent','Measure annual landlord income after concessions.','Lease terms|area years rate step free','Incentives|allow fit'],
 ['Excess land','Isolate the building price after a land adjustment.','Site details|area acres cover','Valuation|price landPrice'],
 ['Lease vs. buy','Compare the present cost of occupying the same space.','Shared terms|area years infl discount','Lease|'+lease,'Ownership|price down interest amort close op growth sell']]
const methods=['Net rent and taxes, maintenance and insurance (TMI) grow at each anniversary. Free rent waives base rent from the start. Enter tenant costs after allowances. Totals are undiscounted.','Subtract the allowance and one-time leasing costs from base rent collected, then divide by area and term. Increases apply on each anniversary.','Required land equals footprint divided by target coverage. Each acre contains 43,560 sf. Excess is floored at zero. Deduct the excess land value from price and divide by building area. Assume a single-storey building.','Fixed monthly payments use the annual rate divided by 12. Rent and ownership costs grow annually, with free base rent at the start. Enter all recurring owner expenses, including reserves. Annual flows are discounted at year-end. Upfront costs occur today. Resale compounds annually.']
let mode=0,cache=[{},{},{},{}],sheet
const money=(n,d=0)=>n.toLocaleString('en-CA',{style:'currency',currency:'CAD',minimumFractionDigits:d,maximumFractionDigits:d})
const fmt=(n,u)=>u==='ac'?n.toFixed(3)+' ac':money(n,u==='psf'?2:0)
const colors=['#15856c','#527ba6']
function openTab(m){
 mode=m
 const [title,desc,...groups]=tabs[m]
 $('h1').textContent=title;$('#desc').textContent=desc;$('#method').textContent=methods[m]
 $('nav').innerHTML=tabs.map(([s],i)=>'<button class="'+(i===m?'active':'')+'" aria-pressed="'+(i===m)+'" onclick="openTab('+i+')">'+s+'</button>').join('')
 $('#fields').innerHTML=groups.map(group=>{
  const [heading,keys]=group.split('|')
  return '<h3>'+heading+'</h3><div>'+keys.split(' ').map(k=>{
   let [label,v,min=0,max=1e10]=fields[k]
   if(m===1&&k==='fit'){label='Leasing costs ($)';v=25000}
   if(m===2&&k==='area')label='Footprint (sf)'
   if(m===3&&k==='years'){label='Hold (years)';v=10}
   if(label.includes('%'))max=100
   return '<label>'+label+'<input type="number" id="'+k+'" required min="'+min+'" max="'+max+'" step="'+(/^(years|amort|freeB?)$/.test(k)?1:'any')+'" value="'+(cache[m][k]??v)+'"></label>'
  }).join('')+'</div>'
 }).join('')
 render()
}
function render(){
 let x={},inputs=[...document.querySelectorAll('input')]
 for(const el of inputs){cache[mode][el.id]=el.value;x[el.id]=el.valueAsNumber}
 const bad=inputs.find(e=>!e.validity.valid)
 $('#csv').disabled=true
 if(bad||x.free>12*x.years||x.freeB>12*x.years){
 $('#out').innerHTML='<section class="warn">'+(bad?bad.parentElement.textContent+' — '+bad.validationMessage:'Free months cannot exceed the term.')+'</section>';return}
 const {rows,cols,metrics,note}=calculate(mode,x)
 const toCell=n=>typeof n==='number'?Number(n.toFixed(6)):n
 sheet=[[tabs[mode][0],'CAD'],...inputs.map(e=>[e.id,e.parentElement.textContent,x[e.id]]),[],...metrics.map(([s,n,u])=>[s,toCell(n),u||'CAD']),[],cols,...rows.map(row=>row.map(toCell)),[],[note],[methods[mode]]]
 $('#csv').disabled=false
 let html='<div class="metrics">'+metrics.map(([s,n,u])=>'<div><span>'+s+'</span><b>'+fmt(n,u)+'</b></div>').join('')+'</div>'
 let series=rows.map(r=>r.slice(1,3)), names=cols.slice(1,3),heading='Annual occupancy cost'
 if(mode===1)heading='Rent and deductions'
 if(mode===2){series=[[x.acres*43560,rows[0][2]]];heading='Site area (sf)'}
 if(mode===3){series=[[metrics[1][1],metrics[2][1]]];names=['Lease','Buy'];heading='Present cost'}
 const peak=Math.max(1,...series.flat().map(Math.abs))
 html+='<section><div class="flex"><h2>'+heading+'</h2><div class="legend push">'+names.map((n,i)=>'<span><i class="dot" style="background:'+colors[i]+'"></i>'+n+'</span>').join('')+'</div></div>'
 if(series.flat().some(n=>n<0))html+='<p>Negative present cost means discounted proceeds exceed outlays.</p>'
 else html+='<div class="bars">'+series.map((pair,j)=>'<div class="pair">'+pair.map((n,i)=>'<i title="'+names[i]+' '+n.toLocaleString('en-CA')+'" style="height:'+n/peak*92+'%;background:'+colors[i]+'"></i>').join('')+'<small>'+(mode<2?(series.length<10?'Yr '+(j+1):j%5===0?j+1:''):'')+'</small></div>').join('')+'</div>'
 html+='<p>'+note+'</p></section><section><h2>'+(mode===2?'Coverage calculation':'Cash flow by year')+'</h2><div class="scroll"><table><tr>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr>'+rows.map(row=>'<tr>'+row.map((n,i)=>'<td>'+(!i?n:mode===2?Math.round(n).toLocaleString('en-CA'):money(n))+'</td>').join('')+'</tr>').join('')+'</table></div></section>'
 $('#out').innerHTML=html
}
$('#fields').oninput=render
$('#reset').onclick=()=>{cache[mode]={};openTab(mode)}
$('#csv').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+sheet.map(row=>row.map(c=>'"'+String(c).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 a.download='Bayline-'+tabs[mode][0].replaceAll(' ','-')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
openTab(0)
