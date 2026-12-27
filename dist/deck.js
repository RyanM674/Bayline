const narrative=['Strengths','Weaknesses','Opportunities','Threats','Marketing strategy']
function draft(a,v){
 const doors=a.docks+' truck-level and '+a.drive+' drive-in doors'
 const avg=v.chosen.reduce((sum,s)=>sum+s.clear*s.weight,0)/v.total
 return [
 (a.docks&&a.drive?'Dual shipping options with ':'Shipping includes ')+doors+'. '+(a.outside==='Yes'?'Outside storage is reported. Confirm permissions.':'Confirm truck turning and loading access on site.'),
 a.clear<avg?'Clear height is '+num(avg-a.clear)+' ft below the weighted sales average. Test pallet capacity against competing buildings.':'Check power, yard depth and roof condition before assuming comparable functionality.',
 a.excess?'Investigate use of '+a.excess+' excess acres for expansion or yard space, subject to approvals.':'Test how the '+a.clear+' ft clear height works for storage and production users.',
 v.chosen.length<3?'A small sample makes the result sensitive to a single sale. Seek further transactions before launch.':'Recent competing listings and changes in financing costs could shift buyer expectations. Refresh the evidence before listing.',
 (a.type==='Investment'?'Approach industrial investors with verified lease terms, income and rollover exposure. Cross-check pricing using income capitalization.':'Approach local owner-occupiers seeking approximately '+num(a.area)+' sf in '+a.city+'. Lead with shipping access and clear height.')+' Circulate a fact sheet to brokers, track tours and reassess pricing after 30 days.'
 ]
}

