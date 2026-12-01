const byId = id => document.getElementById(id)
const storageKey = 'ember-forge-v1'
const fresh = () => ({ coins: 90, stage: 1, wave: 0, level: 1, gear: [null,null,null], loot: null })
let state = fresh()
try { const saved = localStorage.getItem(storageKey); if (saved) state = JSON.parse(saved) } catch {}
function save() { try { localStorage.setItem(storageKey, JSON.stringify(state)) } catch {} }
const types = ['무기','갑옷','부적']
const names = ['잿불 망치','흑철 흉갑','황혼 부적']
const grades = ['일반','희귀','영웅','전설']
const colors = ['#e1e5f0','#84d2ff','#dea9ff','#ffd27a']
const power = index => state.gear[index]?.power || 0
const maxHp = () => 42 + power(1)*5
const attack = () => 8 + power(0) + power(2) + bonus(1) + growth.equipped[1].length*growth.research[2] + 2*growth.research[1]
const boss = () => state.wave === 2
const enemyMax = () => 13 + state.stage*4 + state.wave*3 + (boss() ? 12 : 0)
const forgePrice = () => 25 + (state.level - 1)*7
const upgradePrice = () => state.level*80
const salePrice = () => 9 + state.loot.grade*4 + state.level
let hp = maxHp()
let enemy = enemyMax()
let paused = false
let cooldown = 0
let strike = -2000
let advance = -2000

const growth = state.growth ??= {day:'',keys:[],wallet:[6,6,4],levels:[Array(6).fill(0),Array(6).fill(0)],equipped:[[],[]],research:[0,0,0,0],eggs:[]}
let tab = 0
let run = null
let beats = 0
let message = ''
