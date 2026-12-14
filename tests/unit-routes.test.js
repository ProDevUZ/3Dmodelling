import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { routeUnit, unitHref } from '../src/inventory.js'
const data=JSON.parse(readFileSync(new URL('../public/residence.json',import.meta.url),'utf8'))
test('each of the 32 static routes resolves its own unit and correct floor',()=>{
  assert.equal(new Set(data.apartments.map(x=>unitHref(x.number))).size,32)
  for(const flat of data.apartments){
    assert.equal(routeUnit(data,unitHref(flat.number)),flat)
    assert.equal(routeUnit(data,unitHref(flat.number).slice(0,-1)),flat)
  }
})
test('unknown or malformed unit addresses do not resolve',()=>{
  for(const path of ['/','/xonadon/33/','/xonadon/0/','/xonadon/01/','/xonadon/a/','/xonadon/1/a']){
    assert.equal(routeUnit(data,path),undefined)
  }
})
