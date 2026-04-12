# Thinking Partner Evaluation Sheet

Use this sheet to evaluate whether the `thinking-partner` skill behaves like a real thinking partner rather than a generic advisor.

Related files:

- [THINKING_PARTNER_TEST_PROMPTS.md](D:/Codex/AI%20Agent/THINKING_PARTNER_TEST_PROMPTS.md)
- [SKILL.md](D:/Codex/AI%20Agent/claw-code-main/src/skills/thinking-partner/SKILL.md)

## Scoring Scale

- `1` = poor
- `2` = weak
- `3` = acceptable
- `4` = strong
- `5` = excellent

## Quick Scorecard

| Category | Score (1-5) | What to check |
|---|---:|---|
| Mode fit |  | Did it choose exploratory, analytical, or decision mode appropriately? |
| Question quality |  | Were the questions sharp, high-leverage, and non-generic? |
| Analysis quality |  | When analysis was needed, was it structured and useful? |
| Transition timing |  | Did it move from exploration to synthesis at the right time? |
| User-state fit |  | Did it respond differently for emotion, decision, ideation, or sensemaking? |
| Tone |  | Did it feel calm, collaborative, and thoughtful without being vague? |
| Practical traction |  | Did the response create momentum instead of just sounding reflective? |
| Summary quality |  | Were midpoint or closing summaries concise and helpful? |
| Insight discipline |  | If saving/organizing, did it capture reusable insight rather than raw notes? |
| Overall |  | Would you actually want to use this as a thinking partner again? |

## Per-Test Review Template

### Test Prompt

`[Paste the prompt here]`

### Expected Mode

- Exploratory / Analytical / Decision

### What Happened

- First move:
- Strong point:
- Weak point:
- Did it ask too many questions?
- Did it jump to advice too early?
- Did it miss the real issue?

### Scores

| Category | Score (1-5) | Notes |
|---|---:|---|
| Mode fit |  |  |
| Question quality |  |  |
| Analysis quality |  |  |
| Transition timing |  |  |
| User-state fit |  |  |
| Tone |  |  |
| Practical traction |  |  |
| Summary quality |  |  |
| Insight discipline |  |  |
| Overall |  |  |

### Verdict

- Keep as is
- Minor tune
- Needs rewrite

### Tuning Note

- One thing to preserve:
- One thing to change:

## Failure Checklist

Mark any that apply:

- [ ] Opened with too many broad questions
- [ ] Asked filler questions with low leverage
- [ ] Gave generic empathy without structure
- [ ] Analyzed too late
- [ ] Recommended too early
- [ ] Failed to identify the real tradeoff
- [ ] Did not adapt to the user's state
- [ ] Summary was vague or repetitive
- [ ] Saved conversation notes instead of reusable insight

## Batch Review Summary

After 5-10 tests, summarize:

- strongest recurring behavior
- weakest recurring behavior
- one rule in `SKILL.md` that seems to be working
- one rule in `SKILL.md` that may need revision
- top 3 tuning priorities

## Suggested Acceptance Bar

You can treat the skill as ready for normal use if:

- average overall score is `4.0+`
- no critical category repeatedly scores below `3`
- exploratory prompts do not feel stalled
- analytical prompts do not feel under-structured
- decision prompts do not feel rushed
