import { useEffect, useState } from "react";
import { num } from "../utils/format";
type Entry={id:string;name:string;cp:number;stage:number;era:number};
const key="epoch-forge-rank-profile";
const read=()=>{try{return JSON.parse(localStorage.getItem(key)||"null")||{name:"",token:""}}catch{return {name:"",token:""}}};
const readFriends=():Entry[]=>{try{const x=JSON.parse(localStorage.getItem(key+"-friends")||"[]");return Array.isArray(x)?x.filter(valid).slice(0,50):[]}catch{return []}};
function valid(x:any):x is Entry{return !!x&&typeof x.id==="string"&&x.id.length<=100&&typeof x.name==="string"&&x.name.length>0&&x.name.length<=16&&Number.isFinite(x.cp)&&x.cp>=0&&Number.isInteger(x.stage)&&x.stage>=0&&x.stage<=1000&&Number.isInteger(x.era)&&x.era>=0&&x.era<=7}
export default function Ranking({best,stage,era}:{best:number;stage:number;era:number}){
 const [profile,setProfile]=useState(read),[friends,setFriends]=useState(readFriends),[code,setCode]=useState(""),[rows,setRows]=useState<Entry[]>([]),[online,setOnline]=useState<"loading"|"ready"|"off"|"error">("loading"),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const [mode,setMode]=useState(0);
 async function refresh(){try{const res=await fetch("/api/ranking",{cache:"no-store"});if(res.status===503){setOnline("off");return}if(!res.ok)throw Error();const data=await res.json();setRows(Array.isArray(data.rows)?data.rows.filter(valid):[]);setOnline("ready")}catch{setOnline("error")}}
 useEffect(()=>{void refresh()},[]);
 function saveProfile(){const name=profile.name.trim().slice(0,16);if(!name){setMessage("닉네임을 입력하세요.");return null}const token=profile.token||Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,"0")).join("");const p={name,token};try{localStorage.setItem(key,JSON.stringify(p))}catch{}setProfile(p);return p}
 async function submit(){const p=saveProfile();if(!p)return;setBusy(true);try{const r=await fetch("/api/ranking",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:p.name,token:p.token,cp:best,stage,era})});if(!r.ok)throw Error();setMessage("최고 기록 등록 완료");await refresh()}catch{setMessage("등록하지 못했습니다. 서버 연결 또는 설정을 확인하세요.")}finally{setBusy(false)}}
 async function share(){const p=saveProfile();if(!p)return;const entry={id:p.token.slice(0,12),name:p.name,cp:best,stage,era};const out=JSON.stringify(entry);setCode(out);try{await navigator.clipboard.writeText(out);setMessage("친구 비교 코드 복사 완료")}catch{setMessage("아래 비교 코드를 복사하세요.")}}
 function add(){try{const x=JSON.parse(code);if(!valid(x)||x.id===profile.token.slice(0,12))throw Error();const current=friends.find(a=>a.id===x.id);const updated=[...friends.filter(a=>a.id!==x.id),current&&current.cp>x.cp?current:x].sort((a,b)=>b.cp-a.cp).slice(0,50);localStorage.setItem(key+"-friends",JSON.stringify(updated));setFriends(updated);setCode("");setMessage("친구 기록 추가 완료")}catch{setMessage("유효한 친구 비교 코드를 붙여넣으세요.")}}
 const local=[...friends,{id:"me",name:profile.name||"나",cp:best,stage,era}].sort((a,b)=>b.cp-a.cp);
 return <div className="rankPanel"><div className="segments"><button className={!mode?"active":""} onClick={()=>setMode(0)}>전체 랭킹</button><button className={mode?"active":""} onClick={()=>setMode(1)}>친구 비교</button></div>
 <label>닉네임 <input maxLength={16} value={profile.name} placeholder="16자 이내" onChange={e=>setProfile({...profile,name:e.target.value})}/></label>
 {!mode?<><p className="hint">최고 전투력 기준 TOP 50 · 브라우저 저장 기반 비공식 기록이며 조작 방지 인증은 아직 없습니다.</p>{online==="ready"?<div className="actions"><button disabled={busy} onClick={submit}>내 최고 기록 등록</button><button onClick={refresh}>새로고침</button></div>:<p>{online==="loading"?"랭킹 불러오는 중…":online==="off"?"온라인 랭킹 DB 연결 준비 중입니다. 친구 비교는 지금 이용할 수 있습니다.":"랭킹 서버에 연결하지 못했습니다."}</p>}</>:<><p className="hint">친구끼리 비교 코드를 보내고 등록하면 이 기기에서 순위를 비교합니다. 자동 동기화되지 않습니다.</p><div className="actions"><button onClick={share}>내 기록 복사</button><button onClick={add}>친구 기록 추가</button></div><textarea rows={3} value={code} onChange={e=>setCode(e.target.value)} placeholder="친구가 보낸 기록 코드 붙여넣기"/></>}
 <div className="rankRows">{(mode?local:rows).map((r,i)=><div key={r.id} className={r.id==="me"?"rankMe":""}><b>{i+1}</b><span>{r.name}<small>구역 {r.stage}</small></span><strong>{num(r.cp)}</strong></div>)}</div>
 {!mode&&online==="ready"&&!rows.length&&<p>첫 기록을 등록해 보세요.</p>}<p role="status">{message}</p></div>
}
