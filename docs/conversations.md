# Conversation Crucible

This personal project lives at `/conversations/`. The Tools directory links to it. Hugo copies the HTML, CSS, ES modules and original WebP illustrations from `static/conversations/`. No account, external font, database or extra frontend build is needed.

## Running and editing

Run the regular Hugo preview and open `/conversations/`. Run `node --test scripts/conversations.test.mjs` with Node 22.12 or newer. The test suite uses a mock API.

- Edit the fictional situations and opening moves in `scenes.js`. The two sides of an adult scene can have distinct histories, limits and commitments.
- Edit the later guided choices, word cues and feedback in `engine.js`. Word matching is approximate and English only. Adapt those rules along with the dialogue when translating. A player can reject a coaching interpretation.
- The guided library has up to six turns per path. Personal practice lets you continue until you choose to stop. The current conversation, alternative paths and any voice clips live in memory. Players type their spoken words for a reply. This version has no transcription or tone scoring.
- When the player finishes a chapter, local storage gets the next chapter number and one story event from the selected path. Optional saved cards contain the player's plan, scene title, date, path count, mode, practice goal key and tried flag. Settings and saved progress are specific to the browser. The clear command is available from Settings on the home or Practice log page.

## AI rehearsal

Open `/conversations/` and choose Practice a conversation. Old `/conversations/rehearse/` bookmarks forward here with the query intact. Use `#lunch` for the friendship scene. The shared access form checks a code before opening personal practice. Scripted lunch remains available without the code. Each generated Reply sends one model request. Written replies use no model calls. Pause for coaching shows local word counts including the opening. Get coaching sends a separate request with the current exchange, earlier dialogue and optional intention. Only the coach receives that intention. Reopening coaching reuses its response until the conversation changes. Rewind restores your words, keeping the previous path available. End and clear resets the page session. No audio or transcript storage. An error keeps the draft for retry.

Test with a brief third-party disclosure, an invited long story and repeated explanations that ignore a question. Check that the coach protects privacy, avoids shaming vulnerability, and treats word share as context rather than a target. Check that a rewind removes the old text from both counts and the next request.

## Optional AI pilot

Leave `CONVERSATION_PILOT_CODE` unset to keep live replies off. The simulator makes no model requests in scripted mode.

1. Set CONVERSATION_PILOT_CODE to a random secret of at least 16 characters, and CONVERSATION_OPENAI_API_KEY to a separate OpenAI project key authorized for Chat Completions. Use secret values scoped to Functions on the trusted preview branch only. Never put either value in source, URLs or logs.
2. Redeploy that branch. The function calls api.openai.com directly, billed to the API organization owning the key. It ignores gateway variables. The pilot check validates the code and presence of the key without spending credits. Send a fictional line to test model access.
3. Enter only the pilot code in the rehearsal screen or the library settings. Saving checks the code without calling a model. Enabling AI in Settings also unlocks personal practice. Starting personal practice alone keeps the library scripted. End and clear resets access. Refreshing or selecting Turn off AI returns to scripted mode. Rotate or remove the server variable and redeploy to revoke access.
4. An enabled turn sends the fictional scene, pressure, active dialogue and new line to Netlify and OpenAI. Leave out personal details. Audio, discarded branches, practice cards and coach settings are excluded. The function requests no stored completion and does not log prompts. Provider processing policies still apply.

When a turn needs generation, the function requests one short reply with `gpt-5.4-mini` per enabled turn. It caps input length, uses 180 output tokens for dialogue and 360 for optional coaching and declares a limit of 12 requests per minute per IP and domain, including code checks. This is a shared-code pilot. Limits do not guarantee a spending ceiling. Monitor API usage in OpenAI. The guided library offers scripted practice on failure.

## Preview checklist

Try an apology followed by a no, a wrong paraphrase corrected on replay, a child still upset after a limit, and a mentor piling on concerns. Check both roles where offered. Rewind, choose a path, finish and reload. Confirm only the chosen story event continues. On an actual phone test microphone denial, clip playback and deletion. Check narrow widths, keyboard focus, light and dark themes. Live AI requires an explicitly enabled test deployment.

