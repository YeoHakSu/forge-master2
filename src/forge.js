byId('forge').onclick = () => {
  if (state.loot || state.coins < forgePrice()) return
  state.coins -= forgePrice()
  const roll = Math.random()
  const bonus = Math.min(.12,(state.level-1)*.012)
  const grade = roll < .025+bonus/3 ? 3 : roll < .11+bonus ? 2 : roll < .38+bonus ? 1 : 0
  state.loot = { type: Math.floor(Math.random()*3), grade, power: growth.research[0]+state.level*2+grade*3+Math.floor(Math.random()*3) }
  say('장비를 제작했습니다.')
  changed()
}
byId('upgrade').onclick = () => {
  if (state.loot || state.coins < upgradePrice()) return
  state.coins -= upgradePrice()
  state.level++
  say('제작 레벨이 올라 장비의 기본 능력치가 높아졌습니다.')
  changed()
}
byId('equip').onclick = () => {
  if (!state.loot) return
  const oldMax = maxHp()
  const {type} = state.loot
  if (state.gear[type]) state.coins += 5 + state.gear[type].grade*4
  state.gear[type] = state.loot
  state.loot = null
  if (hp > 0) hp = Math.max(1,Math.min(maxHp(),hp+maxHp()-oldMax))
  say('장비를 장착했습니다. 교체한 장비는 골드로 정산됩니다.')
  changed()
}
byId('sell').onclick = () => {
  if (!state.loot) return
  state.coins += salePrice()
  state.loot = null
  say('장비를 판매했습니다.')
  changed()
}
