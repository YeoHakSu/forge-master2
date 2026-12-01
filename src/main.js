;['전투','던전','스킬','펫','기술'].forEach((name,i)=>byId('navigation').append(button(name,()=>{
  if (run && i!==1) {message='탐험을 마치거나 철수하면 이동할 수 있습니다.';drawPanel();return}
  tab=i;message='';drawPanel()
})))
drawPanel()

render()
document.addEventListener('visibilitychange', syncAnimation)
setInterval(tick,850)
