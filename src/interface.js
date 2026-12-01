function say(message) { byId('notice').textContent = message }
let displayedGear = []

function render() {
  byId('coins').textContent = state.coins + ' G'
  byId('stage').textContent = '잿빛 고개 · ' + state.stage
  byId('wave').textContent = (state.wave+1) + ' / 3' + (boss() ? ' · 수문장' : '')
  byId('attack').textContent = '공격력 ' + attack()
  byId('health').textContent = '체력 ' + hp + ' / ' + maxHp()
  byId('enemyHealth').textContent = (boss() ? '수문장 ' : '암석 정령 ') + enemy + ' / ' + enemyMax()
  byId('hp').max = maxHp(); byId('hp').value = hp
  byId('ehp').max = enemyMax(); byId('ehp').value = enemy
  byId('pause').textContent = paused ? '전투 재개' : '일시정지'
  byId('level').textContent = '제작 Lv. ' + state.level
  byId('forge').textContent = '장비 제작 · ' + forgePrice() + ' G'
  byId('forge').disabled = Boolean(state.loot) || state.coins < forgePrice()
  byId('upgrade').textContent = '제작 레벨 업 · ' + upgradePrice() + ' G'
  byId('upgrade').disabled = Boolean(state.loot) || state.coins < upgradePrice()
  const item = state.loot
  byId('loot').hidden = !item
  if (item) {
    const delta = item.power - power(item.type)
    byId('lootName').textContent = grades[item.grade] + ' ' + names[item.type]
    byId('itemIcon').textContent = ['⚒️','🛡️','🔮'][item.type]
    byId('lootName').style.color = ['#554a40','#196c98','#804697','#956815'][item.grade]
    const stat = item.type === 1 ? '체력' : '공격력'
    const multiplier = item.type === 1 ? 5 : 1
    byId('comparison').textContent = stat + ' +' + item.power*multiplier + ' (' + (delta >= 0 ? '+' : '') + delta*multiplier + ')'
    byId('sell').textContent = '판매 · ' + salePrice() + ' G'
  }
  if (state.gear.every((gear, index) => gear === displayedGear[index])) return
  displayedGear = state.gear.slice()
  byId('slots').replaceChildren(...types.map((type,index) => {
    const slot = document.createElement('div')
    slot.className = 'slot'
    const label = document.createElement('small')
    label.className = 'muted'
    label.textContent = type
    const name = document.createElement('strong')
    const gear = state.gear[index]
    name.textContent = gear ? names[index] : '비어 있음'
    if (gear) name.style.color = colors[gear.grade]
    slot.append(label,name)
    return slot
  }))
}
function changed() { save(); render() }
