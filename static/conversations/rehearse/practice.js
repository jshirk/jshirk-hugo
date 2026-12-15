import { contextWindow, reviewContext, behaviors, paths } from './session.js'
import { readMoments, suggestedMoment } from './moments.js'
export async function requestAI(code,payload){
  const res=await fetch('/api/conversations',{method:'POST',signal:AbortSignal.timeout(30000),redirect:'error',cache:'no-store',
    headers:{'content-type':'application/json',authorization:'Bearer '+code},
    body:JSON.stringify(payload)})
  if(res.status===403 || res.status===502){
    const info=await res.json().catch(()=>({}))
    const messages={
      unset:'This deploy has no pilot code. Check CONVERSATION_PILOT_CODE for this branch and Functions, then redeploy.',
      short:'The saved Netlify code needs at least 16 characters. Update it and redeploy.',
      mismatch:'The code doesn’t match this deploy. Paste the saved value, checking for extra spaces.',
      missing_key:'Pilot code accepted. Set CONVERSATION_OPENAI_API_KEY for this branch in Netlify and redeploy.',
      key_rejected:'OpenAI rejected the API key. Check the key in Netlify and redeploy. Keep your pilot code.',
      quota:'Check the API credit balance and billing limits for the organization that owns this key.',
      busy:'OpenAI is rate limiting requests. Wait a minute and try again.',
      access:'Check that this project and key can use GPT-5.4 mini with Chat Completions.',
      request:'OpenAI could not process this request. Your draft is still here.',
      service:'OpenAI is temporarily unavailable. Try again shortly.',
      origin:'Open the current preview directly in Safari and try again.'
    }
    throw Error(messages[info.reason]||'The pilot could not connect. Open the latest preview and try again.')
  }
  if(!res.ok)throw Error(res.status===429?'Too many requests. Give it a minute.':'The AI didn’t respond. Try again.')
  return res.json()
}

