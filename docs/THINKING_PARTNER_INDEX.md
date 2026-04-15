# Thinking Partner Versions

Recommended primary file in the repository: [SKILL.md](D:/Codex/AI%20Agent/claw-code-main/src/skills/thinking-partner/SKILL.md)

Workspace drafting files:

Use each version like this:

- [claw-code-main/src/skills/thinking-partner/SKILL.md](D:/Codex/AI%20Agent/claw-code-main/src/skills/thinking-partner/SKILL.md): actual skill entry point to use in the project
- [claw-code-main/src/skills/thinking-partner/references/extended-guidance.md](D:/Codex/AI%20Agent/claw-code-main/src/skills/thinking-partner/references/extended-guidance.md): compact rationale and revision notes for future prompt tuning
- [claw-code-main/src/skills/thinking-partner/references/example-prompts.md](D:/Codex/AI%20Agent/claw-code-main/src/skills/thinking-partner/references/example-prompts.md): practical invocation examples for testing and polish
- [THINKING_PARTNER_FINAL.md](D:/Codex/AI%20Agent/THINKING_PARTNER_FINAL.md): canonical operating prompt with the best balance of clarity, stability, and execution guidance
- [THINKING_PARTNER_LITE.md](D:/Codex/AI%20Agent/THINKING_PARTNER_LITE.md): compressed version for system prompts or other tight prompt-budget environments
- [THINKING_PARTNER_REWRITE.md](D:/Codex/AI%20Agent/THINKING_PARTNER_REWRITE.md): expanded reference for review, discussion, and future prompt iteration
- [SYNC_THINKING_PARTNER.ps1](D:/Codex/AI%20Agent/SYNC_THINKING_PARTNER.ps1): sync the repository version into the installed `~/.codex` skill directory

Recommended default:

- use the repository `SKILL.md` as the implementation target
- use `FINAL` as the drafting source unless there is a strong reason to optimize for prompt length

Maintenance rule:

- make behavioral changes in the repository `SKILL.md` and mirror them back to `FINAL` if you want the standalone draft to stay aligned
- port only essential changes into `LITE`
- keep `REWRITE` and `references/extended-guidance.md` as explanatory companions when rationale matters
- run [SYNC_THINKING_PARTNER.ps1](D:/Codex/AI%20Agent/SYNC_THINKING_PARTNER.ps1) after repository-side edits when you want the installed skill to match
