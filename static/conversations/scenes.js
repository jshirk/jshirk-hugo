// Edited independently from the renderer. Each move pairs an intention with spoken words.
// The two friends have equally playable perspectives. No branch requires assent.
export const scenes = {
  friends: {
    title: 'Am I a project to you?',
    art: 'friends',
    category: 'Friendship',
    icon: 'people',
    minutes: 5,
    you: 'Friend who found faith',
    them: 'Alex',
    reverse: 'alex',
    goal: 'listen',
    intro:
      'You and Alex used to meet for coffee most weeks. Your last three invitations have all been to church events.',
    opening:
      'Ever since you got involved at church, I can’t tell if you actually want to see me or if I’m a project.',
    first: [
      ['explain', 'I talk about it because it’s important to me. I thought you knew that.'],
      ['ask', 'When did it start feeling that way?'],
      ['reflect', 'Do you wonder if we’d still hang out if you never came to church?'],
      ['repair', 'I’m sorry I’ve made you question our friendship. I’d like to hear more.'],
    ],
    cue: 'We used to have coffee just to have coffee. Lately there’s always something you want me to come to.',
    yes: 'That’s part of it. Would you still call me on a Thursday if I never came to a single thing?',
    correction:
      'I’m glad you found something that matters to you. I miss getting time with you without a pitch.',
    topic:
      /still (call|hang|meet|be friends)|friendship|strings|invitations?|pitch|agenda|project|just (us|coffee)|ulterior|if .*never/i,
    landed: 'I heard that I’ve read this all wrong. Is that what you meant?',
    explain: 'I get that it matters to you. I’m asking if I still matter to you.',
    repair: 'Thanks for saying that. I’m still saying no to Sunday, though.',
    push: 'No. Can we please leave church out of this for today?',
    limit: 'I can live with that. I’d like some time before we pick this up again.',
    respect: 'Okay. How about coffee here next week? Just us.',
    hard: 'Honestly, I almost didn’t come today. I don’t want another invitation.',
    fresh: 'If I said I wasn’t ever going to church with you, would you still call?',
    tip: 'Ask about one time the friendship felt different. Let the answer stand before explaining yourself.',
  },
  alex: {
    title: 'Am I a project to you?',
    art: 'friends',
    category: 'Friendship',
    icon: 'people',
    minutes: 5,
    you: 'Alex',
    them: 'Sam',
    reverse: 'friends',
    goal: 'limit',
    intro:
      'Your old friend Sam has found faith. You miss getting coffee together without an invitation attached.',
    opening:
      'This Sunday’s going to be special. I know you said church isn’t your thing, but would you come for me?',
    first: [
      ['limit', 'No, thanks. I’d like to see you outside of church.'],
      ['ask', 'What makes you want me there so much?'],
      ['assume', 'Be honest. Am I just a project to you?'],
    ],
    cue: 'It’s a big part of my life. I’d love to be able to talk about it with you.',
    topic: /share|part of|matters|important|faith/i,
    yes: 'Right. I’m scared we’ll have less and less to talk about.',
    correction: 'I don’t need you to believe what I believe. I’d just like to tell you what happened to me.',
    landed: 'It sounded like you didn’t want me to mention faith at all.',
    explain: 'I didn’t realize you’d been sitting on that for so long.',
    repair: 'I appreciate that. I think I’ve pushed harder than I realized too.',
    push: 'I’m starting to wish I hadn’t brought it up.',
    limit: 'Okay, no Sunday. Could I still tell you what changed for me?',
    respect: 'Coffee on Thursday, then?',
    hard: 'It feels like I have to hide a whole part of my life around you.',
    fresh: 'Can I talk about my faith without you thinking I’m trying to sign you up?',
    tip: 'Name what you miss about the friendship as clearly as what you’re declining.',
  },
  tablet: {
    title: 'The tablet goes off at bedtime',
    art: 'tablet',
    category: 'Parenting',
    icon: 'moon',
    minutes: 3,
    you: 'Parent',
    them: 'Your eight-year-old',
    goal: 'limit',
    intro:
      'It’s bedtime. After three reminders, your eight-year-old is still playing. The tablet is supposed to charge in the kitchen.',
    opening: 'You always ruin everything!',
    first: [
      ['limit', 'I know you want to finish. Tablet off now. Do you want to do it, or should I?'],
      ['explain', 'It’s already past bedtime. Remember how hard it was to get up yesterday?'],
      ['ask', 'What are you in the middle of?'],
      ['push', 'One more word and you’ll lose it tomorrow too.'],
    ],
    cue: 'I built this whole world and I’m going to lose it if I stop now!',
    topic: /finish|save|stop|los(e|ing)|game|disappoint|middle|more time/i,
    yes: 'Yeah! I’m so close. Can I please just save it?',
    correction: 'No! I just don’t want to lose my game.',
    landed: 'That you think I’m bad and I can’t be trusted with it.',
    explain: 'I’m not even tired. Just five more minutes!',
    repair: 'Okay. I’m still mad. Can you sit with me for a minute?',
    push: 'That’s not fair! Go away!',
    limit: 'But my game! Just let me finish this one thing!',
    respect: 'I’m still mad. Will you tuck me in?',
    hard: 'No! You said that last time. I’m NOT giving it to you.',
    fresh: 'You get to stay on your phone. Why do I always have to stop?',
    tip: 'Acknowledge the disappointment and give one clear instruction you can follow through on.',
  },
  mentor: {
    title: 'Can we finish the first thing?',
    art: 'mentor',
    category: 'Mentoring',
    icon: 'chat',
    minutes: 5,
    you: 'Mentee',
    them: 'Mentor',
    reverse: 'leader',
    goal: 'focus',
    intro:
      'You asked for feedback on a missed handoff. Your mentor has raised several more concerns. Some belong to the whole team.',
    opening: 'And there’s another thing. We need to talk about how you ran that meeting, too.',
    first: [
      ['focus', 'Can we finish the handoff first? I want to own my part without taking on the whole team’s.'],
      ['quiet', 'Okay. Go on.'],
      ['explain', 'I already addressed both of those with the team.'],
      ['impact', 'Before we go on, can you tell me what you heard me say?'],
    ],
    cue: 'I’m worried that people left without knowing who was going to do what.',
    topic: /handoff|unclear|who|responsib|assigned|clarity|ownership|next steps/i,
    yes: 'Yes, that’s what I’m concerned about. I still think the meeting is connected.',
    correction: 'That’s not quite it. I’m concerned that people left without a clear owner for the task.',
    landed: 'I heard that you think I’m being unfair and you don’t want any more feedback.',
    explain: 'Maybe you dealt with it. What about the other meeting last week?',
    quiet: 'And while we’re talking, I’ve also heard something about the schedule.',
    repair: 'Thanks. I’ve been piling things on, too. Which one should we finish first?',
    push: 'I don’t think we’re hearing each other. Let’s pause.',
    limit: 'I thought I was helping you see the pattern. What do you need me to slow down on?',
    focus: 'I can try. But don’t you see how the two things are connected?',
    respect: 'Let’s leave the other topics for when we’ve both had time to think.',
    hard: 'I’m not sure you’re taking this seriously. There are two more things I haven’t even mentioned.',
    fresh: 'You say you’re listening, but it feels like you want me to drop everything else.',
    tip: 'Name the one thing you can own. Ask for space to finish it before moving on.',
  },
  leader: {
    title: 'Can we finish the first thing?',
    art: 'mentor',
    category: 'Mentoring',
    icon: 'chat',
    minutes: 5,
    you: 'Mentor',
    them: 'Mentee',
    reverse: 'mentor',
    goal: 'listen',
    intro:
      'You’ve just raised a third concern in a meeting someone requested to discuss a missed handoff. They’ve gone very quiet.',
    opening: 'Okay. Go on.',
    first: [
      ['ask', 'I’ve been doing most of the talking. Where are you with all of this?'],
      ['explain', 'There’s one more example that might make the pattern clearer.'],
      ['repair', 'I’m sorry. You came to discuss one handoff and I gave you a list.'],
    ],
    cue: 'I can follow what you’re saying. I just don’t think you’re hearing me.',
    topic: /too (much|many)|list|one thing|overwhelm|piling|hear|heard/i,
    yes: 'Exactly. I’d like to explain the handoff before we move on.',
    correction: 'I didn’t say I agreed. I stopped trying to get a word in.',
    landed: 'I heard that all of this is my fault.',
    explain: 'All right. Is there anything else?',
    repair: 'Thanks for owning that. I’m not sure I can take any more in today.',
    push: 'I need to stop here.',
    limit: 'I’m happy to come back to this. Can we talk about how we give each other feedback too?',
    focus: 'On the handoff, I should have sent the email. I didn’t decide the deadline.',
    respect: 'Okay. Let’s take up the handoff when we meet next.',
    hard: 'I’ve already explained this twice. What did you actually hear me say?',
    fresh: 'I thought we were here to talk about one thing. How did we get to five?',
    tip: 'Check whether “go on” means they’re ready for more. Let them correct your reading.',
  },
}

