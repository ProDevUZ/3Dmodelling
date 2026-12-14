import test from 'node:test'
import assert from 'node:assert/strict'
import data from '../public/residence.json' with {type:'json'}
import {findUnits,areaText,formatPrice} from '../src/inventory.js'

test('eight storeys with four unique units each',()=>{
  assert.equal(data.floors,8)
  assert.equal(new Set(data.apartments.map(u=>u.number)).size,32)
  for(let i=1;i<=8;i++){
    const units=findUnits(data,i)
    assert.equal(units.length,4)
    assert.equal(new Set(units.map(u=>u.plan)).size,4)
  }
})
test('all prices, plans and statuses are defined',()=>{
  for(const unit of data.apartments){
    assert.ok(unit.price>0 && Number.isInteger(unit.price))
    assert.ok(data.plans[unit.plan])
    assert.ok(data.statuses[unit.status])
  }
})
test('plan legend and areas agree',()=>{
  for(const p of Object.values(data.plans)){
    assert.equal(p.spaces.length,p.rooms+4)
    assert.equal(p.area,Number(p.spaces.reduce((s,k)=>s+k.area,0).toFixed(1)))
    for(const {rect:[x,y,w,h]} of p.spaces){
      assert.ok(x>0&&y>0&&w>0&&h>0)
      assert.ok(x+w<p.drawing.size[0]&&y+h<p.drawing.size[1])
    }
  }
})
test('price buckets cover all apartments once, including boundaries',()=>{
  const matches=data.priceRanges.flatMap(r=>findUnits(data,null,null,r.id))
  assert.equal(matches.length,32)
  assert.equal(new Set(matches).size,32)
  const boundary={...data,apartments:[{price:750000000},{price:1000000000}]}
  assert.deepEqual(findUnits(boundary,null,null,'mid'),[{price:750000000}])
  assert.deepEqual(findUnits(boundary,null,null,'high'),[{price:1000000000}])
})
test('filters apply together on the selected floor',()=>{
  assert.deepEqual(findUnits(data,5,2,'mid').map(f=>f.number),[17,20])
  assert.equal(findUnits(data,7,3,'low').length,0)
  assert.equal(findUnits(data,7,3,'high')[0].number,27)
})
test('Uzbek price and area separators',()=>{
  assert.equal(formatPrice(939600000),'939 600 000')
  assert.equal(areaText(64.8),'64,8 m²')
})
