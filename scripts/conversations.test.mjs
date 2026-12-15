import {contextWindow,reviewContext} from '../static/conversations/rehearse/session.js'
import { readMoments, suggestedMoment } from '../static/conversations/rehearse/moments.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exercises, follow } from '../static/conversations/quick.js'
import { scenes, story, personal } from '../static/conversations/scenes.js'
import {
  respond,
  identify,
  fork,
  memory,
  suggestions,
  review,
  coaching,
} from '../static/conversations/engine.js'
import handle from '../netlify/functions/conversations.mjs'

const { friends, tablet, mentor } = scenes
const turn = (scene, line, list = [], kind = identify(line), pressure = 'Medium') => ({
  line,
  kind,
  reply: respond(scene, list, line, kind, pressure),
})

test('a plausible assumption can be corrected and checked again', () => {
  const first = turn(friends, 'It sounds like you hate church. Is that right?')
  assert.equal(first.reply, friends.correction)
  assert.equal(
    turn(friends, 'Are you worried about strings attached to the invitations?', [first]).reply,
    friends.yes,
  )
})
test('a reasonable instruction can land as criticism without losing the boundary', () => {
  const first = turn(tablet, 'Screen time is over tonight.')
  const check = turn(tablet, 'What did you hear me say?', [first])
  assert.match(check.reply, /bad/)
  assert.equal(review([first, check], 'limit').grade, 'Kept it')
  assert.doesNotMatch(first.reply, /okay/i)
})
test('rewind keeps the first conversation intact and restores only what was known', () => {
  const original = [turn(mentor, 'Okay. Go on.')]
  original.push(turn(mentor, 'I’m sorry I was quiet.', original))
  const paths = fork([original], 0, 1)
  assert.equal(paths[1].length, 1)
  assert.equal(paths[1][0].reply, mentor.quiet)
  const fresh = turn(mentor, 'Can we finish the first thing?', paths[1])
  paths[1].push(fresh)
  assert.deepEqual(paths[0], original)
  assert.equal(original[1].reply, mentor.repair)
  assert.equal(fresh.reply, mentor.focus)
  assert.equal(fork(paths, 1, 0)[2].length, 0)
})
test('pressure affects the character and a pause is honored', () => {
  const turns = [turn(mentor, 'Okay. Go on.')]
  assert.equal(turn(mentor, 'What else?', turns, 'ask', 'High').reply, mentor.hard)
  assert.notEqual(turn(mentor, 'What else?', turns, 'ask', 'Low').reply, mentor.hard)
  const pressured = turn(friends, 'If you really cared you would come.')
  assert.equal(pressured.kind, 'push')
  const repair = turn(friends, 'I’m sorry I pushed.', [pressured])
  assert.notEqual(pressured.reply, repair.reply)
  assert.equal(review([pressured, repair], 'repair').grade, 'Repaired it')
  assert.match(turn(friends, 'What did you hear me say?', [pressured]).reply, /stop/)
})
test('an apology can be received while the friend still declines', () => {
  const apology = turn(friends, 'I’m sorry I pushed you.')
  assert.match(apology.reply, /no to Sunday/)
  const respect = turn(friends, 'I won’t ask again.', [apology])
  assert.equal(respect.kind, 'respect')
  assert.equal(review([apology, respect], 'repair').grade, 'Kept it')
  assert.match(coaching([apology, respect], false)[0].text, /stand/)
  assert.equal(review([respect], 'custom').grade, 'Not enough evidence')
})
test('only the selected branch supplies memories to the next chapter', () => {
  const s = story(2)
  const alone = [turn(s, s.first[0][1], [], 'share')]
  const keepPrivate = [turn(s, s.first[1][1], [], 'limit')]
  assert.match(story(3, memory(alone)).opening, /hardware/)
  assert.doesNotMatch(story(3, memory(keepPrivate)).opening, /hardware/)
  assert.equal(story(3, memory(keepPrivate)).opening, story(3).opening)
})
test('all scenes supply usable guided moves on every turn', () => {
  const all = [
    ...Object.values(scenes),
    ...[0, 1, 2, 3].map((i) => story(i)),
    personal('Can we talk?', 'Friend', 'go quiet'),
  ]
  for (const s of all)
    for (const first of s.first) {
      const list = [turn(s, first[1], [], first[0])]
      for (let i = 1; i < 6; i++) {
        const options = suggestions(s, list)
        assert.ok(options.length >= 3, s.title + ' turn ' + (i + 1))
        const [kind, line] = options[0]
        const t = turn(s, line, list, kind)
        assert.ok(t.reply?.length > 0)
        list.push(t)
      }
    }
})
test('pilot fails closed without a code, with a bad code, or with an oversized turn', async (t) => {
  const code = 'testing-only-placeholder'
  const req = (data, token = code) =>
    new Request('https://preview.example/api/conversations', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify(data),
    })
  const payload = {
    scene: { opening: 'Hi', intro: 'Conversation', you: 'Friend', them: 'Alex' },
    history: [],
    line: 'Hello',
    pressure: 'Low',
  }
  const original = process.env
  process.env = {
    OPENAI_BASE_URL: 'https://test.example/v1',
    NETLIFY_AI_GATEWAY_URL: 'https://test.example',
    NETLIFY_AI_GATEWAY_KEY: 'fake',
  }
  t.after(() => {
    process.env = original
  })
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/chat/completions')
    assert.equal(options.headers.authorization,'Bearer test-only-api-token')
    assert.equal(options.redirect,'error')
    assert.doesNotMatch(options.body,/test-only-api-token/)
    assert.doesNotMatch(options.body, /testing-only|audio|privateCard/)
    return Response.json({ choices: [{ message: { content: 'Hi there.' } }] })
  })
  assert.equal((await handle(req(payload))).status, 403)
  const reason = async () => (await (await handle(req({check:true}))).json()).reason
  assert.equal(await reason(),'unset')
  process.env.CONVERSATION_PILOT_CODE = 'short'
  assert.equal(await reason(),'short')
  process.env.CONVERSATION_PILOT_CODE = code
  assert.equal((await (await handle(req({check:true},'bad'))).json()).reason,'mismatch')
  assert.equal(await reason(),'missing_key')
  process.env.CONVERSATION_OPENAI_API_KEY = ' test-only-api-token '
  assert.equal((await handle(req(payload, 'no'))).status, 403)
  assert.equal((await handle(req({ ...payload, line: 'x'.repeat(601) }))).status, 400)
  assert.deepEqual(await (await handle(req({ check: true }))).json(), { enabled: true })
  assert.equal(mock.mock.callCount(), 0)
  assert.deepEqual(await (await handle(req({ ...payload, privateCard: 'audio' }))).json(), {
    reply: 'Hi there.',
  })
  assert.equal(mock.mock.callCount(), 1)
  process.env.OPENAI_BASE_URL = 'https://test.example/v1'
  assert.equal((await handle(req({ ...payload, pressure: 'Crucible', scene: { ...payload.scene, notes: 'privateCard' } }))).status, 200)
  assert.equal((await handle(req({ ...payload, pressure: 'unknown' }))).status, 400)
  assert.equal(mock.mock.callCount(), 2)
  const review = {...payload, mode:'coach', intent:'only for coach', reply:'I understand.',
    history:[{line:'I was away.',reply:'Why?',intent:'old goal'}]}
  assert.equal((await handle(req(review,'wrong'))).status,403)
  assert.equal((await handle(req({...review,reply:''}))).status,400)
  assert.equal((await handle(req({...review,intent:'a'.repeat(301)}))).status,400)
  assert.equal(mock.mock.callCount(),2)
  assert.deepEqual(await (await handle(req(review))).json(),{feedback:'Hi there.'})
  const coach = JSON.parse(mock.mock.calls.at(-1).arguments[1].body)
  assert.match(coach.messages[0].content,/disclosure/)
  const observed = JSON.parse(coach.messages[1].content)
  assert.equal(observed.intent,review.intent)
  assert.deepEqual(observed.wordsPerExchange,[{you:3,them:1},{you:1,them:2}])
  assert.equal(observed.openingWords,1)
  assert.equal((await handle(req({...review,mode:'partner',feedback:'private note'}))).status,200)
  assert.doesNotMatch(mock.mock.calls.at(-1).arguments[1].body,/only for coach|old goal|private note|I understand/)
  const plan={reflex:'I freeze',trigger:'private trigger',action:'private action'}
  const scene={...payload.scene,userFirst:true,opening:'',intro:'I need to talk to my dad.',
    reaction:'He jokes',pattern:'We argue',history:'We used to be close',privatePlan:'hidden field'}
  const personal={...payload,scene,mode:'partner',plan:{...plan,extra:'hidden field'}}
  assert.equal((await handle(req(personal))).status,200)
  const sent=()=>JSON.parse(JSON.parse(mock.mock.calls.at(-1).arguments[1].body).messages[1].content)
  assert.deepEqual(sent().background,{theirReactions:scene.reaction,usualPattern:scene.pattern,sharedHistory:scene.history})
  assert.equal(sent().userFirst,true)
  assert.doesNotMatch(JSON.stringify(sent()),/private trigger|private action|I freeze|hidden field/)
  assert.equal((await handle(req({...personal,mode:'coach',reply:'Okay.'}))).status,200)
  assert.deepEqual(sent().privatePlan,plan)
  assert.equal(sent().openingWords,0)
  for(const change of [{userFirst:false},{reaction:'x'.repeat(901)}])
    assert.equal((await handle(req({...personal,scene:{...scene,...change}}))).status,400)
  const rehearsal={...personal,scene:{...scene,them:'Stepmom',intro:'I need to talk to my step mom about missing my concert.',userFirst:false,opening:'You seem distant.'},
    line:'I was hoping you would come.'}
  assert.equal((await handle(req(rehearsal))).status,200)
  const messages=()=>JSON.parse(mock.mock.calls.at(-1).arguments[1].body).messages
  assert.equal(sent().them,'Stepmom')
  assert.deepEqual(messages().slice(2),[{role:'assistant',content:rehearsal.scene.opening},{role:'user',content:rehearsal.line}])
  assert.equal(sent().path,'usual')
  assert.match(messages()[0].content,/Preserve mixed reactions/)
  for(const [path,rule] of [['hope',/most receptive/],['fear',/feared reaction/],['usual',/recurring pattern/]]){
    const variant={...rehearsal.scene,path,perspective:'I thought we had settled it.',outcome:'A specific reaction'}
    assert.equal((await handle(req({...rehearsal,scene:variant}))).status,200)
    assert.equal(sent().possiblePerspective,variant.perspective)
    assert.equal(sent().outcome,path==='usual'?undefined:variant.outcome)
    assert.match(messages()[0].content,rule)
  }
  for(const invalid of [{path:'other'},{outcome:'x'.repeat(601)},{perspective:'x'.repeat(901)}])
    assert.equal((await handle(req({...rehearsal,scene:{...scene,...invalid}}))).status,400)
  const correction={...rehearsal,history:[{line:rehearsal.line,reply:'Did she know?'}],line:'I meant you.'}
  assert.equal((await handle(req(correction))).status,200)
  assert.deepEqual(messages().map(m=>m.role),['system','user','assistant','user','assistant','user'])
  assert.equal(messages().at(-1).content,correction.line)
  assert.match(messages()[0].content,/resume in character/)
  assert.doesNotMatch(JSON.stringify(messages()),/private trigger|private action|I freeze|hidden field/)
  mock.mock.mockImplementation(async()=>Response.json({
    choices:[{message:{content:'Okay'}}],usage:{prompt_tokens:120,completion_tokens:10,
      prompt_tokens_details:{cached_tokens:30},private:'never return raw usage'}
  }))
  for(const body of [review,payload]){
    const data=await (await handle(req(body))).json()
    assert.deepEqual(data.usage,{input:120,cached:30,output:10})
    assert.doesNotMatch(JSON.stringify(data),/never return/)
  }
  mock.mock.mockImplementation(async()=>Response.json({choices:[{finish_reason:'length',message:{content:'unfinished'}}]}))
  assert.equal((await handle(req(review))).status,503)
  for(const [status,reason] of [[401,'key_rejected'],[403,'access'],[429,'quota'],[500,'service']]){
    mock.mock.mockImplementation(async()=>Response.json({error:{code:'insufficient_quota',message:'sensitive'}},{status}))
    assert.deepEqual(await (await handle(req(payload))).json(),{enabled:false,reason})
  }
})

