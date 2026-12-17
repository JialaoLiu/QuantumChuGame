'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const { evaluate, evaluate5, compareHands } = require('../rules/cards')

const ev = cards => evaluate(cards.split(' '))
const cmp = (a, b) => compareHands(ev(a), ev(b))

test('牌型：高牌、一对、两对、三条、顺子、同花、葫芦、四条、同花顺逐级比较', () => {
  const hands = [
    'As Kd Qh Jc 9s', 'As Ad Qh Jc 9s', 'As Ad Kh Kc 9s', 'As Ad Ah Kc 9s',
    '9s 8d 7h 6c 5s', 'As Ks Qs 9s 5s', 'As Ad Ah Kc Kd', 'As Ad Ah Ac Kd', '9s 8s 7s 6s 5s',
  ]
  const names = ['高牌', '一对', '两对', '三条', '顺子', '同花', '葫芦', '四条', '同花顺']
  for (let i = 0; i < hands.length; i++) {
    const h = ev(hands[i]); assert.equal(h.category, i); assert.equal(h.name, names[i])
    if (i) assert.equal(compareHands(h, ev(hands[i - 1])), 1, names[i] + ' 应大于 ' + names[i - 1])
  }
})

test('顺子：A 可作最小张 A2345，且小于 23456', () => {
  const wheel = ev('As 2d 3h 4c 5s')
  assert.equal(wheel.category, 4); assert.deepEqual(wheel.tie, [5])
  assert.equal(cmp('As 2d 3h 4c 5s', '2s 3d 4h 5c 6s'), -1)
  assert.equal(cmp('As 2d 3h 4c 5s', 'Ts Jd Qh Kc As'), -1)
})

test('A 的两种顺子：皇家同花顺、普通高 A 顺子与轮子高牌不误判', () => {
  const royal = ev('As Ks Qs Js Ts')
  assert.equal(royal.category, 8); assert.deepEqual(royal.tie, [14])
  assert.equal(cmp('As Ks Qs Js Ts', '9s 8s 7s 6s 5s'), 1)
  assert.equal(ev('As Kd Qh Jc Ts').category, 4)
  assert.equal(ev('As Kd Qh Jc 9s').category, 0)
})

test('一对比较：大对子胜，小对子相同比三张踢脚', () => {
  assert.equal(cmp('As Ad Kc 5h 2s', 'Kd Kc Ah 5s 2d'), 1)
  assert.equal(cmp('As Ad Kc 5h 2s', 'Ah Ac Qd Jc 2d'), 1)
  assert.equal(cmp('As Ad Qc 5h 2s', 'Ah Ac Kd Jc 2d'), -1)
  assert.equal(cmp('As Ad Kc Qh 2s', 'Ah Ac Kd Qc 3d'), -1)
})

test('两对比较：先比大对，再比小对，最后比踢脚', () => {
  assert.equal(cmp('As Ad Kc Kh 2s', 'Kd Kc Qh Qs Ad'), 1)
  assert.equal(cmp('Ks Kd Qc Qh 2s', 'Ad Ac Qh Qs 2d'), -1)
  assert.equal(cmp('As Ad Qc Qh 9s', 'Kd Kc Qh Qs As'), 1)
  assert.equal(cmp('As Ad 7c 7h Qs', 'Kd Kc 7h 7s As'), 1)
  assert.equal(cmp('Qs Qd 7c 7h As', 'Kd Kc 7h 7s Qs'), -1)
})

test('两对相同对子时，单张踢脚决定胜负', () => {
  assert.equal(cmp('As Ad 7c 7h Qs', 'Ah Ac 7d 7s Js'), 1)
  assert.equal(cmp('As Ad 7c 7h Qs', 'Ah Ac 7d 7s Js'), 1)
  assert.equal(cmp('Ks Kd 7c 7h Qs', 'Kh Kc 7d 7s Qh 3d').valueOf(), 0)
})

test('三条、葫芦、四条分别比较主体与踢脚', () => {
  assert.equal(cmp('Qs Qd Qc 9h 8s', 'Qh Qs Qd Ah 8c'), -1)
  assert.equal(cmp('Qs Qd Qc Ah 9s', 'Qh Qs Qd Ac 8c'), 1)
  assert.equal(cmp('As Ad Ac Kh Ks', 'Kd Kc Kh As Ad'), 1)
  assert.equal(cmp('As Ad Ac Kh Ks', 'Ah Ac As Qd Qc'), 1)
  assert.equal(cmp('Ks Kd Kc Ah As', 'Kh Kc Ks Ad Ac'), 0)
  assert.equal(cmp('7s 7d 7c 7h As', '7s 7d 7c 7h Ad').valueOf(), 0)
  assert.equal(cmp('7s 7d 7c 7h As', '6s 6d 6c 6h Ad'), 1)
})

test('四条同点比踢脚，四条大于葫芦', () => {
  assert.equal(cmp('7s 7d 7c 7h As', '7s 7d 7c 7h Kd'), 1)
  assert.equal(cmp('7s 7d 7c 7h Ks', '6s 6d 6c 6h Ad'), 1)
  assert.equal(cmp('Qs Qd Qc Qh 2s', 'As Ad Ac Kh Ks'), 1)
})

test('同花逐张比较，同花顺逐张顺子高点比较，花色本身不计大小', () => {
  assert.equal(cmp('As Ks 9s 7s 5s', 'Ah Kh Qh Jh 9h'), -1)
  assert.equal(cmp('As Ks Qs 7s 5s', 'Ah Kh Jh 9h 8h'), 1)
  assert.equal(cmp('As Ks 9s 7s 5s', 'Ah Kh 8h 6h 4h'), 1)
  assert.equal(cmp('9s 8s 7s 6s 5s', '9h 8h 7h 6h 5h'), 0)
  assert.equal(cmp('6s 5s 4s 3s 2s', '5h 4h 3h 2h Ah'), 1)
})

test('高牌、顺子高点与七张选五取最佳牌型', () => {
  assert.equal(cmp('As Kd 9h 7c 5s', 'Ad Kh 9s 7d 5c'), 0)
  assert.equal(cmp('As Kd Qh 9c 5s', 'Ad Kh Qs 8d 5c'), 1)
  assert.equal(cmp('9s 8d 7h 6c 5s', '8s 7d 6h 5c 4s'), 1)
  const seven = ev('As Ks Qs Js Ts 2d 3c')
  assert.equal(seven.category, 8); assert.deepEqual(seven.tie, [14])
  assert.equal(ev('2h 3h 4h 5h 9h Kd Ac').category, 5)
  assert.equal(ev('As Ad Ac Kh Kd 2s 3c').name, '葫芦')
})

test('evaluate5 拒绝五张以外，evaluate 拒绝重复牌或不足五张', () => {
  assert.throws(() => evaluate5(['As', 'Kd']))
  assert.throws(() => evaluate(['As', 'As', 'Kd', 'Qh', 'Jc']))
  assert.throws(() => evaluate(['As', 'Kd', 'Qh', 'Jc']))
})

test('零头与平分所依赖的平手比较返回 0（不同花色同点数）', () => {
  assert.equal(cmp('As Kd Qh Jc 9s', 'Ah Kc Qs Jd 9h'), 0)
  assert.equal(cmp('5s 5d 4c 4h As', '5h 5c 4d 4s Ad'), 0)
})
