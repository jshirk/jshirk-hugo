import { mountPractice, requestAI } from './rehearse/practice.js'
import { exercises, follow } from './quick.js'
import { scenes, story, personal } from './scenes.js'
import { goals, suggestions, identify, respond, fork, memory, review, coaching, deeperQuestion } from './engine.js'

const $ = (selector) => document.querySelector(selector)
const main = $('#main'),
  modal = $('dialog')
const esc = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const icons = {
  book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  log: 'M5 4a2 2 0 0 1 2-2h13v20H7a2 2 0 0 1-2-2V4m0 14h15M9 2v16m3-11h5m-5 4h3',
  gear: 'M3 6h4m4 0h10M3 17h10m4 0h4M7 3v6h4V3zM13 14v6h4v-6z',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  play: 'M7 4.8q0-1.6 1.4-.8l12 7q1.5 1 0 2l-12 7Q7 21 7 19z',
  dice: 'M7 2l13 3a2 2 0 0 1 1.5 2.4l-3 13a2 2 0 0 1-2.4 1.5l-13-3a2 2 0 0 1-1.5-2.4l3-13A2 2 0 0 1 7 2M8 7h.4M16 9h.4M12 12h.4M6.5 15h.4M15 17h.4',
  plus: 'M12 5v14M5 12h14',
  close: 'M5 5l14 14M19 5 5 19',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2',
  people: 'M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M1 21a7 7 0 0 1 14 0m1-17a4 4 0 0 1 0 8m1 2a7 7 0 0 1 6 7',
  moon: 'M20 14A9 9 0 0 1 9 3a9 9 0 1 0 11 11M17 3v6m-3-3h6',
  chat: 'M21 11a9 8 0 0 1-9 8H8l-5 2 1.4-5.8A9 8 0 1 1 21 11M8 10h8m-8 4h5',
  rewind: 'M11 5 2 12l9 7zM21 5l-9 7 9 7z',
  pause: 'M7 4h3v16H7zM15 4h3v16h-3z',
  mic: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0m-7 7v4m-3 0h6',
  check: 'm4 12 5 5L20 6',
  edit: 'M4 16 17 3l4 4-13 13-5 1zM14 6l4 4',
}
const icon = (name) =>
  `<svg aria-hidden="true" class="i ${name}" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`
const btn = (action, label, cls = 'plain', symbol = '') =>
  `<button type="button" class="${cls}" data-do="${action}">${symbol ? icon(symbol) : ''}${label}</button>`
const input = (id, label, value = '', limit = 140) =>
  `<label for="${id}">${label}</label><input id="${id}" value="${esc(value)}" maxlength="${limit}" required>`
const select = (id, label, options, selected) =>
  `<label for="${id}">${label}</label><select id="${id}">${Object.entries(options)
    .map(([v, t]) => `<option value="${esc(v)}" ${selected === v ? 'selected' : ''}>${esc(t)}</option>`)
    .join('')}</select>`
