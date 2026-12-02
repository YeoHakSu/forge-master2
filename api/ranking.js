import { createHash } from "node:crypto";
const Z="epoch:rank:v1",H=Z+":profiles";
async function redis(cmd){
 const url=process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL;
 const token=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN;
 const r=await fetch(url,{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(cmd),signal:AbortSignal.timeout(5000)});
 if(!r.ok)throw Error("storage");const x=await r.json();if(x.error)throw Error("storage");return x.result;
}
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(!(process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL)||!(process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN))return res.status(503).json({error:"ranking_not_configured"});
 try{
 if(req.method==="GET"){
  const ids=await redis(["ZREVRANGE",Z,0,49]);const rows=ids.length?await redis(["HMGET",H,...ids]):[];
  return res.status(200).json({rows:rows.filter(Boolean).map(s=>JSON.parse(s))});
 }
 if(req.method!=="POST"){res.setHeader("Allow","GET, POST");return res.status(405).json({error:"method"});}
 const b=typeof req.body==="string"?JSON.parse(req.body):req.body;
 if(!b||typeof b.token!=="string"||!/^[a-f0-9]{48}$/.test(b.token)||typeof b.name!=="string"||!b.name.trim()||b.name.length>16||/[\u0000-\u001f\u007f]/.test(b.name)||!Number.isFinite(b.cp)||b.cp<0||b.cp>1e60||!Number.isInteger(b.stage)||b.stage<0||b.stage>1000||!Number.isInteger(b.era)||b.era<0||b.era>7)return res.status(400).json({error:"invalid_record"});
 const id=createHash("sha256").update(b.token).digest("hex");
 const row=JSON.stringify({id,name:b.name.trim(),cp:b.cp,stage:b.stage,era:b.era});
 const lua="if not redis.call('SET',KEYS[3],'1','NX','EX',10) then return 0 end; local old=redis.call('ZSCORE',KEYS[1],ARGV[1]); if not old or tonumber(ARGV[2]) >= tonumber(old) then redis.call('ZADD',KEYS[1],ARGV[2],ARGV[1]); redis.call('HSET',KEYS[2],ARGV[1],ARGV[3]); end; local n=redis.call('ZCARD',KEYS[1]); if n>1000 then local ids=redis.call('ZRANGE',KEYS[1],0,n-1001); for _,id in ipairs(ids) do redis.call('HDEL',KEYS[2],id); redis.call('ZREM',KEYS[1],id); end; end; return 1";
 const ok=await redis(["EVAL",lua,3,Z,H,Z+":rate:"+id,id,String(b.cp),row]);
 return res.status(ok?200:429).json({ok:!!ok});
 }catch{return res.status(502).json({error:"ranking_storage_unavailable"})}
}
