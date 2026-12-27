const fs=require('node:fs'),vm=require('node:vm')
const code=['engine.js','app.js','studio.js','reports.js'].map(f=>fs.readFileSync('dist/'+f,'utf8')).join('\n')
const assert=require('node:assert/strict')
vm.runInNewContext(code+`
const mock=[['Report title'],['Sale ID','Property Address','Property City','Sale Date','Sale Price','Building Size (SF)','Clear Height'],['a01234567890123','Demo Rd','Markham','04/12/2026','$1,250,000','4,000','24 ft']]
const auto=sfDetect(mock)
assert.equal(auto.kind,'sales')
assert.equal(auto.row,1)
const run=(existing,rows)=>sfPlan('sales',existing,rows,1,sfMap('sales',rows[1]),'DMY',false)
const first=run([],mock)[0]
assert.equal(first.status,'New')
assert.equal(first.next.price,1250000)
assert.equal(first.next.date,'2026-12-04')
assert.equal(run([first.next],mock)[0].status,'Unchanged')
assert.equal(run([],[...mock,mock[2]])[1].status,'Duplicate')
const change=mock.map(r=>[...r]);change[2][4]='1350000';change[2][6]=''
const nextRow=run([{...first.next,weight:45,photo:'demo'}],change)[0]
assert.equal(nextRow.status,'Update')
assert.equal(nextRow.next.clear,24)
assert.equal(nextRow.next.weight,45)
assert.equal(nextRow.next.photo,'demo')
change[2][0]='b01234567890123'
assert.equal(run([first.next],change)[0].status,'Review')
assert.equal(sfDate('46023','MDY',false),'2026-01-01')
assert.throws(()=>sfDate('2/30/2026','MDY'))
const samples={
 leases:[['Property Address','City','Lease Date','Building SF','Clear Height','Net Rent','Term Months'],['ABC','Toronto','2026-12-01','45000','24','15.75','60']],
 properties:[['Property ID','Property Address','City','Property Owner'],['a01234567890123','A','Demo','B']],
 contacts:[['First Name','Last Name','Email'],['Example','Person','a@example.org']],
 opportunities:[['Opportunity Name','Stage','Account Name','Amount','Close Date'],['Demo','New','Example','25000','2026-12-02']],
 expiries:[['Property Address','Tenant','Lease Expiry'],['A','B','2027-12-02']]}
for(const [k,rows] of Object.entries(samples)){
 assert.equal(sfDetect(rows).kind,k)
 const result=sfPlan(k,[],rows,0,sfMap(k,rows[0]),'MDY',false)[0]
 assert.equal(result.status,'New',k+' '+result.detail)
}
console.log('Report mapping, dates, validation, duplicates and updates passed')
`,{assert,console,document:{getElementById:()=>null}})
