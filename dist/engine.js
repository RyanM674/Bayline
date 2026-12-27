function adjusted(s){return bridge(s).rate}
function distance(a,b){
 if([a.lat,a.lon,b.lat,b.lon].some(v=>v===''||v==null))return null
 const rad=Math.PI/180
 return 12742*Math.asin(Math.sqrt(Math.min(1,Math.sin((b.lat-a.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((b.lon-a.lon)*rad/2)**2)))
}
function score(a,b){
 const km=distance(a,b),months=Math.max(0,(Date.parse(a.date)-Date.parse(b.date))/2629800000)
 return Math.round(35*Math.min(a.area/b.area,b.area/a.area)+20*Math.max(0,1-Math.abs(a.clear-b.clear)/12)+
 (km==null?(a.city.toLowerCase()===b.city.toLowerCase()?20:0):20*Math.max(0,1-km/35))+
 15*Math.max(0,1-months/36)+5*(a.type===b.type)+5*((a.docks>0)===(b.docks>0)))
}
function value(a,sales){
 const chosen=sales.filter(s=>s.weight>0&&s.date<=a.date)
 const total=chosen.reduce((t,s)=>t+s.weight,0)
 if(!total)return null
 const rate=chosen.reduce((t,s)=>t+s.weight*adjusted(s),0)/total
 const base=rate*a.area+a.excess*a.land
 return {chosen,total,rate,base,low:base*(1-a.band/100),high:base*(1+a.band/100),ask:base*(1+a.premium/100)}
}
function layout(s){return scheme(s)}
function parseCSV(text,separator=',',partial=false){
 const rows=[];let row=[],cell='',quoted=false
 for(let i=0;i<text.length;i++){
  const c=text[i]
  if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}
  else if(!quoted&&(c===separator||c==='\n')){row.push(cell.trim());cell='';if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}}
  else cell+=c
 }
 if(quoted&&!partial)throw Error('Unclosed CSV quote')
 row.push(cell.trim());if(row.some(Boolean))rows.push(row)
 return rows
}
function suggest(text){
 const t=text.replace(/\s+/g,' '),out={}
 const patterns={
 address:/(?:^|(?:address|location)\s*[:–-]?\s*)(\d+[^;]{2,60}?\b(?:road|rd|drive|dr|street|st|avenue|ave|blvd|court|ct|way|lane|boulevard)\b)/i,
 area:/(?:building (?:size|area)|total (?:area|size))\s*[:–-]?\s*([\d,]+)\s*(?:sf|sq|ft)/i,
 price:/(?:sold for|sold price|transaction price|confirmed sale price|closed sale price)\s*[:–-]?\s*\$?([\d,.]+)\s*(million|m\b)?/i,
 clear:/(?:clear height|clearance)\s*[:–-]?\s*([\d.]+)/i,
 docks:/(\d+)\s*(?:truck[- ]level|dock[- ]level|TL\b)/i,
 drive:/(\d+)\s*(?:drive[- ]in|DI\b)/i,
 date:/(?:sale date|sold on|closing date)\s*[:–-]?\s*(\d{4}-\d\d-\d\d)/i,
 site:/([\d.]+)\s*acres?\b/i}
 for(const [key,re] of Object.entries(patterns)){
  const m=t.match(re);if(m)out[key]=['address','date'].includes(key)?m[1]:Number(m[1].replaceAll(',',''))*(m[2]?1e6:1)
 }
 return out
}
if(typeof module!=='undefined')module.exports={adjusted,distance,score,value,layout,parseCSV,suggest}

const components={heightAdj:'Clear height',shippingAdj:'Shipping',locationAdj:'Location',conditionAdj:'Condition',marketAdj:'Market movement',otherAdj:'Other'}
function bridge(s){
 const raw=s.price/s.area,land=-s.excess*s.land/s.area
 const pct=(raw+land)*s.adjust/100
 return {raw,land,pct,rate:raw+land+pct+Object.keys(components).reduce((t,k)=>t+Number(s[k]||0),0)}
}
function scheme(s){
 const stack=s.system==='Floor stack',deep=s.system==='Double deep'?2:1
 const pitch=stack?s.rack:s.bay
 const moduleWidth=2*s.rack*deep+s.aisle+s.gap
 const modules=Math.max(0,Math.floor((s.width-2*s.side)/moduleWidth))
 const levels=Math.min(stack?(s.stack||1):Infinity,Math.max(0,1+Math.floor((s.clear-s.top-s.load)/(s.load+(stack?0:s.beam)))))
 const per=2*deep*(stack?1:s.pallets)*levels
 const office=(s.office||0)/s.width
 const start=s.back,end=s.depth-s.front-office
 const bays=Math.max(0,Math.floor((end-start)/pitch))
 // A column that intersects a rack removes the affected face and bay for all levels.
 const blocked=new Set()
 if(s.columnX>=5&&s.columnY>=5&&s.pad&&per&&bays&&modules){
  const half=s.pad/2
  for(let i=0;i<modules;i++)for(let j=0;j<2;j++){
   const x=s.side+i*moduleWidth+j*(s.rack*deep+s.aisle)
   const col=Math.max(1,Math.ceil((x-half+1e-7)/s.columnX))
   if(col*s.columnX>=Math.min(s.width,x+s.rack*deep+half))continue
   for(let y=s.columnY;y<s.depth;y+=s.columnY){
    const lo=Math.max(0,Math.floor((y-half-start)/pitch)),hi=Math.min(bays-1,Math.ceil((y+half-start)/pitch)-1)
    for(let b=lo;b<=hi;b++)blocked.add(i+':'+j+':'+b)
   }
  }
 }
 const count=(modules*bays*2-blocked.size)*per/2,usable=Math.floor(count*s.use/100)
 const annual=s.width*s.depth*s.cost+(s.extra||0)
 const setup=(s.move||0)+(s.install||0)*count
 return {modules,bays,levels,usable,count,unit:usable?annual/usable:null,annual,setup,per,deep,moduleWidth,pitch,office,blocked}
}
function reverse(s,target){
 const o=scheme(s)
 if(!o.per||!o.modules||!s.use)return null
 const at=n=>({...s,depth:s.front+s.back+o.office+n*o.pitch+1e-8})
 let lo=1,hi=Math.floor((5000-s.front-s.back-o.office)/o.pitch)
 if(hi<1||scheme(at(hi)).usable<target)return null
 while(lo<hi){const mid=Math.floor((lo+hi)/2);if(scheme(at(mid)).usable>=target)hi=mid;else lo=mid+1}
 const req=at(lo)
 return {depth:req.depth-1e-8,area:(req.depth-1e-8)*s.width,available:scheme(req).usable}
}
function leaseCost(s){
 let net=0,cost=0
 for(let y=0;y<s.years;y++){
 const free=Math.min(12,Math.max(0,s.free-y*12))
 net+=s.net*(1+s.bump/100)**y*(12-free)/12
 cost+=s.tmi*(1+s.infl/100)**y
 }
 return {effective:(net-s.ti)/s.years,annual:(net+cost-s.ti)*s.area/s.years,total:(net+cost-s.ti)*s.area}
}
if(typeof module!=='undefined')Object.assign(module.exports,{scheme,reverse,bridge,components,leaseCost})