const group = (name, label, values, selected) =>
  `<fieldset><legend>${label}</legend><div class="group">${values.map((v) => `<label><input type="radio" name="${name}" value="${v}" ${selected === v ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div></fieldset>`
const selected = (name) =>
  (modal.open ? modal : main).querySelector('input[name="' + name + '"]:checked').value
const goalNames = {
  listen: 'Check my understanding',
  impact: 'Check what landed',
  focus: 'Stay with one issue',
  limit: 'Hold a boundary',
  repair: 'Make a repair',
  respect: 'Respect a no',
  custom: 'Write my own',
}
const key = 'jshirk.flights.v1'
const initial = () => ({
  log: [],
  chapter: 0,
  previous: '',
  pressure: 'Medium',
  tone: 'Gentle',
  feedback: 'One tip',
  mode: 'Guided',
})
let data = initial()
try {
  Object.assign(data, JSON.parse(localStorage.getItem(key)))
} catch {
  /* usable without persistence */
}
let timeout
function notify(text) {
  clearTimeout(timeout)
  $('#status').textContent = text
  timeout = setTimeout(() => ($('#status').textContent = ''), 4500)
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    notify('Device storage unavailable. Changes last only until you reload.')
  }
}
let view = 'home',
  scene,
  paths,
  active,
  goal,
  commitment,
  draft = '',
  pilot = '',
  busy = false,
  settingsReturn,
  declined = new Set()
let clips = new Set(),
  recording,
  pendingClip = '',
  recordingTimer
const turns = () => paths[active]
const free = ['friends', 'tablet', 'mentor']
const reviewing = location.hostname === 'deploy-preview-27--jshirk.netlify.app' &&
  new URLSearchParams(location.search).get('review') === '1'
let leavePractice
function nav() {
  const personal = view === 'practice'
  document.body.classList.toggle('personal', personal)
  $('#nav').innerHTML =
    `<button class="brand" data-do="home" aria-label="Conversation Crucible home"><img src="crucible.svg" width="46" height="46" alt=""><span>Conversation <em>Crucible</em></span></button>
    <nav aria-label="Practice">${personal ? btn('home', 'Home', 'plain') :
      `<button class="tab cards ${view === 'log' ? 'current' : ''}" data-do="log" aria-label="Practice log">${icon('log')}<span>Practice log</span></button>
      <button class="round" data-do="settings" aria-label="Settings">${icon('gear')}</button>`}</nav>`
}
function page(name, html, anchor = '') {
  view = name
  nav()
  main.innerHTML = html
  main.focus({ preventScroll: true })
  if (anchor) $(anchor)?.scrollIntoView({ block: 'start' })
  else window.scrollTo(0, 0)
}
function popup(title, html) {
  modal.innerHTML = `<div class="row"><h2 id="modal-heading">${title}</h2><button class="round" aria-label="Close" data-do="close">${icon('close')}</button></div>${html}`
  if (!modal.open) modal.showModal()
}
function home() {
  dispose()
  page('home', `<section class="welcome">
    <img src="story.webp" alt="" fetchpriority="high">
    <div>
      <h1>Practice becoming<br> the person you<br> <em>want to be.</em></h1>
      <p>Try saying the hard part out loud. Rewind a moment and see where different words might lead.</p>
      ${btn('practice', 'Practice a conversation', 'primary', 'chat')}
    </div>
  </section>
  <div class="next">
    ${btn('reflect', '<span><strong>Reflect on a conversation</strong><small>Revisit a moment you keep replaying.</small></span>', 'route', 'rewind')}
    ${btn('library', '<span><strong>Explore practice scenes</strong><small>Start with a story or a one-minute exercise.</small></span>', 'route', 'book')}
  </div>`)
}
function library() {
  dispose()
  const n = data.chapter
  page(
    'library',
    `<section class="hero">
    <img src="story.webp" alt="Two friends walking beside the Ljubljanica at sunset." fetchpriority="high">
    <div><p class="eyebrow">${icon('book')} Story campaign <b>·</b> ${n === 4 ? 'Completed' : 'Chapter ' + (n + 1) + ' of 4'}</p>
    <h1>Still on for<br> Thursday?</h1>
    <p>Two old friends. One finds faith. Their Thursday walks through Ljubljana start to change.</p>
    <div class="actions">${btn('story', n === 4 ? 'Play again' : n ? 'Continue story' : 'Start story', 'primary cream', 'play')}
    <div class="progress" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<i class="${i <= n ? 'lit' : ''}"></i>`).join('')}</div></div></div>
  </section>
  <section class="shorts">
    <div class="row"><h2>Guided practice</h2></div>
    <p>Try your own opening or meet a friend for lunch.</p>
    <div class="actions">${btn('create', 'Use my own line', 'outline', 'chat')}${btn('sample', 'Lunch with a friend', 'outline', 'people')}</div>
  </section>
  <section class="shorts">
    <div class="row"><h2>This or That</h2><span class="minutes">${icon('clock')} 1 min</span></div>
    <p>Pick a reply, see what happens, then try the other path.</p>
    <div class="grid">${exercises.map((item, i) => btn('quick:' + i, esc(item.title), 'outline', 'play')).join('')}</div>
  </section>
  <div class="row section"><h2>Free play</h2><div class="actions">${btn('random', 'Surprise me', 'plain', 'dice')}</div></div>
  <div class="grid">${free
    .map((k) => {
      const s = scenes[k]
      return `<button class="tile" data-do="scene:${k}"><img src="${s.art}.webp" alt="">
      <span class="tilebody"><span class="eyebrow">${icon(s.icon)} ${s.category}</span>
      <strong>${s.title}</strong><span class="row"><span class="minutes">${icon('clock')} ${s.minutes} min</span><span class="round">${icon('play')}</span></span></span></button>`
    })
    .join('')}</div>
  <p class="note center">Fictional practice with optional Christian coaching. ${pilot ? 'AI replies are on for guided practice.' : 'Scripted replies by default.'}</p>`,
  )
}
let exerciseIndex, quickPath, previousPath

function quickPractice() {
  const exercise = exercises[exerciseIndex]
  const { turns, choices } = follow(exercise, quickPath)
  const bubble = (speaker, line, cls = '') =>
    `<div class="bubble ${cls}"><small>${esc(speaker)}</small>${esc(line)}</div>`
  const exchange = (turn) => bubble('You', turn.say, 'mine') + bubble(exercise.who, turn.reply)
  const options = choices.map((choice, index) =>
    btn('pick:' + index, esc(choice.say), 'choice')).join('')
  const compare = previousPath && previousPath.join() !== quickPath.join()
    ? `<details><summary>Compare with your previous attempt</summary>
      ${follow(exercise, previousPath).turns.map(exchange).join('')}</details>` : ''
  page('quick', `<section class="narrow">
    <p class="eyebrow">This or That · ${exerciseIndex + 1} of ${exercises.length}</p>
    <h1>${esc(exercise.title)}</h1>
    <p>${esc(exercise.context)}</p>
    ${bubble(exercise.who, exercise.opening)}
    ${turns.map(exchange).join('')}
    <div id="decision">
    ${choices.length ? `<h2>What would you say?</h2>${options}` : `
      ${data.feedback === 'No feedback' ? '' : `<details><summary>Coach’s question</summary>
        <p>${esc(turns.at(-1).note)}</p></details>`}
      ${compare}
      ${btn('transfer', 'Try it in your own words', 'primary wide')}`}
    <div class="actions">
      ${turns.length ? btn('undoPick', 'Rewind one turn', 'outline') : ''}
      ${turns.length === 2 ? btn('retryQuick', 'Try another opening', 'plain') : ''}
    </div>
    ${btn('library', 'Back to scenes')}
    </div></section>`, turns.length ? '#decision' : '')
}

