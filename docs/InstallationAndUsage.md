# End-User Installation and Usage Guide

This guide is for users who want to install and use `laviya-mcp-server`.

## 1. Prerequisites

- Node.js `>= 20.11.0`
- npm `>= 10`
- A valid `LAVIYA_API_KEY`

## 2. Install the Package

```bash
npm install -g laviya-mcp-server
```

Update:

```bash
npm update -g laviya-mcp-server
```

Uninstall:

```bash
npm uninstall -g laviya-mcp-server
```

## 3. Configure Environment Variables

Required:

- `LAVIYA_API_KEY`

Optional:

- `LAVIYA_BASE_URL`
- `LAVIYA_AGENT_UID`
- `LAVIYA_LOG_LEVEL`
- `LAVIYA_GLOBAL_CONFIG_PATH` (readable path override for global config file)

PowerShell:

```powershell
$env:LAVIYA_API_KEY = "your-api-key"
$env:LAVIYA_BASE_URL = "https://api.laviya.app"
$env:LAVIYA_LOG_LEVEL = "info"
```

Bash:

```bash
export LAVIYA_API_KEY="your-api-key"
export LAVIYA_BASE_URL="https://api.laviya.app"
export LAVIYA_LOG_LEVEL="info"
```

## 4. Global Runtime Configuration

The runtime automatically reads:

- Windows: `%USERPROFILE%\.laviya\config\global.json`
- macOS/Linux: `~/.laviya/config/global.json`

Example:

```json
{
  "baseUrl": "https://api.laviya.app",
  "defaultPollIntervalSeconds": 15,
  "defaultLeaseRefreshSeconds": 30,
  "requestTimeoutSeconds": 30,
  "logLevel": "info",
  "auth": {
    "mode": "apiKeyAndBearer",
    "headerName": "X-API-Key",
    "sendBearerToken": true
  },
  "retry": {
    "maxAttempts": 3,
    "baseDelayMs": 500,
    "maxDelayMs": 5000,
    "jitter": true,
    "retryOnHttpStatus": [408, 409, 425, 429, 500, 502, 503, 504]
  },
  "completion": {
    "includeTokenUsage": true
  }
}
```

## 5. Project Configuration

Each repository should provide one of these files at or above the working directory:

- `.laviya/project.json` (recommended)
- `.laviya.json`

Minimal `project.json`:

```json
{
  "projectId": 1204,
  "agentProfile": "backend-implementer",
  "pollMode": "pull"
}
```

## 6. MCP Client Integration

`laviya-mcp-server` runs as a stdio MCP server.  
Your MCP client should launch `node` with the package entrypoint (`dist/index.js`).

Find global npm path:

```bash
npm root -g
```

Then configure your MCP client (example):

```json
{
  "servers": {
    "laviya": {
      "command": "node",
      "args": [
        "C:/Users/<user>/AppData/Roaming/npm/node_modules/laviya-mcp-server/dist/index.js"
      ],
      "env": {
        "LAVIYA_API_KEY": "${env:LAVIYA_API_KEY}",
        "LAVIYA_LOG_LEVEL": "info"
      }
    }
  }
}
```

If an optional environment variable (for example `LAVIYA_BASE_URL` or `LAVIYA_AGENT_UID`) is not set on your machine, omit it from the MCP `env` block or provide a concrete value.
If your runtime cannot access `%USERPROFILE%` / home directory (sandboxed environments), set `LAVIYA_GLOBAL_CONFIG_PATH` to a readable JSON file path.
If `LAVIYA_AGENT_UID` is set, it is used as the initial agent context; runtime then follows the latest `AIAgentUID` returned by API responses automatically.

Reference example: `mcp/examples/vscode/mcp.json`

## 7. Client-Specific MCP Setup

### 7.1 Codex CLI

Add the MCP server with `codex mcp add`:

```bash
codex mcp add laviya \
  --env LAVIYA_API_KEY=your-api-key \
  --env LAVIYA_BASE_URL=https://api.laviya.app \
  --env LAVIYA_LOG_LEVEL=info \
  -- npx -y laviya-mcp-server@0.1.22
```

Verify registration:

```bash
codex mcp list
codex mcp get laviya
```

Calling MCP tools from Codex chat:

- Be explicit that you want an MCP tool call.
- Do not send only the tool name, because plain text like `laviya_get_my_work` may be interpreted as normal chat text.

Example prompts:

