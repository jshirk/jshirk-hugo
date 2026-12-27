// Only the active branch's spoken words belong in a model request.
// Keep the first exchange and twelve recent pairs. Recover up to two older
// exchanges when a distinctive word resurfaces. No summarization request.
const recent = 12
const terms = text => new Set((text.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu)||[])
  .filter(w=>!['about','that','what','there','when','then','been','would','think','this','just','your','really','more','have','with','from','they','could','like','said','were','feel','know','want','still'].includes(w)))

export function contextWindow(turns,line){
  const pair=({line,reply})=>({line,reply})
  if(turns.length<=recent+3)return {history:turns.map(pair)}
  const cut=turns.length-recent
  const keys=terms(line)
  const matches=[]
  for(let i=1;i<cut;i++){
    const t=turns[i]
    const score=[...terms(t.line+' '+t.reply)].reduce((n,k)=>n+(keys.has(k)?k.length:0),0)
    if(score)matches.push({i,score})
  }
  const picked=matches.sort((a,b)=>b.score-a.score||b.i-a.i).slice(0,2).map(m=>m.i).sort((a,b)=>a-b)
  const indices=[0,...picked,...Array.from({length:recent},(_,i)=>cut+i)]
  return {history:indices.map(i=>pair(turns[i])),turnNumbers:indices.map(i=>i+1)}
}

export const behaviors={'':'Use my description',guarded:'Keeps it surface-level',settled:'Thinks it’s already settled',dispute:'Disputes what was said',humor:'Makes a joke',avoid:'Acts like everything is fine',withdraw:'Goes quiet or leaves',counter:'Turns it back on me',blunt:'Says it bluntly',repair:'Tries to work it out'}
export const paths={usual:'How it usually goes',hope:'What I hope will happen',fear:'What I’m afraid might happen'}

// Local, editable export only. Never include credentials or send this to the partner.
export function reviewContext(scene,plan,archive,answers={}){
  const rows=['Conversation Crucible · Private review','','Context']
  function answer(question,value){
    if(value?.trim())rows.push(question+' '+value.trim())
  }
  answer('What’s going on?',scene.intro)
  answer('Who are you talking to?',scene.role||scene.them)
  if(scene.path)answer('Which version are you practicing?',paths[scene.path])
  const versions=new Map()
  const otherAnswers=Object.entries(answers.outcomes||{}).map(([path,outcome])=>({path,outcome:outcome.trim()}))
  for(const t of [...archive,scene,...otherAnswers]){
    if(t.outcome&&paths[t.path]){
      const key=t.path+'|'+t.outcome
      if(!versions.has(key))versions.set(key,t)
    }
  }
  for(const t of versions.values()){
    const origin=t.id?' (from #'+t.id+')':''
    answer((t.path==='hope'?'What would you love to hear?':'What response do you dread?')+origin,t.outcome)
  }
  answer('What do they tend to say or do?',scene.reaction)
  if(scene.behavior)answer('Their usual response ·',behaviors[scene.behavior])
  answer('What happens between you?',scene.pattern)
  answer('What else matters between you?',scene.history)
  answer('If they told a friend about this, what might they say?',scene.perspective)
  if(answers.originalOpening!==scene.opening)answer('Opening as entered ·',answers.originalOpening)
  if(scene.userFirst)rows.push('You opened the conversation.')
  else answer('Their opening ·',scene.opening)
  if(plan.reflex||plan.trigger||plan.action){
    rows.push('','My private plan')
    answer('What happens inside you?',plan.reflex)
    answer('When…',plan.trigger)
    answer('I want to…',plan.action)
  }
  for(const t of archive){
    if(t.intent)answer('#'+t.id+' · What were you trying to do with this reply?',t.intent)
  }
  rows.push('','Conversation')
  return rows
}
