import { readFile, mkdir, copyFile } from 'node:fs/promises'
const data=JSON.parse(await readFile('public/residence.json','utf8'))
for(const {unitId} of data.apartments){
  if(!Number.isSafeInteger(unitId)||unitId<1)throw Error('Invalid unit number')
  const dir='dist/xonadon/'+unitId
  await mkdir(dir,{recursive:true})
  await copyFile('dist/index.html',dir+'/index.html')
}
console.log(data.apartments.length+' apartment routes')
