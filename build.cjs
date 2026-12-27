const fs=require('node:fs'),path=require('node:path')
const dir='dist/vendor/'
fs.mkdirSync(dir,{recursive:true})
for(const lib of ['pdfjs-dist','pptxgenjs']){
 const base=path.dirname(require.resolve(lib))
 fs.copyFileSync(path.join(base,'../LICENSE'),dir+lib+'-LICENSE.txt')
 if(lib==='pdfjs-dist'){
  for(const file of ['pdf.min.mjs','pdf.worker.min.mjs'])fs.copyFileSync(path.join(base,file),dir+file)
 }else{
  const ppt=fs.readFileSync(path.join(base,'pptxgen.es.js'),'utf8')
  fs.writeFileSync(dir+'ppt.mjs',ppt.replace("from 'jszip'","from '../zip.mjs'"))
 }
}