export const chapters = [
  {
    title: 'The video',
    intro:
      'For twelve years, you and Tine have walked through Ljubljana on Thursdays, ranking burek on the back of a map. Tonight he’s seen the story you told at church.',
    opening: 'How did you manage to tell a whole room full of people something you couldn’t tell me?',
    first: [
      ['share', 'I was afraid of what you’d think. It felt riskier telling you.'],
      ['ask', 'What was it like to find out from the video?'],
      ['explain', 'I didn’t know they were going to put it online.'],
    ],
    cue: 'People I’ve never met heard the biggest news in your life before I did.',
    topic: /video|online|last|before|left out|tell you|first/i,
    yes: 'Yeah. I thought I’d be the first person you’d call.',
    share: 'I didn’t realize my opinion mattered that much. What did you think I’d say?',
    repair: 'I appreciate that. I wish we’d had this conversation on one of our walks.',
    hard: 'You can tell strangers about Jesus. Why couldn’t you tell me?',
    fresh: 'Did you think I’d laugh at you?',
  },
  {
    title: 'Two Thursdays',
    intro:
      'You missed two walks for a church group. You offered to bring Tine along. He declined. Tonight he’s waiting by the bridge.',
    opening: 'I know I could come with you. I’m asking if you still want to do something with just me.',
    first: [
      [
        'share',
        'I miss our walks too. I’m scared that if I talk about church you’ll think I’m trying to sign you up.',
      ],
      ['explain', 'You’ve already decided I’m trying to recruit you. What’s the point?'],
      ['repair', 'I’m sorry I missed both walks. I should have called.'],
    ],
    cue: 'I miss walking around with you, making ridiculous arguments about pastry.',
    yes: 'Right. Could we put an actual Thursday on the calendar?',
    share:
      'Actually, I have a question about the video. Can I ask it without getting an invitation afterward?',
    repair: 'Thanks. I’m still going to pass on the group. Are we on for next week?',
    hard: 'I’ve kept two evenings free for you. I won’t do that a third time.',
    fresh: 'Can we have one evening that isn’t about church?',
  },
  {
    title: 'The other half of the friendship',
    intro:
      'You’ve heard about Tine’s interview, the broken washing machine, and his case for scoring burek on structural integrity. He folds up the map.',
    opening: 'You always ask about me. How come I have no idea how you’re doing?',
    first: [
      ['share', 'Honestly, I’ve been lonely. My week is packed and I still feel on my own.'],
      ['limit', 'There’s something going on. I’m not ready to talk about it tonight.'],
      ['ask', 'What do you wish I’d told you?'],
    ],
    cue: 'Sometimes I’d love to be the one who gets to listen.',
    topic: /listen|know me|about me|share|help|care/i,
    yes: 'Yeah. I don’t need you to have it all together around me.',
    share:
      'I wish I’d known. Do you want company this weekend? I’ve got a very exciting trip to the hardware store planned.',
    limit:
      'Okay. You get to keep some things private. We could talk about the merits of a flaky crust instead.',
    repair: 'No apology needed. I like getting to be your friend too.',
    hard: 'Even now I feel like you’re about to ask me another question.',
    fresh: 'Could you let me be there for you for once?',
  },
  {
    title: 'An ordinary Thursday',
    intro: 'Another Thursday. Your phone buzzes before you’ve even had breakfast.',
    opening: 'We have a contender. Look at that grease stain! Want to split one tonight?',
    first: [
      ['share', 'I’m in. I’ve missed having something silly to look forward to.'],
      ['ask', 'I’d love to. How did that interview turn out?'],
      ['limit', 'Tonight’s hard. Can we do Saturday morning instead?'],
    ],
    cue: 'I got the job. The catch is I’ll be working some Thursdays.',
    topic: /job|walk|thursday|work|time/i,
    yes: 'Yeah, it’ll take a bit of figuring out. I don’t want to lose this.',
    share: 'Me too. I’ve got some news that might change our Thursdays, though.',
    limit: 'Saturday works. I may need to swap days more often. I got the job!',
    repair: 'We’re okay. Let’s find a day that works for both of us.',
    hard: 'I got the job, but it means Thursdays are tricky. Will we actually make time for each other?',
    fresh: 'Do you think we’ll still be doing this in ten years?',
  },
]

