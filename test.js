const calc=require('./dist/model'), assert=require('node:assert/strict')
const x={area:100,years:2,rate:12,free:1,step:10,tmi:2,infl:0,fit:20,allow:1}
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b)
const a=calc(0,{...x,sizeB:100,rateB:12,tmiB:2,freeB:0,stepB:0,fitB:0})
close(a.metrics[1][1],2840)
close(a.metrics[0][1],40)
close(calc(1,x).metrics[0][1],11.5)
close(calc(1,{...x,free:13}).rows[1][1],1210)
const parcel={area:21780,cover:50,acres:2,landPrice:100,price:21880}
close(calc(2,parcel).metrics[2][1],1)
close(calc(2,{...parcel,acres:.5}).metrics[0][1],0)
const buy={...x,price:12000,interest:0,amort:1,down:0,op:0,close:0,growth:0,sell:0,discount:0}
close(calc(3,buy).metrics[2][1],0)
close(calc(3,{...buy,amort:4}).rows[2][3],6000)
close(calc(3,{...buy,interest:12,amort:2}).rows[2][3],0)
close(calc(3,{...buy,down:100,discount:10}).metrics[2][1],12000-12000/1.21)
console.log('10 model checks passed')
