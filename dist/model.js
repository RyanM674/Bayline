// All rents are annual CAD per square foot. Cash costs are positive.
function calculate(mode,x){
 const {years,area,rate,tmi,step,free,fit,allow,infl}=x
 const rows=[]
 function rent(y,s,r,t,g,f){
   const base=s*r*(1+g/100)**(y-1)*(12-Math.min(12,Math.max(0,f-12*(y-1))))/12
   return [base,s*t*(1+infl/100)**(y-1)]
 }
 const sum=i=>rows.reduce((acc,row)=>acc+row[i],0)
 if(mode===2){
   const needed=area/(x.cover/100), spare=x.acres*43560-needed
   const excess=Math.max(0,spare)/43560, land=excess*x.landPrice
   return {rows:[['Site',x.acres*43560,needed,spare]],cols:['Parcel','Site sf','Required sf','Surplus sf'],metrics:[['Excess land',excess,'ac'],['Land value',land],['Adjusted price / sf',(x.price-land)/area,'psf']],note:(spare<0?'The building exceeds target coverage. No excess is credited. ':'')+(land>x.price?'Land value exceeds the sale price. Check inputs. ':'')+'Actual coverage is '+(area/(43560*x.acres)*100).toFixed(1)+'%. Confirm setbacks, yard access, zoning and severability before assigning value.'}
 }
 if(mode===0){
   for(let y=1;y<=years;y++){
     const a=rent(y,area,rate,tmi,step,free),b=rent(y,x.sizeB,x.rateB,x.tmiB,x.stepB,x.freeB)
     const A=a[0]+a[1]+(y===1?fit:0), B=b[0]+b[1]+(y===1?x.fitB:0)
     rows.push([y,A,B,B-A])
   }
   const a=sum(1),b=sum(2),diff=Math.abs(a-b)
   return {rows,cols:['Year','Option A','Option B','B less A'],metrics:[[diff<.005?'Equal cost':(a<b?'A':'B')+' saves',diff],['Option A',a],['Option B',b]],note:'Average annual cost per sf including upfront costs is $'+(a/area/years).toFixed(2)+' for A and $'+(b/x.sizeB/years).toFixed(2)+' for B. Compare usable space as well as total spend.'}
 }
 if(mode===1){
   for(let y=1;y<=years;y++){
     const base=rent(y,area,rate,0,step,free)[0],cost=y===1?allow*area+fit:0
     rows.push([y,base,cost,base-cost])
   }
   return {rows,cols:['Year','Base paid','Incentives¹','Net income'],metrics:[['Net effective / sf',sum(3)/area/years,'psf'],['Total base paid',sum(1)],['Net proceeds',sum(3)]],note:'¹ Includes the improvement allowance and leasing costs. Free months reduce base paid. This is a straight-line landlord measure, excluding TMI.'}
 }
 const loan=x.price*(1-x.down/100),i=x.interest/1200,n=x.amort*12
 const payment=i?loan*i/(1-(1+i)**(-n)):loan/n
 let debt=loan
 rows.push([0,fit,x.price-loan+x.close,0,x.price-loan+x.close-fit])
 for(let y=1;y<=years;y++){
   const rents=rent(y,area,rate,tmi,step,free)
   let owner=area*x.op*(1+infl/100)**(y-1)
   for(let j=0;j<12;j++){
     const due=debt*(1+i),paid=Math.min(payment,due)
     debt=due-paid;owner+=paid
   }
   if(y===years)owner-=x.price*(1+x.growth/100)**years*(1-x.sell/100)-debt
   const lease=rents[0]+rents[1]
   rows.push([y,lease,owner,debt,(owner-lease)/(1+x.discount/100)**y])
 }
 const a=rows.reduce((v,r)=>v+r[1]/(1+x.discount/100)**r[0],0),b=a+sum(4)
 return {rows,cols:['Year','Lease','Buy net','Debt¹','PV gap'],metrics:[[Math.abs(a-b)<.005?'Equal cost':(a<b?'Lease':'Buy')+' saves',Math.abs(a-b)],['Lease PV',a],['Buy PV',b]],note:'Costs in present dollars. Year 0 includes upfront cash. Final buy cost subtracts resale proceeds after fees and loan payoff. ¹ Debt is shown before sale. PV gap is buy less lease.'}
}
if(typeof module!=='undefined')module.exports=calculate