- Important: MCP tool input is not raw HTTP body. Do not send `{"Data": {...}}` to MCP tools.
- For `laviya_complete_execution`, send `{ "payload": { ... } }` with `taskID`, `aiAgentFlowRunID`, `aiAgentTaskExecutionID`, and `finalOutput`. For `laviya_report_token_usage`, use the same wrapper and camelCase tool-schema keys.

```text
Call MCP tool laviya_get_my_work with {} and return raw JSON.
```

```text
Call MCP tool laviya_get_my_work with {"includeFileBytes": false, "previousLogsLimit": 20, "output": {"minify": true, "omitFields": ["Data.PreviousWorks.Logs"]}}.
```

```text
Call MCP tool laviya_start_execution with {"runId": 1234, "taskId": 5678}.
```

```text
Call MCP tool laviya_feed_task with {"payload":{"taskID":5678}}.
```

```text
Call MCP tool laviya_get_local_work_status with {"runId":1234}.
```

```text
Call MCP tool laviya_cancel_local_work with {"payload":{"runID":1234,"reason":"Operator cancelled run"}}.
```

```text
Call MCP tool laviya_add_task_comment with {"payload":{"taskID":5678,"description":"Implemented the requested backend change, added tests, and verified the comment flow."}}.
```

```text
Call MCP tool laviya_start_task_work with {"payload":{"taskID":1234}}.
```

```text
Call MCP tool laviya_complete_task_work with {"payload":{"taskID":1234,"sessionID":77,"comment":"Added the export endpoint and tests; all tests pass."}}.
```

```text
Call MCP tool laviya_list_projects with {"search":"mobile"}.
```

```text
Call MCP tool laviya_create_tasks with {"payload":{"approvedByUser":true,"projectID":3,"tasks":[{"referenceID":"api","title":"Add export endpoint","priority":2,"complexity":2,"estimatedEffortHours":4},{"referenceID":"api-tests","title":"Cover export endpoint with tests","parentReferenceID":"api"}]}}.
```

```text
Call MCP tool laviya_complete_execution with {"payload":{"taskID":5678,"aiAgentFlowRunID":1234,"aiAgentTaskExecutionID":9012,"requestKey":"8b42b153-4767-401f-974d-f81f6700f54a","agentType":"codex","finalOutput":"<LAVIYA_RESULT>{\"contractVersion\":\"1.0\",\"outputType\":\"implementation_result\",\"agentReportedStatus\":\"completed\",\"payload\":{\"summary\":\"Implemented backend change.\",\"changedFiles\":[{\"path\":\"src/services/example.ts\",\"change\":\"Implemented validation.\"}],\"tests\":{\"executed\":true,\"passed\":true,\"details\":\"Tests passed.\"},\"remainingIssues\":[]},\"attachments\":[],\"agentNotes\":[]}</LAVIYA_RESULT>"}}.
```

```text
The `finalOutput` canonical result must match the work item's `ExpectedOutputType`. Do not send `executionSummaryObject`, `isFailed`, or domain routing fields.
```

```text
Call MCP tool laviya_report_token_usage with {"payload":{"taskID":5678,"aiAgentFlowRunID":1234,"aiAgentTaskExecutionID":9012,"tokenUsages":[{"model":"gpt-4.1-mini","inputTokens":220,"outputTokens":80,"totalTokens":300}]}}.
```

```text
Read MCP resource laviya://prompts/orchestrator.system.md and return the text.
```

```text
Call MCP prompt laviya_orchestrator_system_prompt and return the prompt messages.
```

If your Codex sandbox blocks `npx` with a home-directory error, register a direct Node command instead:

```bash
codex mcp remove laviya
codex mcp add laviya -- "C:/Program Files/nodejs/node.exe" "C:/Users/<user>/AppData/Roaming/npm/node_modules/laviya-mcp-server/dist/index.js"
```

Equivalent `~/.codex/config.toml` shape:

```toml
[mcp_servers.laviya]
command = "npx"
args = ["-y", "laviya-mcp-server@0.1.22"]

[mcp_servers.laviya.env]
LAVIYA_API_KEY = "your-api-key"
LAVIYA_BASE_URL = "https://api.laviya.app"
LAVIYA_LOG_LEVEL = "info"
```

### 7.2 VS Code

Use user-level MCP config at:

- Windows: `%APPDATA%\Code\User\mcp.json`

Example:

```json
{
  "servers": {
    "laviya-mcp-server": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "laviya-mcp-server@0.1.22"],
      "env": {
        "LAVIYA_API_KEY": "${env:LAVIYA_API_KEY}",
        "LAVIYA_BASE_URL": "https://api.laviya.app",
        "LAVIYA_LOG_LEVEL": "info"
      }
    }
  },
  "inputs": []
}
```