function transfer() {
  page('transfer', `<section class="narrow">
    <p class="eyebrow">This or That · A different situation</p>
    <h1>What would you say now?</h1>
    <div class="panel pad">${esc(exercises[exerciseIndex].transfer)}</div>
    <p>Try answering out loud before you read on. Your microphone is off.</p>
    ${data.feedback === 'No feedback' ? '' : `<details><summary>Reflect on your reply</summary>
    <p>What did you hear them asking for? Which part would you need to check with them?</p></details>`}
    ${btn('quick:' + ((exerciseIndex + 1) % exercises.length), 'Next scene · ' + esc(exercises[(exerciseIndex + 1) % exercises.length].title), 'primary wide')}
    <div class="actions">${btn('returnQuick', 'Review my choices', 'outline')}${btn('library', 'Back to scenes')}</div>
  </section>`)
}

function preferences() {
  return (
    group('pressure', 'Conversation pressure', ['Low', 'Medium', 'High', 'Crucible'], data.pressure) +
    '<small>Crucible brings intense pushback. Use Pause to ease up at any time.</small>' +
    group('feedback', 'After the conversation', scene?.custom ? ['No feedback', 'One tip'] : ['No feedback', 'One tip', 'Skill grades'],
      scene?.custom && data.feedback === 'Skill grades' ? 'One tip' : data.feedback) +
    group('tone', 'Coaching style', ['Gentle', 'Direct', 'Candid'], data.tone)
  )
}
function readPrefs() {
  data.pressure = selected('pressure')
  data.tone = selected('tone')
  if (!(scene?.custom && data.feedback === 'Skill grades' && selected('feedback') === 'One tip'))
    data.feedback = selected('feedback')
  save()
}
// The access code lives in memory. Personal practice never enables AI for other scenes.
function accessField() {
  return `<label for="code">Private pilot code</label>
    <input id="code" type="password" maxlength="160" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="pilot-status">
    <p id="pilot-status" role="alert"></p>`
}
async function checkAccess(form) {
  const field = form.querySelector('#code')
  const value = field?.value.trim() || pilot
  const status = form.querySelector('#pilot-status')
  if (!value) {
    status.textContent = 'Enter your pilot code first.'
    field?.focus()
    return
  }
  if (/^sk-/i.test(value)) {
    field.value = ''
    status.textContent = 'Use your pilot code here. Keep API keys in Netlify.'
    return
  }
  if (value === pilot) return pilot
  busy = true
  status.textContent = 'Checking code…'
  try {
    if (!(await requestAI(value, { check: true })).enabled) throw Error('Practice unavailable.')
    if (form.isConnected && modal.open) return value
  } catch (error) {
    status.textContent = error.message || 'Check your connection and try again.'
  } finally {
    busy = false
  }
}
function access(mode) {
  popup(mode === 'lunch' ? 'Lunch with a friend' : 'Practice a conversation',
    `<form id="access" data-mode="${mode}">
      ${pilot ? '<p>AI replies are on for this tab.</p>' : accessField()}
      <p class="note">Netlify and OpenAI process your scene and dialogue. Only the coach receives your private notes. Leave out identifying details. This app doesn’t save a transcript.</p>
      ${reviewing ? '<p class="consent">Private review includes all your answers and alternate paths. You can edit it before sharing. Nothing is shared automatically.</p>' : ''}
      <button class="primary wide">${reviewing ? 'Start review session' : 'Start practice'}</button>
    </form>
    ${btn('sample', 'Try lunch without AI', 'plain wide')}`)
}
function practice(mode, code = '') {
  modal.close()
  dispose()
  page('practice', '<div id="practice"></div>')
  const root = $('#practice').attachShadow({ mode: 'open' })
  // Keep the transcript and map styles local to this view.
  const styles = document.createElement('link')
  styles.rel = 'stylesheet'
  styles.href = 'rehearse/practice.css'
  const screen = document.createElement('div')
  screen.tabIndex = -1
  screen.style.opacity = '0'
  styles.onload = styles.onerror = () => { screen.style.opacity = '' }
  root.append(styles, screen)
  leavePractice = mountPractice(screen, {
    mode, code, reviewing: reviewing && !!code,
    onRoom: active => document.body.classList.toggle('chatting', active),
    onExit() {
      if (mode !== 'sample') pilot = ''
      leavePractice = null
      document.body.classList.remove('chatting')
      home()
    },
  })
}
function settings() {
  settingsReturn = view
  if (view === 'setup' && !modal.open) readPrefs()
  popup(
    'Guided practice settings',
    `<form id="prefs">${preferences()}
  <details ${pilot ? 'open' : ''}><summary>AI replies for guided scenes ${pilot ? '· On' : '· Off'}</summary>
    <p class="note">Optional live character replies send your scene and dialogue, including prior turns on the current path, to Netlify and OpenAI. Leave out identifying details. Clips, coaching and your practice log stay here. The code only lasts in this tab.</p>
    ${pilot ? btn('disable', 'Turn off AI', 'outline') : accessField() + '<p class="note">Leave blank for scripted replies. Enter a code and save to enable AI for guided scenes.</p>'}
    </details>
    <button class="primary wide">Save settings</button></form>
    ${['log', 'home', 'library'].includes(view) ? btn('clear', 'Clear saved progress', 'plain danger') : ''}`,
  )
}
const prompts = {
  prepare: [
    'What might be hardest to hear?',
    'What would be ideal?',
    'What outcome could you accept?',
    'What might they want you to understand?',
    'Who do you want to be in this conversation?',
  ],
  reflect: [
    'What did you say next?',
    'What did you assume they meant?',
    'What else might explain it?',
    'What do you wish you had asked?',
  ],
}