for (const scene of exercises) {
  test('This or That paths and replay: ' + scene.title, () => {
    assert.ok(scene.opening && scene.transfer)
    const paths = new Set()
    for (const first of [0, 1]) {
      const halfway = follow(scene, [first])
      assert.equal(halfway.choices.length, 2)
      for (const second of [0, 1]) {
        const { turns, choices } = follow(scene, [first, second])
        assert.equal(choices.length, 0)
        assert.equal(turns.length, 2)
        assert.deepEqual(turns.slice(0, 1), halfway.turns)
        assert.ok(turns.every(t => t.say && t.reply))
        assert.ok(turns[1].note)
        paths.add(turns[1].reply)
      }
      assert.deepEqual(follow(scene, [first]), halfway)
    }
    assert.equal(paths.size, 4)
    assert.equal(follow(scene, []).choices.length, 2)
  })
}

test('Crucible remembers the selected path and respects a pause, repair and boundaries', () => {
  const intense = (scene, list, line) => turn(scene, line, list, identify(line), 'Crucible')
  const first = intense(friends, [], 'What happened?')
  const second = intense(friends, [first], 'Tell me more.')
  assert.notEqual(first.reply, second.reply)
  assert.equal(intense(friends, [], 'What happened?').reply, first.reply)
  assert.equal(intense(friends, [first], 'I’m sorry I pushed.').reply, friends.repair)
  assert.equal(intense(friends, [], 'Can we pause?').reply, 'Okay. Let’s pause.')
  assert.equal(intense(mentor, [], 'I can’t do that.').reply, mentor.limit)
  const pause = intense(mentor, [], 'You always do this!')
  assert.match(intense(mentor, [pause], 'Let me explain.').reply, /stop/)
  assert.match(intense(tablet, [], 'The tablet goes off now.').reply, /finish/)
})

