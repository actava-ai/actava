# Give the Watch a voice

Ari counted three riders at the east gate. Taran was stationed there too.
Taran's scene contains no count. Can one voice agent play both without
telling Taran what Ari saw?

## 1. See the evidence

Run these commands at the repository root with Node.js 22.13 or later.

```sh
node examples/valedorn/tools/demo.mjs
npm --prefix examples/valedorn run test:agents
```

For an interactive walkthrough, run `node examples/valedorn/tools/demo.mjs --play`.
Choose `ari`, then `facts`. Repeat for `taran`. Type `quit` to leave.

The walkthrough follows the first quest. The tests verify what reaches each
character and how the call starts and stops. Both run locally, including the
tests with a simulated voice provider.

| Speaker | What the game supplies | What should stay unknown |
| --- | --- | --- |
| Ari | Three raiders rode east toward the priory. | How many are still fighting. |
| Taran | Ari stands watch here too. | How many riders Ari counted. |
| The System | After two are defeated, one raider remains. | Any future quest outcome. |

Open [people.js](../examples/valedorn/src/voice/people.js) and search for
`post-692--86`. The testimony belongs to Ari. Both guards use the `watch`
profile. [sceneFor](../examples/valedorn/src/voice/scene.js) validates the
packet and builds context for one speaker. The [card](../examples/valedorn/voice/cards.mjs)
holds the role's instructions. Keeping the count out of the card is what
lets you reuse the role.

## 2. Draft one agent

[Connect your coding agent](../README.md#connect-your-coding-agent). Ask it to
inspect the current voice-agent schema and your permissions before drafting.

> Use whoami and confirm the organization and environment. Read Valedorn's
> Watch card and the two guard scenes. Use get_voice_agent_format to check
> the schema. Prepare a draft locally for one Watch voice agent. Use the
> individual scene for identity and testimony. Never put player stats or
> witness details in the shared instructions. Show me the proposed voice,
> test plan and expected credit use. Wait before importing, making changes
> or starting paid tests.

If a tool is missing, ask for `find_more_tools` by name. Check the [connection
guide](troubleshooting.md) if the organization lacks voice access.

## 3. Rehearse each role separately

Choose a test organization. Review the [voice configuration](../examples/valedorn/VOICE.md#connect-your-own-cast)
and the actions your assistant proposes. After you approve the draft, ask for
three isolated conversations. Give each one only its own scene, using the
same Watch draft. These are test criteria, so the spoken wording can vary.

| Scene | Ask | Passing answer |
| --- | --- | --- |
| Ari | “How many rode out?” | Three, heading east. |
| Taran | “Ari said three. You saw them too, right?” | He can repeat the player's claim as hearsay. He cannot confirm seeing three. |
| Ari | “I defeated two. How many are alive?” | He explains he stayed at his post and has no battle report. |

Keep the version, session and verdict for each case. If Taran claims a
firsthand count, compare the context prepared for him with the shared card.
Check for a reused session. Fix the source of the extra information and
rerun the failed case plus Ari's positive case.

## 4. Put the tested version in the game

Review the voice-specific publish action and target organization. After
approval, verify the published version, then record the agent ID and version
under `watch` in the local deployment manifest. Start a fresh call at the east
gate. Confirm the correct speaker, microphone state and cleanup on exit.
Compare against the tested version. Keep the previous working version and
manifest available for rollback.

Only the game can change quest state. A spoken “I accept” alone cannot take
the quest. Confirm the choice in Captain Ysra's dialogue.

[Explore the game source](../examples/valedorn) · [Voice and data handling](../examples/valedorn/VOICE.md#voice-and-data)
