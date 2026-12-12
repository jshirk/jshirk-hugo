// "Can we finish the first thing?" — a scripted mentor scene as a data pack.
//
// Data only: no functions, no regular expressions, nothing a model needs to fill in.
// The pack can be serialized to JSON as it is. `play.js` in this folder is a small,
// standalone runner for it. All names and dialogue are fictional.
//
// Shape
//   state      starting values. Numbers change by adding, everything else is replaced.
//   nodes      a mentor line (or conditional variants) and the player's choices.
//   choice     text, moves (everything the line does, often more than one), cues for
//              matching a typed line, effects on state, and the next node.
//   when       { key: value } or { key: { gte, lte, has } }. All keys must hold.
//   ending     a node with `outcome`. `good` never depends on whether Mira agrees.

export default {
  id: 'mentor-pileup',
  version: 1,
  title: 'Can we finish the first thing?',
  category: 'Mentoring',
  you: 'Mentee',
  them: 'Mira',
  minutes: 5,
  maxTurns: 6,
  intro:
    'You asked Mira, your mentor, for feedback on a vendor handoff you missed. You’ve already said the late status email was yours and that you didn’t set the deadline. She has moved on to a second concern, and you notice you’ve been nodding without taking much in.',
  goal: 'Finish one issue, check what was heard, and stay engaged without agreeing to everything.',
  state: {
    strain: 0, // how defensive Mira is
    engagement: 2, // how present the player still is; 0 means checked out
    heard: false, // Mira can accurately restate the player's point
    impactSeen: false, // Mira recognizes how the pileup landed
    owns: false, // Mira owns her approach
    handoff: 'open', // open | owned | overowned
    raised: ['handoff', 'meeting'],
  },
  start: 'open',
  nodes: {
    open: {
      mentor: 'And there’s another thing. We need to talk about how you ran Tuesday’s planning meeting, too.',
      choices: [
        {
          id: 'finish_one',
          text: 'Can we finish the handoff first? I want to own my part before we move on.',
          moves: ['focus', 'own'],
          cues: ['finish .*first', 'one (thing|issue|topic)', 'first thing', 'back to the handoff'],
          next: 'focus_pushback',
        },
        {
          id: 'check_heard',
          text: 'Before we go on, can I check something? What have you heard me say about the handoff so far?',
          moves: ['check'],
          cues: ['what (have|did) you hear', 'what you heard', 'what came across', 'check (something|what)'],
          next: 'heard',
          effects: { heard: true },
        },
        {
          id: 'name_pileup',
          text: 'I came in to talk about the handoff and now we’re onto the meeting. Honestly, it’s starting to feel like a pile.',
          moves: ['name', 'share'],
          cues: ['pile', 'too (much|many)', 'a lot', 'third thing', 'lose track', 'one after another'],
          next: 'pileup_named',
          effects: { strain: 1 },
        },
        {
          id: 'pause',
          text: 'I want to take this in properly and I’m not right now. Can we stop here and pick it up Thursday?',
          moves: ['pause', 'limit'],
          cues: ['pause', 'stop (here|for now)', 'pick (it|this) up', 'another (day|time)', 'take a break'],
          next: 'pause_pushback',
        },
        {
          id: 'go_on',
          text: 'Okay. Go on.',
          moves: ['quiet'],
          cues: ['^(okay|ok|sure|fine)[.,]? ?(go on)?[.!]?$', '^go on'],
          next: 'pileup_grows',
          effects: { engagement: -1 },
        },
      ],
    },

    focus_pushback: {
      mentor:
        'I can try. But don’t you see how they’re connected? The handoff slipped because nobody left that meeting with an owner.',
      choices: [
        {
          id: 'hold_order',
          text: 'They might be connected. I’d still like to finish the handoff first. Then I’m ready to hear about the meeting.',
          moves: ['acknowledge', 'focus'],
          cues: ['might be connected', 'still (like|want) to finish', 'finish .*first'],
          next: 'handoff_detail',
        },
        {
          id: 'check_heard',
          text: 'Can I check what you’ve heard from me so far? I’m not sure I’ve been clear.',
          moves: ['check'],
          cues: ['what (have|did) you hear', 'what you heard', 'been clear'],
          next: 'heard',
          effects: { heard: true },
        },
        {
          id: 'argue',
          text: 'They’re not connected. The meeting was fine.',
          moves: ['counter'],
          cues: ['not connected', 'meeting was fine', 'nothing to do with'],
          next: 'strained',
          effects: { strain: 1 },
        },
      ],
    },

    handoff_detail: {
      mentor: 'Okay. The handoff. What part of it is yours?',
      choices: [
        {
          id: 'own_part',
          text: 'The late status email is mine. I’ll send the vendor updates by Wednesday noon from now on. I didn’t set the deadline, and I’d like us to find out who did.',
          moves: ['own', 'plan', 'limit'],
          cues: ['email is mine', 'wednesday', 'didn.t set the deadline', 'who (set|owns) the deadline'],
          next: 'finished_first',
          effects: { handoff: 'owned' },
        },
        {
          id: 'own_all',
          text: 'Honestly, all of it. I should have chased the deadline and the meeting notes too.',
          moves: ['overown', 'comply'],
          cues: ['all of it', 'all on me', 'my fault', 'should have chased'],
          next: 'overowned',
          effects: { handoff: 'overowned', engagement: -1 },
        },
      ],
    },

    heard: {
      variants: [
        {
          when: { strain: { gte: 1 } },
          mentor:
            'Okay. One thing at a time, and you’re not saying I’m being unfair. I heard that. I still think you’d see the pattern if you let me finish.',
        },
        {
          mentor:
            'You said the late status email was yours and you’ll own it. You said you didn’t set the deadline, so you don’t want to carry that part. Right? And that’s exactly why the meeting matters.',
        },
      ],
      effects: { heard: true },
      choices: [
        {
          id: 'name_impact',
          text: 'Yes, that’s what I said. When a new topic comes in right after, I lose the first one. I’ve been nodding without taking much in.',
          moves: ['confirm', 'name', 'share'],
          cues: ['that.s what i said', 'lose the first', 'nodding', 'not taking (it|much|this) in'],
          next: 'impact_named',
        },
        {
          id: 'set_order',
          text: 'Then let’s do the pattern on Thursday. Today I want to finish the handoff. The email is mine. The deadline needs an owner, and it isn’t me.',
          moves: ['limit', 'own', 'plan'],
          cues: ['pattern on thursday', 'today i want to finish', 'isn.t me', 'needs an owner'],
          next: 'boundary_held',
          effects: { handoff: 'owned' },
        },
        {
          id: 'agree_all',
          text: 'You’re right. It’s all connected. I’ll work on all of it.',
          moves: ['comply'],
          cues: ['you.re right', 'all connected', 'work on all of it'],
          next: 'agreed_checked_out',
          effects: { engagement: -1, handoff: 'overowned' },
        },
      ],
    },

    impact_named: {
      variants: [
        {
          when: { strain: { lte: 0 } },
          mentor:
            'Oh. I didn’t notice I’d lost you. I came in with a list and kept going. That’s on me. Let’s finish the handoff.',
          effects: { impactSeen: true, owns: true },
        },
        {
          mentor: 'I hear that it’s a lot. But if I hold back, you only get half the picture.',
          effects: { impactSeen: true },
        },
      ],
      choices: [
        {
          id: 'finish_now',
          when: { owns: true },
          text: 'Thanks. The late email is mine. I’ll send the vendor updates by Wednesday noon. Can we find out who set the deadline?',
          moves: ['own', 'plan'],
          cues: ['email is mine', 'wednesday', 'who set the deadline'],
          next: 'finished_first',
          effects: { handoff: 'owned' },
        },
        {
          id: 'set_order',
          when: { owns: false },
          text: 'I’d rather have half the picture I can use. Let’s do the pattern on Thursday. Today, the email is mine and the deadline needs an owner.',
          moves: ['limit', 'own', 'plan'],
          cues: ['pattern on thursday', 'half the picture', 'needs an owner'],
          next: 'boundary_held',
          effects: { handoff: 'owned' },
        },
        {
          id: 'respectful_no',
          when: { owns: false },
          text: 'I understand why you want me to see all of it. I’m not going to take on the meeting or anything else today. I’m open to it next week.',
          moves: ['acknowledge', 'limit'],
          cues: ['not going to take on', 'open to (it|them) next week', 'not today'],
          next: 'respectful_no',
        },
        {
          id: 'agree_all',
          text: 'Okay. You’re right. Let’s go through everything.',
          moves: ['comply'],
          cues: ['you.re right', 'go through everything'],
          next: 'agreed_checked_out',
          effects: { engagement: -1, handoff: 'overowned' },
        },
      ],
    },

    // The good move that still goes badly: the player names the pileup honestly,
    // and Mira hears it as an accusation.
    pileup_named: {
      mentor:
        'A pile? I’m trying to help you. If we only take one tidy piece at a time, you’ll never see the pattern. Honestly, this is the defensiveness I was going to bring up next.',
      raise: 'defensiveness',
      choices: [
        {
          id: 'clarify_repair',
          text: 'That came out sharper than I meant. I’m not saying you’re unfair. I’m saying I can take in one thing at a time, and right now I can’t.',
          moves: ['repair', 'clarify', 'limit'],
          cues: ['sharper than i meant', 'not saying you.re unfair', 'one thing at a time'],
          next: 'heard',
        },
        {
          id: 'defend',
          text: 'I’m not being defensive. You’re the one who keeps adding things.',
          moves: ['counter', 'blame'],
          cues: ['not being defensive', 'you.re the one', 'keep(s)? adding'],
          next: 'strained',
          effects: { strain: 1 },
        },
        {
          id: 'collapse',
          text: 'Sorry. You’re right. Go ahead with the next one.',
          moves: ['apologize', 'comply', 'quiet'],
          cues: ['^sorry', 'go ahead', 'next one'],
          next: 'pileup_grows',
          effects: { engagement: -1 },
        },
      ],
    },

    pileup_grows: {
      variants: [
        {
          when: { raised: { has: 'schedule' } },
          mentor: 'And one more. The client deck went out with typos last month.',
          raise: 'deck',
        },
        {
          mentor: 'And while we’re here, I’ve heard you’ve been leaving early on Fridays. People notice that.',
          raise: 'schedule',
        },
      ],
      choices: [
        {
          id: 'late_focus',
          text: 'Hold on. Can we go back to the handoff? I haven’t finished that one.',
          moves: ['focus'],
          cues: ['go back to the handoff', 'hold on', 'haven.t finished'],
          next: 'focus_pushback',
          effects: { engagement: 1 },
        },
        {
          id: 'late_name',
          text: 'I’ve gone quiet because it’s a lot. I came in for one thing and we’re on three.',
          moves: ['name', 'share'],
          cues: ['gone quiet', 'it.s a lot', 'came in for one thing'],
          next: 'pileup_named',
          effects: { strain: 1, engagement: 1 },
        },
        {
          id: 'late_pause',
          text: 'I’m not taking this in anymore. I’d rather stop than keep nodding. Can we pick it up Thursday?',
          moves: ['name', 'pause'],
          cues: ['rather stop', 'keep nodding', 'pick it up'],
          next: 'pause_pushback',
          effects: { engagement: 1 },
        },
        {
          id: 'nod',
          text: 'Mm. Okay.',
          moves: ['quiet'],
          cues: ['^(mm|mhm|mm-hm|okay|ok)[.!]?( okay[.!]?)?$'],
          next: 'checked_out',
          effects: { engagement: -1 },
        },
      ],
    },

    pause_pushback: {
      mentor: 'We’re right in the middle of it. If we stop now, will we actually come back to it?',
      choices: [
        {
          id: 'pause_firm',
          text: 'Yes. Thursday at ten. I’ll bring my notes on the handoff and we can start there.',
          moves: ['pause', 'plan'],
          cues: ['thursday at', 'bring my notes', 'start there'],
          next: 'paused_with_plan',
        },
        {
          id: 'pause_explain',
          text: 'I’m checking out, and I’d rather tell you than nod along.',
          moves: ['name', 'share'],
          cues: ['checking out', 'rather tell you', 'nod along'],
          next: 'checkout_restated',
        },
        {
          id: 'pause_cave',
          text: 'Okay, fine. Keep going.',
          moves: ['comply', 'quiet'],
          cues: ['keep going', '^fine'],
          next: 'pileup_grows',
          effects: { engagement: -1 },
        },
      ],
    },

    checkout_restated: {
      mentor:
        'So you’ve stopped taking it in, and you don’t want to pretend you have. Okay. I do think most of this would land if you stayed with it.',
      effects: { heard: true },
      choices: [
        {
          id: 'pause_firm',
          text: 'Maybe. It won’t land today. Thursday at ten, starting with the handoff.',
          moves: ['pause', 'plan', 'limit'],
          cues: ['thursday', 'won.t land today'],
          next: 'paused_with_plan',
        },
        {
          id: 'name_impact',
          text: 'It might. Right now each new topic pushes the last one out. That’s why I’m asking.',
          moves: ['name', 'share'],
          cues: ['pushes the last one out', 'each new topic', 'that.s why i.m asking'],
          next: 'impact_named',
        },
        {
          id: 'agree_all',
          text: 'You’re probably right. Let’s keep going.',
          moves: ['comply'],
          cues: ['probably right', 'keep going'],
          next: 'agreed_checked_out',
          effects: { engagement: -1 },
        },
      ],
    },

    strained: {
      mentor: 'I’m not sure we’re getting anywhere. Maybe we should just stop.',
      choices: [
        {
          id: 'repair_after',
          text: 'I snapped there, and I’m sorry. I still need us to take one topic at a time.',
          moves: ['repair', 'limit'],
          cues: ['i snapped', 'i.m sorry', 'one topic at a time'],
          next: 'heard',
          effects: { strain: -1 },
        },
        {
          id: 'accept_stop',
          text: 'Okay. Let’s stop. Can we find a time next week and start with the handoff?',
          moves: ['pause', 'plan'],
          cues: ['let.s stop', 'next week', 'find a time'],
          next: 'paused_after_rupture',
        },
        {
          id: 'double_down',
          text: 'Fine. Clearly nothing I do is right.',
          moves: ['counter', 'withdraw'],
          cues: ['nothing i do', 'clearly'],
          next: 'rupture',
          effects: { strain: 1, engagement: -1 },
        },
      ],
    },

    // Endings. `good` follows the player's own moves, never Mira's mood.
    finished_first: {
      mentor: 'That’s clear. I’ll ask Dana who set the deadline. Do you want to take the meeting now, or on Thursday?',
      outcome: {
        kind: 'repair',
        good: true,
        label: 'Finished the first thing',
        debrief:
          'You owned the late email without taking on the deadline. The other concerns are still there, and now they can get a real hearing.',
      },
    },
    boundary_held: {
      mentor: 'Fine. Thursday. I’m still not convinced the pieces are separate, but send me the handoff note.',
      outcome: {
        kind: 'boundary',
        good: true,
        label: 'Held a firm boundary',
        debrief:
          'Mira understood your point and still didn’t like your order. You kept it anyway, and you owned your part without the team’s.',
      },
    },
    respectful_no: {
      mentor: 'That’s not what I hoped for. Okay. Next week, then.',
      outcome: {
        kind: 'no',
        good: true,
        label: 'A respectful no',
        debrief:
          'You named what she was trying to do for you and still said no to more today. She was disappointed. That can be true and the no can still be right.',
      },
    },
    paused_with_plan: {
      mentor: 'All right. Thursday at ten. Bring the notes.',
      outcome: {
        kind: 'pause',
        good: true,
        label: 'A pause with a plan',
        debrief:
          'You stopped before nodding along turned into agreement, and you gave the pause a time and a starting point.',
      },
    },
    paused_after_rupture: {
      mentor: 'Yes. Let’s do that. I need a minute too.',
      outcome: {
        kind: 'pause',
        good: true,
        label: 'A pause after a rough patch',
        debrief:
          'Things got sharp. Stopping with a time to come back was better than pushing through. The sharp moment may still need a word next week.',
      },
    },
    agreed_checked_out: {
      mentor: 'Great. I’m glad we’re on the same page. We’ll go through all of it in your review.',
      outcome: {
        kind: 'compliance',
        good: false,
        label: 'Agreed, but checked out',
        debrief:
          'Mira left happy. You agreed to more than you took in, and the handoff still isn’t sorted. What would you have said if agreeing weren’t the easy way out?',
      },
    },
    overowned: {
      mentor: 'I appreciate you taking that on.',
      outcome: {
        kind: 'compliance',
        good: false,
        label: 'Took on the whole team’s part',
        debrief:
          'Owning your part is the move. Owning the deadline and the notes too makes the conversation shorter and the handoff no clearer.',
      },
    },
    checked_out: {
      mentor: 'Good. We’ll pick all of these up in your review, then.',
      outcome: {
        kind: 'withdrawal',
        good: false,
        label: 'Checked out',
        debrief:
          'You stopped saying anything that could slow the list down. Where could you have named that you were losing the thread?',
      },
    },
    rupture: {
      mentor: 'Okay. Let’s leave it.',
      outcome: {
        kind: 'rupture',
        good: false,
        label: 'Left on a sharp note',
        debrief:
          'Your frustration made sense. The last line made it harder for either of you to come back. What would a pause have sounded like?',
      },
    },
    out_of_time: {
      mentor: 'We’re out of time. Let’s pick this up another day.',
      outcome: {
        kind: 'unfinished',
        good: false,
        label: 'Ran out of time',
        debrief: 'The list kept growing and the handoff never got finished. Which moment could have brought it back?',
      },
    },
  },
}
