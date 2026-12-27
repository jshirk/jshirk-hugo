// Look only at spoken words on this path. These are reading cues, not emotion scores.
// More specific patterns come first so a qualified apology doesn't read as repair.
const cues = [
  ['pause', 'A pause', /\b(?:i need (?:some space|a (?:minute|break|moment)|to step away)|i (?:need|want) to (?:stop|pause)|can we (?:stop|pause|take a break)|let[’']s (?:pause|take a break)|leave me alone|i (?:can[’']t|cannot) (?:do this|talk) (?:now|right now)|i don[’']t want to talk (?:about (?:this|it)|right now))\b/i,
    'There’s a request for space here.', 'What would it sound like to leave room for a pause?'],
  ['tension', 'The apology comes back up', /\b(?:i thought i(?:[’']d)? (?:already )?(?:apologi[sz]ed|said i was sorry)|i(?:[’']ve| have)? already (?:apologi[sz]ed|said (?:i was )?sorry)|i (?:apologi[sz]ed|said (?:i was )?sorry) (?:for (?:that|it) )?already|i thought (?:we[’']d|we had|we were) (?:settled|past|over|resolved) (?:this|that|it))\b(?: for (?:that|it))?(?: already)?/i,
    'The focus may have shifted from what still hurts to whether the issue was settled.', 'How could you acknowledge what’s already been said and name what’s still missing?'],
  ['tension', 'A disputed memory', /\b(?:i (?:never (?:said|called you|did)|didn[’']t (?:say|call you|do)) (?:that|it|a\b[^.!?]{1,24})|that[’']s not (?:what i (?:said|meant)|how i remember it)|you[’']re (?:making (?:that|it) up|twisting my words))\b/i,
    'Different recollections may be taking over the conversation.', 'Can you describe the impact while leaving room for two memories?'],
  ['tension', 'A wider accusation', /\b(?:you (?:always (?:interrupt|make this|make it|do this|do that|say that|say this|blame|think|have to|turn it|ignore|dismiss)|never (?:listen|care|show up|admit|take responsibility|call|ask|let me|give me|understand|try))\b(?: [\w’']+){0,3}|it[’']s (?:always|all) (?:about you|your fault)|you don[’']t (?:even )?care)\b/i,
    'A claim about a whole pattern can be harder to answer than one example.', 'What’s one specific moment you could talk about?'],
  ['tension', 'A possible shutdown', /\b(?:forget (?:it|i said anything)|drop it|shut up|whatever[.!?]?$|i[’']m done(?: talking| with this|(?=[.!?]|$))|what(?: else)? do you want (?:from me|me to do)|you[’']re overreacting|get over it|it[’']s not (?:a big deal|that serious)|i[’']m sorry (?:you feel that way|if you were offended))\b|\[(?:walks (?:out|away)|storms (?:out|off))\]/i,
    'There may be less room to keep talking here.', 'What could you leave unsaid for now?'],
  ['opening', 'Taking responsibility', /\b(?:i was wrong(?: (?:about|to) [^.!?]{1,24})?|i shouldn[’']t have(?: [\w’']+){1,5}|i owe you an apology|i[’']m sorry(?=[.!?]?$)|i[’']m sorry (?:i|for)(?: [\w’']+){1,6}|that was (?:my fault|unfair of me))\b/i,
    'An acknowledgment can leave room to talk about what still hurts.', 'What would help this acknowledgment stand on its own?'],
  ['opening', 'Room to understand', /\b(?:help me understand|(?:can|could) you (?:tell me more|help me understand)|did i (?:get|hear|understand) that right|what (?:was that like for you|did you hear me say|am i missing|do you wish i understood)|how did that (?:feel|affect you)|tell me more about that)\b/i,
    'A question gives the other person room to add something or correct a misunderstanding.', 'Try leaving a little more space for the answer.'],
  ['opening', 'A shared direction', /\b(?:i want that too|i agree with you|i can do that|thanks for telling me|thank you for telling me|i miss (?:you|us)|i[’']d like to try again|can we start (?:over|again)|i want us to be able to|i can see why (?:that|you)|i didn[’']t realize (?:how|that))\b/i,
    'There may be a way back into the conversation here.', 'What small next step could you offer without assuming everything is settled?'],
  ['opening', 'Something personal', /\b(?:i(?:[’']m| am| was| feel) (?:scared|afraid|hurt|embarrassed|lonely)|i (?:still )?feel the sting|(?:that|it) (?:really |still )?hurt me|i felt (?:left out|dismissed|hurt|alone))\b/i,
    'Naming a hurt or fear can open up a more personal conversation.', 'How could you stay with that feeling for one more sentence?']
]

function cue(text, speaker) {
  // Avoid reading words inside a direct quotation as the speaker's own stance.
  const unquoted = text.replace(/“[^”]*”|"[^"]*"/g, s => ' '.repeat(s.length))
  for (const [kind, title, regex, note, prompt] of cues) {
    const m = regex.exec(unquoted)
    if (!m) continue
    const prefix = unquoted.slice(0, m.index)
    if (/(?:\b(?:if|when|wish|thought|said|saying|say|says|said that|not|don[’']t|didn[’']t)\s+|\b(?:he|she|they) (?:asked|told me) )$/i.test(prefix)) continue
    if (kind === 'opening' && /[, ]+but\b/i.test(unquoted.slice(m.index))) continue
    return { kind, title, note, prompt, speaker, quote: m[0].trim() }
  }
}

// Each mark depends on its own prefix only. Shared nodes stay the same across paths.
export function readMoments(trail, opening = '') {
  let previous = cue(opening, 'them')
  return trail.map(({ line, reply }) => {
    const mine = cue(line, 'you')
    const theirs = cue(reply, 'them')
    const mark = mine?.kind === 'pause' ? mine : theirs || mine
    const before = mark === theirs && mine ? mine : previous
    previous = mark
    if (!mark) return null
    const change = before && before.kind !== mark.kind && before.kind !== 'pause' && mark.kind !== 'pause'
    const repeated = before?.kind === mark.kind
    const strength = change || (mine && theirs && repeated) ? 3 : repeated ? 1 : 2
    const lead = change ? (mark.kind === 'opening' ? 'A possible shift toward repair' : 'A possible rise in tension') : mark.title
    return { ...mark, strength, lead }
  })
}

export function suggestedMoment(marks) {
  let best = -1
  for (const [i, mark] of marks.entries()) {
    if (!mark || mark.kind === 'pause') continue
    if (best === -1 || mark.strength > marks[best].strength) best = i
  }
  if (best < 0) return null
  const mark = marks[best]
  // If their line was the cue, keep it in the room so you can practice answering it.
  const answer = mark.speaker === 'them' && best + 1 < marks.length
  return { index:best, retry:answer ? best + 1 : best, answer }
}