function create(intent = 'prepare') {
  const past = intent === 'reflect'
  popup(
    past ? 'Replay a moment' : 'Prepare for a conversation',
    `<p>Use fictional details. Start with one line.</p>
    <form id="custom" data-intent="${intent}">
    <label for="opening">${past ? 'What did they say when things changed?' : 'What are you worried they’ll say?'}</label>
    <textarea id="opening" required maxlength="350" placeholder="I thought I could count on you."></textarea>
    ${select('role', 'Who are you speaking with?', { Friend: 'Friend', Colleague: 'Colleague', Relative: 'Relative', Leader: 'Leader' })}
    ${select('style', 'Under pressure, they might…', { 'push back': 'Push back', 'go quiet': 'Go quiet', 'change the subject': 'Change the subject', 'surprise me': 'I’m not sure' })}
    <details><summary>${past ? 'Separate facts from guesses' : 'Think it through'} · optional</summary>
      <p class="note">These notes stay in this tab during practice. They’re excluded from AI requests and saved cards.</p>
      ${prompts[intent].map((label, i) => `<label for="prep-${i}">${label}</label><textarea id="prep-${i}" maxlength="300"></textarea>`).join('')}
    </details>
    <p class="note">${pilot ? 'AI replies are on. The opening and conversation will be shared for replies.' : 'Scripted replies stay on this device.'} Replies are imagined possibilities.</p>
    <button class="primary wide">Set up practice</button></form>`,
  )
}

function privateNotes() {
  if (!scene.notes?.length) return ''
  return `<details><summary>My private notes</summary>${scene.notes.map(({ label, value }) =>
    `<p><strong>${label}</strong><br>${esc(value)}</p>`).join('')}
    <small>Only for this practice. These notes disappear when you leave.</small></details>`
}

const engineLabel = () =>
  pilot ? 'AI replies · Dialogue leaves this device' : 'Scripted replies · Your dialogue stays on this device'
