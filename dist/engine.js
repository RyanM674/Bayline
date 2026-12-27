function adjusted(s){return (s.price-s.excess*s.land)/s.area*(1+s.adjust/100)}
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
function layout(s){
 // One module has two single-deep rack faces and one shared service aisle.
 const width=s.width-s.side*2,depth=s.depth-s.front-s.back
 const moduleWidth=2*s.rack+s.aisle+s.gap
 const modules=Math.max(0,Math.floor(width/moduleWidth))
 const bays=Math.max(0,Math.floor(depth/s.bay))
 const levels=Math.max(0,1+Math.floor((s.clear-s.top-s.load)/(s.load+s.beam)))
 const count=modules*2*bays*s.pallets*levels, usable=Math.floor(count*s.use/100)
 const annual=s.width*s.depth*s.cost
 return {modules,bays,levels,count,usable,annual,unit:usable?annual/usable:null,moduleWidth}
}
function parseCSV(text){
 const rows=[];let row=[],cell='',quoted=false
 for(let i=0;i<text.length;i++){
  const c=text[i]
  if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}
  else if(!quoted&&(c===','||c==='\n')){row.push(cell.trim());cell='';if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}}
  else cell+=c
 }
 if(quoted)throw Error('Unclosed CSV quote')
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
