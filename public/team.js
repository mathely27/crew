async function call(body,signal){
  const res=await fetch('/api/index',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal});
  if(!res.headers.get('content-type')?.includes('json')) throw Error('Crew API unavailable. Check your deployment.');
  const data=await res.json();
  if(data.error) throw Error(data.error);
  return data;
}

export async function createTeam(){
  const {roster,cloud}=await call({action:'state'});
  const state={roster,cloud,history:[],active:null};
  let controller, browser, fallback=false;
  function infer(data,signal){
    return new Promise((resolve,reject)=>{
      browser??=new Worker('/inference.js',{type:'module'});
      const abort=()=>{browser.terminate();browser=null;reject(signal.reason)};
      signal.addEventListener('abort',abort,{once:true});
      browser.onerror=()=>{signal.removeEventListener('abort',abort);browser.terminate();browser=null;reject(Error('Browser AI unavailable. Check network access.'))};
      browser.onmessage=({data:msg})=>{
        if(msg.progress!==undefined){data.entry.output=msg.progress;return}
        signal.removeEventListener('abort',abort);
        if(msg.error) reject(Error(msg.error));
        else resolve(msg);
      };
      browser.postMessage(data);
    });
  }
  async function generate(run,index,entry,signal){
    const prior=run.log.slice(0,index).map(l=>l.output);
    if(!fallback || run.demo){
      try{return await call({action:'step',id:entry.id,task:run.task,demo:run.demo,prior},signal)}
      catch(e){
        if(run.demo||signal.aborted||!/AI service|AI Gateway|Hosted AI|OIDC/i.test(e.message)) throw e;
        fallback=true;
        document.querySelector('article .status').textContent='6 agents · Browser AI';
        roster.forEach(a=>a.model='Qwen 2.5 · Browser');
      }
    }
    entry.model='Qwen 2.5 · Browser';
    entry.output='Loading browser AI · first download about 512 MB';
    return infer({task:run.task,prior,entry},signal);
  }
  function choose(run,index){
    const demo=run.demo;
    const match=/code|python|javascript|website/i.test(run.task)?1:/design|brand|visual/i.test(run.task)?4:/data|average|number|statistics/i.test(run.task)?3:0;
    const prefs=demo?[[3,0],[1,5],[2,4]]:[[match,0,4],[5,1],[match===1?1:2,0]];
    if(!demo && match===1) prefs[0]=[0,4];
    const rank=a=>a.score+(prefs[index][0]===a.id?200:prefs[index].includes(a.id)?100:0);
    const agent=roster.filter(a=>a.score>=60&&!run.log.some(l=>l.id===a.id)&&!run.skipped.includes(a.id)).sort((a,b)=>rank(b)-rank(a))[0];
    if(!agent) throw Error('No unused specialists left');
    const assignment=(demo?['Extract amounts in cents','Sum and check cents','Write the expense report']:['Prepare a draft','Check and correct the draft','Deliver the answer'])[index];
    return {...agent,assignment,model:demo?'Expense rules':agent.model,reason:agent.skill+' · trust '+agent.score,status:'Queued',output:''};
  }
  async function work(run,index){
    const entry=run.log[index];
    controller=new AbortController();
    const signal=controller.signal;
    entry.status='Working';
    run.phase=entry.name+' is working';
    try{
      if(run.demo) await new Promise(resolve=>setTimeout(resolve,2600));
      signal.throwIfAborted();
      const {output}=await generate(run,index,entry,signal);
      signal.throwIfAborted();
      entry.output=output;
      entry.status='Done';
      if(index<2) return work(run,index+1);
      run.phase='Answer ready';
      run.status='Completed';
      for(const l of run.log) roster[l.id].score=Math.min(100,roster[l.id].score+1);
      state.active=null;
    }catch(e){
      if(signal.aborted) return;
      entry.status=run.status='Incomplete';
      run.phase=e.message;
      for(const l of run.log) if(l.status==='Queued') l.status='Cancelled';
      state.active=null;
    }
  }
  return async (action,payload)=>{
    if(action==='attack') return {...state,report:await call({action,i:payload.i})};
    if(action==='start'){
      if(state.active) throw Error('Task in progress');
      const run={job:crypto.randomUUID(),task:payload.task,demo:Boolean(payload.demo),status:'Running',log:[],skipped:[]};
      for(let i=0;i<3;i++) run.log.push(choose(run,i));
      state.active=run;
      state.history.unshift(run);
      state.history.splice(30);
      work(run,0);
    }
    if(action==='stop'||action==='skip'){
      const run=state.active;
      if(!run||payload.id!==run.job) throw Error('Task already closed');
      if(action==='stop'){
        controller.abort();
        run.status='Stopped';
        run.phase='Stopped by you';
        run.log.forEach(l=>{if(l.status!=='Done') l.status='Cancelled'});
        state.active=null;
      }else{
        const i=run.log.findIndex(l=>l.status==='Working');
        const old=run.log[i];
        if(old.id!==payload.agent) throw Error('Agent already finished');
        const next=choose(run,i);
        controller.abort();
        run.skipped.push(old.id);
        next.reason=old.name+' skipped by you → '+next.reason;
        run.log[i]=next;
        work(run,i);
      }
    }
    return state;
  };
}