function setup(s) {
  scene = s
  page(
    'setup',
    `<div class="narrow">${btn('library', 'All scenes', 'plain', 'grid')}
    <section class="panel setup"><img class="banner" src="${s.art}.webp" alt="">
    <div class="pad"><p class="eyebrow">${s.category} &nbsp;·&nbsp; Play as ${esc(s.you)}</p>
    <h1>${s.title}</h1><p>${s.intro}</p>
    ${privateNotes()}
    ${s.custom ? '<p class="note">Personal practice is always ungraded.</p>' : ''}
    ${s.reverse ? btn('scene:' + s.reverse, 'Play as ' + scenes[s.reverse].you, 'outline', 'people') : ''}
    <form id="ready">${group('mode', 'Practice mode', ['Guided', 'Expert'], data.mode)}
    <small>Guided offers possible replies. Expert leaves every word to you.</small>
    ${select('goal', 'What will you practice?', goalNames, s.goal)}
    <small id="goal-note">${goals[s.goal]}</small>
    <div id="own" hidden><label for="custom-goal">Your commitment</label><input id="custom-goal" maxlength="160" placeholder="I’ll pause if I start repeating myself."></div>
    <details><summary>Pressure &amp; coaching${data.pressure === 'Crucible' ? ' · Crucible' : ''}</summary>${preferences()}</details>
    <button class="primary wide">${icon('play')}Begin conversation</button>
    <p class="note center" id="engine">${engineLabel()}</p>
    </form></div></section></div>`,
  )
}
function start() {
  data.mode = selected('mode')
  readPrefs()
  goal = $('#goal').value
  commitment = goal === 'custom' ? $('#custom-goal').value.trim() : goals[goal]
  paths = [[]]
  active = 0
  draft = ''
  declined.clear()
  play()
}
function heading() {
  return `<div class="row heading"><div><p class="eyebrow">${scene.category} · ${data.mode}</p><h1>${scene.title}</h1></div>
    <img src="${scene.art}.webp" alt=""></div>`
}
function audio(url) {
  return url ? `<audio controls preload="metadata" src="${esc(url)}"></audio>` : ''
}
function transcript(list, rewindable = true) {
  return (
    `<div class="bubble"><small>${esc(scene.them)}</small>${esc(scene.opening)}</div>` +
    list
      .map(
        (t, i) => `
    <div class="exchange"><div class="bubble mine"><small>You · Turn ${i + 1}</small>${esc(t.line)}${audio(t.clip)}</div>
    ${rewindable ? btn('rewind:' + i, 'Rewind here', 'plain mini', 'rewind') : ''}
    <div class="bubble"><small>${esc(scene.them)}${t.ai ? ' · AI' : ''}</small>${esc(t.reply)}</div></div>`,
      )
      .join('')
  )
}
function play() {
  const list = turns()
  const guided = data.mode === 'Guided',
    limit = list.length >= 6
  page(
    'play',
    `<div class="narrow playarea">
    ${heading()}<div class="toolbar row"><div class="actions">${btn('pause', 'Pause', 'plain', 'pause')}
    ${list.length ? btn('rewind:' + (list.length - 1), 'Rewind', 'plain', 'rewind') : ''}
    ${paths.length > 1 ? btn('compare', 'Paths (' + paths.length + ')') : ''}</div>${btn('end', 'End', 'outline')}</div>
    ${data.pressure === 'Crucible' ? '<p class="note">Crucible · Use Pause to ease up.</p>' : ''}
    <div class="transcript">${transcript(list)}</div>
    ${limit ? '<p class="center">You’ve reached the end of this short rehearsal.</p>' : ''}
    ${list.length >= 3 ? btn('end', 'Review this path', 'primary wide', 'log') : ''}
    ${
      limit
        ? ''
        : `<div class="responses">
      ${
        guided
          ? `<h2>What would you say?</h2>${suggestions(scene, list)
              .map(([, line], i) => btn('choice:' + i, esc(line), 'choice'))
              .join('')}`
          : ''
      }
      <form id="speak"><label for="words">${guided ? 'Say it my way' : 'Your reply'}</label>
      <textarea id="words" maxlength="600" required placeholder="Write what you’d actually say…">${esc(draft)}</textarea>
      <div id="clip">${clipHtml()}</div>
      <div class="row">${btn('mic', 'Record voice', 'plain', 'mic')}<button class="primary">Send reply</button></div>
      <small><span id="engine">${engineLabel()}</span> · ${list.length} of 6 turns</small></form>
    </div>`
    }</div>`,
    list.length ? '.exchange:last-child' : '',
  )
}
function rememberText() {
  if ($('#words')) draft = $('#words').value
}
function pause() {
  rememberText()
  popup(
    'Take a breath',
    `<p>What are you noticing in yourself? You can leave this conversation here.</p>
    ${privateNotes()}
    ${data.feedback === 'No feedback' ? '' : `<details><summary>Ask the coach</summary><p>${scene.tip}</p><p class="note">${esc(commitment)}</p></details>`}
    ${group('adjust', 'Pressure for the next turn', ['Low', 'Medium', 'High', 'Crucible'], data.pressure)}
    ${btn('resume', 'Resume conversation', 'primary wide') + btn('end', 'End here', 'outline wide')}`,
  )
}
function rewind(index) {
  discardClip()
  draft = ''
  paths = fork(paths, active, index)
  active = paths.length - 1
  play()
  notify('Original saved. Try another reply at turn ' + (index + 1) + '.')
}
function compare() {
  discardClip()
  draft = ''
  const options = paths
    .map((_, i) => btn('path:' + i, 'Path ' + (i + 1), active === i ? 'primary' : 'outline'))
    .join('')
  const other = active === 0 ? paths.length - 1 : 0
  const compareWith = paths[other]
  const at = turns().findIndex((t, i) => t !== compareWith[i])
  const index = at === -1 ? turns().length : at
  const same = turns()[index]?.reply === compareWith[index]?.reply
  page(
    'compare',
    `<div class="narrow widepage">${heading()}<h2>Compare paths</h2>
    <div class="actions">${options}</div>
    <p>${index ? 'Shared through turn ' + index + '. ' : ''}${same ? 'Their first response after the split stayed the same.' : 'See what changed at turn ' + (index + 1) + '.'} What’s still unresolved?</p>
    <div class="paths">${[other, active]
      .map(
        (i) => `<section class="panel pad"><h3>Path ${i + 1}${active === i ? ' · selected' : ''}</h3>
      ${transcript(paths[i], false)}${btn('use:' + i, 'Choose path ' + (i + 1), 'primary wide')}</section>`,
      )
      .join('')}</div>
    ${btn('return', 'Back to conversation', 'outline wide')}</div>`,
  )
}
function redrawDebrief() {
  const values = [$('#when').value, $('#will').value]
  debrief()
  $('#when').value = values[0]
  $('#will').value = values[1]
}
function debrief() {
  const list = turns(),
    grades = !scene.custom && data.feedback === 'Skill grades'
  const result = review(list, goal)
  const moments = coaching(list, data.tone)
  const indexes = grades ? moments.sort((a, b) => a.i - b.i) : moments.slice(0, 1)
  const direct = data.tone === 'Candid'
  const last = list.at(-1)
  const next = goal === 'custom' ? commitment : goals[goal]
  const reminder = next.replace(/^I[’']ll /i, '')
  page(
    'debrief',
    `<div class="narrow">${heading()}
    <div class="row"><h2>Practice debrief</h2>${paths.length > 1 ? btn('compare', 'Compare paths', 'outline', 'rewind') : ''}</div>
    <p class="note">Path ${active + 1} · ${list.length} turns · One possible exchange. A real person may respond differently.</p>
    ${privateNotes()}
    <details><summary>Review &amp; rewind</summary>${transcript(list)}</details>
    ${clips.size ? btn('deleteaudio', 'Delete all audio', 'plain danger') : ''}
    ${
      data.feedback === 'No feedback'
        ? ''
        : `<section class="panel pad">
      <p class="eyebrow">${icon('chat')} ${data.tone} coaching</p>
      <h3>${esc(commitment)}</h3>
      ${
        grades
          ? `<p class="grade">${result.grade}${result.index >= 0 ? ' · Turn ' + (result.index + 1) : ''}</p>
      ${result.index >= 0 && !indexes.some((m) => m.i === result.index) ? `<blockquote>${esc(list[result.index].line)}</blockquote>` : ''}`
          : ''
      }
      ${goal === 'custom' ? '<p>Only you can assess your own commitment. When did you notice it coming into play?</p>' : ''}
      ${indexes
        .map(
          ({ i, text }) => `<article><small>Turn ${i + 1} · What you said</small>
        <blockquote>${esc(list[i].line)}</blockquote>${audio(list[i].clip)}
        <small>${list[i].kind === 'impact' ? 'What they heard' : 'Their reply'}</small><blockquote>${esc(list[i].reply)}</blockquote>
        ${list[i + 1] && ['repair', 'focus', 'limit'].includes(list[i + 1].kind) ? `<small>Your follow-up</small><blockquote>${esc(list[i + 1].line)}</blockquote>` : ''}
        ${
          declined.has(list[i])
            ? '<p>Reading set aside. How would you describe this moment?</p>'
            : `<p>${text}</p>
          <details><summary>Explore this moment</summary><p>${deeperQuestion(list[i].kind)}</p></details>
          ${btn('reject:' + i, 'That doesn’t fit', 'plain mini')}`
        }
        ${btn('rewind:' + i, 'Try this turn again', 'plain mini', 'rewind')}</article>`,
        )
        .join('')}
      <div class="actions">${data.tone !== 'Gentle' ? btn('softer', 'Too direct', 'outline') : ''}${!direct ? btn('firmer', 'More direct', 'outline') : ''}
      ${btn('silence', 'Stop feedback', 'plain')}</div>
      <details><summary>A moment with Scripture</summary><p>${list.some((t) => t.kind === 'push') ? 'Matthew 7:3–5 invites us to look at our own faults first. What could you name and make right without asking them to change?' : 'James 1:19 invites us to be quick to listen and slow to speak. Where was it hard to give the other person room?'}</p></details>
    </section>`
    }
    ${last ? btn('rewind:' + (list.length - 1), 'Rewind last turn', 'outline wide', 'rewind') : ''}
    <form class="panel pad" id="card"><p class="eyebrow">${icon('edit')} Practice card</p>
      <h2>Take it into real life</h2>
      ${input('when', 'Next time, when…', scene.art === 'tablet' ? 'there’s pushback at bedtime' : scene.art === 'mentor' ? 'another issue comes up' : 'the conversation gets difficult')}
      ${input('will', 'I’ll…', reminder.replace(/\.$/, ''), 180)}
      ${btn('rehearse', 'Rehearse once more', 'outline wide', 'chat')}
      <p class="note">Saving keeps this card, the scene title and practice summary in this browser. You can delete them in your practice log.</p>
      <button class="primary wide">${icon('check')}Save card &amp; finish</button>
      ${btn('finish', scene.chapter !== undefined ? 'Finish chapter without a card' : 'Finish without saving', 'plain wide')}
      ${scene.chapter !== undefined ? `<p class="note">Path ${active + 1} will continue in the story. Other paths disappear when you finish.</p>` : ''}</form></div>`,
  )
}
function finish(card) {
  if (card)
    data.log.unshift({
      title: scene.title,
      when: $('#when').value.trim(),
      will: $('#will').value.trim(),
      mode: data.mode,
      count: paths.length,
      goal,
      date: Date.now(),
      tried: false,
    })
  if (scene.chapter !== undefined) {
    data.chapter = scene.chapter + 1
    data.previous = memory(turns())
  }
  save()
  if (card) log()
  else home()
}
function log() {
  dispose()
  const tried = data.log.filter((c) => c.tried).length
  page(
    'log',
    `<div class="narrow"><h1>Practice log</h1>
    <p>${data.log.length ? data.log.length + ' saved · ' + tried + ' tried in real life' : 'Your practice cards will show up here. Try a conversation and choose one move to take with you.'}</p>
    ${data.log
      .map(
        (c, i) => `<article class="panel pad">
      <p class="eyebrow">${new Date(c.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} · ${esc(c.mode)} · ${c.count} ${c.count === 1 ? 'path' : 'paths'}</p>
      <h2>${esc(c.title)}</h2><p>Next time, when ${esc(c.when)}, I’ll ${esc(c.will)}.</p>
      <div class="row">${btn('tried:' + i, c.tried ? 'Tried in real life' : 'Mark as tried', c.tried ? 'primary' : 'outline', 'check')}
      ${btn('remove:' + i, 'Delete', 'plain danger')}</div></article>`,
      )
      .join('')}
    ${btn('library', 'Choose a scene', 'primary', 'grid')}
    <p class="note">Saved on this browser only. Clearing site data removes these cards and story progress.</p></div>`,
  )
}

function clipHtml() {
  return pendingClip
    ? `${audio(pendingClip)}${btn('deleteclip', 'Delete clip', 'plain mini')}<small>Type what you said so the character can reply. Only text is used.</small>`
    : ''
}
function discardClip() {
  if (pendingClip) {
    URL.revokeObjectURL(pendingClip)
    clips.delete(pendingClip)
  }
  pendingClip = ''
}
function dispose() {
  if (!modal.open) modal.replaceChildren()
  for (const url of clips) URL.revokeObjectURL(url)
  clips.clear()
  draft = ''
  pendingClip = ''
  paths = null
  scene = null
  declined.clear()
}
async function record() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    notify('Recording unavailable in this browser. Type your reply instead.')
    return
  }
  let stream
  busy = true
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    if (!modal.open) {
      stream.getTracks().forEach((t) => t.stop())
      return
    }
    const chunks = []
    recording = new MediaRecorder(stream)
    recording.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    recording.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      if (chunks.length && view === 'play') {
        discardClip()
        pendingClip = URL.createObjectURL(new Blob(chunks, { type: recording.mimeType }))
        clips.add(pendingClip)
        $('#clip').innerHTML = clipHtml()
      }
      recording = null
      clearTimeout(recordingTimer)
      modal.close()
    }
    recording.start()
    popup(
      'Recording…',
      `<p>Up to 30 seconds. Only you can replay this clip.</p>${btn('stop', 'Stop recording', 'primary wide', 'pause')}`,
    )
    recordingTimer = setTimeout(stop, 30000)
  } catch {
    stream?.getTracks().forEach((t) => t.stop())
    modal.close()
    notify('Microphone unavailable. Type your reply instead.')
  } finally {
    busy = false
  }
}
function stop() {
  if (recording?.state === 'recording') recording.stop()
}
modal.addEventListener('close', () => {
  stop()
  if (!modal.open) modal.replaceChildren()
})
window.addEventListener('pagehide', stop)

