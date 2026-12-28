let generator;
self.onmessage=async ({data:{task,prior,entry}})=>{
  try{
    const {pipeline,env,TextStreamer}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js');
    env.allowLocalModels=false;
    env.backends.onnx.wasm.numThreads=1;
    generator??=await pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{
      dtype:'q8',device:'wasm',progress_callback:p=>{
        if(p.status==='progress' && p.file.endsWith('.onnx')) self.postMessage({progress:'Downloading browser AI · '+Math.floor(p.progress)+'%'});
      }
    });
    let text='';
    const streamer=new TextStreamer(generator.tokenizer,{skip_prompt:true,skip_special_tokens:true,callback_function:t=>{
      text+=t;
      self.postMessage({progress:text});
    }});
    const role=['Draft a concrete answer in under 80 words.','Check the draft and suggest precise corrections in under 60 words.','Return only the complete final answer, correcting any mistakes.'][prior.length];
    const messages=[{role:'system',content:'You are '+entry.name+', skilled in '+entry.skill+'. '+role+' You cannot take external actions.'},
      {role:'user',content:'Task: '+task+(prior.length?'\nTeam notes: '+prior.join('\n'):'')}];
    const result=await generator(messages,{max_new_tokens:prior.length===2?768:130,do_sample:false,streamer});
    const output=result[0].generated_text.at(-1).content.trim();
    if(!output) throw Error('No model output');
    self.postMessage({output});
  }catch(e){self.postMessage({error:'Browser model failed to load or run. '+e.message})}
};
