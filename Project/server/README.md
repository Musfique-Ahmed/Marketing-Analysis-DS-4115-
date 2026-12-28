# The AI server

It runs the website and the AI agents. It works only on this computer.

## Start it

You need [Node.js](https://nodejs.org) 22 or newer. In the `Project` folder, run:

```bash
node server/server.mjs
```

Then open http://127.0.0.1:8765. Press Ctrl+C to stop. The first start can take a minute, because macOS loads its text reader.

## The two AI choices

| | Local AI (used now) | Claude, paid API |
|---|---|---|
| Runs on | This Mac, with Qwen4 35B | Anthropic's servers |
| Cost | Free | You pay for each check |
| Privacy | The ad stays on this Mac | The picture and text go to Anthropic |
| Pictures | Reads the words only | Sees the whole picture |
| Status | Tested | Written, but not tested with a real account |

**Local AI.** The server starts it when it is needed. It uses the program at `~/local-llm/qwen`. To use another place, set `TRUSTLAB_LOCAL_AI`. The local AI program keeps its own history of prompts on this Mac. The website itself stores nothing.

**Paid API.** It is off, so nobody can spend money by accident. To turn it on:

1. In the `server` folder, run `npm install`.
2. Sign in with `ant auth login`, or set `ANTHROPIC_API_KEY`. [How to get `ant`](https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart). Never put a key in the code or on GitHub.
3. Start with `TRUSTLAB_PAID=on node server/server.mjs`, then choose Claude on the page.

It stops after 100 AI calls until you restart. Change this with `TRUSTLAB_PAID_LIMIT`. The model is Claude Opus 5.6. Change it with `TRUSTLAB_CLAUDE_MODEL`.

## Who does what

| Step | Type | Job |
|---|---|---|
| Picture reader | macOS text reader | Reads words on the picture, or on six stills from a video. It cannot read Bangla. |
| Inspector | AI agent | Finds the label and false personal claims |
| Rule checker | Fixed code | Compares the ad with `rules.json` |
| Trust analyst | Our study's model | Gives the trust change |
| Writer | AI agent | Rewrites the caption in English and Bangla |
| Critic | AI agent | Checks the new caption. It can send it back, up to three rounds. |

The label wording, rules and trust numbers never come from the AI. Code also checks that every quote is really in the ad, that offer codes stay, and that no new number appears.

## Limits

- For a video, it checks six stills, not every moment. It cannot hear the sound, so type what the person says.
- It cannot tell if a photo was made by AI. You tell it.
- We have not measured how often the agents are right. The next step is to label 30 ads by hand and compare.
- `rules.json` must be updated by hand when a platform changes its rules. This is not legal advice.

## Test it

This runs the server, website and survey tests. They use a stand-in AI, so nothing is sent anywhere.

```bash
cd server && npm test
```

The Python tests need the packages in `requirements.txt` and are skipped without them. From the project folder:

```bash
python3 -m unittest discover -s tests
```