async function send(line, kind, own) {
  if (!line.trim() || busy) return
  const list = turns()
  let reply,
    ai = false
  if (pilot) {
    busy = true
    notify('Waiting for a reply…')
    try {
      const result = await requestAI(pilot, {
        scene: { you: scene.you, them: scene.them, intro: scene.intro, opening: scene.opening },
        pressure: data.pressure,
        history: list.map(({ line, reply }) => ({ line, reply })),
        line,
      })
      if (!result.reply) throw new Error('No reply')
      reply = result.reply
      ai = true
      notify('')
    } catch {
      pilot = ''
      notify('AI unavailable. Switched to scripted replies.')
    } finally {
      busy = false
    }
  }
  reply ||= respond(scene, list, line, kind, data.pressure)
  if (!own) discardClip()
  list.push({ line, kind, reply, clip: pendingClip, ai })
  draft = ''
  pendingClip = ''
  play()
}

document.addEventListener('change', (e) => {
  if (e.target.id === 'goal') {
    $('#goal-note').textContent = e.target.value === 'custom' ? '' : goals[e.target.value]
    $('#own').hidden = e.target.value !== 'custom'
    $('#custom-goal').required = !$('#own').hidden
  }
})
document.addEventListener('submit', async (e) => {
  e.preventDefault()
  if (busy) return
  const invalid = Array.from(e.target.querySelectorAll('[required]')).find((el) => !el.value.trim())
  if (invalid) {
    invalid.focus()
    notify('Add a few words to continue.')
    return
  }
  switch (e.target.id) {
    case 'access': {
      const form = e.target
      const code = await checkAccess(form)
      if (code && form.isConnected && modal.open) practice(form.dataset.mode, code)
      break
    }
    case 'prefs': {
      if ($('#code')?.value.trim()) {
        const code = await checkAccess(e.target)
        if (!code) return
        pilot = code
      }
      readPrefs()
      modal.close()
      if (settingsReturn === 'home') home()
      if (settingsReturn === 'library') library()
      if (settingsReturn === 'play') {
        rememberText()
        play()
      }
      if (settingsReturn === 'quick') quickPractice()
      if (settingsReturn === 'transfer') transfer()
      if (settingsReturn === 'setup') $('#ready details').innerHTML = `<summary>Pressure &amp; coaching${data.pressure === 'Crucible' ? ' · Crucible' : ''}</summary>` + preferences()
      if ($('#engine')) $('#engine').textContent = engineLabel()
      if (settingsReturn === 'debrief') redrawDebrief()
      notify(pilot ? 'Settings saved. AI replies on.' : 'Settings saved. Scripted replies on.')
      break
    }
    case 'custom': {
      const s = personal($('#opening').value.trim(), $('#role').value, $('#style').value)
      const intent = e.target.dataset.intent
      s.title = intent === 'reflect' ? 'Try that moment again' : 'My rehearsal'
      s.notes = prompts[intent].map((label, i) => ({ label, value: $('#prep-' + i).value.trim() }))
        .filter(note => note.value)
      e.target.reset()
      modal.close()
      setup(s)
      break
    }
    case 'ready':
      start()
      break
    case 'speak': {
      const line = $('#words').value.trim()
      await send(line, identify(line), true)
      break
    }
    case 'card':
      finish(true)
      break
    case 'again': {
      const line = $('#practice').value.trim()
      popup(
        'One more try',
        `<blockquote>${esc(line)}</blockquote><p>${esc(scene.them)} · ${esc(respond(scene, [], line, identify(line), data.pressure))}</p><p>What would you keep in your own words?</p>${btn('close', 'Back to my card', 'primary wide')}`,
      )
    }
  }
})
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-do]')
  if (!button || busy) return
  const [action, param] = button.dataset.do.split(':'),
    i = Number(param)
  if (['home', 'library', 'log'].includes(action) && paths) {
    popup(
      'Leave this practice?',
      `<p>Unsaved paths and audio will be discarded.</p>${btn('leave:' + action, 'Leave practice', 'primary wide') + btn('close', 'Keep practicing', 'outline wide')}`,
    )
    return
  }
  switch (action) {
    case 'quick':
      exerciseIndex = i
      previousPath = null
      quickPath = []
      quickPractice()
      break
    case 'pick':
      quickPath.push(i)
      quickPractice()
      break
    case 'undoPick':
    case 'retryQuick':
      if (quickPath.length === 2) previousPath = [...quickPath]
      quickPath.length = action === 'retryQuick' ? 0 : quickPath.length - 1
      quickPractice()
      break
    case 'returnQuick':
      quickPractice()
      break
    case 'transfer':
      transfer()
      break
    case 'practice':
      access('practice')
      break
    case 'sample':
      practice('sample')
      break
    case 'library':
      library()
      break
    case 'home':
      if (leavePractice) leavePractice()
      else home()
      break
    case 'log':
      log()
      break
    case 'leave':
      modal.close()
      param === 'log' ? log() : param === 'library' ? library() : home()
      break
    case 'scene':
      setup(scenes[param])
      break
    case 'random':
      setup(scenes[free[Math.floor(Math.random() * free.length)]])
      break
    case 'story':
      setup(story(data.chapter % 4, data.previous))
      break
    case 'reflect':
      create('reflect')
      break
    case 'create':
      create()
      break
    case 'settings':
      settings()
      break
    case 'disable':
      pilot = ''
      if ($('#engine')) $('#engine').textContent = engineLabel()
      if (view === 'library') library()
      settings()
      break
    case 'about':
      popup(
        'How it works',
        `<p>Practice a moment you wish you could do over. Choose a role and an “I will,” try a reply, then rewind and compare. You decide which path continues.</p><p>Christian coaching is optional. A respectful no, a repair or a pause can be enough.</p><p>Scripted replies use written branches and simple word matching. Personal practice uses AI. You can also enable AI for guided scenes in Settings. A rehearsal can’t predict a real person’s reaction.</p><p>Cards, preferences and chapter progress stay in this browser. Your conversation and audio are discarded when you leave practice. Use fictional details.</p>${btn('close', 'Got it', 'primary wide')}`,
      )
      break
    case 'choice': {
      const [kind, line] = suggestions(scene, turns())[i]
      send(line, kind, false)
      break
    }
    case 'pause':
      pause()
      break
    case 'resume':
      data.pressure = selected('adjust')
      save()
      modal.close()
      play()
      break
    case 'end':
      modal.close()
      if (turns().length) {
        discardClip()
        debrief()
      } else if (paths.length > 1) compare()
      else home()
      break
    case 'rewind':
      rewind(i)
      break
    case 'compare':
      rememberText()
      compare()
      break
    case 'path':
      active = i
      compare()
      break
    case 'use':
      active = i
      turns().length ? debrief() : play()
      break
    case 'return':
      play()
      break
    case 'reject':
      declined.add(turns()[i])
      redrawDebrief()
      break
    case 'silence':
      data.feedback = 'No feedback'
      save()
      redrawDebrief()
      notify('Feedback off. Change it in Settings whenever you like.')
      break
    case 'softer':
      data.tone = data.tone === 'Candid' ? 'Direct' : 'Gentle'
      save()
      redrawDebrief()
      break
    case 'firmer':
      data.tone = data.tone === 'Gentle' ? 'Direct' : 'Candid'
      save()
      redrawDebrief()
      break
    case 'rehearse':
      popup(
        'A fresh reply',
        `<blockquote>${esc(scene.fresh)}</blockquote>
      <form id="again"><label for="practice">Try it in your own words</label><textarea id="practice" maxlength="600" required></textarea><button class="primary wide">Rehearse</button></form>`,
      )
      break
    case 'finish':
      finish(false)
      break
    case 'tried':
      data.log[i].tried = !data.log[i].tried
      save()
      log()
      break
    case 'remove':
      popup(
        'Delete this card?',
        btn('delete:' + i, 'Delete card', 'primary wide') + btn('close', 'Cancel', 'outline wide'),
      )
      break
    case 'delete':
      data.log.splice(i, 1)
      save()
      modal.close()
      log()
      break
    case 'clear':
      popup(
        'Clear this device?',
        `<p>Remove your cards, settings and story progress on this browser?</p>${btn('erase', 'Clear progress', 'primary wide') + btn('close', 'Cancel', 'outline wide')}`,
      )
      break
    case 'erase':
      data = initial()
      pilot = ''
      save()
      modal.close()
      home()
      break
    case 'mic':
      popup(
        'Record a short clip',
        `<p>Speak your reply, then type the words for the character. Audio stays in memory for replay and is never analyzed. Starting a new clip replaces any unsent clip.</p>${btn('record', 'Start recording', 'primary wide', 'mic')}`,
      )
      break
    case 'record':
      record()
      break
    case 'stop':
      stop()
      break
    case 'deleteaudio':
      for (const path of paths) for (const t of path) t.clip = ''
      for (const url of clips) URL.revokeObjectURL(url)
      clips.clear()
      redrawDebrief()
      break
    case 'deleteclip':
      discardClip()
      $('#clip').innerHTML = ''
      break
    case 'close':
      modal.close()
      break
  }
})
home()
// Old rehearsal bookmarks land on the same form. Keep review opt-in in the query.
if (['#practice', '#lunch'].includes(location.hash)) {
  const mode = location.hash.slice(1)
  history.replaceState(null, '', location.pathname + location.search)
  access(mode)
}
