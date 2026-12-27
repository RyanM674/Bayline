const assert=require('node:assert/strict')
const engine=require('./dist/engine')
const {adjusted,layout,score,value,distance,parseCSV,suggest}=engine
const s={area:50000,price:17000000,excess:1,land:2000000,adjust:0,weight:3,date:'2026-10-01',city:'Demo',address:'Example',clear:24,docks:4,drive:1,type:'Owner-user',lat:'',lon:'',site:4,band:5,premium:4}
assert.equal(adjusted(s),300)
assert.equal(adjusted({...s,adjust:10}),330)
assert.equal(score(s,s),100)
assert.equal(distance(s,s),null)
assert.equal(value(s,[s,{...s,price:19000000,weight:1}]).base,17500000)
assert.equal(value(s,[{...s,date:'2027-01-01'}]),null)
assert.equal(value(s,[{...s,weight:0}]),null)
const wh={width:200,depth:250,clear:24,cost:20,front:45,back:15,side:5,rack:4,gap:1,aisle:12,bay:9,pallets:2,load:5,beam:1,top:2,use:85}
assert.equal(layout(wh).count,2268)
assert.equal(layout({...wh,clear:25}).count,3024)
assert.equal(layout({...wh,depth:20}).unit,null)
assert.equal(layout({...wh,clear:6}).levels,0)
assert.equal(parseCSV('a,b\n"One, Two",3')[1][0],'One, Two')
assert.equal(suggest('Asking price $2,000,000').price,undefined)
assert.equal(suggest('Sold for $16.5 million').price,16500000)
Object.assign(global,engine,{num:n=>n.toLocaleString(),cash:n=>'$'+n.toFixed(2)})
const {buildDeck,draft}=require('./dist/deck')
const v=value(s,Array(7).fill(s))
buildDeck(s,v,draft(s,v),true).then(async b=>{
 assert(b.size>10000)
 if(process.argv[2])require('fs').writeFileSync(process.argv[2],Buffer.from(await b.arrayBuffer()))
 console.log('Deal models and deck generation passed')
})
const {scheme,reverse,leaseCost}=engine
assert.equal(adjusted({...s,heightAdj:10,shippingAdj:-5,locationAdj:2,marketAdj:-3}),304)
assert.equal(leaseCost({net:20,area:100,tmi:5,free:3,bump:0,infl:0,ti:5,years:2}).effective,15)
assert.equal(reverse(wh,3000).area.toFixed(0),'71400')
assert.equal(reverse({...wh,use:0},100),null)
assert.equal(scheme({...wh,system:'Double deep'}).count,3024)
assert.equal(scheme({...wh,system:'Floor stack',stack:2}).levels,2)
assert(scheme({...wh,columnX:50,columnY:40,pad:3}).count<scheme(wh).count)
for(const system of ['Selective','Double deep','Floor stack']){
 for(const target of [50,500,2000,3000]){
 const cfg={...wh,system,columnX:50,columnY:40,pad:3,office:1500,stack:2}
 const result=reverse(cfg,target)
 assert(result.available>=target)
 assert(scheme({...cfg,depth:result.depth-.01}).usable<target)
 }
}