// One home owns access and navigation. Each practice gets fresh, tab-only state.
export function mountPractice(main, {code, mode, reviewing, onExit, onRoom}) {
const ask = payload => requestAI(code, payload)
function exit(){
  resetLog()
  leaveRoom?.()
  code=''
  onExit()
}
let leaveRoom
function show(){
  leaveRoom?.()
  leaveRoom=null
  onRoom(false)
  main.className='screen'
  main.replaceChildren()
  window.scrollTo(0,0)
  main.focus({preventScroll:true})
}
function add(tag,words,style=''){
  const el=document.createElement(tag)
  el.textContent=words
  el.className=style
  main.append(el)
  return el
}
function button(title,action,style=''){
  const el=add('button',title,style)
  el.onclick=action
  return el
}
function quote(words){
  add('div','They say','label')
  add('blockquote','“'+words+'”')
}
// Each turn is an observable cue, the friend's words, and possible spoken replies.
// Each final pair supplies the friend's last line and one prompt for a second take.
const scenes=[
  ['They grin and pull out a chair.', 'Well, look who it is. Wasn’t sure I’d ever see you again.', [
    ['Hey, I’m a very important guy.', 'They laugh, then look down at the menu.', 'Yeah, I know. I almost went ahead and ordered. Figured it was fifty-fifty you’d come.', [
      ['Wait, did you really think I’d bail?', 'I mean, last time you said you’d call me back and that was… what, October?', 'Can you stay with that missed call for a moment before explaining October?'],
      ['Come on, I’m here, aren’t I?', 'Yeah. You’re here. So what are you getting?', 'Try going back to “fifty-fifty.” How could you ask about it without making the whole joke an issue?']
    ]],
    ['I know. Work’s been nuts.', 'They nod.', 'Yeah, I saw the pictures from the weekend. How was the trip?', [
      ['It was good. We booked that months ago.', 'You don’t have to explain. I just didn’t know everybody was going.', 'What could you ask about the weekend before you explain who made the plans?'],
      ['Ah. Did you think I was blowing you off?', 'A little. You had time to go. I couldn’t even get a text back.', 'Try acknowledging the unanswered text while leaving room to enjoy the trip.']
    ]],
    ['I’ve missed you. Has it felt like I’ve disappeared?', 'They smile.', 'I was giving you a hard time. But yeah, I did kind of wonder if I’d done something.', [
      ['No! Why would you think that?', 'You just stopped calling. I kept replaying that last dinner.', 'Try reassuring them first. Then ask what they remember about dinner.'],
      ['You didn’t. I said I’d call and I didn’t. I’m sorry.', 'Okay. That’s a relief. I almost didn’t text you today.', 'What could you ask about the moment they almost didn’t text?']
    ]]
  ]],
  ['You say, “Sorry it’s been so long.” They slide a menu over.', 'Oh, you’re fine. Hey, have you tried the food here?', [
    ['No, what’s good?', 'They point to the sandwiches. You order. A few minutes pass.', 'So how long have you got? I know you’re busy.', [
      ['I’ve got twenty minutes. Why?', 'Oh, just checking. I’ll get mine to go.', 'Try being honest about your time and making it clear you want to be here.'],
      ['I’ve got the whole hour. I’ve missed this.', 'Me too. I was going to ask you to meet up last week, actually.', 'Leave a little silence after “last week.” What would you like to know?']
    ]],
    ['Are you sure? You seem upset.', 'They glance at the table next to you.', 'Seriously, can we just eat?', [
      ['I just want to know if we’re okay.', 'I said we’re fine. I don’t want to do this here.', 'They asked to stop. How could you take that seriously even if you still feel uneasy?'],
      ['Yeah, sorry. Pass me the menu?', 'Here. The soup’s good.', 'Try letting lunch be lunch. What could you do later to show you want to see them again?']
    ]],
    ['I’ve been pretty hard to get hold of. I’m sorry.', 'They fold the corner of the menu. A few seconds pass in silence.', '', [
      ['I mean, with everything going on at home…', 'Really, you don’t have to explain. I get it.', 'Try ending after “I’m sorry.” Take a breath before deciding whether to say more.'],
      ['I stayed quiet.', 'I did miss you. I just got tired of being the one who always asks.', 'How would you respond if they’re right about who usually asks?']
    ]]
  ]],
  ['You sit down. They don’t take their coat off.', 'You know, you’re a pretty lousy friend sometimes.', [
    ['You could’ve called me too.', 'They take out their phone.', 'You want to count? Because I can show you the last six texts.', [
      ['Go ahead. Look at what I was dealing with that week.', 'Forget it. I’m not doing this.', 'Try backing out of the argument over the texts. What part can you own?'],
      ['Hang on. That was a cheap shot. I know you tried.', 'I did. After a while I felt like an idiot asking again.', 'Say what you heard about asking again. Give them a chance to correct you.']
    ]],
    ['That hurt. What’s going on?', 'Their voice carries. Someone at the next table looks over.', 'You told me to call if I needed anything. I called you from the hospital.', [
      ['I didn’t know you were at the hospital!', 'I know. You didn’t pick up. And then you never called back.', 'Try separating what you didn’t know from the call you didn’t return.'],
      ['I missed that call. What happened?', 'Dad fell again. He’s home now. I just needed somebody to talk to that night.', 'What would it sound like to stay with that night before offering help today?']
    ]],
    ['I’ll talk about what happened. Don’t call me names.', 'They lean back.', 'So now we’re talking about how I said it?', [
      ['Yeah. I’m not going to sit here and get insulted.', 'Fine. Maybe we should do this another day.', 'If you need to stop, how could you leave a way back into the conversation?'],
      ['That matters too. I do want to know what happened.', 'I left three messages. You sent me a thumbs-up.', 'Can you own the thumbs-up and still keep the limit you set?']
    ]]
  ]]
]
let active=0
function play(i=0){
  active=i
  turn(scenes[i],true)
}
function turn(node,first=false){
  show()
  if(first) add('small','You used to meet every Thursday. It’s been six weeks. Your friend finally got you out for lunch.')
  const [cue,words]=node

  add('p',cue,'cue')
  if(words) quote(words)
  else add('blockquote','…').setAttribute('aria-label','Silence')
  add('small','Scripted practice · Say your reply aloud.')
  button('Show possible replies',()=>match(node,first),'primary')
  if(first) {
    button('Try another opening',()=>play((active+1)%scenes.length),'link')
    button('Back to home',exit,'link')
  }
  else button('Start this scene over',()=>play(active),'link')
}
function match(node,first){
  show()
  add('h1','What came closest?')
  for(const [said,...next] of node[2]){
    button(said,()=>first?turn(next):endScene(node,...next))
  }
  button('Back',()=>turn(node,first),'link')
}
function endScene(node,reply,prompt){
  show()
  quote(reply)
  add('aside',prompt)
  button('Try that moment again',()=>turn(node),'primary')
  button('Try another opening',()=>play((active+1)%scenes.length),'link')
  button('Finish',exit,'link')
}
let scene, turns=[]
const lunchIntro='You used to meet every Thursday. It’s been six weeks. Your friend finally got you out for lunch.'
const voices=[
  'Use humor to test the waters. You miss this friend but do not want to seem needy.',
  'Avoid conflict. You would rather enjoy lunch than discuss hurt in public. You may genuinely be fine.',
  'You are hurt from being the one who reaches out. Speak plainly. You can own a harsh remark without instantly getting over it.'
]
function box(name,placeholder,max,value=''){
  const label=add('label',name)
  const field=add('textarea','')
  field.id=label.htmlFor='field'+main.childElementCount
  field.rows=2
  field.placeholder=placeholder
  field.maxLength=max
  field.value=value
  return field
}
function submitOnEnter(field,control){
  field.enterKeyHint='send'
  field.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.shiftKey||event.isComposing||event.keyCode===229)return
    event.preventDefault()
    if(!event.repeat&&!control.disabled)control.click()
  })
}
function run(title,waiting,action){
  const status=add('small','')
  status.setAttribute('role','alert')
  const go=button(title,async()=>{
    const controls=[...main.querySelectorAll('button,textarea,input')]
    controls.forEach(el=>el.disabled=true)
    go.textContent=waiting
    status.textContent=''
    try{await action()}catch(error){
      status.textContent=error.message||'Try again.'
      status.scrollIntoView?.({block:'nearest'})
    }finally{
      controls.forEach(el=>el.disabled=false)
      go.textContent=title
    }
  },'primary')
  return go
}
let log=[], serial=0, archive=[]
function resetLog(){
  log=[]
  archive=[]
  reviewAnswers={}
  serial=0
}
function record(kind,turn,result,start){
  if(!reviewing)return
  const ms=Math.round(performance.now()-start)
  log.push({kind,source:kind==='reply'?turn.source:undefined,tone:turn.tone,path:scene.path,parent:turn.parent,id:turn.id,line:turn.line,reply:turn.reply,intent:turn.intent,
    feedback:turn.feedback,depth:turns.length,ms,usage:result.usage})
}
function report(){
  const rows=reviewContext(scene,plan,archive,reviewAnswers)
  const ids=new Set(turns.map(t=>t.id))
  let cost=0, measured=0, requests=0
  for(const item of log){
    const ref=item.id?'#'+item.id:'opening'
    if(item.kind==='flag'){rows.push('Flag on '+ref+': '+item.note);continue}
    if(item.kind==='rewind'){rows.push('Rewound '+ref+' to '+(item.parent?'#'+item.parent:'opening'));continue}
    if(item.kind==='reply'){
      rows.push('',ref+' · Turn '+item.depth+(item.parent?' · from #'+item.parent:'')+(item.path?' · '+paths[item.path]:'')+(ids.has(item.id)?'':' · earlier attempt'),'You: '+item.line,'Partner: '+item.reply)
    }else{
      rows.push('Coaching on '+ref)
      rows.push('Coach: '+item.feedback)
    }
    if(item.kind==='reply'&&item.tone)rows.push('Direction: '+toneNames[item.tone])
    if(item.source){
      rows.push(item.source==='manual'?'Your suggested wording · No model call':'Written response · No model call')
      continue
    }
    requests++
    let stats=item.ms+' ms'
    if(item.usage){
      const {input,cached,output}=item.usage
      const usd=((input-cached)*0.75+cached*0.075+output*4.5)/1000000
      measured++
      cost+=usd
      stats+=' · '+input+' input ('+cached+' cached), '+output+' output tokens · ~$'+usd.toFixed(6)
    }else stats+=' · token data unavailable'
    rows.push(stats)
  }
  rows.push('','Current path: '+(turns.map(t=>'#'+t.id).join(' → ')||'opening'),
    'GPT-5.4 mini · '+measured+'/'+requests+' successful calls measured'+(measured?' · estimated $'+cost.toFixed(6):''),
    'Standard token rates, including rewound calls. Failed requests excluded.')
  return rows.join('\n').split(code).join('[removed]').replace(/sk-[A-Za-z0-9_-]{12,}/g,'[removed]')
}
function exportSession(back){
  show()
  add('h1','Review before sharing')
  add('small','Includes all setup answers, your private plan, intentions, coaching, flags and earlier paths. Remove private details below. Edits affect only this copy. Paste or attach it in our ChatGPT conversation.')
  const copy=add('textarea','')
  copy.setAttribute('aria-label','Editable review copy')
  copy.rows=10
  copy.value=report()
  const message=add('small','')
  message.setAttribute('role','status')
  button('Copy for ChatGPT',async()=>{
    try{
      await navigator.clipboard.writeText(copy.value)
      message.textContent='Copied. Paste into the ChatGPT conversation you want to share it with.'
    }catch{
      copy.focus()
      copy.select()
      message.textContent='Select Copy in your device menu.'
    }
  },'primary')
  const filename='conversation-crucible-review.txt'
  if(navigator.share)button('Share text…',async()=>{
    try{await navigator.share({text:copy.value})}
    catch(e){if(e.name!=='AbortError')message.textContent='Try copying or downloading instead.'}
  },'link')
  button('Download text file',()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([copy.value],{type:'text/plain;charset=utf-8'}))
    a.download=filename
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  },'link')
  button('Back',back,'link')
  button('End and clear',()=>{if(confirm('Clear the session and all flags from this tab?'))exit()},'link')
}
function reviewTools(){
  if(!reviewing){button('End and clear',exit,'link');return}
  const note=box('Flag this moment','Optional · What felt off?',400)
  note.hidden=true
  note.style.display='none'
  const label=main.querySelector('label[for="'+note.id+'"]')
  label.style.display='none'
  let marker
  const flag=button('Flag this moment',()=>{
    if(note.hidden){
      marker={kind:'flag',id:turns.at(-1)?.id,note:'Review this moment'}
      log.push(marker)
      note.oninput=()=>{marker.note=note.value.trim()||'Review this moment'}
      note.hidden=false
      label.style.display=note.style.display='block'
      flag.textContent='Done'
      note.focus()
      return
    }
    note.oninput()
    note.value=''
    note.hidden=true
    label.style.display=note.style.display='none'
    flag.textContent='Flag saved · Add another'
  },'link')
  button('Share session for review',()=>{
    if(!note.hidden)flag.click()
    const children=Array.from(main.children)
    exportSession(()=>{show();main.append(...children)})
  },'link')
}

