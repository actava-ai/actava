# Valedorn · The Silent Bell

Two guards stand at the same gate. Ari saw three riders leave. Taran didn't.
Both use the same ACTAVA voice agent. What keeps their stories different?

![The Watch covers 22 posts around Dawnmarket with a shared agent](watch.jpg)

## Walk through the quest offline

From this folder, with **Node.js 22.13+ or 24**, run

```sh
npm run demo
npm run test:agents
```

Both commands work before `npm ci`. They need no account, GPU, graphics bundle
or microphone. The demo prints the actual facts the game prepares for each
speaker. It makes no AI calls and synthesizes no speech.

**Play through the quest** with `npm run demo -- --play`. Choose a name or an action
at each prompt. Try `ari`, then `facts`. Repeat with `taran` and compare what the
shared Watch agent would receive. The player’s leading question never enters
Taran’s account. Type `help` for controls or `quit` to exit. Progress stays in memory.

One route through the demo is `guide` → `ysra` → `accept` → `mara` → `ari` →
`taran` → `fight` twice → `guide` → `fight` → `take` → `ring`. You can ask
the guide or inspect the last speaker's scene at any point.

1. The private guide sends the player to Captain Ysra. Her briefing explains why the watch bell fell silent.
2. Mara knows what the bell means to the farms. Ari counted riders at the east gate. Taran has no such memory.
3. After two raiders fall, only the private guide knows one is still standing.

The [scene builder](src/voice/scene.js) selects the facts. [Character data](src/voice/people.js)
supplies identity and testimony. [Agent cards](voice/cards.mjs) define nine
cast profiles for 149 residents and one private guide. [The tests](tests/agents.test.mjs)
check that private game state stays out of the guards' conversations.

[Build the Watch with your coding agent](../../docs/first-agent.md) · [Configure live voices](VOICE.md) · [Recreate the artwork](WORKSHOP.md)

## Play the full game

The Three.js game has three linked adventures, horseback travel, combat, trading
and free exploration. Written conversations and local saves work without ACTAVA.
Use a recent desktop browser with WebGPU and hardware acceleration.