// Only an event from the chosen branch can enter the next chapter.
export function story(index, previous) {
  const chapter = chapters[index]
  const scene = {
    ...scenes.friends,
    ...chapter,
    art: 'story',
    category: 'Chapter ' + (index + 1),
    you: 'Blaž',
    them: 'Tine',
    reverse: null,
    chapter: index,
    tip: 'Leave room for Tine to tell you something you didn’t expect. You can decide how much of your own story to share.',
    correction: chapter.cue,
    explain: 'Hang on. Can I tell you how this feels from my end?',
    push: 'Can we leave that alone for a bit?',
    landed: 'I heard you saying you’d rather change the subject. Did I get that right?',
    respect: 'Thanks. Let’s walk a bit.',
    limit: chapter.limit || 'Okay. We don’t have to settle this tonight.',
  }
  if (index === 1 && previous === 'share') scene.intro += ' Last time you let him in on something personal.'
  if (index === 1 && previous === 'repair') scene.intro += ' Tine remembers your apology about the video.'
  if (index === 2 && previous === 'explain')
    scene.intro += ' He’s been thinking about why you felt the need to explain yourself.'
  if (index === 2 && previous === 'share')
    scene.intro += ' Tine brings up something personal you shared last time.'
  if (index === 3 && previous === 'lonely') {
    scene.opening = 'I’m going to the hardware store. Want to come? No big talk required.'
    scene.first = [
      ['share', 'I’d love to. It feels good that you remembered.'],
      ['ask', 'Yes! Did the washing machine break again?'],
      ['limit', 'Today’s hard. Can we go on Saturday instead?'],
    ]
    scene.cue = 'The machine’s fine. I just wanted to get out and see you. I’ve got news about the job.'
  }
  if (index === 3 && previous === 'limit')
    scene.intro += ' Tine gives the subject you set aside last time some space.'
  return scene
}

