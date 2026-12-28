# Can we finish the first thing? (mentor pileup pack)

A standalone scripted scene for the Tough Conversation Flight Simulator. It is not wired into
`/conversations/` yet: nothing here is under `static/`, so Hugo doesn't publish it, and
`app.js`, `engine.js`, `scenes.js` and the Netlify function are unchanged. There are no model
calls. All names and lines are fictional.

```bash
node --test scripts/mentor-pileup.test.mjs   # Node 22.12 or newer
```

## The scene

The player asked Mira, their mentor, for feedback on a missed vendor handoff. Mira has moved on to
the planning meeting, and the player has started nodding without listening. If the player stays
quiet, the list grows: Friday schedule, then a client deck. Saying that it's piling up adds a
concern about defensiveness.

| Branch | Opening move | What happens |
| --- | --- | --- |
| Finish one issue | “Can we finish the handoff first?” | Mira pushes back that it's all connected. The player can acknowledge that and keep the order, then own the late email without the deadline. |
| Check what was heard | “What have you heard me say?” | Mira restates the point accurately and ties it back to the meeting. With no strain she can then see the impact and own her approach. |
| Name the pileup | “It’s starting to feel like a pile.” | **The good move that goes badly.** Mira hears an accusation and adds “defensiveness.” The player can repair from there without rewinding. |
| Pause | “Can we pick it up Thursday?” | Mira asks if they'll really come back. A time and a starting point make it a real pause. |
| Go quiet | “Okay. Go on.” | Another concern arrives. The player can still come back in. |

There are ten endings. The good ones are a repair (*Finished the first thing*), a firm boundary, a
respectful no, and two kinds of pause. *Agreed, but checked out* and *Took on the whole team's part*
are compliance endings. Mira is pleased in both of them, and they still don't count as good.
*Held a firm boundary* ends with Mira saying she's “still not convinced.” She understands the
player's point without owning her approach, and the ending still counts as good.

The state tracks what Mira can do separately: `heard` (she can restate the point), `impactSeen`
(she sees how it landed), and `owns` (she takes responsibility for her approach). `strain` decides
which of those she reaches. One choice can carry several moves, such as `['repair', 'clarify', 'limit']`.

## One opening, two credible outcomes

Both paths start the same way. The player names the pileup honestly, and it goes badly.

> **Mira:** And there’s another thing. We need to talk about how you ran Tuesday’s planning meeting, too.
> **You:** I came in to talk about the handoff and now we’re onto the meeting. Honestly, it’s starting to feel like a pile.
> **Mira:** A pile? I’m trying to help you. If we only take one tidy piece at a time, you’ll never see the pattern. Honestly, this is the defensiveness I was going to bring up next.

**A. Defend, then pause** (`name_pileup > defend > accept_stop`)

> **You:** I’m not being defensive. You’re the one who keeps adding things.
> **Mira:** I’m not sure we’re getting anywhere. Maybe we should just stop.
> **You:** Okay. Let’s stop. Can we find a time next week and start with the handoff?
> **Mira:** Yes. Let’s do that. I need a minute too.

*A pause after a rough patch.* Nothing was resolved. Mira never restated the point, and the sharp
line may still need a word next week.

**B. Repair in place, then a respectful no** (`name_pileup > clarify_repair > name_impact > respectful_no`)

> **You:** That came out sharper than I meant. I’m not saying you’re unfair. I’m saying I can take in one thing at a time, and right now I can’t.
> **Mira:** Okay. One thing at a time, and you’re not saying I’m being unfair. I heard that. I still think you’d see the pattern if you let me finish.
> **You:** Yes, that’s what I said. When a new topic comes in right after, I lose the first one. I’ve been nodding without taking much in.
> **Mira:** I hear that it’s a lot. But if I hold back, you only get half the picture.
> **You:** I understand why you want me to see all of it. I’m not going to take on the meeting or anything else today. I’m open to it next week.
> **Mira:** That’s not what I hoped for. Okay. Next week, then.

*A respectful no.* Mira restated the point accurately and saw the impact, but she never owned her
approach. The player didn't need her to.

## Proposed shared-engine interface (not implemented)

`engine.js` today classifies a typed line with `identify()` and picks a reply with `respond()`,
using one flat reply per move kind. This pack needs things that interface can't hold: named
nodes, state that carries across turns, conditional lines, several moves in one line, and endings
with outcomes. Instead of changing `engine.js`, `play.js` here is a proposal for a pack runner
that `app.js` could call next to the current engine. A session is plain data, so the current
rewind and compare can keep old sessions as they are.

```js
import { start, view, choose, match } from './play.js'

const s0 = start(pack)
// { node: 'open', opening: 'And there’s another thing. …', turns: [],
//   state: { strain: 0, engagement: 2, heard: false, impactSeen: false, owns: false,
//            handoff: 'open', raised: ['handoff', 'meeting'] } }

view(pack, s0)
// { node: 'open', mentor: 'And there’s another thing. …', outcome: null,
//   choices: [ { id: 'finish_one', text: 'Can we finish the handoff first? …', moves: ['focus', 'own'] },
//              { id: 'check_heard', … }, { id: 'name_pileup', … }, { id: 'pause', … }, { id: 'go_on', … } ] }

match(pack, s0, 'This is too much at once.')   // 'name_pileup'
match(pack, s0, 'Nice weather today.')         // null: ask the player to pick or rephrase

const s1 = choose(pack, s0, 'name_pileup', 'This is too much at once.')
// s0 is unchanged. s1.node is 'pileup_named', s1.state.strain is 1,
// s1.state.raised is ['handoff', 'meeting', 'defensiveness'], and s1.turns[0] is
// { from: 'open', choice: 'name_pileup', line: 'This is too much at once.',
//   moves: ['name', 'share'], reply: 'A pile? I’m trying to help you. …' }

view(pack, replay(pack, ['name_pileup', 'clarify_repair', 'set_order'])).outcome
// { kind: 'boundary', good: true, label: 'Held a firm boundary', debrief: '…' }
```

Before integration, decide on:

- **Where `app.js` branches.** `scene.pack` present means the app uses the pack runner; otherwise it uses `respond()`.
- **Typed replies.** `match()` uses simple English cues. When nothing matches, show the choices rather than guessing.
- **Coaching and review.** `review()` and `coaching()` read `turn.kind`. Pack turns carry a `moves` list, so the shim is to use `moves[0]` as `kind` or to let `review()` accept either.
- **Pressure and role reversal.** These aren't in the pack yet. Pressure could be a starting `strain` (Low 0, Medium 0, High 1), and the reverse role would need its own pack.
- **Story memory.** A chapter's carried event could be the ending's `kind`.