test('personal pressure follows the chosen reaction and leaves the opening intact', () => {
  const replies = new Set()
  for (const style of ['push back', 'go quiet', 'change the subject', 'surprise me']) {
    const scene = personal('What happened?', 'Friend', style)
    assert.equal(turn(scene, 'I’m sorry I pushed.', [], 'repair', 'Crucible').reply, scene.repair)
    replies.add(turn(scene, 'Okay.', [], 'quiet', 'Crucible').reply)
    assert.equal(scene.opening, 'What happened?')
  }
  assert.equal(replies.size, 4)
})

test('permission after a request to speak gives Tine the floor even under pressure', () => {
  const scene = story(2)
  const first = turn(scene, 'Because you never asked.', [], 'explain')
  assert.equal(suggestions(scene, [first])[0][1], 'Please do.')
  assert.equal(turn(scene, 'Please do.', [first], 'quiet', 'Crucible').reply, scene.cue)
})

test('three coaching styles change the observation independently of the character', () => {
  const moment = turn(friends, 'If you really cared you would come.')
  const styles = ['Gentle', 'Direct', 'Candid']
  assert.equal(new Set(styles.map(style => coaching([moment], style)[0].text)).size, 3)
})
test('familiar replies use authored lines, with constrained tone and branch context', async t=>{
  const code='fictional-pilot-code'
  const original=process.env
  process.env={...original,CONVERSATION_PILOT_CODE:code,CONVERSATION_OPENAI_API_KEY:'fake'}
  t.after(()=>{process.env=original})
  const model=t.mock.method(globalThis,'fetch',async()=>Response.json({choices:[{message:{content:'Generated reply'}}]}))
  const scene={you:'Me',them:'Friend',intro:'We disagree about last week.',opening:'Can we talk?',path:'usual',
    reaction:'Apologizes but says that is not what they meant.'}
  const line='I know you’ve apologized, but that still stings.'
  const send=(extra={})=>handle(new Request('https://preview.example/api/conversations',{
    method:'POST',headers:{authorization:'Bearer '+code,'content-type':'application/json'},
    body:JSON.stringify({scene,mode:'partner',history:[],line,pressure:'Medium',...extra})
  }))
  const first=await (await send()).json()
  assert.deepEqual(first,{reply:'I thought I apologized for that already.',source:'written'})
  const variations=new Set([first.reply])
  for(const tone of ['soft','firm','indirect','direct']){
    variations.add((await (await send({tone})).json()).reply)
  }
  assert.equal(variations.size,5)
  for(const [behavior,words] of Object.entries({
    dispute:'Do you remember saying that?',humor:'I haven’t seen you in ages.',
    avoid:'Are we okay?',withdraw:'Can you say something?',counter:'Do you see how that hurt me?',
    blunt:'Can I be honest?',repair:'Can we talk?'
  })){
    const result=await (await send({scene:{...scene,behavior},line:words})).json()
    assert.equal(result.source,'written',behavior)
  }
  assert.equal((await send({tone:'other'})).status,400)
  assert.equal((await send({scene:{...scene,behavior:'other'}})).status,400)
  assert.equal(model.mock.callCount(),0)
  for(const extra of [{history:[{line,reply:first.reply}]},{line:'Please stop. '+line},
    {scene:{...scene,path:'fear'}},{scene:{...scene,path:'hope'}},
    {scene:{...scene,reaction:'Never apologizes.'}},{line:'How do you see me?',tone:'direct'}]){
    assert.equal((await (await send(extra)).json()).reply,'Generated reply')
  }
  const prompt=JSON.parse(model.mock.calls.at(-1).arguments[1].body).messages[0].content
  assert.match(prompt,/Make|more direct/)
  assert.match(prompt,/disputing wording/)
})

