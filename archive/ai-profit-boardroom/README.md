# AI Profit Boardroom

A premium black-and-gold interactive AI learning web app built with plain HTML, CSS and JavaScript. No build step or dependencies required.

## Run it

Open `index.html` directly in a browser, or serve the folder locally for reliable `localStorage` persistence:

```bash
python -m http.server 8765
# then visit http://localhost:8765
```

## What's inside

| Arena | Details |
| --- | --- |
| Knowledge Quiz | 30 questions across Beginner, Intermediate and Advanced tiers. Instant correct/incorrect feedback with explanations, scoring, review screen and perfect-score bonus. |
| Coding Challenges | 6 JavaScript missions with real test-case execution, hints, solutions explanations and first-solve XP. |
| Tool Identifier | 5-round game across 12 AI tools with descriptions, facts and a perfect-round bonus, plus a browsable tool library. |
| Prompt Lab | 5 real-world briefs, keyword-based rubric evaluation with per-criterion breakdown and a model answer. |
| Daily Tracks | 7-day curriculum with progressive unlocking. Tasks auto-complete from your activity or can be checked manually. |
| Achievements | 10 badges with live unlock conditions and point rewards. |
| Leaderboard | 8 sample players plus you, with podium and full rankings. |

## Progress

Everything (points, level, streak, badges, completed tasks, best scores and activity) is saved in `localStorage` under `aiProfitBoardroom_v1`. Click your avatar/name in the header to change your display name.

## Files

```
index.html        App structure and all views
css/styles.css    Premium responsive black-and-gold theme
js/data.js        Quiz, challenges, tools, prompts, tracks, badges, players
js/app.js         State, localStorage, game logic and rendering
```
