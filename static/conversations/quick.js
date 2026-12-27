// Each choice reveals a reply. Only the second choice ends a path.
export const exercises = [
  {
    title: 'A friend feels forgotten',
    who: 'Tine',
    context: 'You’ve missed two Thursday walks with Tine. You call to invite him to a church picnic.',
    opening: 'How come the only time I hear from you lately is when there’s something at church?',
    choices: [
      {
        say: 'Was it the invitation last week that bothered you?',
        reply: 'I liked the concert. I just miss knowing I’d see you every Thursday.',
        choices: [
          { say: 'I miss that too. Want to put Thursdays back on the calendar?',
            reply: 'Yeah. Can we pick a time you can actually make?',
            note: 'You offered a routine again. What can you realistically commit to?' },
          { say: 'I didn’t realize you counted on those walks. What’s been going on?',
            reply: 'Dad’s back in hospital. I kept thinking I’d tell you on our walk.',
            note: 'You left room for news you didn’t know to ask about. What would you like to hear more about?' },
        ],
      },
      {
        say: 'I’ve missed you. Could we take a walk this Thursday?',
        reply: 'Just us? Or is there another thing you want me to come to?',
        choices: [
          { say: 'Just us. I can meet you by the bridge at six.',
            reply: 'Okay. If you have to cancel, can you call me this time?',
            note: 'You gave a clear answer and a plan. What did that last request tell you about the missed walks?' },
          { say: 'Just us. Have I made you feel like I’m trying to recruit you?',
            reply: 'A little. Would we still hang out if I never came to church?',
            note: 'You named an uncomfortable possibility. How would you answer his question plainly?' },
        ],
      },
    ],
    transfer: 'A coworker says, “You only come by my desk when you need me to cover a shift.”',
  },
  {
    title: 'Bedtime bargaining',
    who: 'Your child',
    context: 'It’s bedtime. You agreed the tablet would go off when the timer rang. It just rang.',
    opening: 'Wait! If I quit now, I lose the whole thing!',
    choices: [
      {
        say: 'Show me what you’re worried about losing.',
        reply: 'My tower. It only saves when I get back to the village.',
        choices: [
          { say: 'Let’s take a picture of the tower and switch it off.',
            reply: 'Can we print it? I want to build it with blocks.',
            note: 'You found a way to keep the memory. Which part of the limit stayed intact?' },
          { say: 'I’ll walk back with you. Then it goes straight off.',
            reply: 'But there’s a chest on the way. Can I get it?',
            note: 'You made an exception for saving. How could you make the end of that exception clear?' },
        ],
      },
      {
        say: 'Time’s up. Do you want to turn it off or shall I?',
        reply: 'You do it. I can’t watch.',
        choices: [
          { say: 'Okay. I’ll turn it off. Want me to sit with you?',
            reply: 'Yes. But don’t talk yet.',
            note: 'You followed through and offered company. What would respecting that request look like?' },
          { say: 'It’s off. Tomorrow let’s set a warning before the timer.',
            reply: 'I don’t want to think about tomorrow. I worked really hard on that.',
            note: 'You offered a practical fix. What did your child want you to understand about tonight?' },
        ],
      },
    ],
    transfer: 'A teammate says, “If we stop the meeting now, nobody will hear the part I spent all week preparing.”',
  },
  {
    title: 'A missed deadline',
    who: 'Mira',
    context: 'You promised Mira feedback on a proposal by Tuesday. It’s Thursday and you’re opening it for the first time.',
    opening: 'I’m presenting tomorrow. Did you even look at it?',
    choices: [
      {
        say: 'I’m just opening it. I’m sorry I left you waiting.',
        reply: 'I stayed up last night rewriting it because I thought you hated it.',
        choices: [
          { say: 'I should have told you I was behind. Which version should I read?',
            reply: 'The first one. I wish I hadn’t changed it.',
            note: 'You owned the silence and checked what would help. How could you avoid leaving her guessing again?' },
          { say: 'What did you end up changing?',
            reply: 'I cut the story at the beginning. I really loved that story.',
            note: 'You learned what the delay cost her. What could you still do before tomorrow?' },
        ],
      },
      {
        say: 'I haven’t. I’ve got half an hour now. What needs another set of eyes?',
        reply: 'The figures, I guess. I needed your help with the story on Tuesday.',
        choices: [
          { say: 'I missed that deadline. Can we spend ten minutes on the story together now?',
            reply: 'I have ten minutes. Can I read you the opening?',
            note: 'You acknowledged the missed deadline and checked her availability. What should you listen for?' },
          { say: 'I’ll check the figures first and send them by three.',
            reply: 'Okay. Please tell me by half past two if that changes.',
            note: 'You made a specific promise. What concern might be behind her request for an earlier update?' },
        ],
      },
    ],
    transfer: 'Your brother says, “I ended up sorting Mum’s move on my own. Where were you?”',
  },
]

export function follow(exercise, path) {
  const turns = []
  let node = exercise
  for (const index of path) {
    node = node.choices[index]
    turns.push(node)
  }
  return { turns, choices: node.choices || [] }
}