test('the map points back to the reply after a change in direction', () => {
  const trail = [
    {line:'I wanted to talk about Friday.',reply:'Okay.'},
    {line:'I still feel the sting.',reply:'I thought I apologized for that already.'},
    {line:'Can you help me understand?',reply:'I thought that was it.'}
  ]
  const marks = readMoments(trail)
  assert.equal(marks[0],null)
  assert.equal(marks[1].speaker,'them')
  assert.equal(marks[1].quote,'I thought I apologized for that already')
  assert.equal(marks[1].kind,'tension')
  assert.equal(marks[1].strength,3)
  assert.equal(marks[2].kind,'opening')
  assert.deepEqual(suggestedMoment(marks),{index:1,retry:2,answer:true})
  const fork = readMoments([...trail.slice(0,2),{line:'You never listen.',reply:'Whatever.'}])
  assert.deepEqual(fork.slice(0,2),marks.slice(0,2))
  assert.equal(fork[2].kind,'tension')
  assert.equal(fork[2].strength,1)
})

test('repair can be the suggested moment and a request for space is respected', () => {
  const marks=readMoments([
    {line:'Can we talk?',reply:'I never said that.'},
    {line:'What am I missing?',reply:'Friday was hard.'},
    {line:'Okay.',reply:'I need a minute.'}
  ])
  assert.equal(marks[1].speaker,'you')
  assert.equal(marks[1].strength,3)
  assert.deepEqual(suggestedMoment(marks),{index:1,retry:1,answer:false})
  assert.equal(marks[2].kind,'pause')
  assert.equal(suggestedMoment([marks[2]]),null)
  assert.equal(suggestedMoment([]),null)
})

