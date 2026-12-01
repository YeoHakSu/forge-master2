byId('pause').onclick = () => { paused = !paused; syncAnimation(); render() }

function tick() {
  resetKeys()
  if (run) { dungeonTurn(); return }
  if (tab===3 && growth.eggs.length) drawPanel()
  if (paused) return
  if (cooldown > 0) {
    cooldown--
    if (!cooldown) { hp = maxHp(); enemy = enemyMax(); say('다시 전투를 시작합니다.') }
    render()
    return
  }
  strike = performance.now()
  enemy = Math.max(0,enemy-damage())
  if (!enemy) {
    advance = performance.now()
    const reward = (boss() ? 25 : 12) + Math.floor(state.stage/2)
    state.coins += reward+growth.research[3]*2
    if (boss()) { state.stage++; state.wave = 0; hp = maxHp() }
    else { state.wave++; hp = Math.min(maxHp(),hp+5) }
    enemy = enemyMax()
    changed()
    return
  }
  hp = Math.max(0,hp-(boss() ? 4 : 2)-Math.floor(state.stage/3))
  if (!hp) { cooldown = 3; say('쓰러졌습니다. 잠시 뒤 이 전투에 다시 도전합니다.') }
  render()
}
