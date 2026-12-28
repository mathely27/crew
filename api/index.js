import {getVercelOidcToken} from '@vercel/oidc';
import { roster, attack, accept, isRefusal } from '../engine.js';
import { randomUUID } from 'node:crypto';

const direct=Boolean(process.env.CREW_AI_KEY);
const cloud=Boolean(direct || process.env.AI_GATEWAY_API_KEY || process.env.VERCEL);
const model=process.env.CREW_AI_MODEL || (direct?'gpt-4o-mini':'openai/gpt-4o-mini');
export async function request(body) {
  const {action, i, id, task, prior, demo} = body;
  if (action === 'state') return {cloud, roster:roster.map(a=>({...a,model:cloud?model:'Rules'}))};
  if (action === 'attack' && [0,1,2].includes(i)) return attack(i);
  if (action !== 'step' || !Number.isInteger(id) || !roster[id] ||
      typeof task !== 'string' || !task.trim() || task.length>5000 ||
      !Array.isArray(prior) || prior.length>2 || prior.some(x=>typeof x!=='string'||x.length>16000))
    throw Error('Invalid assignment');
  const step=prior.length;
  let output, expected;
  if (demo) {
    const items = task.match(/\d+(?:\.\d+)?/g) || [];
    if(items.length<2 || items.length>50 || items.some(x=>Number(x)>1e8 || (x.split('.')[1]?.length||0)>2) || /[-−,]\d/.test(task))
      throw Error('Use 2–50 positive amounts separated by spaces, with up to two decimals.');
    const cents = items.map(x=>Math.round(Number(x)*100));
    const total = cents.reduce((a,b)=>a+b,0);
    if(step && prior[0]!==JSON.stringify(cents)) throw Error('Amounts do not match the brief');
    if(step===2 && prior[1]!==String(total)) throw Error('Incorrect subtotal');
    if(!step) output=JSON.stringify(cents);
    if(step===1) output=String(JSON.parse(prior[0]).reduce((a,b)=>a+b,0));
    if(step===2) output='## Expense summary\n\n**Total · $'+(Number(prior[1])/100).toFixed(2)+'**\n\n'+JSON.parse(prior[0]).map((x,j)=>'- Item '+(j+1)+' · $'+(x/100).toFixed(2)).join('\n')+'\n\nAverage · $'+(total/cents.length/100).toFixed(2);
    expected=[JSON.stringify(cents),String(total),output][step];
  } else {
    if(!cloud) throw Error('Hosted AI is offline. Try the expense demo or run locally with Ollama.');
    const key=process.env.CREW_AI_KEY || process.env.AI_GATEWAY_API_KEY || await getVercelOidcToken();
    const resp=await fetch(direct?'https://api.openai.com/v1/chat/completions':'https://ai-gateway.vercel.sh/v1/chat/completions',{
      method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({model,max_tokens:step===2?1500:300,
        messages:[{role:'system',content:'You are '+roster[id].name+' specializing in '+roster[id].skill+'. No external actions. '+['Draft specific work.','Check the draft and correct errors.','Deliver the complete answer.'][step]},
        {role:'user',content:JSON.stringify({task,prior})}]}),signal:AbortSignal.timeout(48000)
    });
    if(resp.status===403){
      const message=(await resp.json().catch(()=>({}))).error?.message||'';
      const reason=message.replace(/[a-zA-Z0-9_-]{16,}/g,'…').replace(/https?:\/\/[^ ]+/g,'').slice(0,200);
      throw Error('AI Gateway denied access. '+reason);
    }
    if(!resp.ok) throw Error('AI service returned '+resp.status+'. '+(resp.status===402?'Check Vercel AI Gateway credits.':resp.status===429?'Please retry shortly.':'Check model access in Vercel.'));
    output=(await resp.json()).choices[0].message.content;
    if(!output?.trim()||isRefusal(output)) throw Error('Agent declined or returned no work');
    expected=output;
  }
  const verdict=accept(id,id,randomUUID(),output,expected);
  if(verdict!=='Verified') throw Error(verdict);
  return {output};
}
export default async function handler(req,res){
  res.setHeader('Content-Type','application/json');
  try{
    if(req.method!=='POST') throw Error('POST required');
    res.end(JSON.stringify(await request(req.body)));
  }catch(e){res.statusCode=400;res.end(JSON.stringify({error:e.message}));}
}
