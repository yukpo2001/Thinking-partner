# Thinking-partner

`Thinking-partner` is a Korean-first thinking partner skill for reflective conversations, problem framing, decision support, and structured sensemaking.

It is designed to help a user think before rushing into a solution.

## What It Does

- helps clarify fuzzy problems
- supports exploratory, analytical, and decision-focused conversations
- encourages high-leverage questions instead of generic prompting
- supports midpoint summaries, clean transitions to synthesis, and reusable insight capture

## Repository Layout

- `skill/thinking-partner/`: the installable skill package
- `docs/`: technical spec, user guide, operations notes, test plans, and evaluation artifacts

## Core Files

- `skill/thinking-partner/SKILL.md`
- `skill/thinking-partner/agents/openai.yaml`
- `skill/thinking-partner/references/example-prompts.md`
- `docs/THINKING_PARTNER_TECH_SPEC.md`
- `docs/THINKING_PARTNER_USER_GUIDE.md`

## Install

Copy the contents of `skill/thinking-partner/` into your Codex skills directory:

```text
~/.codex/skills/thinking-partner/
```

On this workspace, the helper sync script is:

```powershell
& "D:\Codex\AI Agent\SYNC_THINKING_PARTNER.ps1"
```

## Verification

After installation, verify the runtime can see the skill with:

```powershell
/skills list
```

The expected result is that `thinking-partner` appears under the user skills section.

## Status

This repository package includes:

- runtime installation artifacts
- technical and user-facing documentation
- round-based test prompts
- evaluation sheets and sample evaluations
- go-live checklist