Look for the **`valedorn-assets-v1`** release on [GitHub](https://github.com/actava-ai/actava/releases)
and download `valedorn-assets-v1.zip` (142 MiB). The plugin has its own release.
If the graphics release is unavailable, you can [generate the artwork from source](WORKSHOP.md#regenerate-artwork).

Leave the ZIP intact. In this directory, use Node.js 22.22+ (24 recommended) and Python 3.10+
to install it. Adjust the download path if needed.

```sh
python3 tools/assets.py install ~/Downloads/valedorn-assets-v1.zip
npm ci
npm run dev -- --strictPort
```

The installer verifies the archive and each of the 237 files against
[assets.json](assets.json). It stops if any artwork has been edited or added.
Move those files aside and retry. Recheck an installation
with `npm run assets:verify`. If you generated the artwork instead, skip the
install command. Regenerated pixels and compression can differ across machines.

Open [the local game](http://127.0.0.1:5178/). Click once in the scene to enable mouse look and audio. Headphones help locate footsteps, warning calls, the smith's hammer and the bells. Arrow keys also work for looking around.

**First ride.** Press **E** beside Rowan. Use **W** to ride downhill and hold **Shift** to gallop. Follow the crimson banners over King's Span, through the stag gate and into Dawnmarket. Press **H** to dismount. Find Captain Ysra beside the watch bell and use **E** to talk. You can leave the road before taking her assignment.

**Find your way.** The gold marker follows the active objective. Open **M** to drag or zoom the map, pick a site or set a temporary pin. A cyan pin takes priority over the gold route. Open **Tab** for the journal and **I** to check your equipment and supplies.

## Speak to the valley

**Y** opens the private guide. **X** speaks to the person you face on foot.
Use **E** at Captain Ysra's post. Choose **I’ll bring it back** or press **E**
again to accept the assignment. The journal and written choices use your current save.

With [live voice configured](VOICE.md), opening a conversation can start a
billable session and share your microphone and scene with ACTAVA. Press **M**
to mute or **Esc** to leave. Only confirmed game actions change the quest.

## Controls

| Action | Keyboard and mouse | Standard gamepad |
| --- | --- | --- |
| Move or steer | W A S D | Left stick |
| Look around | Mouse or arrow keys | Right stick |
| Gallop or sprint | Shift | RB |
| Walk | Alt | Tilt left stick gently |
| Use, trade, mount or confirm | E | A |
| Ask the System | Y | Menu → Ask the System |
| Speak to the resident you face | X | Menu → Speak to resident |
| Whistle for Rowan or dismount | H | D-pad down |
| Recenter the view | Z | R3 |
| Zoom | Wheel | |
| Light cut | Left click or J | X or RT |
| Heavy cut | F | Y |
| Guard or parry | Right click or Q | LB |
| Roll on foot | Space | B |
| Lock on or release | V | LT |
| Switch locked raider | [ or ] | Flick right stick left or right |
| Draw or sheathe | C | D-pad right |
| Drink redwort | R | D-pad up |
| Belt lantern | L | D-pad left |
| Map | M | View |
| Pause and access the journal, pack and settings | K or Escape | Menu |
| Change pages | Tab, I, M or / | LB or RB |

**Combat.** Face the attacker. Hold guard to block or raise it just before a blow lands to parry. Counter while the enemy is off balance. Lower the blade between parry attempts. A heavy cut can break a raised guard. You can queue a cut or directional dodge near the end of an attack. From the saddle, time sword cuts to pass close on the striking side.

**Fighting a group.** While locked on, defeating a raider shifts your aim to a nearby visible member of the same camp. A chevron points toward a nearby attacker outside your view. It flashes pale gold as the blow approaches.

**Recovery.** Pick redwort beside the trails. Two sprigs fill a flask. Mara sells tonics, Aldren can hone the sword, and Davia offers a lighter harness. At the Gilded Stag, talk to Merrin and rest until dawn. The twelve market stalls offer goods, dyes and rumours. The nine chests can be searched once per journey.

**Weather and time.** T cycles weather and G changes the hour. These overrides persist. Choose *Resume time and weather* in Settings to return to the natural cycle. N mutes audio, P hides the interface, B shows performance and / opens the full control guide.

**Photo mode.** Press O. Move with W A S D and Q / E, drag to aim, scroll to zoom and click to focus. The controls include aperture, exposure, camera roll, a composition grid and an output size up to 3840 × 2160 at 16:9. Press Enter for a PNG, R to reset the camera or Escape to return. Large captures accumulate lens samples and take longer than a play frame.

## Adventures

<details>
<summary>Show the quest routes and combat hints</summary>

1. **The Silent Bell.** Take Ysra's assignment in Dawnmarket. Leave through the east gate marked by a brass bell, follow the pilgrim road and defeat the three raiders at the Shattered Priory. Take the bronze clapper from the altar. Return to the west side of the market square and restore the watch bell.
2. **Ash on the Wind.** Ask Ysra about the drake. Leave through the northern gate and sound the horn in Cinderfield. Evade the fire, parry the bite and close in while Ashwing is dazed. The hunt awards Embersteel.
3. **The Third Fire.** Follow Elowen's invitation in the journal. Climb behind the Gilded Stag and enter the Hall of the Hart on foot. Accept the commission, ride north and light the beacons at the Old Stones, Mount Rime and Whitewatch. Dismount to kindle each fire. In the final duel, parry and counter. Roll toward the advancing ice ring. Return the king's ring to Elowen.

All three chapters leave the roads open. Visit the harbour, mills, fields and high bridge, seek out the raider camps or ride back to Whitewatch after the gate opens.

</details>

## Saves and performance

The game saves progress locally on milestones and when the page closes. Pause and use *Save progress* for a manual checkpoint. The drake and the White King restart from their encounter triggers on reload. The game keeps one journey per browser storage area. The file edition, development server and preview server can have separate saves. *New journey* asks before erasing a save.

High is the default. Performance reduces rendering resolution and scene detail. Ultra and Native are useful for photos on faster GPUs. Frame rate depends on the GPU, screen size, battery state and concurrent applications. A hardware WebGPU adapter is required. There is no WebGL fallback.

## Build and inspect

After `npm ci`, `npm test` runs the source-only suites on a clean checkout.
With graphics installed it runs every game test. `npm run test:game` requires
the complete installation and fails if any resource is missing. Run the preview
and portable build in separate terminals, or stop the preview first.

```sh
npm run test:game
npm run build
npm run preview -- --strictPort
npm run portable
```

Open [the production preview](http://127.0.0.1:4178/). The production site is in `dist/`. The default build uses written dialogue. [Voice builds](VOICE.md#hosting) require an explicit opt-in. The portable command writes one self-contained HTML file under `output/`. For local play, static files require a secure browser context such as localhost or HTTPS. Only the bundled portable document is designed to run from a file URL.

See [the workshop guide](WORKSHOP.md) for the Blender scenes, generation pipeline, rendering methods, benchmark commands and checks for the complete campaign. The models, textures, scenery, music and sound effects are generated in this project. Live conversations use ACTAVA-hosted speech and the LiveKit client. No downloaded artwork, recorded voice assets or cloud connection are required to play the standalone edition.
