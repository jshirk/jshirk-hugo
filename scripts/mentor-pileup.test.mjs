// Tests for the standalone "Can we finish the first thing?" mentor pack.
// Run: node --test scripts/mentor-pileup.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import pack from '../lab/conversations/mentor-pileup/pack.js'
import { start, view, choose, match, replay } from '../lab/conversations/mentor-pileup/play.js'

const ids = (session) => view(pack, session).choices.map((c) => c.id)

// Every path through the scene, following each available choice until an ending.
function allPaths() {
  const done = []
  const walk = (session, path) => {
    const v = view(pack, session)
    if (v.outcome) return done.push({ path, session })
    for (const c of v.choices) walk(choose(pack, session, c.id), [...path, c.id])
  }
  walk(start(pack), [])
  return done
}
const paths = allPaths()

test('the pack is plain data that survives JSON', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(pack)), pack)
})

test('every link resolves, every node is reachable, and every scene ends in time', () => {
  for (const [id, node] of Object.entries(pack.nodes))
    for (const c of node.choices ?? []) assert.ok(pack.nodes[c.next], `${id}.${c.id} -> ${c.next}`)
  const visited = new Set(paths.flatMap(({ path }) => replayNodes(path)))
  for (const id of Object.keys(pack.nodes)) assert.ok(visited.has(id), `unreachable: ${id}`)
  for (const { session } of paths) assert.ok(session.turns.length <= pack.maxTurns)
  assert.ok(paths.length > 20)
})
function replayNodes(path) {
  const nodes = [pack.start]
  path.reduce((s, id) => {
    const next = choose(pack, s, id)
    nodes.push(next.node)
    return next
  }, start(pack))
  return nodes
}

test('every open node offers a real choice in every state it can be reached in', () => {
  for (const { path } of paths)
    path.reduce((s, id) => {
      assert.ok(ids(s).length >= 2, `${s.node} after ${path.join(' > ')}`)
      return choose(pack, s, id)
    }, start(pack))
})

test('the opening offers each move the scene is built to practice', () => {
  const moves = view(pack, start(pack)).choices.map((c) => c.moves)
  for (const m of ['focus', 'check', 'name', 'pause', 'quiet'])
    assert.ok(moves.some((list) => list.includes(m)), m)
})

test('agreement and compliance are never a good ending, however pleased Mira is', () => {
  for (const { path, session } of paths) {
    const last = session.turns.at(-1)
    if (last.moves.includes('comply')) assert.equal(pack.nodes[session.node].outcome.good, false, path.join(' > '))
  }
  const agreed = replay(pack, ['check_heard', 'agree_all'])
  assert.match(view(pack, agreed).mentor, /glad we’re on the same page/)
  assert.equal(view(pack, agreed).outcome.good, false)
})

test('a good ending can come with Mira still unconvinced', () => {
  const kinds = new Set(paths.filter((p) => pack.nodes[p.session.node].outcome.good).map((p) => pack.nodes[p.session.node].outcome.kind))
  assert.deepEqual([...kinds].sort(), ['boundary', 'no', 'pause', 'repair'])
  const held = replay(pack, ['name_pileup', 'clarify_repair', 'set_order'])
  assert.equal(view(pack, held).outcome.kind, 'boundary')
  assert.equal(held.state.owns, false)
  assert.match(view(pack, held).mentor, /still not convinced/)
})

test('Mira can restate the point accurately without owning her approach', () => {
  const s = replay(pack, ['name_pileup', 'clarify_repair'])
  assert.match(view(pack, s).mentor, /One thing at a time, and you’re not saying I’m being unfair/)
  assert.deepEqual([s.state.heard, s.state.impactSeen, s.state.owns], [true, false, false])
  const named = choose(pack, s, 'name_impact')
  assert.deepEqual([named.state.impactSeen, named.state.owns], [true, false])
  assert.ok(!ids(named).includes('finish_now'))
})

test('a check without strain lets Mira see the impact and own it', () => {
  const s = replay(pack, ['check_heard', 'name_impact'])
  assert.match(view(pack, s).mentor, /That’s on me/)
  assert.equal(s.state.owns, true)
  assert.deepEqual(ids(s), ['finish_now', 'agree_all'])
})

test('naming the pileup is honest and still goes badly, and it can be repaired without rewinding', () => {
  const s = replay(pack, ['name_pileup'])
  assert.ok(view(pack, start(pack)).choices.find((c) => c.id === 'name_pileup').moves.includes('name'))
  assert.match(view(pack, s).mentor, /defensiveness/)
  assert.ok(s.state.raised.includes('defensiveness'))
  assert.equal(s.state.strain, 1)
  const repaired = paths.filter(
    (p) => p.path[0] === 'name_pileup' && pack.nodes[p.session.node].outcome.good,
  )
  assert.ok(repaired.length >= 3)
  for (const p of repaired) assert.equal(p.session.turns[0].reply, view(pack, s).mentor)
})

test('choices never change an earlier session, so rewind and compare keep both paths', () => {
  const first = replay(pack, ['name_pileup'])
  const frozen = structuredClone(first)
  const a = choose(pack, first, 'defend')
  const b = choose(pack, first, 'clarify_repair')
  assert.deepEqual(first, frozen)
  assert.notEqual(view(pack, a).mentor, view(pack, b).mentor)
})

test('the list keeps growing while the player stays quiet, and the turn limit ends it', () => {
  const s = replay(pack, ['go_on', 'late_name', 'collapse'])
  assert.deepEqual(s.state.raised, ['handoff', 'meeting', 'schedule', 'defensiveness', 'deck'])
  assert.equal(view(pack, replay(pack, ['go_on', 'nod'])).outcome.kind, 'withdrawal')
  const long = replay(pack, ['go_on', 'late_name', 'collapse', 'late_name', 'collapse', 'late_name'])
  assert.equal(long.node, 'out_of_time')
})

test('typed lines map to a choice by cues, and unclear lines map to nothing', () => {
  const s = start(pack)
  assert.equal(match(pack, s, 'Could we finish the handoff first, please?'), 'finish_one')
  assert.equal(match(pack, s, 'What did you hear me say?'), 'check_heard')
  assert.equal(match(pack, s, 'This is too much at once.'), 'name_pileup')
  assert.equal(match(pack, s, 'Can we pause and pick this up tomorrow?'), 'pause')
  assert.equal(match(pack, s, 'Okay.'), 'go_on')
  assert.equal(match(pack, s, 'Nice weather today.'), null)
  const restated = replay(pack, ['name_pileup', 'clarify_repair', 'name_impact'])
  assert.equal(match(pack, restated, 'I’m not going to take on more today.'), 'respectful_no')
})

test('dialogue stays fictional and separate from the friendship campaign', () => {
  const text = JSON.stringify(pack)
  for (const name of ['Jordan', 'Blaž', 'Tine', 'Ljubljana', 'Križišče']) assert.ok(!text.includes(name), name)
})