test('no invented turning point from neutral dialogue, quoted words or setup',()=>{
  const trail=[
    {line:'She said “You never listen to me.”',reply:'Okay.'},
    {line:'What if I was wrong?',reply:'Can we talk on Tuesday?'},
    {line:'Thank you.',reply:'I’m sorry I missed it, but I had work.'}
  ]
  assert.deepEqual(readMoments(trail,'You never listen.'),[null,null,null])
})

test('long rehearsals retain speaker context without sending private notes or the whole transcript',async t=>{
  const code='fictional-pilot-code'
  const original=process.env
  process.env={...original,CONVERSATION_PILOT_CODE:code,CONVERSATION_OPENAI_API_KEY:'fake'}
  t.after(()=>{process.env=original})
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({choices:[{message:{content:'Hmm, what happened?'}}]}))
  const scene={you:'Me',them:'Teammate',intro:'We work together.',userFirst:true,opening:'',path:'usual',reaction:'Only share a little, surface-level stuff.'}
  const send=extra=>handle(new Request('https://preview.example/api/conversations',{
    method:'POST',headers:{authorization:'Bearer '+code,'content-type':'application/json'},
    body:JSON.stringify({scene,mode:'partner',line:'Remember the exhibition?',pressure:'Medium',...extra})
  }))
  const turns=Array.from({length:80},(_,i)=>({line:i===5?'I missed the exhibition.':'Line '+i,reply:'Reply '+i,feedback:'personal feedback 123',intent:'unshared intent 456'}))
  assert.equal((await send(contextWindow(turns.slice(0,6),'Next'))).status,200)
  const selected=contextWindow(turns,'Remember the exhibition?')
  assert.deepEqual(selected.turnNumbers,[1,6,...Array.from({length:12},(_,i)=>69+i)])
  assert.equal((await send(selected)).status,200)
  const messages=JSON.parse(mock.mock.calls.at(-1).arguments[1].body).messages
  assert.match(messages[0].content,/Show reserve/)
  assert.match(messages[0].content,/interview|silver lining|matching story/)
  assert.doesNotMatch(JSON.stringify(messages),/personal feedback 123|unshared intent 456|Reply 45/)
  assert.equal(messages.at(-2).content,'Reply 79')
  assert.equal((await send({...selected,mode:'coach',reply:'Okay.'})).status,200)
  assert.equal((await send({...selected,turnNumbers:[1,3]})).status,400)
  assert.equal((await send({history:turns})).status,400)
  const many=contextWindow(turns,'Line')
  assert.equal(many.history.length,15)
  assert.equal((await send(many)).status,200)
})

