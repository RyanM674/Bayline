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

const copy=(src,name)=>fs.copyFileSync(src,dir+name)
const tess=path.dirname(require.resolve('tesseract.js/package.json'))
const core=path.dirname(require.resolve('tesseract.js-core/package.json'))
for(const name of ['tesseract.min.js','worker.min.js','tesseract.min.js.LICENSE.txt','worker.min.js.LICENSE.txt'])copy(path.join(tess,'dist',name),name)
for(const name of ['tesseract-core-lstm.js','tesseract-core-lstm.wasm'])copy(path.join(core,name),name)
copy(path.join(tess,'LICENSE.md'),'ocr-LICENSE.txt')
copy(path.join(core,'LICENSE'),'core-LICENSE.txt')
const eng=process.env.TESSDATA_ENGLISH||'/usr/share/tesseract-ocr/5/tessdata/eng.traineddata'
if(fs.existsSync(eng))copy(eng,'eng.traineddata')
else {
 const pack=path.dirname(require.resolve('@tesseract.js-data/eng/package.json'))
 fs.writeFileSync(dir+'eng.traineddata',require('node:zlib').gunzipSync(fs.readFileSync(path.join(pack,'4.0.0_best_int','eng.traineddata.gz'))))
}
fs.writeFileSync(dir+'English-NOTICE.txt','English tessdata_fast. Copyright 1988–1995 Hewlett Packard Company and 2006–2022 Google Inc. Apache License 2.0, see core-LICENSE.txt.')
const deb='/usr/share/javascript/leaflet',system=fs.existsSync(deb),base=system?deb:path.dirname(require.resolve('leaflet'))
for(const name of ['leaflet.js','leaflet.css'])copy(path.join(base,name),name)
copy(system?'/usr/share/doc/libjs-leaflet/copyright':path.join(base,'../LICENSE'),'leaflet-LICENSE.txt')