let profile={}, plan={}
function relationship(text){
  const found=text.match(/\bmy\s+((?:step[ -]?)?(?:mom|mother|mum|dad|father|brother|sister|daughter|son)|husband|wife|partner|friend|teammate|team member|boss|manager|coworker|colleague|neighbor|pastor|roommate|uncle|aunt|cousin)\b(?!['’]s|[ -]in[ -]law)/i)
  if(!found)return ''
  const role=found[1].toLowerCase().replace(/^step[ -]/,'step')
  return role[0].toUpperCase()+role.slice(1)
}
let outcomes={}, reviewAnswers={}
function pathPicker(selected){
  const label=add('label','Which version do you want to practice?')
  const select=add('select','')
  select.id=label.htmlFor='path'
  for(const [key,title] of Object.entries(paths)){
    const option=document.createElement('option')
    option.value=key
    option.textContent=title
    select.append(option)
  }
  select.value=selected
  const hint=add('small','')
  const note=add('textarea','')
  note.maxLength=600
  note.rows=2
  note.oninput=()=>{outcomes[select.value]=note.value}
  select.onchange=()=>{
    const key=select.value
    hint.textContent=key==='usual'?'Uses your description of past conversations.':key==='hope'?'What would you love to hear?':'What response do you dread?'
    note.style.display=key==='usual'?'none':'block'
    note.setAttribute('aria-label',hint.textContent)
    note.placeholder=key==='hope'?'Optional · They ask what hurt and let me finish.':'Optional · They say we already settled this and walk away.'
    note.value=outcomes[key]||''
  }
  select.onchange()
  return {select,note}
}
function custom(){
  show()
  add('h1','Who do you need to talk to?')
  const intro=box('What’s going on?','I need to tell my dad we’re staying home for Christmas. He’s expecting us.',1200,profile.intro)
  intro.rows=3
  add('small','One sentence is enough. Use roles instead of names. You can speak first or add their opening below. This is one possible exchange, not a prediction.')
  function section(title,caption){
    const panel=add('details','')
    panel.append(add('summary',title),add('small',caption))
    return panel
  }
  function detail(panel,label,hint,limit,value){
    const title=add('label',label)
    const field=add('textarea','')
    field.id=title.htmlFor='detail'+main.querySelectorAll('textarea').length
    field.maxLength=limit
    field.placeholder=hint
    field.rows=3
    field.value=value||''
    panel.append(title,field)
    return field
  }
  const picker=pathPicker(profile.path||'usual')
  const both=section('Our history and their perspective','Both the practice partner and coach use this background. Anything here can be left blank.')
  const who=add('label','Who are you talking to?')
  const role=add('input','')
  role.id=who.htmlFor='relationship'
  role.maxLength=60
  role.value=profile.role||''
  intro.oninput=()=>{role.placeholder=relationship(intro.value)||'Optional · Their role, such as Stepmom'}
  intro.oninput()
  both.append(who,role)
  const reaction=detail(both,'What do they tend to say or do?','Dad gets quiet, then jokes, “Guess you’ve got a new family now.”',900,profile.reaction)
  const behaviorLabel=add('label','Their usual response')
  const behavior=add('select','')
  behavior.id=behaviorLabel.htmlFor='behavior'
  for(const [key,title] of Object.entries(behaviors)){
    const option=document.createElement('option')
    option.value=key
    option.textContent=title
    behavior.append(option)
  }
  behavior.value=profile.behavior||''
  both.append(behaviorLabel,behavior)
  const pattern=detail(both,'What happens between you?','I start explaining. He talks over me. We raise our voices and he walks out.',900,profile.pattern)
  const history=detail(both,'What else matters between you?','We used to be close. It goes better when we’re alone and have time.',900,profile.history)
  const opening=detail(both,'Want them to start?','Optional · Write their exact opening line to you.',350,profile.opening)
  const perspective=detail(both,'If they told a friend about this, what might they say?','“I thought we’d already talked this through.” Leave blank if you’re unsure.',900,profile.perspective)
  const mine=section('How I want to respond','The practice partner won’t see these notes. They go to the coach when you request feedback and appear in your editable review if you share it.')
  const reflex=detail(mine,'What happens inside you?','When he raises his voice, I get scared and shut down.',700,plan.reflex)
  const trigger=detail(mine,'When…','When he says I don’t care, or I catch myself overexplaining…',500,plan.trigger)
  const action=detail(mine,'I want to…','Say my decision calmly, then stop and ask what he heard.',700,plan.action)
  const begin=button('Begin',()=>{
    if(!intro.value.trim()){intro.focus();return}
    const start=words=>{
      profile={behavior:behavior.value,path:picker.select.value,perspective:perspective.value.trim(),role:role.value.trim(),intro:intro.value.trim(),reaction:reaction.value.trim(),pattern:pattern.value.trim(),history:history.value.trim(),opening:words}
      plan={reflex:reflex.value.trim(),trigger:trigger.value.trim(),action:action.value.trim()}
      scene={...profile,outcome:picker.note.value.trim(),you:'Me',them:profile.role||relationship(profile.intro)||'Conversation partner',userFirst:!words}
      turns=[]
      resetLog()
      if(reviewing)reviewAnswers={outcomes:{...outcomes},originalOpening:opening.value.trim()}
      chat()
    }
    const words=opening.value.trim()
    if(/^i(?:’m|'m| am) not a good friend[.!]?$/i.test(words)){
      show()
      add('h1','Which line do you expect to hear?')
      for(const option of ['You’re not a good friend.',words])button(option,()=>start(option))
    }else start(words)
  },'primary')
  for(const field of [intro,picker.note,perspective,role,reaction,pattern,history,opening,reflex,trigger,action])submitOnEnter(field,begin)
  button('Try lunch with a friend',()=>lunch(0),'link')
}
function lunch(i){
  active=i
  resetLog()
  plan={}
  turns=[]
  scene={you:'Friend who has been out of touch',them:'Old friend',opening:scenes[i][1],
    intro:lunchIntro+' '+scenes[i][0]+' '+voices[i]}
  chat()
}
function payload(mode,line,history){
  return {mode,scene,...(mode==='coach'?{plan}:{tone:history.at(-1)?.tone}),pressure:'Medium',...contextWindow(history,line),line}
}
function branches(){
  const children=new Map()
  for(const node of archive){
    if(!children.has(node.parent))children.set(node.parent,[])
    children.get(node.parent).push(node)
  }
  const lines=[]
  const stack=[{id:0,trail:[]}]
  while(stack.length){
    const {id,trail}=stack.pop()
    const next=children.get(id)
    if(!next){lines.push(trail); continue}
    for(let i=next.length-1;i>=0;i--){
      const branch=i?trail.slice():trail
      branch.push(next[i])
      stack.push({id:next[i].id,trail:branch})
    }
  }
  return {lines,children}
}
function useTrail(trail,index){
  const node=trail[index]
  turns=trail.slice(0,index)
  if(node.path){
    profile.path=scene.path=node.path
    scene.outcome=node.outcome
  }
  if(reviewing)log.push({kind:'rewind',id:node.id,parent:node.parent})
  chat(node.line)
}
function mapView(draft){
  const {lines:routes,children}=branches()
  const marks=new Map()
  for(const trail of routes){
    readMoments(trail,scene.opening).forEach((m,i)=>marks.set(trail[i].id,m))
  }
  const who=m=>m.speaker==='you'?'You':scene.them==='Conversation partner'?'Them':scene.them
  function explain(parent,m){
    const why=el(parent,'div','','why '+m.kind)
    el(why,'strong',m.lead)
    const source=el(why,'p',who(m)+' · ')
    el(source,'q',m.quote)
    el(why,'p',m.note)
  }
  let route=Math.max(0,routes.findIndex(r=>r.includes(turns.at(-1))))
  const ids=routes.map(trail=>trail.reduce((id,t)=>children.get(t.parent)[0]===t?id:t.id,0))
  const order=[...ids].sort((a,b)=>a-b)
  const name=i=>ids[i]===0?'Original':'Path '+(order.indexOf(ids[i])+1)
  show()
  function el(parent,tag,words='',cls=''){
    const e=document.createElement(tag)
    e.className=cls
    e.textContent=words
    parent.append(e)
    return e
  }
  const top=add('div','','maptop')
  el(top,'h1','Your conversation')
  el(top,'button','Back','link').onclick=()=>chat(draft)
  const panel=add('section','','navigator')
  const caption=el(panel,'div','','label')
  const viewport=el(panel,'div','','routes')
  const graph=el(viewport,'div','','graph')
  const slider=el(panel,'input')
  slider.type='range'
  slider.min='1'
  slider.setAttribute('aria-label','Go to turn')
  const anyMarks=[...marks.values()].some(Boolean)
  if(anyMarks){
    const legend=el(panel,'div','','legend')
    for(const [key,title] of [['tension','Tension'],['opening','Opening'],['pause','Pause']])
      el(legend,'i',title,key)
  }
  el(panel,'small',anyMarks?'Possible shifts from the words alone. Tap a turn to explore.':routes.length>1?'Tap an outlined turn to explore another path.':'Tap a turn to revisit your words.','hint')
  const transcript=add('div','','transcript')
  const ns='http://www.w3.org/2000/svg'
  const svg=document.createElementNS(ns,'svg')
  graph.append(svg)
  const depth=Math.max(...routes.map(r=>r.length))
  const width=Math.max(viewport.clientWidth,depth*44+46)
  const height=routes.length*50+10
  graph.style.width=width+'px'
  graph.style.height=height+'px'
  svg.setAttribute('viewBox','0 0 '+width+' '+height)
  svg.setAttribute('aria-hidden','true')
  const nodes=new Map()
  const origin={x:12,y:30}
  const dot=document.createElementNS(ns,'circle')
  dot.setAttribute('cx',12)
  dot.setAttribute('cy',30)
  dot.setAttribute('r',5)
  dot.setAttribute('fill','#30715b')
  svg.append(dot)
  routes.forEach((trail,row)=>{
    let prev=origin
    trail.forEach((t,index)=>{
      if(nodes.has(t.id)){prev=nodes.get(t.id);return}
      const x=12+(index+1)*(width-46)/Math.max(depth,3),y=30+row*50
      const edge=document.createElementNS(ns,'path')
      const mid=(prev.x+x)/2
      edge.setAttribute('d','M'+prev.x+' '+prev.y+' C'+mid+' '+prev.y+' '+mid+' '+y+' '+x+' '+y)
      edge.setAttribute('pathLength','1')
      svg.append(edge)
      const b=el(graph,'button',String(index+1),'point')
      b.style.left=x+'px'
      b.style.top=y+'px'
      const m=marks.get(t.id)
      b.setAttribute('aria-label',name(row)+', turn '+(index+1)+', '+(m?m.lead+', '+who(m)+', '+m.quote:t.line.slice(0,60)))
      b.onclick=()=>select(trail===routes[route]||routes[route].includes(t)?route:row,index,true)
      prev={x,y,edge,b}
      nodes.set(t.id,prev)
    })
  })
  let renderedRow,chosen
  function select(row,index,jump,scrub=false){
    route=row
    const trail=routes[row],current=trail[index]
    caption.textContent=name(row)+' · '+(current.path?paths[current.path]+' · ':'')+(index+1)+' / '+trail.length
    slider.max=trail.length
    slider.value=index+1
    slider.hidden=trail.length===1
    const active=new Set(trail.map(t=>t.id))
    for(const [id,n] of nodes){
      n.edge.setAttribute('stroke',active.has(id)?'#30715b':'#c79556')
      const m=marks.get(id)
      n.b.className='point'+(active.has(id)?' on':'')+(m?' cueMark '+m.kind+' level'+m.strength:'')
      n.b.setAttribute('aria-pressed',String(id===current.id))
    }
    const focus=nodes.get(current.id)
    viewport.scrollLeft=focus.x-viewport.clientWidth/2
    viewport.scrollTop=focus.y-viewport.clientHeight/2
    if(renderedRow===row){
      chosen.className='exchange'
      chosen=transcript.querySelectorAll('article')[index]
      chosen.className='exchange chosen'
      if(jump)window.scrollBy({top:chosen.getBoundingClientRect().top-panel.offsetHeight-10,behavior:scrub?'instant':motion()})
      return
    }
    renderedRow=row
    transcript.replaceChildren()
    const pick=suggestedMoment(trail.map(t=>marks.get(t.id)))
    if(pick){
      const m=marks.get(trail[pick.index].id)
      const focusCard=el(transcript,'div','','pivot '+m.kind)
      el(focusCard,'div','Worth revisiting · Turn '+(pick.index+1)+' · '+who(m),'label')
      el(focusCard,'blockquote','“'+m.quote+'”')
      const canContinue=m.speaker==='them'&&!pick.answer
      el(focusCard,'p',m.prompt)
      const label=canContinue?'Respond to this moment':pick.answer?'Retry your reply · Turn '+(pick.retry+1):'Rewind to turn '+(pick.retry+1)
      el(focusCard,'button',label).onclick=()=>{
        if(canContinue){
          const same=turns.at(-1)===trail.at(-1)
          turns=trail.slice()
          const last=turns.at(-1)
          if(last.path){scene.path=profile.path=last.path;scene.outcome=last.outcome}
          chat(same?draft:'')
          main.querySelector('textarea')?.focus()
        }else useTrail(trail,pick.retry)
      }
    }
    if(scene.opening){
      bubble(transcript,scene.opening)
    }
    trail.forEach((t,i)=>{
      const card=el(transcript,'article','','exchange'+(index===i?' chosen':''))
      if(index===i)chosen=card
      el(card,'div','Turn '+(i+1)+(t.tone?' · '+toneNames[t.tone]:'')+(t.source==='manual'?' · Your wording':''),'label')
      bubble(card,t.line,true)
      bubble(card,t.reply)
      const mark=marks.get(t.id)
      if(mark)explain(card,mark)
      const alternatives=children.get(t.parent).filter(a=>a!==t)
      if(alternatives.length){
        const compare=el(card,'details')
        el(compare,'summary','Compare this moment ('+(alternatives.length+1)+')')
        for(const a of alternatives){
          const j=routes.findIndex(r=>r.includes(a))
          el(compare,'div',name(j)+(a.path?' · '+paths[a.path]:'')+(a.tone?' · '+toneNames[a.tone]:'')+(a.source==='manual'?' · Your wording':''),'label')
          if(a.line===t.line)el(compare,'small','Same words from you')
          else bubble(compare,a.line,true)
          bubble(compare,a.reply)
          if(marks.get(a.id))explain(compare,marks.get(a.id))
          el(compare,'button','Follow '+name(j),'link').onclick=()=>select(j,i,true)
        }
      }
      el(card,'button','Try again from here','retry').onclick=()=>useTrail(trail,i)
    })
    el(transcript,'button','Return to '+name(row),'primary').onclick=()=>{
      turns=trail.slice()
      if(current.path){scene.path=profile.path=current.path;scene.outcome=current.outcome}
      chat()
    }
    el(transcript,'small','Paths stay in this tab until you reload, change conversations or end practice.')
    if(jump)window.scrollBy({top:chosen.getBoundingClientRect().top-panel.offsetHeight-10,behavior:scrub?'instant':motion()})
  }
  slider.oninput=()=>select(route,Number(slider.value)-1,true,true)
  const suggestion=suggestedMoment(routes[route].map(t=>marks.get(t.id)))
  select(route,suggestion?.index??Math.max(0,turns.length-1),false)
}
function rewind(){
  const last=turns.pop()
  if(reviewing)log.push({kind:'rewind',id:last.id,parent:turns.at(-1)?.id})
  chat(last.line)
}
const toneNames={soft:'Softer',indirect:'Less direct',direct:'More direct',firm:'Firmer'}
function appendTurn(line,result,started,tone){
  if(!result.reply)throw Error('No reply. Try again.')
  const node={line,reply:result.reply,id:++serial,parent:turns.at(-1)?.id||0,path:scene.path,
    outcome:scene.outcome,tone,source:result.source}
  archive.push(node)
  turns.push(node)
  record('reply',node,result,started)
}
function adjust(last,draft){
  show()
  add('h1','How would they say it?')
  add('blockquote','“'+last.reply+'”')
  add('small','Choose a direction to try the same moment again. The change follows this path. Your original stays on the map.')
  const dial=add('div','','compass')
  const status=add('small','')
  status.setAttribute('role','status')
  const before=turns.slice(0,-1)
  function replace(result,started,tone){
    if(!result.reply)throw Error('No reply. Try again.')
    turns=before
    appendTurn(last.line,result,started,tone)
    chat(draft)
  }
  async function change(tone){
    const controls=[...main.querySelectorAll('button,textarea')]
    controls.forEach(e=>e.disabled=true)
    status.textContent='Trying a different reply…'
    try{
      const started=performance.now()
      const result=await ask({...payload('partner',last.line,before),tone})
      if(result.reply===last.reply)throw Error('That came back the same. Try another direction or use their words.')
      replace(result,started,tone)
    }catch(error){
      status.textContent=error.message||'Try again.'
      controls.forEach(e=>e.disabled=false)
    }
  }
  for(const [key,title] of Object.entries(toneNames)){
    const b=button(title,()=>change(key),key)
    b.setAttribute('aria-pressed',String(last.tone===key))
    dial.append(b)
  }
  const exact=add('details','')
  exact.append(add('summary','I know what they’d say'))
  const label=add('label','Their words')
  const field=add('textarea','')
  field.id=label.htmlFor='exact'
  field.rows=2
  field.maxLength=650
  field.placeholder='Write their reply here.'
  const use=button('Use their words',()=>{
    const reply=field.value.trim()
    if(!reply){field.focus();return}
    if(reply===last.reply){chat(draft);return}
    replace({reply,source:'manual'},performance.now(),last.tone)
  },'retry')
  exact.append(label,field,use,add('small','This becomes their message in this path.'))
  submitOnEnter(field,use)
  button('Keep original',()=>chat(draft),'link')
}
function child(parent,tag,words='',cls=''){
  const e=document.createElement(tag)
  e.className=cls
  e.textContent=words
  parent.append(e)
  return e
}
function bubble(parent,words,mine=false,arrive=false){
  const node=child(parent,'div','','bubble'+(mine?' mine':'')+(arrive?' arrive':''))
  child(node,'span',mine?'You. ':scene.them+'. ','sr')
  child(node,'span',words)
  return node
}
const motion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
function chat(draft=''){
  show()
  onRoom(true)
  main.className='room'
  const head=child(main,'div','','roomtop')
  const icon=child(head,'img')
  icon.src='/conversations/crucible.svg'
  icon.alt=''
  const title=child(head,'div')
  child(title,'h1',scene.them==='Conversation partner'?'Conversation':scene.them)
  child(title,'small',paths[scene.path]||'Lunch with a friend')
  const more=child(head,'button','•••')
  more.setAttribute('aria-label','Conversation options')
  more.onclick=()=>options(value())
  const thread=child(main,'section','','thread')
  thread.setAttribute('role','log')
  thread.setAttribute('aria-label','Conversation')
  thread.tabIndex=0
  if(scene.them==='Old friend')child(thread,'p',scenes[active][0],'cue')
  if(scene.opening)bubble(thread,scene.opening)
  for(const t of turns){bubble(thread,t.line,true);bubble(thread,t.reply)}
  let setup,field,send,tune,busy=false
  if(!turns.length&&scene.userFirst){
    setup=child(thread,'div','','setup')
    child(setup,'h2','How would you start?')
    child(setup,'p',scene.intro)
  }
  const status=child(main,'small','','chaterror')
  status.setAttribute('role','alert')
  const footer=child(main,'div')
  const tools=child(main,'div','','tools')
  const value=()=>field?.value||''
  const nearEnd=()=>thread.scrollHeight-thread.scrollTop-thread.clientHeight<65
  function follow(animate=false){
    thread.scrollTo({top:thread.scrollHeight,behavior:animate?motion():'instant'})
  }
  const viewport=window.visualViewport
  if(viewport){
    const resize=()=>{
      const stick=nearEnd()
      main.style.height=viewport.height+'px'
      main.style.top=viewport.offsetTop+'px'
      if(stick)follow()
    }
    resize()
    viewport.addEventListener('resize',resize)
    viewport.addEventListener('scroll',resize)
    leaveRoom=()=>{
      viewport.removeEventListener('resize',resize)
      viewport.removeEventListener('scroll',resize)
      main.style.height=main.style.top=''
    }
  }
  function fit(){
    if(!field)return
    const stick=nearEnd()
    field.style.height='auto'
    field.style.height=field.scrollHeight+'px'
    send.disabled=busy||!field.value.trim()
    if(stick)follow()
  }
  function actions(){
    tools.replaceChildren()
    const last=turns.at(-1)
    if(last){
      tune=child(thread,'button','That doesn’t sound like this person','tune')
      tune.onclick=()=>adjust(last,value())
      child(tools,'button','Pause for coaching','link').onclick=()=>review(value())
    }
    if(archive.length)child(tools,'button','Review & rewind','link').onclick=()=>mapView(value())
  }
  async function submit(){
    const line=value().trim()
    if(!line||busy)return
    busy=true
    const started=performance.now()
    const tone=turns.at(-1)?.tone
    const keepFocus=main.getRootNode().activeElement===field
    const draftText=value()
    const buttons=[more,...tools.querySelectorAll('button')]
    buttons.forEach(b=>b.disabled=true)
    field.value=''
    fit()
    status.textContent=''
    if(setup)setup.hidden=true
    if(tune)tune.style.display='none'
    const outgoing=bubble(thread,line,true,true)
    const dots=child(thread,'div','','bubble ellipsis')
    dots.setAttribute('aria-label','Waiting for reply')
    for(let i=0;i<3;i++)child(dots,'i')
    follow(true)
    try{
      const result=await ask(payload('partner',line,turns))
      appendTurn(line,result,started,tone)
    }catch(error){
      dots.remove()
      outgoing.remove()
      if(setup)setup.hidden=false
      if(tune)tune.style.display=''
      status.textContent=error.message||'Try again.'
      field.value=draftText
      follow()
      return
    }finally{
      buttons.forEach(b=>b.disabled=false)
      busy=false
      fit()
    }
    const stick=nearEnd()||performance.now()-started<350
    dots.remove()
    setup?.remove()
    setup=null
    tune?.remove()
    const incoming=bubble(thread,turns.at(-1).reply,false,true)
    field.placeholder='Your reply'
    actions()
    if(keepFocus&&field&&document.activeElement===document.body)field.focus({preventScroll:true})
    if(stick){
      const top=thread.scrollTop+incoming.getBoundingClientRect().top-thread.getBoundingClientRect().top-10
      thread.scrollTo({top:Math.min(thread.scrollHeight-thread.clientHeight,top),behavior:motion()})
    }
  }
  footer.className='composer'
  field=child(footer,'textarea')
  field.rows=1
  field.value=draft
  field.maxLength=600
  field.placeholder=turns.length||scene.opening?'Your reply':'Your opening'
  field.setAttribute('aria-label','Message. Enter to send, Shift and Enter for a new line.')
  send=child(footer,'button')
  send.setAttribute('aria-label','Send message')
  send.onmousedown=e=>e.preventDefault()
  send.onclick=submit
  field.addEventListener('beforeinput',event=>{if(busy)event.preventDefault()})
  field.oninput=fit
  submitOnEnter(field,send)
  fit()
  actions()
  follow()
}
function options(saved){
  show()
  const last=turns.at(-1)
  add('h1','Conversation options')
  add('small','You can continue at your own pace. The full path stays in this tab. On longer paths, AI uses the setup, first exchange, recent dialogue and selected earlier lines.')
  button('Back to conversation',()=>chat(saved),'link')
  if(Object.values(plan).some(Boolean)){
    const reminder=add('details','')
    reminder.append(add('summary','My plan'),add('p',[plan.trigger,plan.action].filter(Boolean).join(' ')||plan.reflex))
  }
  if(!archive.length&&scene.them==='Old friend')button('Try another opening',()=>lunch((active+1)%3),'link')
  button('Change conversation',()=>{if(!archive.length||confirm('Starting a new conversation clears all paths. Continue?'))custom()},'link')
  if(last&&scene.path)button('Try another version',()=>{
    show()
    add('h1','Try the same conversation again')
    const picker=pathPicker(scene.path==='usual'?'hope':'usual')
    add('small','Your setup and first reply carry over. You can edit your words before sending. Earlier replies stay out of this round.')
    const restart=button('Start again',()=>{
      scene.path=profile.path=picker.select.value
      scene.outcome=picker.note.value.trim()
      if(reviewing)reviewAnswers.outcomes={...outcomes}
      const first=turns[0].line
      turns=[]
      chat(first)
    },'primary')
    submitOnEnter(picker.note,restart)
    button('Go back',()=>chat(saved),'link')
  },'link')
  reviewTools()
}
function review(draft){
  show()
  const last=turns.at(-1)
  const count=s=>(s.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)||[]).length
  const mine=turns.reduce((n,t)=>n+count(t.line),0)
  const theirs=turns.reduce((n,t)=>n+count(t.reply),count(scene.opening))
  add('div','Words so far','label')
  add('p','You '+mine+' · Partner '+theirs+(mine+theirs?' · Your share '+Math.round(100*mine/(mine+theirs))+'%':''))
  const bar=add('progress','')
  bar.max=mine+theirs||1
  bar.value=mine
  bar.setAttribute('aria-label','Your share of words')
  add('small','AI replies tend to be short. This measures words, not speaking time. There’s no ideal split.')
  add('aside','You said “'+last.line+'”')
  if(last.feedback){
    if(last.intent)add('small','Your intention · '+last.intent)
    add('p',last.feedback)
    button('Try that turn again',rewind,'primary')
  }else{
    const goal=box('What were you trying to do with this reply?','Optional · What did you hope they’d hear?',300)
    goal.value=last.intent||''
    goal.oninput=()=>{last.intent=goal.value.trim()}
    const coachButton=run('Get coaching','Reflecting…',async()=>{
      const intent=goal.value.trim()
      const started=performance.now()
      const result=await ask({...payload('coach',last.line,turns.slice(0,-1)),reply:last.reply,intent})
      const {feedback}=result
      if(!feedback)throw Error('No feedback. Try again.')
      Object.assign(last,{intent,feedback})
      record('coach',last,result,started)
      review(draft)
    })
    submitOnEnter(goal,coachButton)
  }
  button('Back to conversation',()=>chat(draft),'link')
  reviewTools()
}
if(mode==='sample') play()
else if(mode==='lunch') lunch(0)
else custom()
return () => {
  if(main.querySelector('button:disabled') && !main.classList.contains('room'))return
  if((scene || [...main.querySelectorAll('textarea')].some(field=>field.value.trim())) &&
    !confirm('Leave this practice and clear the conversation and notes?'))return
  exit()
}
}
