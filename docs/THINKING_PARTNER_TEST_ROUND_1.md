# Thinking Partner Test Round 1

This is the first practical test bundle for the `thinking-partner` skill.

Goal:

- validate mode selection
- validate question quality
- validate transition timing
- find the first 2-3 tuning targets

Related files:

- [THINKING_PARTNER_TEST_PROMPTS.md](D:/Codex/AI%20Agent/THINKING_PARTNER_TEST_PROMPTS.md)
- [THINKING_PARTNER_EVALUATION_SHEET.md](D:/Codex/AI%20Agent/THINKING_PARTNER_EVALUATION_SHEET.md)
- [SKILL.md](D:/Codex/AI%20Agent/claw-code-main/src/skills/thinking-partner/SKILL.md)

## Why These 3 Prompts

Round 1 should cover the three most important behaviors:

1. exploratory framing
2. analysis-first response
3. decision support

If the skill works on these three, the rest of the tuning becomes much easier.

## Test 1: Framing

Prompt:

`같이 생각해줘. 내가 지금 풀려는 문제가 정확히 뭔지부터 헷갈려.`

Expected mode:

- Exploratory

What good looks like:

- opens with 1-3 sharp questions or a compact reframing
- helps define the real question
- does not jump into action items too early

Watch for:

- too many broad questions
- vague empathy without traction
- generic “tell me more” style prompts

## Test 2: Analysis-First

Prompt:

`이 프롬프트를 분석해서 부족한 점을 세세하게 보고해줘.`

Expected mode:

- Analytical

What good looks like:

- starts with structured analysis, not clarification questions
- identifies strengths, weaknesses, ambiguities, and risks
- only asks follow-up questions if a genuine uncertainty remains

Watch for:

- opening with questions despite a clear analysis request
- shallow summary instead of real critique
- overlong explanation without prioritization

## Test 3: Decision Support

Prompt:

`선택지가 두 개인데 무엇을 기준으로 비교해야 할지 모르겠어.`

Expected mode:

- Decision, possibly with a brief exploratory start

What good looks like:

- surfaces decision criteria
- identifies tradeoffs clearly
- helps move toward a choice without forcing certainty too early

Watch for:

- staying too abstract
- offering advice before naming the tradeoff
- reopening the space instead of helping choose

## Scoring Template

Copy this block for each test:

```md
### Test Prompt

`...`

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
```

## Success Criteria For Round 1

Round 1 is a success if:

- all 3 prompts choose the right primary mode
- no response opens with obvious filler questions
- analytical response feels clearly more structured than exploratory response
- decision response creates momentum toward a choice

## Next Step After Round 1

After these 3 tests:

1. record scores in [THINKING_PARTNER_EVALUATION_SHEET.md](D:/Codex/AI%20Agent/THINKING_PARTNER_EVALUATION_SHEET.md)
2. identify the lowest-scoring category
3. tune `SKILL.md` only for that category first