function compareText(a,s){
 const diff=(x,y,units,plus,minus)=>x===y?'the same '+units: num(Math.abs(x-y))+' '+units+' '+(x>y?plus:minus)
 const gap=adjusted(s)-s.price/s.area
 return 'Compared with the subject, this sale has '+diff(s.area,a.area,'sf','more','less')+', '+(s.clear===a.clear?'the same clear height':num(Math.abs(s.clear-a.clear))+' ft '+(s.clear>a.clear?'higher':'lower')+' clear height')+' and '+s.docks+' truck-level doors versus '+a.docks+'. '+(Math.abs(gap)<.005?'No net price adjustment.':'The net adjustment is '+(gap>0?'+':'')+cash(gap,2)+' per sf.')+(s.type!==a.type?' Buyer type differs from the target. Review the weighting.':'')
}
async function buildDeck(a,v,notes,demo,report={}){
 const {default:Pptx}=await import('./vendor/ppt.mjs')
 const deck=new Pptx();deck.layout='LAYOUT_WIDE';deck.title='Broker opinion of value — '+a.address;deck.author=report.author||'Bayline'
 const ink='143248',green='146C59',grey='496579',white='FFFFFF',pale='EFF4F5',mint='E2F4EC'
 const has=v=>typeof v==='string'&&/^data:image\/(?:jpeg|png);base64,[\w+/=]+$/.test(v)
 const natural={}
 if(typeof Image!=='undefined')for(const data of new Set([report.logo,report.photo,report.aerial,...v.chosen.map(s=>s.photo)].filter(has))){
 const img=new Image();img.src=data;await img.decode();natural[data]=img.width/img.height
 }
 let slide,index=0
 function txt(t,x,y,w,h,size=16,color=ink,bold=false,fill,align='left'){
 const text=String(t??'').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'')
 if(x+w>13.334||y+h>7.501||x<0||y<0)throw Error('Slide bounds '+index+' '+text.slice(0,18))
 slide.addText(text,{x,y,w,h,fontSize:size,color,bold,fontFace:'Aptos',margin:.075,align,valign:'middle',fit:'shrink',paraSpaceAfter:0,...(fill?{fill:{color:fill}}:{})})
 }
 function pic(data,x,y,w,h){
 if(!has(data))return
 const ratio=natural[data]||w/h,ww=Math.min(w,h*ratio),hh=ww/ratio
 slide.addImage({data,x:x+(w-ww)/2,y:y+(h-hh)/2,w:ww,h:hh})
 }
 function start(label,title){
 slide=deck.addSlide();index++
 txt(label.toUpperCase(),.59,.28,9,.34,11,green,true)
 if(has(report.logo))pic(report.logo,11.05,.15,1.65,.6);else txt('BAYLINE',10.4,.23,2.3,.4,13,ink,true,undefined,'right')
 txt(title,.57,.75,12.15,.75,29,ink,true)
 txt((demo?'FICTIONAL EXAMPLE     /     ':'')+'DRAFT OPINION OF VALUE     •     '+a.date+'     •     CAD',.58,6.95,8.8,.28,9,grey)
 txt(String(index).padStart(2,'0'),11.8,6.9,.9,.35,11,green,true,undefined,'right')
 }
 function cards(data,y){
 data.forEach(([label,t],i)=>{const x=.65+i*4.03;txt(label,x,y,3.87,.44,12,grey,true,pale);txt(t,x,y+.44,3.87,.76,21,ink,true,pale)})
 }
 function grid(labels,rows,widths,y=1.72,height=.61){
 ;[labels,...rows].forEach((row,i)=>{let x=.65;row.forEach((text,k)=>{txt(text,x,y+i*height,widths[k],height,i?13:11,i?ink:white,!i||!k,i?(i%2?pale:white):ink,k?'right':'left');x+=widths[k]})})
 }
 function story(label,title,body,foot){
 if(!body?.trim())return
 start(label,title);txt(body,.64,1.83,11.94,3.5,body.length>275?19:23,ink,false,pale)
 if(foot)txt(foot,.65,5.6,11.9,.96,15,green,true)
 }
 const group=(n,fn)=>{for(let i=0;i<v.chosen.length;i+=n)fn(v.chosen.slice(i,i+n),i)}
 start('Broker opinion of value',a.address)
 const hero=has(report.photo)
 if(hero)pic(report.photo,6.65,1.6,5.96,4.93)
 txt(a.city,.62,1.85,5.8,.68,25,green,true)
 txt(num(a.area)+' sf    /    '+a.clear+' ft clear',.62,2.65,6,.75,22,ink,true)
 txt((report.client?'Prepared for '+report.client+'\n':'')+(report.author||'Industrial real estate')+'\n'+a.date,.62,4.34,5.8,1.6,17,grey)
 if(!hero){txt('Indicated midpoint',6.7,2.12,5.9,.76,16,green,true,mint);txt(cash(v.base),6.7,2.88,5.9,1.6,32,ink,true,mint)}
 start('Executive summary','Pricing recommendation')
 txt(cash(v.low)+' – '+cash(v.high),.65,1.83,12,1.13,36,green,true)
 txt('The selected '+v.chosen.length+' sale'+(v.chosen.length===1?'':'s')+' indicate '+cash(v.rate,2)+' per sf before the subject’s excess land allowance of '+cash(a.excess*a.land)+'. The proposed asking price includes a '+a.premium+'% premium to the midpoint.',.65,3.12,11.85,1.35,19)
 cards([['Midpoint',cash(v.base)],['Proposed ask',cash(v.ask)],['Ask per building sf',cash(v.ask/a.area,2)]],4.95)
 start('Property overview',a.address)
 cards([['Building',num(a.area)+' sf'],['Site',a.site?a.site+' acres':'Unconfirmed'],['Clear height',a.clear+' ft']],1.8)
 cards([['Truck-level doors',a.docks],['Drive-in doors',a.drive],['Outside storage',a.outside]],3.3)
 cards([['Power',a.power?a.power+' A':'Unconfirmed'],['Office share',a.officePct==null||a.officePct===''?'Unconfirmed':a.officePct+'%'],['53 ft access',a.trailer||'Unknown']],4.8)
 if(has(report.aerial)){
 start('Site context','Aerial and property limits')
 const trace=typeof document==='undefined'?null:document.getElementById('trace')
 pic(trace&&report.points?.length?trace.toDataURL('image/jpeg',.9):report.aerial,.65,1.55,12,4.92)
 txt('Illustrative site reference. Confirm boundaries and access against a current survey.',.65,6.5,12,.32,11,grey)
 }
 story('Location','Access and transportation',report.location,a.city)
 start('Positioning','SWOT analysis')
 notes.slice(0,4).forEach((note,i)=>{const x=.65+i%2*6.05,y=1.66+Math.floor(i/2)*2.56;txt(narrative[i],x,y,5.86,.49,16,green,true,pale);txt(note,x,y+.49,5.86,1.90,note.length>210?13:15,ink,false,pale)})
 story('Market evidence','Industrial market overview',report.market)
 const located=s=>Number.isFinite(s.lat)&&Number.isFinite(s.lon)
 if(located(a)&&v.chosen.some(located))group(6,(rows,startIndex)=>{
 const list=[a,...rows].filter(located)
 if(list.length<2)return
 start('Location analysis','Comparable locations')
 const X=list.map(s=>s.lon*Math.cos(a.lat*Math.PI/180)),Y=list.map(s=>s.lat),dx=Math.max(...X)-Math.min(...X),dy=Math.max(...Y)-Math.min(...Y)
 const scale=Math.min(5.8/Math.max(.001,dx),3.65/Math.max(.001,dy))
 txt('',.65,1.65,7,4.95,15,ink,false,pale);txt('N ↑',.76,1.7,.6,.34,11,grey)
 const marks=[]
 list.forEach((s,i)=>{
 const tag=i?String(rows.indexOf(s)+startIndex+1):'S'
 const x=4.15+(X[i]-Math.min(...X)-dx/2)*scale,y=4.12-(Y[i]-Math.min(...Y)-dy/2)*scale
 let mx=x,my=y
 for(let n=1;n<150&&marks.some(([u,t])=>Math.abs(u-mx)<.48&&Math.abs(t-my)<.42);n++){mx=Math.max(1.05,Math.min(7.3,x+.11*Math.sqrt(n)*Math.cos(n*2.4)));my=Math.max(2.3,Math.min(6.2,y+.11*Math.sqrt(n)*Math.sin(n*2.4)))}
 marks.push([mx,my]);txt(tag,mx-.21,my-.18,.42,.36,11,white,true,i?green:ink,'center')
 txt(tag+'    '+s.address,7.9,1.7+i*.68,4.8,.62,13,ink,true,i%2?white:pale)
 })
 txt('Relative locations from supplied coordinates. Nearby pins may be offset. Sales without coordinates are omitted.',.65,6.62,12,.26,10,grey)
 })
 group(6,(sales,idx)=>{
 start('Sale evidence','Comparable sales'+(idx?' · continued':''))
 grid(['Property','Date','Area (sf)','Sale price','Adj. / sf','Weight'],sales.map((s,i)=>[(idx+i+1)+'. '+s.address+'\n'+s.city,s.date,num(s.area),cash(s.price),cash(adjusted(s),2),(s.weight*100/v.total).toFixed(1)+'%']),[3.45,1.65,1.55,2.15,1.83,1.35],1.74,.66)
 })
 v.chosen.forEach((s,i)=>{
 start('Sale '+(i+1)+'   /   '+s.city,s.address)
 const photo=has(s.photo)
 if(photo)pic(s.photo,.65,1.65,5.65,2.95)
 const x=photo?6.55:.65,w=photo?6:11.95
 const details=[['Sale price',cash(s.price)+'   /   '+s.date],['Building',num(s.area)+' sf   /   '+s.clear+' ft clear'],['Shipping',s.docks+' TL   /   '+s.drive+' DI'],['Transaction',s.type+'   /   '+(s.dom===''||s.dom==null?'DOM unknown':s.dom+' days')],['Adjusted rate',cash(adjusted(s),2)+' per sf']]
 details.forEach(([label,t],k)=>{txt(label,x,1.7+.58*k,w*.34,.56,14,grey,false,pale);txt(t,x+w*.34,1.7+.58*k,w*.66,.56,15,ink,true,pale)})
 txt(compareText(a,s),.65,4.92,11.95,1.4,16,ink)
 })
 group(3,(sales,idx)=>{
 start('Adjustment analysis','Price bridge · CAD per sf')
 const values=s=>{const r=bridge(s);return [r.raw,r.land,r.pct,...Object.keys(components).map(k=>s[k]||0),r.rate]}
 const labels=['Raw price','Excess land','Percentage impact',...Object.values(components),'Adjusted price']
 grid(['Adjustment',...sales.map((s,i)=>'Sale '+(idx+i+1))],labels.map((l,i)=>[l,...sales.map(s=>cash(values(s)[i],2))]),[3.8,...sales.map(()=>8.15/sales.length)],1.63,.455)
 })
 start('Valuation','Weighted indication of value')
 grid(['Calculation','Input','Indication'],[['Weighted building rate',v.chosen.length+' selected sales',cash(v.rate,2)+' / sf'],['Building and required land',num(a.area)+' sf',cash(v.rate*a.area)],['Excess land',a.excess+' ac × '+cash(a.land),cash(a.excess*a.land)],['Midpoint','Combined',cash(v.base)],['Range','±'+a.band+'%',cash(v.low)+' – '+cash(v.high)]],[3.95,3.7,4.3],1.74,.71)
 txt('Weights are normalized across included sales. Calculations use unrounded inputs. This broker estimate is subject to verification and is not a formal appraisal.',.65,6.1,11.9,.58,12,grey)
 story('Competition','Competing listings',report.competition)
 start('Pricing strategy','Pricing scenarios')
 grid(['Scenario','Per building sf','Total price'],[['Lower indication',v.low],['Midpoint',v.base],['Proposed ask',v.ask]].map(([t,n])=>[t,cash(n/a.area,2),cash(n)]),[4.4,3.5,4.05],1.85,.84)
 txt('The lower indication reflects a '+a.band+'% discount to the midpoint. Review competing inventory and feedback before setting the final list price.',.65,5.55,12,.92,17,green)
 story('Go to market','Marketing strategy',notes[4])
 story('Buyer outreach','Target purchasers',report.targets||(a.type==='Investment'?'Industrial investors evaluating rental income, lease rollover and residual value.':'Owner-occupiers seeking '+num(a.area)+' sf in '+a.city+'. Prioritize users suited to '+a.clear+' ft clear height and the existing shipping configuration.'))
 story('Qualifications','Relevant transaction experience',report.experience)
 story('Engagement','Proposed fees and scope',report.fees)
 story('Implementation','Next steps',report.next||'Confirm ownership objectives and timing. Verify sale evidence, site measurements, environmental records and permitted uses. Agree on pricing, prepare the marketing materials and set a reporting schedule.')
 return deck.write({outputType:'blob'})
}
if(typeof module!=='undefined')module.exports={draft,buildDeck,compareText}
