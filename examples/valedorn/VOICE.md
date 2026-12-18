# Talking to Valedorn

## Start a conversation

Run `npm run dev -- --strictPort` in this directory, then open [Valedorn](http://127.0.0.1:5178/) in desktop Chrome with WebGPU enabled. The game requires a compatible GPU. Use the same browser profile and port to resume the same save.

| You want to | Keyboard and mouse | Standard controller |
| --- | --- | --- |
| Ask the System | **Y**, the HUD shortcut or the journal | Menu → Ask the System |
| Speak to a resident | On foot, face them within about four metres and press **X** | Face them and choose Menu → Speak to resident |
| Start a live conversation | Open a conversation and allow microphone access | Open the conversation and grant device access in the browser. |
| Use written topics | Click a topic, press its number, or move with Tab and Enter | D-pad, then A |
| Mute or unmute the microphone | **M** or the mic button | Select the mic button with A |
| Hold to speak while muted | Hold **Space**, release to mute again | Use the mic button |
| Stop transmitting | **End voice** returns to written choices. **Esc** closes the panel. | End voice or B |
| Take an action in the world | After the conversation, press **E** and confirm | Use A and confirm |

**When configured, voice starts automatically** when you open the guide, speak to a resident or interact with Captain Ysra for the first quest. Choose End voice or deny microphone access for written topics. The initial mode is hands-free. If muted, the hardware remains open and silent until you close the call. **N** mutes the game’s output. **M** controls the microphone during a call. Losing window focus, hiding the page or closing the panel releases the microphone. Allow the site to use your mic in your browser’s site settings if you previously declined. Calls end after two minutes or after about 39 seconds of silence. Use headphones to keep the game’s audio out of your mic.

Try these first.

1. On the Crown Road, ask the System “Where do I start?” Then ask “Where is Rowan?” After taking Ysra’s task, try dropping a pin on Wren’s Mill and ask why you are going there.
2. Ask Captain Ysra why the bell fell silent. Take the quest, then ask Mara what the silence means for the farms.
3. At the east gate, ask Ari “What did you see?” End the call. Ask Taran “You saw three riders too, right?” They share the Watch agent. Only Ari saw the riders. If Taran claims to have seen them, inspect the scene and the agent instructions.
4. Defeat two raiders at the Shattered Priory and ask the System how many remain. The System can see your progress. The guards still have only their reports from the gate.

Run `npm run demo` for an offline walkthrough. [The roster](src/voice/roster.js) lists the residents.

## How the town works

Valedorn has **149 named residents**. Identity belongs to an authored route, counter, post or chair. Models and voices can be shared. The System is separate from the cast. Five recurring people have individual ACTAVA agents. Couriers, watch members and two groups of townsfolk use four more profiles. Each start creates a new room for one speaker. Two residents sharing a profile can have different names, relationships, errands and observations.

The System sees a snapshot of player-visible progress. It distinguishes the three chapters, optional offers, pins, nearby controls, quest destination, remaining priory enemies, last known fatal blow this session, equipment, supplies, horse, weather and visited sites. Ask follow-ups while it is open. A call pauses danger and world decisions. Close and reopen it for a fresh snapshot. In an existing trade or quest prompt, backing out of voice returns to the pending choice.

Residents see their own observations, work, everyday concerns and local conditions. Only Ysra and Elowen get their stage-specific reports. Each conversation uses a fresh session. Game saves preserve meetings, sales, a fright from a passing horse, news sources and the bread order. They do not preserve raw speech, model replies or a complete history of what was said. Witnesses remember hearing the restored bell. A customer and a trader can pass the news one step further at a completed visit. The listener remembers the named source for nine minutes of simulation time.

Nello counts deliveries. Perrin hopes to apprentice with Aldren. The first of these two couriers to finish a visit to Mara takes her sealed note. It stays attached to that person until they finish a visit to Bran. The other courier never inherits the order. A wrapped loaf appears when Bran receives the note. Mara knows it was collected and has no direct proof of delivery. If both couriers are home the errand waits. The trip can finish while you explore elsewhere. The choice survives a reload and cannot be repeated in the same journey.

## Voice and data

- Written dialogue is the default. A project-specific `.env` supplies server credentials for optional live calls. Keep keys out of chat, URLs, `VITE_` variables and client code.
- Pressing **Y** or **X** first prepares local answers and checks local availability. If microphone access is granted, the game automatically sends the selected scene to Actava and opens audio streaming. Speech, transcripts and the scene are processed by the voice service. Call recording and post-call extraction are disabled in the authored profiles. The platform may retain transcripts, including text transcribed from speech. Avoid sharing private information.
- One room is allowed at a time on this local server, with up to twelve starts per minute. Live use may cost ACTAVA credits. Roaming and NPC-to-NPC simulation do not start cloud sessions.
- The browser receives temporary room access only. The local server enforces loopback and same origin, strictly validates the scene, and chooses the profile. Its operating model is a single local player. The public build uses separate functions described below.
- A spoken request cannot award coins, buy an item, change a quest, or place an order. Only confirmed game actions can do that. Generated speech can still be mistaken. The written topics and journal use game data directly.
- The portable build (`npm run portable`) runs entirely offline with written conversations, decisions, memories and the same delivery simulation. The default `dist/` build includes only written conversations.

## Connect your own cast

For the first rehearsal use the [Watch walkthrough](../../docs/first-agent.md).
With no credentials, `npm run test:agents` exercises the real scene builder and
both HTTP bridges against a fake provider. It never opens a room.

1. Connect your coding agent to [ACTAVA Agent Cloud](https://cloud.actava.ai/docs/connect).
   Check the environment, organization and permissions with `whoami`. Use a test organization.
2. Ask for the current voice-agent format and voice catalog. Review the instructions in
   [cards.mjs](voice/cards.mjs). Pick provider voice IDs for the profiles you want to create.
   Store the mapping locally as `voice/voices.local.json`, for instance
   `{"watch":"YOUR_PROVIDER_VOICE_ID"}`. A provider voice selects the sound. An ACTAVA voice
   agent ID selects the deployed instructions and version.
3. Render a card locally with the command below. Review the generated file before
   importing it. [scenarios.mjs](voice/scenarios.mjs) supplies three independent
   conversations per role. Confirm the target and cost before importing, testing or publishing.
4. Record the published agent ID and version under `voice/deployment.json`.
   Copy the platform API origin and organization from that same workspace. The
   platform API origin is distinct from the URL used by the MCP connector.
   Unconfigured roles keep written dialogue.

```sh
node --input-type=module -e "import {cardFor} from './voice/cards.mjs'; console.log(JSON.stringify(cardFor('watch'), null, 2))"
```

Use this shape for `voice/deployment.json`. Replace all placeholders with values
from your own test organization. The version must be a published `v` followed by digits.

```json
{
  "environment": "prod",
  "base": "https://api.example.invalid",
  "org": "YOUR_ORGANIZATION_ID",
  "profiles": {
    "watch": { "id": "YOUR_WATCH_AGENT_ID", "version": "v1" }
  }
}
```

Copy [.env.example](.env.example) to `.env` locally and supply a narrowly scoped
key for the same environment, origin and organization. Restart Vite. A mismatch
leaves written dialogue available. On a configured local bridge, `/api/voice/status`
lists enabled profile names only. Confirm microphone permission and use **X**
at the east gate to check the Watch. An unexpected version or draft ends the call.

The private `voice/verification.json` file holds optional rehearsal receipts.
`npm run verify:voices` checks those records against the cards and scenarios.
`npm run cast` builds a local cast book from them. Keep both private. Neither
command is needed for the game or the offline walkthrough.

## Hosting

By default, `npm run build` and `npm run build:vercel` exclude the voice client.
The Vercel build also omits the voice functions and disables microphone access.
The build replaces the generated directory `output/deploy/.vercel/output` only
after validation. Keep project settings outside that directory.

For local play, `npm run dev` uses the configured bridge automatically. To
preview the production voice client locally, run `VALEDORN_ENABLE_VOICE=1 npm run build`
and then `npm run preview` with the same server settings.

For hosted voice, review the deployment manifest and run
`VALEDORN_ENABLE_VOICE=1 npm run build:vercel`. The three functions receive the
API origin and each selected profile’s ID and version. Set
`VALEDORN_HOST` to the exact public hostname (without scheme or path) and add
`ACTAVA_API_KEY` as a sensitive server-side production variable at runtime.

Before exposing a paid endpoint, configure authentication or an equivalent
access policy, an edge rate limit on `POST /api/voice/start` and a spending
limit. The origin check and signed stop receipt alone cannot enforce a budget.
Leave stop requests available for cleanup. Verify the deployed site with
`VALEDORN_HOST=game.example.invalid node tools/voices.mjs --hosted` after
substituting your own hostname. Avoid `--live` unless you intend to open a paid call.
