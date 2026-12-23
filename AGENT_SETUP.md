# GitHub AI agents for 旅する47

This repository defines a small, safety-bounded Copilot agent team.

## Repository instructions and agents

- `.github/copilot-instructions.md`: mandatory project-wide rules.
- `.github/agents/qa-analyst.agent.md`: read-only QA investigation.
- `.github/agents/bug-fixer.agent.md`: narrowly scoped fixes on a branch; PR only.
- `.github/agents/code-reviewer.agent.md`: independent read-only PR review.
- `.github/agents/release-auditor.agent.md`: read-only release/deployment verification.
- `.github/pull_request_template.md`: required evidence and safety checklist.

After these files are merged into the default branch, refresh the repository's Copilot Agents interface. Repository custom agents are selected from the agent picker. Copilot cloud agent/custom agent availability depends on the account's Copilot plan and repository settings.

## Recommended operating procedure

1. Run the deterministic Daily Browser QA workflow.
2. Use **qa-analyst** to classify failures and provide evidence.
3. Create a bounded Issue from the findings.
4. Assign implementation to **bug-fixer** only when the root cause and allowed scope are clear.
5. Use **code-reviewer** independently on the resulting PR.
6. Use **release-auditor** to verify CI, browser QA, commit SHA, and deployment.
7. A human reviews and merges. No agent may merge or deploy.

## GitHub Agentic Workflows (gh-aw)

GitHub Agentic Workflows can add AI reasoning to GitHub Actions. It is separate from the repository's existing deterministic Playwright workflow. Keep syntax checks, browser automation, and deployment checks deterministic; use an agentic workflow for log interpretation, issue triage, and reporting.

Before enabling an agentic workflow:

1. Confirm the repository owner has access to the selected AI engine and its billing/usage terms.
2. Install the official GitHub CLI extension: `gh extension install github/gh-aw`.
3. Authenticate the chosen engine using GitHub's documented method. Do not put tokens in files, commits, issue comments, or workflow YAML. Configure required credentials only through GitHub's repository Actions secrets or supported organization billing.
4. Create a Markdown workflow under `.github/workflows/`, review every trigger, permission, tool, network access, and safe output.
5. Compile it using `gh aw compile` and commit both the Markdown source and generated `.lock.yml`.
6. Review the generated lock file and security settings before merging.
7. Start with read-only analysis and issue reporting. Do not grant automatic code writes, direct pushes, auto-merge, release, or deployment permissions.

The agentic workflow has deliberately not been enabled by this setup change. It requires an authenticated engine and a locally generated/validated lock file. Do not add a hand-written placeholder lock file.

## Security and data rules

All agents must follow `.github/copilot-instructions.md`. In particular:
- Use fresh, isolated browser contexts for tests.
- Never access, clear, reset, overwrite, or migrate real player saves.
- Never make speculative edits to game rules, balance, transport networks, timetables, fares, journey times, or large datasets.
- Never test or modify gambling/betting/wagering functionality.
- Never expose secrets or personal data.
- Keep all changes on branches and submit PRs for human review.