Reference example: `mcp/examples/vscode/mcp.json`

### 7.3 Antigravity (VS Code Extension)

Antigravity uses the same MCP server definition model as VS Code.  
Add the `laviya-mcp-server` entry in the same `mcp.json` file.
Do not include `"type": "stdio"` if your Antigravity schema rejects that field.

Recommended server block:

```json
{
  "command": "npx",
  "args": ["-y", "laviya-mcp-server@0.1.22"],
  "env": {
    "LAVIYA_API_KEY": "${env:LAVIYA_API_KEY}",
    "LAVIYA_BASE_URL": "https://api.laviya.app",
    "LAVIYA_LOG_LEVEL": "info"
  }
}
```

### 7.4 Claude

Register the same stdio MCP server in Claude MCP settings using `npx`:

```json
{
  "mcpServers": {
    "laviya": {
      "command": "npx",
      "args": ["-y", "laviya-mcp-server@0.1.22"],
      "env": {
        "LAVIYA_API_KEY": "your-api-key",
        "LAVIYA_BASE_URL": "https://api.laviya.app",
        "LAVIYA_LOG_LEVEL": "info"
      }
    }
  }
}
```

Then install the skills as described below.

#### Install the Claude Code skills

Claude Code loads a skill only from a `skills` folder, one folder per skill named after the skill, with the file named `SKILL.md`:

| Skill | Source file in this repository | Install to (personal, all projects) | Or (one project only) |
|---|---|---|---|
| `laviya-orchestrator` (orchestration runs) | `mcp/examples/claude/SKILL.md` | `~/.claude/skills/laviya-orchestrator/SKILL.md` | `<project>/.claude/skills/laviya-orchestrator/SKILL.md` |
| `laviya-delivery-cycle` (verify a work list, create tasks, report Ready for deploy) | `claude/laviya-delivery-cycle/SKILL.md` | `~/.claude/skills/laviya-delivery-cycle/SKILL.md` | `<project>/.claude/skills/laviya-delivery-cycle/SKILL.md` |
| `laviya-prd-intake` (turn a PRD into epics, stories, tasks, sprints and test cases; example PRD: `docs/examples/prd-order-export.md`) | `claude/laviya-prd-intake/SKILL.md` | `~/.claude/skills/laviya-prd-intake/SKILL.md` | `<project>/.claude/skills/laviya-prd-intake/SKILL.md` |

The paths in the second column are where the files live in this repository, not where Claude Code looks for them. A file in `~/.claude/laviya-delivery-cycle/` (without `skills`) or directly in `~/.claude/` is ignored.

Windows (PowerShell, from the repository root):

```powershell
New-Item -ItemType Directory -Force "$HOME\.claude\skills\laviya-orchestrator", "$HOME\.claude\skills\laviya-delivery-cycle", "$HOME\.claude\skills\laviya-prd-intake" | Out-Null
Copy-Item mcp\examples\claude\SKILL.md "$HOME\.claude\skills\laviya-orchestrator\SKILL.md"
Copy-Item claude\laviya-delivery-cycle\SKILL.md "$HOME\.claude\skills\laviya-delivery-cycle\SKILL.md"
Copy-Item claude\laviya-prd-intake\SKILL.md "$HOME\.claude\skills\laviya-prd-intake\SKILL.md"
```

macOS / Linux (from the repository root):

```bash
mkdir -p ~/.claude/skills/laviya-orchestrator ~/.claude/skills/laviya-delivery-cycle ~/.claude/skills/laviya-prd-intake
cp mcp/examples/claude/SKILL.md ~/.claude/skills/laviya-orchestrator/SKILL.md
cp claude/laviya-delivery-cycle/SKILL.md ~/.claude/skills/laviya-delivery-cycle/SKILL.md
cp claude/laviya-prd-intake/SKILL.md ~/.claude/skills/laviya-prd-intake/SKILL.md
```

Check: start a new Claude Code session and run `/skills`; `laviya-orchestrator`, `laviya-delivery-cycle` and `laviya-prd-intake` must be listed. Copy the files again after updating this repository. The Laviya MCP tools also work without the skills; the skills add the step-by-step rules.

## 8. Available MCP Tools

