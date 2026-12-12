// A small standalone runner for scripted scene packs such as pack.js.
// Pure functions: every call returns a new session and never changes the one it was given,
// so rewind and compare work by keeping old sessions. No network, no model.

export function holds(state, when = {}) {
  return Object.entries(when).every(([key, test]) => {
    const value = state[key]
    if (test === null || typeof test !== 'object') return value === test
    if ('gte' in test && !(value >= test.gte)) return false
    if ('lte' in test && !(value <= test.lte)) return false
    if ('has' in test && !(Array.isArray(value) && value.includes(test.has))) return false
    return true
  })
}

function apply(state, effects = {}, raise) {
  const next = { ...state, raised: [...state.raised] }
  for (const [key, value] of Object.entries(effects))
    next[key] = typeof value === 'number' && typeof next[key] === 'number' ? next[key] + value : value
  if (raise && !next.raised.includes(raise)) next.raised.push(raise)
  return next
}

// Entering a node picks the first variant whose `when` holds, then applies the node's
// and the variant's effects. The line is stored with the turn, so replay never recomputes it.
function enter(pack, id, state) {
  const node = pack.nodes[id]
  if (!node) throw new Error(`Unknown node: ${id}`)
  const variant = node.variants?.find((v) => holds(state, v.when)) ?? node
  let next = apply(state, node.effects, node.raise)
  next = apply(next, variant.effects, variant.raise)
  return { line: variant.mentor, state: next }
}

export function start(pack) {
  const { line, state } = enter(pack, pack.start, structuredClone(pack.state))
  return { node: pack.start, state, opening: line, turns: [] }
}

export function view(pack, session) {
  const node = pack.nodes[session.node]
  const line = session.turns.at(-1)?.reply ?? session.opening
  if (node.outcome) return { node: session.node, mentor: line, choices: [], outcome: node.outcome }
  return {
    node: session.node,
    mentor: line,
    choices: node.choices
      .filter((c) => holds(session.state, c.when))
      .map(({ id, text, moves }) => ({ id, text, moves })),
    outcome: null,
  }
}

export function choose(pack, session, choiceId, line) {
  const node = pack.nodes[session.node]
  if (node.outcome) throw new Error('The scene has ended.')
  const choice = node.choices.find((c) => c.id === choiceId && holds(session.state, c.when))
  if (!choice) throw new Error(`Choice ${choiceId} is not available at ${session.node}`)
  const target = session.turns.length + 1 >= pack.maxTurns && !pack.nodes[choice.next].outcome
    ? 'out_of_time'
    : choice.next
  const entered = enter(pack, target, apply(session.state, choice.effects))
  return {
    ...session,
    node: target,
    state: entered.state,
    turns: [
      ...session.turns,
      { from: session.node, choice: choice.id, line: line ?? choice.text, moves: choice.moves, reply: entered.line },
    ],
  }
}

// Map a typed line to an available choice by its cues. Returns null when nothing fits,
// so the caller can ask the player to pick or rephrase instead of guessing.
export function match(pack, session, line) {
  const s = line.toLowerCase().replaceAll('’', "'").trim()
  let best = null
  for (const c of view(pack, session).choices) {
    const cues = pack.nodes[session.node].choices.find((x) => x.id === c.id).cues ?? []
    const hits = cues.filter((cue) => new RegExp(cue).test(s)).length
    if (hits && (!best || hits > best.hits)) best = { id: c.id, hits }
  }
  return best?.id ?? null
}

export function replay(pack, choiceIds) {
  return choiceIds.reduce((session, id) => choose(pack, session, id), start(pack))
}