## Long conversations

The personal rehearsal keeps the full dialogue and review in the tab. Model requests include up to fifteen previous exchanges from the active branch. On longer paths, session.js sends the first exchange, up to two older matches by word overlap and the twelve most recent pairs in chronological order. Earlier details can be missed. The model receives turn numbers to mark gaps. No summarization request is made. Word share in the interface covers the entire active path.

## Personal pilot profiles

Begin with one sentence and speak first, or enter the partner’s exact opening. Optional reactions, recurring patterns and shared history go to both roles. These are possibilities, never evidence of what happened today. The coach alone receives the private reflex, trigger and intended response when requested. Test by describing a history of yelling and then having a quiet exchange. The coach should distinguish a trigger that never occurred from a missed opportunity.

Profiles live in page memory and clear on reload. The editable pilot review contains the setup, role, scenario variants, private plan, per-turn intentions, flags and earlier paths. Remove sensitive answers before copying or sharing. Read and redact before sharing.

## Rehearsal patterns and corrections

The pilot uses nine authored behaviors. It matches English descriptions of a typical reaction, or uses the optional choice under Our history and their perspective. These are rehearsal possibilities, without personality scores or probabilities. On the familiar path a limited set of English cues can return an authored line directly from the function. Other dialogue uses the selected stance and branch history in a model request. Coaching is separate.

Choose That doesn’t sound like this person to try a different delivery or enter an exact reply. The original remains on the map. Tone follows the new branch. An exact reply becomes part of that branch’s dialogue, so later model requests can include it. Written and manual replies are excluded from model call counts. The options menu contains review sharing on the private preview.

Research informing the design includes [parent and adult child tension strategies](https://pubmed.ncbi.nlm.nih.gov/20001135/), [directness and cooperation](https://pubmed.ncbi.nlm.nih.gov/28025652/), [demand and withdrawal](https://pmc.ncbi.nlm.nih.gov/articles/PMC3218801/) and [humor during conflict](https://pubmed.ncbi.nlm.nih.gov/23456558/). The eight behaviors and example lines are design choices. The couple studies do not establish which response an individual relative is most likely to give.

## Review and rewind

The map uses a small English phrase list in the browser. It looks at the two spoken lines in a turn and the preceding exchange on that path. Markers distinguish possible tension, an opening and a request for space. A more saturated mark highlights a change in direction or a cue on both sides. No model request, personality assessment or voice analysis is involved.

The suggested retry keeps the partner’s line when there is a following reply to edit. The original conversation remains accessible. Try the same exchange on two branches and check that shared turns match while later callouts reflect only that route. Neutral dialogue should stay unmarked.

## Personal practice and pressure

Prepare and Reflect use the same rehearsal engine with different optional prompts. Private prep notes stay on the scene in memory. Keep the explicit field lists in the browser and function when adding new fields. Only the opening, public scene description, roles, pressure, selected dialogue and current line belong in a live turn. Personal practice suppresses grades even when a player uses them for fictional scenes. Stop feedback updates the saved preference.

Crucible adds authored pushback chosen from the current path. To test it, try asking two questions in a row, rewind, then try repairing instead. Pause to reduce pressure. Test the coach independently by changing its tone during review and checking that the practice card draft survives.

This or That runs locally even with the pilot enabled. Each entry in quick.js has two choices with two continuations each, followed by a fresh situation for speaking aloud without recording.

## Private session review

On preview 27, open /conversations/?review=1#lunch or omit the hash for your own scene. Start review session explicitly opts into a tab-only event log. Flag an opening, reply or coaching moment. Share session for review opens an editable copy. Copy, share or download before ending. No export goes to ChatGPT automatically. A device clipboard or downloaded file survives clearing the tab. Reloading loses the log. Intentions, notes and discarded branches are excluded from subsequent partner requests.

Latency measures round trips. Successful calls with usage data are estimated at GPT-5.4 mini standard USD rates per million tokens of 0.75 input, 0.075 cached input and 4.50 output. Check billing for actual charges. When changing models, revisit these rates.