- `laviya_feed_task`
- `laviya_get_local_work_status`
- `laviya_cancel_local_work`
- `laviya_add_task_comment`
- `laviya_list_projects`
- `laviya_list_tasks`
- `laviya_create_tasks`
- `laviya_list_sprints`
- `laviya_create_sprint`
- `laviya_assign_tasks_to_sprint`
- `laviya_list_progress_payments`
- `laviya_assign_tasks_to_progress_payment`
- `laviya_list_task_links`
- `laviya_add_task_link`
- `laviya_remove_task_link`
- `laviya_list_tags`
- `laviya_update_task_tags`
- `laviya_update_task_title`
- `laviya_add_task_effort`
- `laviya_list_task_efforts`
- `laviya_update_task_effort`
- `laviya_remove_task_effort`
- `laviya_list_test_cases`
- `laviya_create_test_cases`
- `laviya_report_test_result`
- `laviya_list_wikis`
- `laviya_get_wiki`
- `laviya_create_wiki`
- `laviya_update_wiki`
- `laviya_start_task_work`
- `laviya_complete_task_work`
- `laviya_get_my_work`
- `laviya_start_execution`
- `laviya_complete_execution`
- `laviya_report_token_usage`

Typical lifecycle:

1. Optional local-direct bootstrap: call `laviya_feed_task` for flow-independent task feeding.
2. Optional monitoring/control: use `laviya_get_local_work_status` / `laviya_cancel_local_work`.
3. Optional self-managed delivery reporting: call `laviya_add_task_comment` when your own agent finishes work outside the orchestration lifecycle and only needs to publish its output to a task comment.
   Optional planning: call `laviya_create_tasks` with `approvedByUser: true` to turn a user-approved work list into tasks; the response maps each `referenceID` to the created `taskID` / `customTaskID`.
   Call `laviya_start_task_work` before working on such an item and `laviya_complete_task_work` with the `taskID`, `sessionID` and a completion `comment` when it is done: Laviya records the measured AI effort and moves it to Ready for deploy.
4. Call `laviya_get_my_work` to fetch work.
   - Read `Data.ExecutionPolicy` before taking any repository action.
   - `analysis` and `review` modes are read-only and must produce findings/handoff rather than implementation.
   - `Data.CustomTaskID` is the task key (for example `LVY-1234`); `Data.DesignReferences` lists the Figma and Visily links attached to the task (`Provider`, `LinkType`, `Url`, `EmbedUrl`, `Title`, `FigmaFileKey`, `FigmaNodeID`) and is omitted when there are none.
5. Call `laviya_start_execution` to begin execution.
6. Call `laviya_complete_execution` to finalize the task.
   - For enforced read-only policies, include truthful canonical `executionEvidence`.
7. Call `laviya_report_token_usage` only when measured token data is available.

Tool response format:

- All tools return raw Laviya API envelope JSON as text:
  - `HasFailed: boolean`
  - `Messages: [{ Code?, Message }]`
  - `Data: object | null`
- If `HasFailed=true`, treat as failed call.
- For `laviya_get_my_work`, `Data=null` means no eligible work currently.

Design references (Figma / Visily):

- When a task has Figma or Visily links (added in the task's Links panel or by the Laviya Figma plugin), `laviya_get_my_work` returns them in `Data.DesignReferences` and `laviya_start_task_work` returns them in `designReferences`.
- The skills and rules tell the agent to read every reference before implementing: Figma through the Figma MCP server, Visily through its embed link with a Visily or browser MCP server. Add the Figma MCP server to your agent (for example Figma's Dev Mode MCP server) so the agent can read the actual design; without it the agent says so and works from the link title and the task description.

Branch, commit and PR naming:

- Agents name branches `<type>/<CustomTaskID>-<short-slug>` (for example `feature/LVY-1234-export-endpoint`) and start commit messages and PR titles with the key (`LVY-1234 - Add export endpoint`). When a task has no `CustomTaskID`, the key is `TASK-<TaskID>`.
- With the Laviya GitHub integration installed, the key in a branch name, commit message or PR title links that branch, commit or PR to the task automatically. Agents create branches, commits and PRs only when the execution policy allows workspace writes or the user asks.

## 9. Common Issues

- `Invalid environment configuration`: missing or invalid `LAVIYA_API_KEY`.
- `Invalid project config`: invalid schema in `.laviya/project.json`.
- MCP connection errors: verify your configured command (`npx` or `node .../dist/index.js`) and `args`.
- `MCP startup failed ... initialize response` with permission errors (`EPERM`, `EACCES`, `os error 5`):
  - ensure the runtime process can access Node/npm and the configured config paths
  - set `LAVIYA_GLOBAL_CONFIG_PATH` to a readable file
  - if using Codex sandbox, retry with escalation when process spawn is blocked
