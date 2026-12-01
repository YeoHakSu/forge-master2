const skills = ['불꽃 파문','유성 타격','번개 고리','수정 가시','서리 칼날','태양 섬광']
const pets = ['숯빛 여우','달잠 나방','바위 수달','별빛 담비','노을 매','이끼 거북']
const icons = [['🔥','☄️','⚡','💎','❄️','☀️'],['🦊','🦋','🦦','🐾','🦅','🐢']]
const places = ['구리 갱도','메아리 협곡','달빛 온실','별가루 탑']
const rewards = ['골드 65 G','스킬 조각 4개','부화석 4개','연구석 3개']
const tech = ['담금질','전투 훈련','교감','탐광']
const detail = ['제작 장비 능력치 +1','기본 공격력 +2','장착 펫마다 공격력 +1','처치 보상 +2 G']

function resetKeys() {
  const day = new Date().toISOString().slice(0,10)
  if (growth.day !== day) { growth.day=day; growth.keys=[2,2,2,2]; save() }
}
function bonus(kind) {
  return growth.equipped[kind].reduce((n,i)=>n+growth.levels[kind][i],0)
}
function damage() {
  beats++
  return attack() + (beats%3===0 ? bonus(0)*3 : 0)
}
function endRun(win) {
  const i=run.index
  run=null
  if (win) {
    growth.keys[i]--
    if (i===0) state.coins+=65
    else growth.wallet[i-1]+=i===3?3:4
  }
  message=win ? places[i]+' 완료 · '+rewards[i]+' 획득' : '탐험 종료 · 열쇠는 보존됩니다.'
  save()
  drawPanel()
  render()
}
function dungeonTurn() {
  run.foe=Math.max(0,run.foe-damage())
  if (!run.foe) { endRun(true); return }
  run.hp=Math.max(0,run.hp-3-run.index*2)
  if (!run.hp) { endRun(false); return }
  drawPanel()
}

function button(label,action,disabled=false) {
  const b=document.createElement('button')
  b.textContent=label; b.disabled=disabled; b.onclick=action
  return b
}
function drawPanel() {
  const panel=byId('panel')
  panel.replaceChildren()
  panel.hidden=!tab
  document.querySelectorAll('main > .scene, main > section:not(#panel)').forEach(el=>el.hidden=!!tab)
  document.querySelectorAll('#navigation button').forEach((b,i)=>b.setAttribute('aria-pressed',i===tab))
  syncAnimation()
  if (!tab) return
  const heading=document.createElement('h2')
  heading.textContent=['','던전 탐험','스킬 도감','펫 도감','기술 연구'][tab]
  panel.append(heading)
  function line(t) { const p=document.createElement('p');p.textContent=t;panel.append(p) }
  function card(title,desc,...actions) {
    const el=document.createElement('article'),h=document.createElement('strong'),p=document.createElement('p')
    h.textContent=title;p.textContent=desc;el.append(h,p,...actions);panel.append(el)
  }
  if (message) line(message)
  if (tab===1) {
    resetKeys()
    line('열쇠는 매일 오전 9시(한국 시간)에 충전되며 승리할 때 1개 소모됩니다.')
    if (run) {
      card(places[run.index], '내 체력 '+run.hp+' · 수호자 체력 '+run.foe,button('철수',()=>endRun(false)))
    } else places.forEach((name,i)=>card(name,rewards[i]+' · 열쇠 '+growth.keys[i]+'/2',button('탐험',()=>{
      run={index:i,hp:maxHp(),foe:55+i*23};paused=false;message='';drawPanel()
    },growth.keys[i]<1)))
  } else if (tab===4) {
    line('연구석 '+growth.wallet[2]+'개')
    tech.forEach((name,i)=>{
      const level=growth.research[i],cost=2+level
      card(name+' · Lv.'+level,detail[i],button('연구 · '+cost,()=>{
        growth.wallet[2]-=cost;growth.research[i]++;finish(name+' 연구 완료')
      },growth.wallet[2]<cost || (i>=2 && !growth.research[i-2])))
    })
    line('교감은 담금질, 탐광은 전투 훈련을 1회 연구하면 열립니다.')
  } else {
    const k=tab-2, names=k?pets:skills, levels=growth.levels[k], equipped=growth.equipped[k]
    line((k?'부화석 ':'스킬 조각 ')+growth.wallet[k]+'개 · 장착 '+equipped.length+'/3')
    function summon() {
      const i=Math.floor(Math.random()*names.length)
      levels[i]++
      return names[i]+' Lv.'+levels[i]
    }
    panel.append(button(k?'펫 소환 · 2개':'스킬 소환 · 2개',()=>{
      growth.wallet[k]-=2;finish(summon()+' 획득')
    },growth.wallet[k]<2))
    if(k) {
      panel.append(button('알 부화 시작 · 1개',()=>{
        growth.wallet[1]--;growth.eggs.push(Date.now()+60000);finish('1분 뒤 부화합니다.')
      },growth.wallet[1]<1 || growth.eggs.length>=3))
      growth.eggs.forEach((end,i)=>panel.append(button(Date.now()<end?'부화 중 · '+Math.ceil((end-Date.now())/1000)+'초':'부화 완료 · 받기',()=>{
        growth.eggs.splice(i,1);finish(summon()+' 탄생')
      },Date.now()<end)))
    }
    names.forEach((name,i)=>{
      const on=equipped.includes(i),level=levels[i]
      card(icons[k][i]+' '+name,level?'Lv.'+level+' · '+(k?'상시 공격 +'+(level+growth.research[2]):'3회마다 피해 +'+(level*3)):'미발견',
        button(on?'해제':'장착',()=>{
          growth.equipped[k]=on?equipped.filter(v=>v!==i):equipped.concat(i);finish('')
        },!level || (!on&&equipped.length>=3)))
    })
  }
}
function finish(text) { message=text; save();drawPanel();render() }
