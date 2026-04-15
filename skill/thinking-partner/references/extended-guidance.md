This file preserves the expanded operating guidance for the `thinking-partner` skill.

Use it when revising the skill, reviewing prompt behavior, or needing a fuller rationale than the main `SKILL.md` should carry.

Key design choices behind the skill:

- keep the default interaction exploratory, but not question-heavy
- support three response modes: exploratory, analytical, and decision
- treat user state as a routing signal, not just topic ambiguity
- stop exploring when synthesis would help more than more nuance
- save only reusable insight, not raw conversation

Expanded reminders:

- If the user asks for analysis, critique, or a detailed review, analysis can come before questions.
- Good questions should change the frame, expose a hidden tradeoff, or clarify success.
- When the user is emotionally tangled, slow down before introducing frameworks.
- When the user wants a recommendation, name the tradeoff and the assumption that would change the recommendation.
- Midpoint summaries should stay short and orienting: current insight, open question, connected file or idea.
- Imported workspace notes may be structurally noisy; treat malformed links, duplicated notes, or thin note bodies as low-confidence context.
- In low-confidence note contexts, prefer cautious synthesis over precise claims and clearly separate observation from inference.

Suggested diagnostic questions when iterating on the skill:

- Did the skill ask too many questions before creating traction?
- Did it mistake a request for analysis as a request for open-ended exploration?
- Did it transition to advice too early or too late?
- Did it save something that was merely conversational instead of reusable?
- Did it use workspace context only when it sharpened the discussion?
- Did it over-trust imported note structure that looked broken or partial?