test('editable review includes setup answers, private goals, versions and coaching intentions',()=>{
  const scene={intro:'An upcoming meeting',role:'Peer',opening:'Is this a good time?',reaction:'Stays quiet',
    path:'hope',outcome:'They ask a question',behavior:'guarded',perspective:'I felt rushed',history:'Former colleagues',
    pattern:'I overexplain',secret:'must be excluded'}
  const plan={reflex:'I freeze',trigger:'When interrupted',action:'Ask for time'}
  const archive=[{id:1,path:'fear',outcome:'They leave',intent:'Be understood'},{id:2,intent:'Show respect'}]
  const text=reviewContext(scene,plan,archive).join('\n')
  assert.ok(text.startsWith('Conversation Crucible · Private review'))
  for(const answer of [scene.intro,scene.role,scene.opening,scene.reaction,scene.outcome,scene.perspective,scene.history,
    scene.pattern,'Keeps it surface-level','They leave','Be understood','Show respect',...Object.values(plan)])assert.ok(text.includes(answer),answer)
  assert.doesNotMatch(text,/must be excluded/)
})

test('legacy practice links keep the review opt-in and lunch scene on the shared home',async()=>{
  const {readFile}=await import('node:fs/promises')
  const {runInNewContext}=await import('node:vm')
  const legacy=await readFile(new URL('../static/conversations/rehearse/index.html',import.meta.url),'utf8')
  const script=legacy.match(/<script>([\s\S]*?)<\/script>/)[1]
  for(const [suffix,expected] of [['','#practice'],['?review=1','?review=1#practice'],['?review=1#lunch','?review=1#lunch']]){
    const base='https://preview.example/conversations/'
    const location=new URL(base+'rehearse/'+suffix)
    let target
    location.replace=value=>{target=value}
    runInNewContext(script,{URL,location})
    assert.equal(target,base+expected)
  }
})
