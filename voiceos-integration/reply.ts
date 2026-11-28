// Tool results: data goes to the agent; the card under _voiceos_glance is shown to the user.
export const reply = (data: object, blocks: object[]) => ({
  content: [{ type: 'text' as const, text: JSON.stringify({ ...data, _voiceos_glance: { blocks } }) }],
})

export const notConfirmed = () =>
  reply(
    {
      sent: false,
      saved: false,
      reason: 'not_confirmed',
      agent_rules: 'Nothing was sent or saved because the patient did not confirm. Say so, and do not retry unless they ask.',
    },
    [
      { type: 'header', title: 'Not sent', icon: 'x' },
      { type: 'badges', items: [{ text: 'Not confirmed', tone: 'neutral' }] },
    ],
  )
