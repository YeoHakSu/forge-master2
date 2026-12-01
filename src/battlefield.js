const ctx = byId('field').getContext('2d')
function rect(x,y,w,h,color) { ctx.fillStyle = color; ctx.fillRect(x,y,w,h) }
function paint(time) {
  frame = 0
  ctx.setTransform(1.5,0,0,1.5,0,0)
  const walk = Math.max(0,1-(time-advance)/750)
  const offset = ((state.stage*3+state.wave-walk)*42)%96
  rect(0,0,320,234,'#9bdeca')
  rect(0,35,320,199,'#85c9a1')
  rect(0,73,320,161,'#72b892')
  function oval(x,y,rx,ry,color) {
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2)
    ctx.fill()
  }
  function grove(x,y) {
    oval(x+3,y+4,17,4,'#60a584')
    rect(x-2,y-12,5,17,'#815638')
    for (const [dx,dy,r] of [[-7,-14,9],[7,-15,9],[0,-23,10]]) {
      oval(x+dx,y+dy,r,r,'#437d63')
      oval(x+dx,y+dy-2,r-1,r-1,'#a6cc74')
    }
  }
  for(let i=0;i<6;i++) {
    const x=i*96-offset
    grove(x,72+(i%2)*9)
    grove(x+25,211+(i%2)*12)
    oval(x+49,92,7,3,'#699c86')
    oval(x+49,90,5,3,'#c5d1b8')
  }
  ctx.fillStyle='#b58056'
  ctx.beginPath()
  ctx.moveTo(0,106); ctx.bezierCurveTo(85,94,216,120,320,103)
  ctx.lineTo(320,160); ctx.bezierCurveTo(215,179,94,147,0,164); ctx.fill()
  ctx.fillStyle='#e9bb82'
  ctx.beginPath()
  ctx.moveTo(0,109); ctx.bezierCurveTo(85,97,216,123,320,106)
  ctx.lineTo(320,157); ctx.bezierCurveTo(215,176,94,144,0,161); ctx.fill()
  for(let i=0;i<12;i++) rect(i*36-offset,151+i%3,3,1,'#cfa375')
  ctx.translate(0,18)
  const hit = !paused && strike > 0 && time-strike < 200
  const x = hit ? 120 : 100 + Math.sin(walk*18)*3
  rect(x-7,122,41,4,'#423747')
  if (hp) {
    rect(x,105,7,16,'#bd765b')
    rect(x+7,90,18,10,'#eec095')
    rect(x+6,86,19,6,'#c2cadd')
    rect(x+10,90,18,4,'#8598b8')
    rect(x+22,94,3,3,'#372c43')
    rect(x+7,100,20,14,'#4c89a9')
    rect(x+11,114,6,9,'#222a3d')
    rect(x+22,114,6,9,'#222a3d')
    rect(x+28,99,4,17,'#b88765')
    rect(x+25,94,13,8,state.gear[0] ? colors[state.gear[0].grade] : '#d4d4dd')
  }
  const bob = !paused && Math.floor(time/390)%2 ? 2 : 0
  ctx.translate(walk*125,0)
  const size = boss() ? 8 : 0
  rect(195,122,43+size,4,'#423747')
  rect(203-size,100-size+bob,30+size,18+size,hit?'#ffab83':'#746b93')
  rect(208-size,95-size+bob,18+size,7,'#a59ab7')
  rect(206-size,104+bob,4,4,'#ffd27a')
  rect(214,104+bob,4,4,'#ffd27a')
  rect(198-size,113+bob,14+size,7,'#504e70')
  rect(223,113+bob,14,7,'#504e70')
  if (!walk && hit && hp) { rect(148,100,44,2,'#ffd27a'); rect(167,96,21,2,'#f48b65') }
  syncAnimation()
}

let frame = 0
function syncAnimation() {
  if (tab || paused || document.hidden) {
    cancelAnimationFrame(frame)
    frame = 0
  } else if (!frame) {
    frame = requestAnimationFrame(paint)
  }
}
