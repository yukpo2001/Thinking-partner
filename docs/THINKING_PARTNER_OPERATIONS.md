# Thinking Partner Operations

## Install Summary

Repository skill source:

- `D:\Codex\AI Agent\claw-code-main\src\skills\thinking-partner\SKILL.md`

Installed runtime skill:

- `C:\Users\yukpo\.codex\skills\thinking-partner\SKILL.md`

Sync command:

```powershell
& "D:\Codex\AI Agent\SYNC_THINKING_PARTNER.ps1"
```

## Runtime Prerequisites

The local runtime check required:

- `rustup` / `cargo`
- Visual Studio Build Tools 2022
- C++ workload (`Microsoft.VisualStudio.Workload.VCTools`)

Installed during this setup:

- `Rustlang.Rustup`
- `Microsoft.VisualStudio.2022.BuildTools`

## Verification Command

From:

- `D:\Codex\AI Agent\claw-code-main\rust`

Run:

```powershell
cmd /c 'call "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat" && set "CARGO_TARGET_DIR=D:\Codex\AI Agent\claw-code-main\rust\.cargo-target" && C:\Users\yukpo\.cargo\bin\cargo.exe run -p rusty-claude-cli -- /skills list'
```

## Verified Result

The runtime listed:

- `User (~/.codex):`
- `thinking-partner`

This confirms the installed skill is discoverable by the Rust CLI.

## Maintenance Flow

1. Edit the repository source under `claw-code-main/src/skills/thinking-partner/`
2. Run `SYNC_THINKING_PARTNER.ps1`
3. Re-run `/skills list` verification if you changed frontmatter, pathing, or packaging
