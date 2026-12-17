// 1936 World Hegemony v0.9 — Node.js 18+; keep OPENAI_API_KEY on the server.
const http=require('http'),fs=require('fs'),path=require('path');
const PORT=Number(process.env.PORT||8788),ROOT=__dirname;
const MODEL=process.env.OPENAI_MODEL||'gpt-6.3-astra';
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json'};
const send=(res,status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'});res.end(JSON.stringify(obj));};
async function callOpenAI(input){
 const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Authorization':'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:MODEL,input})});
 const data=await r.json();if(!r.ok)throw new Error(data.error?.message||'OpenAI API请求失败（HTTP '+r.status+'）');
 const text=(data.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n');
 return text;
}
function parseJSON(text){
 try{return JSON.parse(text)}catch(e){
  const match=String(text).match(/\{[\s\S]*\}/);if(match)return JSON.parse(match[0]);throw new Error('模型返回内容不是有效JSON');
 }
}
http.createServer((req,res)=>{
 if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
 if(req.method==='GET'&&req.url==='/api/status'){return send(res,200,{ok:true,apiConfigured:Boolean(process.env.OPENAI_API_KEY),model:MODEL,provider:'OpenAI Responses API'});}
 if(req.method==='POST'&&(req.url==='/api/ai'||req.url==='/api/world-ai'||req.url==='/api/command')){
  if(!process.env.OPENAI_API_KEY)return send(res,503,{error:'服务器未配置 OPENAI_API_KEY'});
  let body='';req.on('data',c=>{body+=c;if(body.length>180000){req.destroy();}});
  req.on('end',async()=>{try{
   const p=JSON.parse(body||'{}');
   if(req.url==='/api/ai'){
    const input=`你是1936年世界历史策略模拟游戏中的中立AI参谋。用中文分析局势。严格区分历史事实、游戏状态和推演建议，不要声称已经执行行动。\\n状态：${JSON.stringify(p.context||{})}\\n问题：${String(p.question||'').slice(0,4000)}`;
    const answer=await callOpenAI(input);return send(res,200,{answer});
   }
   if(req.url==='/api/command'){
    const allowed=['建设民用工厂','建设军用工厂','提高稳定度','提高税率','降低税率','工业优先','民生优先','征募步兵','组建装甲部队','组建空军','全国动员','查看军事报告','查看国家报告'];
    const input=`你是策略游戏指令解析器。把玩家自然语言指令映射到且仅映射到一个允许的标准命令。不得执行行动，不得修改数据。若无法准确匹配，返回空字符串。只输出JSON：{\"command\":\"...\"}。允许命令：${JSON.stringify(allowed)}。玩家国家：${String(p.country||'').slice(0,80)}；日期：${String(p.date||'').slice(0,40)}；原始指令：${String(p.command||'').slice(0,500)}`;
    const parsed=parseJSON(await callOpenAI(input));const command=allowed.includes(parsed.command)?parsed.command:'';return send(res,200,{command});
   }
   const world=p.world||{};
   const input=`你是1936年架空历史策略模拟器的国家决策协调AI。根据输入的世界状态，为每个非玩家国家各生成恰好一个可执行决策。玩家国家不得被你控制。所有决策必须符合国家战略目标、国库、稳定度、外交关系、战争状态与现有条约。禁止凭空创造国家、战争结果、历史事实或资源。只输出JSON对象，不要Markdown。\\n允许 action：diplomacy（需要target，改善关系，intensity 1-8）、trade（需要target，贸易）、industry（工业投资）、mobilize（动员）、reform（国内改革）、defense（防御准备）、pressure（外交施压，需要target）、alliance（结盟，需要target且关系应友好）。\\nJSON格式：{\"actions\":[{\"country\":\"ger\",\"action\":\"mobilize\",\"target\":\"fra\",\"intensity\":3,\"reason\":\"简短中文理由\"}],\"worldNews\":\"不超过100字的世界新闻；只描述本回合数据支持的局势，不编造具体历史事件\"}\\n每个非玩家国家最多一个行动，优先避免重复无效行动。国家ID和状态：${JSON.stringify(world)}`;
   const raw=await callOpenAI(input);const parsed=parseJSON(raw);
   const allowed=new Set(['diplomacy','trade','industry','mobilize','reform','defense','pressure','alliance']);
   const ids=new Set((world.countries||[]).map(c=>c.id)),player=world.playerCountry;
   const seen=new Set(),actions=(Array.isArray(parsed.actions)?parsed.actions:[]).filter(a=>{
    if(!a||!ids.has(a.country)||a.country===player||seen.has(a.country)||!allowed.has(a.action))return false;
    if(a.target&&!ids.has(a.target))return false;seen.add(a.country);return true;
   }).slice(0,12).map(a=>({country:a.country,action:a.action,target:a.target||null,intensity:Number(a.intensity)||4,approvalDelta:Number(a.approvalDelta)||2,reason:String(a.reason||'政府根据国家利益作出政策调整。').slice(0,240)}));
   return send(res,200,{actions,worldNews:String(parsed.worldNews||'各国政府继续评估国际形势。').slice(0,400)});
  }catch(e){return send(res,502,{error:e.message});}});
  return;
 }
 const url=req.url.split('?')[0],name=url==='/'?'index.html':decodeURIComponent(url.slice(1)),file=path.resolve(ROOT,name);
 if(file!==ROOT&&!file.startsWith(ROOT+path.sep))return send(res,403,{error:'Forbidden'});
 fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream'});res.end(data);});
}).listen(PORT,()=>console.log('1936 World Hegemony v0.10: http://localhost:'+PORT+' | Model: '+MODEL));
