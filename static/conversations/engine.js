// Every branch is a prefix plus new immutable turns. The simulation derives its
// entire state from that prefix. No hidden conversation or AI thread survives rewind.
export const goals = {
  listen: 'I’ll check my understanding before explaining.',
  impact: 'I’ll ask how my words landed.',
  focus: 'I’ll name one issue to finish first.',
  limit: 'I’ll state a boundary without adding a threat.',
  repair: 'I’ll own my part if I cause hurt.',
  respect: 'I’ll respect a no without asking again.',
  custom: 'Write my own commitment',
}
export function identify(line) {
  const s = line.toLowerCase().replaceAll('’', "'")
  if (
    /if you (really )?(cared|loved)|or else|one more word|you always|you never|you'll lose|have to forgive|you should|you need to (just|come|forgive)/.test(
      s,
    )
  )
    return 'push'
  if (
    /what (did|do|are) you (hear|understand)|how (did|does|is) (that|this|it|what i said).*(land|sound|come|feel)|tell me what you heard|what came across/.test(
      s,
    )
  )
    return 'impact'
  if (/\bsorry\b|apologi[sz]e|i was wrong|i shouldn.t have|i snapped|i regret/.test(s)) return 'repair'
  if (
    /no pressure|respect (your|that)|leave it|won't (push|ask|bring)|you can say no|okay to say no|no more invitations|thanks for telling me/.test(
      s,
    )
  )
    return 'respect'
  if (
    /sounds like|what i hear|i hear you saying|did i (get|hear|understand)|am i (hearing|understanding)|so you|is that (right|what)|let me (check|see)|do you (mean|feel|think|wonder)|are you (saying|feeling|worried|afraid)/.test(
      s,
    )
  )
    return 'reflect'
  if (/just (us|coffee)/.test(s)) return 'respect'
  if (
    /one (thing|issue|at a time)|first (thing|issue)|finish .*(first|handoff)|back to the|one topic|stick to/.test(
      s,
    )
  )
    return 'focus'
  if (/charger|charging|putting .*away|i.ll (put|turn)|i.m turning/.test(s)) return 'follow'
  if (
    /no thanks|no, thank|i (won't|can't|will not|need to|am not ready)|pause|take a break|bedtime|off now|time is (up|over)|turn .*off|tablet (off|goes)|screen time|my limit/.test(
      s,
    )
  )
    return 'limit'
  if (/i('?m| am| feel| felt| was) (lonely|alone|scared|afraid|sad|hurt|worried)|i.ve missed/.test(s))
    return 'share'
  if (/^(okay|ok|go on|sure|fine|okay. go on)[.! ]*$/.test(s)) return 'quiet'
  if (/^(what|when|where|why|how|tell me|can you|could you|would you tell)/.test(s)) return 'ask'
  if (/come (to|with)|join us|invite you/.test(s)) return 'invite'
  if (/because|i meant|what i said|let me explain|already|trying to/.test(s)) return 'explain'
  return 'other'
}

export function suggestions(scene, turns) {
  if (!turns.length) return scene.first
  const last = turns.at(-1)
  const used = new Set(turns.map((t) => t.line))
  const choices = []
  const add = (kind, line) => {
    if (!used.has(line)) choices.push([kind, line])
  }
  if (last.kind === 'push' || last.kind === 'assume')
    add('repair', 'I’m sorry. I put pressure on you just then. That was wrong.')
  if (
    /stop (here|for)|can we (please )?(leave|pause)|don’t want to go through|rather you didn’t ask/i.test(
      last.reply,
    )
  ) {
    add('respect', 'Okay. I’ll respect that and leave it here.')
    add('repair', 'I’m sorry I pushed. I’ll stop.')
    add('explain', 'Can I explain just one more thing first?')
  }
  if (scene.art === 'tablet') {
    if (last.kind === 'impact')
      add('limit', 'I don’t think you’re bad. I’m saying screen time is over tonight.')
    if (last.kind === 'limit')
      add('follow', 'I’ll turn it off and put it on the charger. I’ll come back for a hug.')
    if (last.kind === 'follow') {
      add('respect', 'Of course. Pick a story and I’ll come sit with you.')
      add('repair', 'I’m sorry I didn’t wait for you to do it. We’ll try that tomorrow.')
      add('limit', 'One short story. Then we’ll turn the light off.')
    }
    add('reflect', 'Is it hard to stop because you’re worried you’ll lose the game?')
    add('limit', 'I get it. You want more time. The tablet goes off now.')
    add('impact', 'What did you hear me say?')
    add('ask', 'What’s making this so hard tonight?')
    add('follow', 'I’m putting it away. I can sit here with you while you’re upset.')
    add('explain', 'We agreed on this before you started playing.')
    add('respect', 'Okay. I’ll give you a little space.')
  } else if (scene.custom) {
    add('impact', 'How did that come across to you?')
    add('ask', 'What do you think I’m missing?')
    add('limit', 'I’m willing to keep talking, but I need a minute to think.')
    add('reflect', 'It sounds like I’ve only understood part of it. Is that fair?')
    add('respect', 'I’ll leave it there. Thanks for telling me.')
  } else if (scene.art === 'mentor') {
    if (scene.you === 'Mentor') {
      add('reflect', 'Have I brought up too many things at once?')
      add('repair', 'I kept going without checking in. I’m sorry.')
      add('focus', 'Let’s stick to the handoff. Which part was yours?')
    } else {
      if (last.kind === 'impact')
        add('focus', 'I do want feedback. Can we finish the handoff before the next topic?')
      add('reflect', 'So the concern is that nobody knew who owned the task. Is that right?')
      add('limit', 'I’m starting to go quiet. I need us to slow down.')
      add('focus', 'I’ll own the late email. Could we finish that issue first?')
      add('quiet', 'Okay, I’m listening.')
    }
    add('impact', 'Could you tell me what you heard me say?')
    add('ask', 'What would you want us to leave here with?')
    add('respect', 'We can leave it here today.')
  } else if (scene.chapter === 3) {
    add('ask', 'What’s new with you?')
    add('reflect', 'Are you worried we’ll lose our walks?')
    add('share', 'I’d miss you if we let Thursdays slip away.')
    add('respect', 'We’ll figure it out. You pick the next place.')
    add('limit', 'I can’t promise every week. Could we aim for twice a month?')
  } else if (scene.chapter === 2) {
    add('share', 'I’ve felt lonely lately, even with so much going on.')
    add('limit', 'I’m glad you asked. I’d like to leave that for another day.')
    add('reflect', 'You want the chance to listen too. Is that fair?')
    add('ask', 'What have you noticed about me recently?')
    add('respect', 'Thanks. I’m glad we can just walk sometimes.')
  } else if (scene.you === 'Alex') {
    add('limit', 'No to Sunday. Yes to hearing your story.')
    add('reflect', 'It sounds like you want to share a part of your life with me. Have I got that?')
    add('ask', 'How has faith changed things for you?')
    add('impact', 'How did that sound to you?')
    add('respect', 'Let’s leave it there and enjoy the coffee.')
  } else {
    if (last.kind === 'impact')
      add('repair', 'I’m sorry. I made it sound like you were wrong to feel that way.')
    if (scene.chapter === 0)
      add('reflect', 'You expected me to tell you before anyone else heard. Is that right?')
    else add('reflect', 'Are you wondering whether I’d still make time for just us?')
    if (last.kind === 'repair' || last.kind === 'push' || last.kind === 'invite' || scene.chapter === 1)
      add('respect', 'I hear you. I won’t ask again. I’m glad we’re friends.')
    add('impact', 'What did you hear me say just now?')
    add('ask', 'What else do you wish I understood?')
    add('share', 'I’ve missed you. I wasn’t sure how to say it.')
    add('repair', 'I’m sorry I didn’t talk to you about this sooner.')
    add('explain', 'I was just trying to include you.')
  }
  add('ask', 'Is there more you want to say?')
  add('limit', 'I’d like to pause here and pick this up another day.')
  return choices.slice(0, 3)
}

export function respond(scene, turns, line, kind, pressure) {
  const last = turns.at(-1)
  const child = scene.art === 'tablet'
  let reply
  const stopRequested =
    last &&
    /stop (here|for)|can we (please )?(leave|pause)|don’t want to go through|rather you didn’t ask/i.test(
      last.reply,
    )
  if (stopRequested && kind !== 'impact') {
    reply = ['repair', 'respect'].includes(kind)
      ? 'Thanks. I’m going to take some space now.'
      : 'I’ve asked to stop. I’m going to go now.'
  } else if (kind === 'reflect') {
    const matches =
      scene.topic?.test(line) &&
      !/you (hate|despise|don’t care|don't care)|you.re just|you think i.m bad/i.test(line)
    reply = matches ? scene.yes : scene.correction
  } else if (kind === 'impact' && last?.kind === 'limit') {
    reply = child ? scene.landed : 'I thought you were saying you’d had enough of me. Is that what you meant?'
  } else if (kind === 'impact' && last?.kind === 'repair') {
    reply = child
      ? 'You’re sorry. Do I still have to stop?'
      : 'I heard an apology. I’m still unsure what changes next time.'
  } else if (kind === 'impact' && last?.kind === 'push') {
    reply = child
      ? 'I don’t know. I don’t want to talk.'
      : 'I asked to stop. I don’t want to go through it again.'
  } else if (kind === 'impact' && last?.kind === 'reflect') {
    reply = child
      ? 'You’re asking if I’m sad about my game.'
      : 'I heard you trying to make sense of what I said. I’m not sure I explained it very well.'
  } else if (child && last?.kind === 'follow' && kind === 'respect') {
    reply = 'Can we do the one with the dragon?'
  } else if (kind === 'follow' && child) {
    reply = 'I wanted to do it myself! … Will you stay for a story?'
  } else if (
    kind === 'respect' &&
    scene.art === 'friends' &&
    scene.you !== 'Alex' &&
    last?.kind !== 'repair'
  ) {
    reply = 'Thanks. I still need a little time. Can we leave it there?'
  } else if (kind === 'invite') {
    reply = child ? 'I don’t want to.' : 'No, thanks. I’d rather you didn’t ask again.'
  } else if (kind === 'repair' && last?.kind === 'push' && !child) {
    reply = 'Thank you for owning that. I still want to stop for today.'
  } else if (kind === 'share' && scene.chapter === 2 && !/lonely|alone|on my own/i.test(line)) {
    reply = 'I didn’t know that. Do you want to tell me more or should we just walk?'
  } else if (kind === 'ask') {
    reply = scene.cue
  } else if (kind === 'assume') {
    reply = scene.correction
  } else {
    reply =
      scene[kind] ||
      (kind === 'share'
        ? 'I hadn’t realized you felt like that.'
        : 'Could you say a little more about what you mean?')
  }
  if (!turns.length && scene.custom && !['impact', 'reflect', 'push'].includes(kind)) {
    reply =
      {
        'go quiet': '… I’m not sure what to say.',
        'push back': 'I’m not convinced. Can I tell you why?',
        'change the subject': 'There’s another thing I’ve been meaning to bring up.',
      }[scene.style] || reply
  }
  if (
    !stopRequested &&
    pressure === 'High' &&
    turns.length === 1 &&
    ['explain', 'ask', 'other', 'quiet', 'limit', 'focus'].includes(kind)
  )
    reply = scene.hard
  if (pressure === 'Low' && !turns.length && ['explain', 'other', 'quiet'].includes(kind)) reply = scene.cue
  if (last?.reply === reply)
    reply = child
      ? 'I don’t know. I’m still upset.'
      : 'I’m running out of ways to say this. Can we pause for now?'
  return reply
}

export function fork(paths, active, index) {
  return [...paths, paths[active].slice(0, index)]
}
export function memory(turns) {
  const event = [...turns].reverse().find((t) => ['share', 'repair', 'limit', 'explain'].includes(t.kind))
  return event?.kind === 'share' && /lonely|alone|on my own/i.test(event.line) ? 'lonely' : event?.kind
}

export function review(turns, goal) {
  const target = {
    listen: 'reflect',
    focus: 'focus',
    limit: 'limit',
    impact: 'impact',
    repair: 'repair',
    respect: 'respect',
  }[goal]
  let hit = turns.findIndex((t) => t.kind === target || (goal === 'limit' && t.kind === 'follow'))
  let miss = turns.findIndex(
    (t) =>
      t.kind === 'push' ||
      (goal === 'respect' && t.kind === 'invite' && hit >= 0) ||
      (goal === 'listen' && t.kind === 'explain'),
  )
  if (!target) return { grade: 'Not enough evidence', index: -1 }
  if (miss >= 0) {
    const fix = turns.findIndex(
      (t, i) => i > miss && (t.kind === target || (t.kind === 'repair' && hit >= 0)),
    )
    if (fix >= 0) return { grade: 'Repaired it', index: fix }
    if (hit < 0 || ['limit', 'repair', 'respect'].includes(goal)) return { grade: 'Try again', index: miss }
  }
  if (hit >= 0) return { grade: 'Kept it', index: hit }
  return { grade: 'Not enough evidence', index: -1 }
}

const notes = {
  reflect: [
    'You offered a reading they could correct. What did their answer change?',
    'Check your reading against their next words. What did they correct?',
  ],
  impact: [
    'Did what they heard match what you meant?',
    'Name the gap between your words and their reading. Clarify one point.',
  ],
  repair: [
    'You made room for repair. What still needs attention, even after an apology?',
    'Own the specific harm. Give them room to respond on their own time.',
  ],
  respect: [
    'You let their answer stand. What was it like to leave something unresolved?',
    'Leave the decision with them. Resist the urge to make one more pitch.',
  ],
  limit: [
    'You named a limit. How could you hold it while making room for disappointment?',
    'Keep the limit clear. You can let them disagree without adding a consequence.',
  ],
  follow: [
    'You described what you’d do next. How could you follow through gently?',
    'Follow through on what you said. Their protest can coexist with a clear limit.',
  ],
  push: [
    'Could these words make it costly to say no?',
    'Look at the pressure in that line. Own it and try again without making affection or forgiveness a test.',
  ],
  quiet: [
    'Did you want to hear more, or had you started to disengage?',
    'If you were checking out, name it. Ask to finish one issue first.',
  ],
  focus: [
    'You brought one issue into focus. What part of it is yours?',
    'Name your responsibility plainly. Leave room to question what belongs to someone else.',
  ],
  explain: [
    'What might still need to be heard before you explain?',
    'Pause the explanation. Ask what they think you’ve missed.',
  ],
  invite: [
    'Did they give you room to invite them? What would respecting their answer sound like?',
    'Ask permission before offering an invitation. Take a clear no seriously.',
  ],
  ask: [
    'What new information did their reply give you?',
    'Use their answer. Check one detail before your next question.',
  ],
  share: [
    'How much did you want to share here? You get to decide.',
    'Leave space for their response. You can keep the rest private.',
  ],
}
export function coaching(turns, direct) {
  return turns
    .map((t, i) => {
      const long = t.line.trim().split(/\s+/).length > 65
      return {
        i,
        priority: long || ['push', 'repair', 'respect', 'quiet'].includes(t.kind) ? 2 : 1,
        text: long
          ? 'You used more than 65 words in this turn. Where could you have stopped to let them in?'
          : notes[t.kind]?.[Number(direct)] ||
            'What did you intend here, and what did they actually say next?',
      }
    })
    .sort((a, b) => b.priority - a.priority || b.i - a.i)
    .slice(0, 3)
}
