# Tough Conversation Flight Simulator

This personal project lives at `/conversations/`. The Tools directory links to it. Hugo copies the HTML, CSS, ES modules and original WebP illustrations from `static/conversations/`. No account, external font, database or extra frontend build is needed.

## Running and editing

Run the regular Hugo preview and open `/conversations/`. Run `node --test scripts/conversations.test.mjs` with Node 22.12 or newer. The test suite uses a mock gateway.

- Edit the fictional situations and opening moves in `scenes.js`. The two sides of an adult scene can have distinct histories, limits and commitments.
- Edit the later guided choices, word cues and feedback in `engine.js`. Word matching is approximate and English only. Adapt those rules along with the dialogue when translating. A player can reject a coaching interpretation.
- The player can enter up to six turns on each path. The current conversation, alternative paths and any voice clips live in memory. Players type their spoken words for a reply. This version has no transcription or tone scoring.
- When the player finishes a chapter, local storage gets the next chapter number and one story event from the selected path. Optional saved cards contain the player's plan, scene title, date, path count, mode, practice goal key and tried flag. Settings and saved progress are specific to the browser. The clear command is available from Settings on the Scenes or Flight log page.

## AI rehearsal

Open `/conversations/rehearse/` for a personal rehearsal or append `#lunch` for the friendship scene. Enter the private pilot code on that page. Scripted lunch remains available without the code. Each Reply sends one model request. Pause for coaching shows local word counts including the opening. Get coaching sends a separate request with the current exchange, earlier dialogue and optional intention. Only the coach receives that intention. Reopening coaching reuses its response until the conversation changes. Rewind discards the last exchange and restores your draft. End and clear resets the page session. No audio or transcript storage. An error keeps the draft for retry.

Test with a brief third-party disclosure, an invited long story and repeated explanations that ignore a question. Check that the coach protects privacy, avoids shaming vulnerability, and treats word share as context rather than a target. Check that a rewind removes the old text from both counts and the next request.

## Optional AI pilot

Leave `CONVERSATION_PILOT_CODE` unset to keep live replies off. The simulator makes no model requests in scripted mode.

1. For a trusted Netlify deployment, confirm that Netlify AI Gateway is available and that its usage charges are acceptable. In the project's Netlify environment variables, set `CONVERSATION_PILOT_CODE` to a new random secret of at least 16 characters, scoped to Functions and only the intended deploy context. Never put it in Git, a URL, a build log or the public HTML. Avoid exposing it to untrusted preview builds.
2. Redeploy that context. The function uses Netlify's injected gateway key, gateway URL and OpenAI-compatible base URL. A conflicting OpenAI base URL disables the pilot. Review the deploy log for the rate-limit rule.
3. Enter the code in Settings under Private AI pilot. Saving checks the code without calling a model. A successful check enables live replies for this page session. Refreshing or selecting Turn off AI returns to scripted mode. Rotate or remove the server variable and redeploy to revoke access.
4. An enabled turn sends the fictional scene, pressure, active dialogue and new line to Netlify and OpenAI. Leave out personal details. Audio, discarded branches, practice cards and coach settings are excluded. The function requests no stored completion and does not log prompts. Provider processing policies still apply.

The function requests one short reply with `gpt-5.4-mini` per enabled turn. It caps input length, uses 180 output tokens for dialogue and 360 for optional coaching and declares a limit of 12 requests per minute per IP and domain, including code checks. This is a shared-code pilot. Limits do not guarantee a spending ceiling. Monitor usage in Netlify. The older guided flow offers scripted practice on failure.

## Preview checklist

Try an apology followed by a no, a wrong paraphrase corrected on replay, a child still upset after a limit, and a mentor piling on concerns. Check both roles where offered. Rewind, choose a path, finish and reload. Confirm only the chosen story event continues. On an actual phone test microphone denial, clip playback and deletion. Check narrow widths, keyboard focus, light and dark themes. Live AI requires an explicitly enabled test deployment.

## Personal practice and pressure

Prepare and Reflect use the same rehearsal engine with different optional prompts. Private prep notes stay on the scene in memory. Keep the explicit field lists in the browser and function when adding new fields. Only the opening, public scene description, roles, pressure, selected dialogue and current line belong in a live turn. Personal practice suppresses grades even when a player uses them for fictional scenes. Stop feedback updates the saved preference.

Crucible adds authored pushback chosen from the current path. To test it, try asking two questions in a row, rewind, then try repairing instead. Pause to reduce pressure. Test the coach independently by changing its tone during review and checking that the practice card draft survives.

This or That runs locally even with the pilot enabled. Each entry in quick.js has two choices with two continuations each, followed by a fresh situation for speaking aloud without recording.
