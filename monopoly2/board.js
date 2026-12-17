import { readFileSync } from 'node:fs'
const D_FAST = [
  ['start', '起点'],
  ['prop', '曼谷', 600, 0],
  ['card3', '停抽三张'],
  ['prop', '吉隆坡', 700, 0],
  ['tax', '所得税', 1000],
  ['rail', '东方快线', 2000],
  ['prop', '首尔', 1000, 1],
  ['chance', '机会'],
  ['prop', '台北', 1000, 1],
  ['prop', '新加坡', 1200, 1],
  ['jail', '监狱·探监'],
  ['prop', '东京', 1400, 2],
  ['util', '电力公司', 1500],
  ['prop', '香港', 1400, 2],
  ['prop', '上海', 1600, 2],
  ['rail', '欧亚铁路', 2000],
  ['prop', '北京', 1800, 3],
  ['cash5000', '现金'],
  ['prop', '悉尼', 1800, 3],
  ['prop', '莫斯科', 2000, 3],
  ['shop', '商店'],
  ['prop', '柏林', 2200, 4],
  ['chance', '机会'],
  ['prop', '罗马', 2200, 4],
  ['prop', '马德里', 2400, 4],
  ['rail', '太平洋铁路', 2000],
  ['prop', '伦敦', 2600, 5],
  ['prop', '巴黎', 2600, 5],
  ['util', '自来水', 1500],
  ['prop', '阿姆斯特丹', 2800, 5],
  ['gotojail', '进监狱'],
  ['prop', '纽约', 3000, 6],
  ['prop', '洛杉矶', 3000, 6],
  ['card3', '停抽三张'],
  ['prop', '迪拜', 3200, 6],
  ['rail', '环球高铁', 2000],
  ['chance', '机会'],
  ['prop', '硅谷', 3500, 7],
  ['tax', '奢侈税', 750],
  ['prop', '苏黎世', 4000, 7],
]
// Fast mode follows the perimeter.
const ringCell = (i, m) => {
  const k = i % m,
    q = Math.floor(i / m)
  return q === 0 ? [k, 0] : q === 1 ? [m, k] : q === 2 ? [m - k, m] : [0, m - k]
}
const map = JSON.parse(readFileSync(new URL('./shanghai-map.json', import.meta.url)))
const cells = map.tiles.map(({ c, r }) => [c + 6, r + 19])
const index = ([c, r]) => map.tiles.findIndex((t) => t.c === c && t.r === r)
const links = cells.map(([x, y]) =>
  cells.flatMap(([a, b], i) => (Math.abs(a - x) + Math.abs(b - y) === 1 ? [i] : [])),
)
const specials = {
  path: '街道',
  cash5000: '现金',
  cash10000: '现金',
  card1: '停抽两张',
  card2: '停抽两张',
  bank: '银行',
  shop: '商店',
  magic: '魔法屋',
  news: '新闻',
  minigame: '机会',
  quiz: '机会',
  hospital: '医院',
  jail: '监狱·探监',
}
const data = map.tiles.map(({ type }) => [type === 'card1' ? 'card2' : type, specials[type]])
const root = data.map((_, i) => i)
map.smallStreets.forEach(({ name, landPrice, tiles }, g) => {
  tiles.forEach((x) => (data[index(x)] = ['prop', name || '四川路', landPrice || 3000, g]))
})
// Separate deeds with the same name, never the two cells of one deed.
const district = lot => lot.name?.replace('?', '') || '外滩'
map.largeLots.forEach((lot, g) => {
  const {landPrice,tiles}=lot
  const area=district(lot)
  const peers=map.largeLots.filter(t=>district(t)===area).sort((a,b)=>a.tiles[0][0]-b.tiles[0][0])
  const direction=peers.indexOf(lot)===0?'西':'东'
  const name=peers.length===1?area:area==='中心公园'?direction+'园':area+'·'+direction
  for (const x of tiles) {
    root[index(x)] = index(tiles[0])
    data[index(x)] = ['big', name, landPrice || (g ? 8000 : 7200), 100 + g]
  }
})
// Exclude the two spurs unless returning from one.
const next = (i, from) => {
  const a = links[i].filter((j) => j !== from && !(i === 3 && j === 2) && !(i === 57 && j === 58))
  return a.length
    ? a
    : links[i].filter((j) => j !== from).length
      ? links[i].filter((j) => j !== from)
      : links[i]
}
const MODES = {
  fast: {
    name: '快速',
    data: D_FAST,
    cells: D_FAST.map((_, i) => ringCell(i, 10)),
    m: 10,

    next: (i, from) => [(i + (from === (i + 1) % 40 ? 39 : 1)) % 40],
    cash: 10000,
    round: 1,
    // First round, rent multiplier, income multiplier.
    steps: [
      [1, 1, 1], [5, 3, 2], [9, 8, 4], [13, 20, 8], [17, 45, 14],
      [21, 100, 24], [25, 225, 40], [29, 500, 64], [33, 1000, 96],
    ],
    salary: 6500,
    every: 5,
  },
  std: {
    name: '标准',
    data,
    cells,
    root,
    links,
    next,
    m: 19,
    cash: 60000,
    round: 1,
    pay: 0,
    every: 18,
  },
}
export { MODES }
