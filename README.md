# Laviya Connect

Laviya Connect is the public interface of [Laviya](https://laviya.app). It holds everything you need to connect
AI agents, IDEs and mobile apps to your Laviya workspace:

| What | For | Where |
|---|---|---|
| **Remote MCP server** | Claude, ChatGPT, Copilot and any MCP client: sign in with OAuth, no install | `https://api.laviya.app/api/mcp` ([`mcp-remote/`](mcp-remote/)) |
| **Local MCP server** (`laviya-mcp-server`) | Coding agents that run Laviya tasks on your machine (Claude Code, Codex, Cursor, VS Code, Antigravity) | [`mcp/`](mcp/) |
| **Agent skills** | Step-by-step rules for Claude Code: orchestration, delivery cycle, PRD intake | [`claude/`](claude/), [`mcp/examples/claude/`](mcp/examples/claude/) |
| **Cursor rules** | The same orchestration rules for Cursor | [`cursor/`](cursor/) |
| **Prompt assets** (`laviya-agent-skills` on npm) | Shared prompts and schemas for building your own integration | [`core/`](core/) |
| **Laviya Bug Reporter** | Android, iOS and React Native SDK: testers shake the device to file a Bug task | [`packages/`](packages/) |

## Quick start

### Connect an AI assistant (remote MCP)

Add the remote server and sign in to Laviya when asked. Tools work with your own permissions in the workspace you choose.

```bash
claude mcp add --transport http laviya https://api.laviya.app/api/mcp
```

In other clients, add `https://api.laviya.app/api/mcp` as a remote (streamable HTTP) MCP server.

### Run Laviya tasks with a coding agent (local MCP)

Requires Node.js 20.11+ and a `LAVIYA_API_KEY`.

```bash
npm install -g laviya-mcp-server
```

Client setup (Claude Code, Codex, VS Code, Cursor, Antigravity) and project configuration (`.laviya/project.json`):
[docs/InstallationAndUsage.md](docs/InstallationAndUsage.md).

### Install the Claude Code skills

Claude Code loads a skill only from a `skills` folder, one folder per skill, with the file named `SKILL.md`.

| Skill | What it does | Source file |
|---|---|---|
| `laviya-orchestrator` | Picks up and runs assigned work through the local MCP server | `mcp/examples/claude/SKILL.md` |
| `laviya-delivery-cycle` | Checks a work list, creates tasks, reports Ready for deploy | `claude/laviya-delivery-cycle/SKILL.md` |
| `laviya-prd-intake` | Turns a PRD into epics, stories, tasks, sprints and test cases ([example PRD](docs/examples/prd-order-export.md)) | `claude/laviya-prd-intake/SKILL.md` |

macOS / Linux, from the repository root:

```bash
mkdir -p ~/.claude/skills/laviya-orchestrator ~/.claude/skills/laviya-delivery-cycle ~/.claude/skills/laviya-prd-intake
cp mcp/examples/claude/SKILL.md ~/.claude/skills/laviya-orchestrator/SKILL.md
cp claude/laviya-delivery-cycle/SKILL.md ~/.claude/skills/laviya-delivery-cycle/SKILL.md
cp claude/laviya-prd-intake/SKILL.md ~/.claude/skills/laviya-prd-intake/SKILL.md
```

Windows (PowerShell), from the repository root:

```powershell
New-Item -ItemType Directory -Force "$HOME\.claude\skills\laviya-orchestrator", "$HOME\.claude\skills\laviya-delivery-cycle", "$HOME\.claude\skills\laviya-prd-intake" | Out-Null
Copy-Item mcp\examples\claude\SKILL.md "$HOME\.claude\skills\laviya-orchestrator\SKILL.md"
Copy-Item claude\laviya-delivery-cycle\SKILL.md "$HOME\.claude\skills\laviya-delivery-cycle\SKILL.md"
Copy-Item claude\laviya-prd-intake\SKILL.md "$HOME\.claude\skills\laviya-prd-intake\SKILL.md"
```

For one project only, copy to `<project>/.claude/skills/<skill>/SKILL.md` instead. Start a new Claude Code session
and run `/skills` to check that all three are listed. Copy again after updating this repository. The MCP tools also
work without the skills; the skills add the step-by-step rules.

### Add the Bug Reporter to a mobile app

Testers shake the device (or the app calls `show()`) to turn what they see into a Bug task: annotated screenshot,
device and app details, recent events, errors, failed requests and logs.

| Platform | Current | Package |
|---|---|---|
| Android (Kotlin, minSdk 26) | 0.3.0 | [`packages/android/`](packages/android/) |
| iOS (Swift, iOS 15+) | 0.3.0 | [`packages/ios/`](packages/ios/) |
| React Native (0.80+, New Architecture) | 0.3.0 | [`packages/react-native/`](packages/react-native/) |

Compatibility and release notes: [packages/README.md](packages/README.md).

## Use the prompt assets in your own tooling

```bash
npm install laviya-agent-skills
```

```js
import { assets, resolveAssetPath } from "laviya-agent-skills";
import { readFileSync } from "node:fs";

const cursorRule = readFileSync(assets.cursorRule, "utf8");
const orchestratorPrompt = readFileSync(resolveAssetPath("orchestratorSystemPrompt"), "utf8");
```

## MCP tools

All tools return the Laviya API envelope as JSON text: `{ HasFailed, Messages, Data }`.

| Area | Tools |
|---|---|
| Tasks | `laviya_list_tasks`, `laviya_get_task`, `laviya_create_tasks`, `laviya_update_task_title`, `laviya_update_task_description`, `laviya_assign_task`, `laviya_add_task_comment`, `laviya_upload_task_file`, `laviya_add_task_effort` |
| Links and tags | `laviya_list_task_links`, `laviya_add_task_link`, `laviya_remove_task_link`, `laviya_list_tags`, `laviya_update_task_tags` |
| Planning | `laviya_list_projects`, `laviya_list_sprints`, `laviya_create_sprint`, `laviya_assign_tasks_to_sprint`, `laviya_list_progress_payments`, `laviya_assign_tasks_to_progress_payment` |
| Test cases | `laviya_list_test_cases`, `laviya_create_test_cases`, `laviya_report_test_result` |
| Wikis | `laviya_list_wikis`, `laviya_get_wiki`, `laviya_create_wiki`, `laviya_update_wiki` |
| AI work tracking | `laviya_start_task_work`, `laviya_complete_task_work`, `laviya_report_token_usage` |
| Orchestration (local server) | `laviya_get_my_work`, `laviya_start_execution`, `laviya_complete_execution`, `laviya_start_delivery_run`, `laviya_feed_task`, `laviya_get_local_work_status`, `laviya_cancel_local_work` |
| Help | `laviya_help`, `laviya_diagnostics` |

Work items may carry an `ExecutionPolicy`. Analysis and review policies are read-only: agents must not change code,
and enforced policies require truthful `executionEvidence` on completion.

## Repository layout

```text
laviya-connect/
  mcp/            local MCP server (laviya-mcp-server): source, examples, README
  mcp-remote/     MCP Registry entry for the remote server
  claude/         Claude Code skills
  cursor/         Cursor rules
  core/           shared prompts and schemas (laviya-agent-skills on npm)
  packages/       Laviya Bug Reporter SDK releases
  docs/           guides and examples
```

## Documentation

- Installation and client setup: [docs/InstallationAndUsage.md](docs/InstallationAndUsage.md)
- Local MCP server architecture: [mcp/README.md](mcp/README.md)
- Developer setup: [docs/Setup.md](docs/Setup.md)
- Publishing to npm and the MCP Registry: [docs/MCPServerPublish.md](docs/MCPServerPublish.md)

## Developing

```bash
cd mcp
npm install
npm run typecheck
npm run build
npm run dev   # needs LAVIYA_API_KEY
```

The npm package names (`laviya-agent-skills`, `laviya-mcp-server`) and the MCP Registry name
(`io.github.kartegagithub/laviya`) stay as they are, so existing installs keep working.
