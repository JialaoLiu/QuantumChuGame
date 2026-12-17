'use strict'

const SUITS = ['s', 'h', 'd', 'c']
const RANK_CHARS = '23456789TJQKA'
const RANK_NAMES = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }
const CATEGORY_NAMES = ['高牌', '一对', '两对', '三条', '顺子', '同花', '葫芦', '四条', '同花顺']

function makeDeck() {
  const deck = []
  for (const r of RANK_CHARS) for (const s of SUITS) deck.push(r + s)
  return deck
}

function rankValue(card) {
  if (typeof card !== 'string' || card.length !== 2) throw new Error('无效牌面')
  return RANK_CHARS.indexOf(card[0]) + 2
}

function validateCard(card) {
  if (typeof card !== 'string' || card.length !== 2) throw new Error('无效牌面')
  const r = RANK_CHARS.indexOf(card[0])
  if (r < 0 || !SUITS.includes(card[1])) throw new Error('无效牌面')
  return card
}

function rankLabel(rank) {
  return RANK_NAMES[rank] || String(rank)
}

function straightHigh(ranks) {
  const uniq = [...new Set(ranks)].sort((a, b) => b - a)
  if (uniq.includes(14)) uniq.push(1)
  for (let i = 0; i <= uniq.length - 5; i++) {
    let ok = true
    for (let j = 1; j < 5; j++) if (uniq[i + j] !== uniq[i] - j) { ok = false; break }
    if (ok) return uniq[i]
  }
  return 0
}

function evaluate5(cards) {
  if (cards.length !== 5) throw new Error('需要五张牌')
  const ranks = cards.map(rankValue)
  const suits = cards.map(c => validateCard(c)[1])
  const counts = new Map()
  for (const r of ranks) counts.set(r, (counts.get(r) || 0) + 1)
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])
  const flush = suits.every(s => s === suits[0])
  const sh = straightHigh(ranks)
  let cat
  let tie
  if (sh && flush) { cat = 8; tie = [sh] }
  else if (groups[0][1] === 4) { cat = 7; tie = [groups[0][0], groups[1][0]] }
  else if (groups[0][1] === 3 && groups[1][1] === 2) { cat = 6; tie = [groups[0][0], groups[1][0]] }
  else if (flush) { cat = 5; tie = [...ranks].sort((a, b) => b - a) }
  else if (sh) { cat = 4; tie = [sh] }
  else if (groups[0][1] === 3) { cat = 3; tie = [groups[0][0], ...groups.slice(1).map(g => g[0]).sort((a, b) => b - a)] }
  else if (groups[0][1] === 2 && groups[1][1] === 2) {
    const pairs = [groups[0][0], groups[1][0]].sort((a, b) => b - a)
    cat = 2; tie = [...pairs, groups[2][0]]
  } else if (groups[0][1] === 2) {
    cat = 1; tie = [groups[0][0], ...groups.slice(1).map(g => g[0]).sort((a, b) => b - a)]
  } else { cat = 0; tie = [...ranks].sort((a, b) => b - a) }
  return { category: cat, tie, name: CATEGORY_NAMES[cat], score: [cat, ...tie] }
}

function compareScores(a, b) {
  const n = Math.max(a.length, b.length)
  for (let i = 0; i < n; i++) {
    const d = (a[i] || 0) - (b[i] || 0)
    if (d) return d > 0 ? 1 : -1
  }
  return 0
}

function compareHands(a, b) {
  return compareScores(a.score, b.score)
}

function evaluate(cards) {
  if (!Array.isArray(cards) || cards.length < 5 || cards.length > 7) throw new Error('需要五到七张牌')
  const uniq = new Set(cards)
  if (uniq.size !== cards.length) throw new Error('重复牌')
  cards.forEach(validateCard)
  let best = null
  const n = cards.length
  for (let a = 0; a < n - 4; a++) for (let b = a + 1; b < n - 3; b++)
    for (let c = b + 1; c < n - 2; c++) for (let d = c + 1; d < n - 1; d++)
      for (let e = d + 1; e < n; e++) {
        const h = evaluate5([cards[a], cards[b], cards[c], cards[d], cards[e]])
        if (!best || compareScores(h.score, best.score) > 0) best = h
      }
  return best
}

module.exports = { SUITS, RANK_CHARS, CATEGORY_NAMES, makeDeck, rankValue, rankLabel, validateCard, evaluate5, evaluate, compareHands, compareScores }
