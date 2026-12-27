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
async function buildDeck(a,v,notes,demo){
 const {default:Pptx}=await import('./vendor/ppt.mjs')
 const deck=new Pptx();deck.layout='LAYOUT_WIDE';deck.title='Broker opinion of value — '+a.address;deck.author='Bayline'
 const ink='13334A',green='126B58',grey='506578',white='FFFFFF'
 let p=0,slide
 function txt(t,x,y,w,h,size=16,color=ink,bold=false,fill){
 slide.addText(String(t),{x,y,w,h,fontSize:size,color,bold,fontFace:'Aptos',margin:.07,align:'left',valign:'middle',fit:'shrink',paraSpaceAfter:0,...(fill?{fill:{color:fill}}:{})})
 }
 function start(title){
 slide=deck.addSlide();p++;slide.background={color:'F6F8F9'}
 txt('BAYLINE     /     INDUSTRIAL REAL ESTATE',.65,.27,8,.32,12,green,true)
 txt(a.date+'    /    '+String(p).padStart(2,'0'),10.5,.27,2.3,.32,12,grey)
 txt(title,.65,.78,12, .76,30,ink,true)
 txt((demo?'FICTIONAL EXAMPLE     /     ':'')+'DRAFT BROKER OPINION OF VALUE     •     CAD     •     SUBJECT TO VERIFICATION',.65,6.93,12,.32,10,grey)
 }
 function cards(data,y){
 data.forEach(([label,t],i)=>{let x=.7+i*4.02;txt(label,x,y,3.83,.48,13,white,true,ink);txt(t,x,y+.48,3.83,.84,23,ink,true,white)})
 }
 start(a.address)
 txt(a.city+'    /    '+num(a.area)+' sf    /    '+a.clear+' ft clear',.68,1.6,12,.55,18,grey)
 txt('Indicated value range',.7,2.48,12,.44,16,green,true)
 txt(cash(v.low)+' – '+cash(v.high),.7,3,12,1,37,ink,true)
 cards([['Weighted building rate',cash(v.rate,2)+' / sf'],['Indicated midpoint',cash(v.base)],['Suggested asking price',cash(v.ask)]],4.65)
 start('Property overview')
 cards([['Building area',num(a.area)+' sf'],['Site area',a.site?a.site+' acres':'Unconfirmed'],['Clear height',a.clear+' ft']],1.9)
 cards([['Truck-level doors',a.docks],['Drive-in doors',a.drive],['Outside storage',a.outside]],3.6)
 txt('Excess land allowance of '+cash(a.excess*a.land)+' reflects '+a.excess+' acres at '+cash(a.land)+' per acre. Confirm usability and permitted uses.',.7,5.38,11.8,.95,16,grey)
 for(let offset=0;offset<v.chosen.length;offset+=6){
 start('Comparable sales'+(offset?' · continued':''))
 const cols=[3.55,1.55,1.4,2.05,1.85,1.55]
 const row=(cells,y,head)=>{let x=.7;cells.forEach((t,i)=>{txt(t,x,y,cols[i],head?.48:.65,head?12:13,head?white:ink,head||i===4,head?ink:white);x+=cols[i]})}
 row(['Address / city','Sold','Area (sf)','Price','Adjusted / sf','Weight'],1.74,true)
 v.chosen.slice(offset,offset+6).forEach((s,i)=>row([s.address+'\n'+s.city,s.date,num(s.area),cash(s.price),cash(adjusted(s),2),(100*s.weight/v.total).toFixed(1)+'%'],2.25+i*.69,false))
 txt('Adjusted rates remove excess land and apply the recorded percentage adjustment. Weights are normalized across all selected sales.',.7,6.43,12,.38,11,grey)
 }
 start('Valuation and pricing')
 const lines=[['Weighted comparable rate',cash(v.rate,2)+' per sf'],['Building and required land',num(a.area)+' sf × '+cash(v.rate,2)+' ≈ '+cash(a.area*v.rate)],['Excess land',cash(a.excess*a.land)],['Indicated midpoint',cash(v.base)],['Range at ±'+a.band+'%',cash(v.low)+' – '+cash(v.high)],['Asking price at '+a.premium+'% premium',cash(v.ask)]]
 lines.forEach(([label,n],i)=>{txt(label,.7,1.8+i*.74,5.2,.69,16,grey,false,white);txt(n,5.9,1.8+i*.74,6.7,.69,18,green,true,white)})
 txt('Range and asking premium are broker assumptions. Figures use unrounded inputs. This draft is not a formal appraisal.',.7,6.39,12,.4,12,grey)
 start('SWOT analysis')
 notes.slice(0,4).forEach((note,i)=>{const x=.7+i%2*6.03,y=1.72+Math.floor(i/2)*2.54;txt(narrative[i],x,y,5.82,.53,17,green,true,white);txt(note,x,y+.53,5.82,1.8,16,ink,false,white)})
 start('Marketing strategy')
 txt(notes[4],.7,1.8,11.9,2.3,22,ink,false,white)
 txt('Before launch',.7,4.5,11,.6,19,green,true)
 txt('Verify sale evidence, building measurements, environmental records and permitted uses. Confirm the pricing strategy, tour process and reporting schedule with ownership.',.7,5.18,11.7,1.2,18)
 return deck.write({outputType:'blob'})
}
if(typeof module!=='undefined')module.exports={draft,buildDeck}