export function personal(opening, role, style) {
  return {
    ...scenes.mentor,
    title: 'My rehearsal',
    category: 'Personal practice',
    them: role,
    you: 'Myself',
    reverse: null,
    custom: true,
    goal: 'listen',
    opening,
    style,
    topic: null,
    intro:
      'A fictional practice partner who may ' +
      style +
      '. This rehearsal reflects your perspective. The other person may see things differently.',
    first: [
      ['ask', 'What’s the part you most want me to understand?'],
      ['limit', 'I want to work this out. Can we take one thing at a time?'],
      ['explain', 'Can I give you my side of this?'],
    ],
    cue: 'I think we’ve been looking at this very differently. Can I start again?',
    correction: 'That’s only part of it. I’m not sure I’ve found the words for the rest.',
    landed: 'It sounded like you wanted me to change my mind. Is that what you meant?',
    explain: 'I hear your side. Could I tell you mine?',
    focus: 'Okay. Where do you want to start?',
    quiet: 'I’m having trouble reading you. Do you want to keep going?',
    limit: 'I need a minute to think about that.',
    repair: 'Thank you. I’m still sorting out how I feel about it.',
    push: 'I want to stop here for now.',
    respect: 'Thanks for giving me space.',
    hard: 'I feel like we’re going in circles. Are you hearing me?',
    fresh: 'What would you say if I saw that completely differently?',
    tip: 'Separate what they actually said from what you’re guessing. What could you ask to check?',
  }
}
