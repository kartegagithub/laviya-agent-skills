# 1. Architecture Summary

Laviya AI Orchestration Developer Runtime is implemented as a single machine-level Node.js + TypeScript MCP server package (`laviya-mcp-server`).  
Each repository provides only a lightweight local config (`.laviya/project.json` or `.laviya.json`) plus optional prompt/rule overrides.

This is the recommended production model:

- Global shared runtime: installed once per developer machine.
- Project-local config: small, explicit, and secret-free.
- MCP-first integration: IDEs/agents call MCP tools, not raw API.
- Runtime-enforced mechanics: retries, timeout, idempotency, lease refresh, validation, logging.

# 2. Why This Architecture

Global runtime is better than copying orchestration files into every repo because it provides:

- Single upgrade path for bug fixes and security updates.
- Consistent behavior across all projects and IDE clients.
- Cleaner semver release and rollback discipline.
- Lower onboarding time for new projects.
- Centralized governance for enterprise controls.
- No secret sprawl in repository files.

Copy-per-repo designs create drift, slow upgrades, repeated fixes, and inconsistent runtime behavior.

# 3. Responsibility Split

Global shared runtime responsibilities:

- MCP server bootstrap and tool registration.
- Laviya API client and payload shaping.
- Environment loading and secret access.
- Global defaults and config merge behavior.
- Retry, timeout, and idempotency handling.
- Execution lease refresh management.
- Structured logging and diagnostics hooks.
- Runtime validation of configs and tool inputs.
- Base orchestration prompt and schemas.
- Token usage reporting plumbing.
- Global completion defaults (`includeTokenUsage`).

Project-local responsibilities:

- `projectId`, optional `projectName`.
- `agentProfile`.
- `pollMode` compatibility metadata (`long-poll` currently behaves as host-driven pull).
- `runPinning`.
- Prompt override path.
- Repo-specific rule/coding reference paths (accepted for compatibility, not loaded by runtime).
- Completion behavior overrides (logs/token usage behavior).

# 4. Folder Structures

Machine/global install layout:

```text
Windows
%APPDATA%\npm\node_modules\@laviya\mcp-server\
%USERPROFILE%\.laviya\config\global.json

macOS/Linux
~/.npm-global/lib/node_modules/laviya-mcp-server/
~/.laviya/config/global.json
```

Runtime package structure:

```text
mcp/
  src/
    client/
    config/
    orchestration/
    tools/
    prompts/
    schemas/
    utils/
  examples/
    cursor/
    claude/
    vscode/
```

Per-project local structure:

```text
<repo>/
  .laviya/
    project.json
    prompts/
      override.system.md
  .cursor/
    rules/
      laviya-project.mdc
  .vscode/
    settings.json
```

# 5. Global Config Model

Global config path:

`~/.laviya/config/global.json` (or `%USERPROFILE%\.laviya\config\global.json`)

Global config example:

```json
{
  "baseUrl": "https://api.laviya.app",
  "defaultPollIntervalSeconds": 15,
  "defaultLeaseRefreshSeconds": 30,
  "requestTimeoutSeconds": 30,
  "logLevel": "info",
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

Recommended TypeScript shape:

```ts
interface GlobalConfig {
  baseUrl: string;
  defaultPollIntervalSeconds: number;
  defaultLeaseRefreshSeconds: number;
  requestTimeoutSeconds: number;
  logLevel: "debug" | "info" | "warn" | "error";
  retry: {
    maxAttempts: number;
    baseDelayMs: number;
    maxDelayMs: number;
    jitter: boolean;
    retryOnHttpStatus: number[];
  };
  completion?: {
    includeTokenUsage?: boolean;
  };
}
```

Schema file: `src/schemas/globalConfig.schema.json`

# 6. Project Config Model

Project config paths:

- `.laviya/project.json`
- `.laviya.json`

Minimal example:

```json
{
  "projectId": 1204,
  "agentProfile": "backend-implementer",
  "pollMode": "pull"
}
```

Advanced example:

```json
{
  "projectId": 1204,
  "projectName": "Laviya Backend",
  "agentProfile": "platform-orchestrator",
  "pollMode": "long-poll",
  "runPinning": {
    "enabled": true,
    "runId": 987654
  },
  "promptOverridePath": ".laviya/prompts/override.system.md",
  "completion": {
    "requireExecutionSummary": true,
    "autoFailOnMissingSummary": true,
    "includeLogs": true,
    "includeTokenUsage": true
  },
  "codingRules": {
    "cursorRulePath": ".cursor/rules/laviya-project.mdc",
    "vscodeSettingsPath": ".vscode/settings.json",
    "codingConventionsPath": "docs/coding-conventions.md"
  }
}
```

Recommended TypeScript shape:

```ts
interface ProjectConfig {
  projectId: number;
  projectName?: string;
  agentProfile: string;
  pollMode?: "pull" | "long-poll";
  runPinning?: {
    enabled: boolean;
    runId?: number;
  };
  promptOverridePath?: string;
  completion?: {
    requireExecutionSummary?: boolean;
    autoFailOnMissingSummary?: boolean;
    includeLogs?: boolean;
    includeTokenUsage?: boolean;
  };
  codingRules?: {
    cursorRulePath?: string;
    vscodeSettingsPath?: string;
    codingConventionsPath?: string;
  };
}
```

Schema file: `src/schemas/projectConfig.schema.json`

# 7. Environment Variables

Required:

- `LAVIYA_API_KEY`

Optional:

- `LAVIYA_BASE_URL`
- `LAVIYA_AGENT_UID`
- `LAVIYA_LOG_LEVEL`
- `LAVIYA_GLOBAL_CONFIG_PATH` (readable path override for global config file)

Examples:

```bash
export LAVIYA_API_KEY="***"
export LAVIYA_BASE_URL="https://api.laviya.app"
export LAVIYA_AGENT_UID="optional-agent-uid"
export LAVIYA_LOG_LEVEL="info"
```

`LAVIYA_AGENT_UID` is used as the initial agent context. Discovered `AIAgentUID` values are isolated by
run so parallel executions cannot overwrite each other's agent context.

Secrets must remain in environment variables, not repo config files.  
The runtime sends the api key only in the `X-API-Key` header and, when available, the agent UID in the
`X-Agent-UID` header. Credentials are never put in the URL, so they do not appear in proxy, gateway or
server access logs. Request redirects are refused so credentials cannot be forwarded to another origin.
Production base URLs must use HTTPS; HTTP is accepted only for loopback development addresses.
Legacy global `auth` objects are accepted temporarily for migration, but ignored with a warning.

Merge order in runtime:

- Env overrides global config for `baseUrl` and `logLevel`.
- Global config provides runtime defaults (including `completion` defaults).
- Project config supplies project-scoped behavior and IDs, and overrides any global `completion` settings.

# 8. Runtime Behavior

Runtime responsibilities implemented in code:

- Load and validate env vars.
- Load global config with defaults.
- Discover nearest project config from current working directory.
- Load base prompt, then append optional project override prompt.
- Expose resolved prompt text through MCP prompt/resource endpoints.
- Initialize API client with retries, timeout, header-only auth (`X-API-Key`, `X-Agent-UID`; credentials are never placed in the URL) and idempotency.
- Redact API keys and summarize agent identifiers in structured logs and error contexts.
- Refuse HTTP redirects and unsafe non-loopback HTTP base URLs.
- Parse the backend envelope centrally and map `HasFailed: true` to MCP `isError: true`.
- Return successful tool output as text plus `structuredContent`.
- Generate canonical full-payload request keys for completion and token reporting.
- Track leases independently by run/task/execution, without overlapping refresh calls.
- Pause only the completing lease and resume it when completion fails.
- Validate structured execution summaries and completion identity/outcome consistency.
- Capture backend `ExecutionPolicy` per run/task and enforce read-only completion evidence before API submission.
- Keep token reporting optional; validate measured values only when supplied.
- Emit structured JSON logs with level filtering.
- Expose secret-free runtime state through `laviya_diagnostics`.
- Abort active API calls and close leases/transport during graceful shutdown.

# 9. MCP Server Design

MCP tools exposed:

- `laviya_help`
- `laviya_feed_task`
- `laviya_get_local_work_status`
- `laviya_cancel_local_work`
- `laviya_add_task_comment`
- `laviya_list_projects`
- `laviya_list_tasks`
- `laviya_create_tasks`
- `laviya_start_delivery_run`
- `laviya_get_task`
- `laviya_upload_task_file`
- `laviya_update_task_description`
- `laviya_update_task_title`
- `laviya_add_task_effort`
- `laviya_list_task_efforts`
- `laviya_update_task_effort`
- `laviya_remove_task_effort`
- `laviya_assign_task`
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
- `laviya_diagnostics`

Call `laviya_help` without arguments to receive every tool's purpose and a valid
example call. Pass `toolName` to return help for a single tool.

MCP prompt/resource exposed:

- Prompt: `laviya_orchestrator_system_prompt`
- Resource URI: `laviya://prompts/orchestrator.system.md`

Tool contracts:

- `laviya_feed_task`
  - Input: `{ payload: { taskID } }` (strict: no extra payload keys)
  - Behavior: starts or reuses a hidden local-direct run for flow-independent task execution.
  - Output: API envelope JSON (`HasFailed`, `Messages`, `Data`) with feed/run metadata.
  - Error strategy: payload validation + backend business rule propagation.
- `laviya_get_local_work_status`
  - Input: `runId`
  - Behavior: reads run status, latest execution status, and generated artifact counters.
  - Output: API envelope JSON (`HasFailed`, `Messages`, `Data`).
  - Error strategy: input validation and MCP `isError` result.
- `laviya_cancel_local_work`
  - Input: `{ payload: { runID, reason? } }`
  - Behavior: cancels local-direct run and active execution leases.
  - Output: API envelope JSON (`HasFailed`, `Messages`, `Data`) with final status snapshot.
  - Error strategy: payload validation and MCP `isError` result.
- `laviya_add_task_comment`
  - Input: `{ payload: { taskID, description?, filePaths?, fileIDs? } }` (description or files required)
  - Behavior: appends self-managed agent output to the target task as a comment without entering orchestration lifecycle. `filePaths` are uploaded to the task attachments first (UploadTaskFile); the files of `fileIDs` are shown in the comment (images inline, other files as links). The api key owner must have access to the task.
  - Output: API envelope JSON (`HasFailed`, `Messages`, `Data`) with created task comment metadata.
  - Error strategy: payload validation + backend business rule propagation. Automatic retry is intentionally disabled to avoid duplicate comments.
- `laviya_list_projects`
  - Input: `search?` (part of the name or exact task prefix)
  - Behavior: `GET /api/ai/GetProjects`. Active projects the api key owner can access (same rules as the Laviya project list), max 200, ordered by name.
  - Output: `[{ id, name, taskPrefix, spaceName }]` (the response `data`). Read-only.
- `laviya_list_tasks`
  - Input: `projectID?`, `project?` (name, part of it, or task prefix; not with `projectID`), `assignedTo?: "me" | "anyone"`, `status?`, `search?`, `taskTypeIDs?`, `page?`, `pageSize?` (1-100), `lite?`
  - Behavior: `project` is resolved with `GET /api/ai/GetProjects` and must match exactly one accessible project (an exact name or task prefix wins among several partial matches); otherwise the error lists the candidates. Then `GET /api/ai/GetTasks`: one project (403 when not accessible) or every project the api key owner can access, so tasks of other projects are never listed.
    `assignedTo` defaults to `me` (assignee or open checklist item). `status` defaults to `open` (every status except Verified, Rejected, Completed and Cancelled types, so Ready for deploy is open); `all`, or comma-separated status names of the project (unknown name: 422 with the available names). `search` matches the title or task code. Active tasks ordered by priority (High first), then ID; `pageSize` default 25, max 100. Read-only, retried as a safe GET.
  - Output (the response `data`): `{ items: [{ taskID, customTaskID, title, status: { id, name }, priority, complexity, estimatedEffort (minutes), projectID, projectName, parentTaskID, taskTypeID, folders: [{ id, name }] }], totalCount, page, pageSize, hasMore }`; `lite` leaves `folders` out. Pass the selected `taskID`s to `laviya_start_delivery_run` to work through them.
- `laviya_create_tasks`
  - Input: `{ payload: { approvedByUser: true, projectID, methodologyStatusID?, progressPaymentID?, requestKey?, tasks: [{ referenceID?, title, description?, taskTypeID?, priority?, complexity?, estimatedEffortHours?, parentTaskID?, parentReferenceID?, assigneeEmails?, folderID?, progressPaymentID?, links?, tags? }], folderID?, confirmInactiveProgressPayment? } }` (strict, 1-50 items)
    Created tasks are assigned to the api key owner; `assigneeEmails` assigns other members instead (PM permission or higher only, otherwise nothing is created).
  - Behavior: `POST /api/ai/CreateTasks`. Outside orchestration, creates a user-approved list in one transaction (all items or none) and stores an idempotency record per item.
    `projectID` is required (the user chooses it, e.g. via `laviya_list_projects`; never taken from configuration); the status defaults to the project's first task-creatable status without effort requirement (Backlog first).
    `requestKey` defaults to a hash of the list, so resending the same list returns the stored tasks (`isReplay: true`); the same key with a different list is rejected,
    and a replay whose tasks were deleted fails (send a new `requestKey` to create the list again on purpose).
    Descriptions are plain text stored as escaped HTML; `estimatedEffortHours` is converted to Laviya minutes. Tasks are owned by the api key owner and marked `IsAICreated`.
    `folderID` puts every task in a sprint (Laviya folder) of the same project; `tasks[].folderID` overrides it per item (sub tasks do not inherit the parent's folder). The folder must be visible to the api key owner (403) and belong to `projectID` (422); the link is created in the same transaction.
    `tasks[].links` (max 10 http(s) URLs) are added to each newly created task after the commit, as with `laviya_add_task_link` (never on a replay); a link that fails is reported in `tasks[].linkErrors: [{ url, code, message }]` and the task stays created. A replay does not add links; it lists the requested links that are not on the task with code `E_LINK_NOT_VERIFIED` (failed, or still being added by the first request), to retry with `laviya_add_task_link`.
    `tasks[].tags` (max 10 names) are added to each newly created task after the commit, as with `laviya_update_task_tags` (never on a replay); the task returns its `tags`, or `tagError` when they could not be added (the task stays created). A name that looks like a typo of an existing tag rejects the whole list (422) before any task is created.
    Creating tasks does not open a delivery run; a run starts only when work starts (`laviya_start_delivery_run` / `laviya_start_task_work`).
  - Output (the response `data`, camelCase): `{ requestKey, isReplay, projectID, methodologyStatusID, tasks: [{ referenceID, taskID, customTaskID, title, parentTaskID, linkErrors?, tags?, tagError? }] }`.
  - Error strategy: payload/reference validation before the call; transport failures are retried with the same key; business rejections (HTTP 422) are not retried.
- `laviya_get_task`
  - Input: `{ payload: { taskID: number | "LVY-11262", downloadAttachments?: "none" | "images" | "all" } }`
  - Behavior: `GET /api/ai/GetTask?TaskID=`. Read-only (no run, no credit, no change); only tasks of projects the api key owner can access.
    With `images` / `all` the attachments (max 20) are saved to `<os temp>/laviya-task-files/<customTaskID>/` via `GET /api/ai/GetFile` and each gets `localPath` (or `downloadError`).
  - Output: `{ taskID, customTaskID, title, description (plain text, images as [image: /api/ai/GetFile?id=N]), descriptionHtml, status, taskTypeID, priority, complexity, estimatedEffort, actualEffort, plannedDate, dueDate, projectID, projectName, spaceName, parentTask, subTasks, assignees, tags, attachments, commentCount, comments (latest 20), designReferences, testCases }` (`testCases` only when the task has any, see `laviya_list_test_cases`).
- `laviya_upload_task_file`
  - Input: `{ payload: { taskID, filePath, fileName? } }` (`filePath` absolute or relative to the project root)
  - Behavior: `POST /api/ai/UploadTaskFile` with the Base64 content. Adds the file to the task attachments (history: attachment added). Allowed types: png, jpg, jpeg, gif, webp, pdf, txt, md, log, json, csv, xml, zip, doc(x), xls(x), ppt(x), mp4, webm, mov; max 20 MiB; checked locally and on the server. Not retried automatically.
  - Output: `{ fileID, taskID, fileName, fileSize, isImage, url, embedHtml }` (`url` uses the `{apiURL}` placeholder like Site uploads).
- `laviya_update_task_description`
  - Input: `{ payload: { taskID, text?, mode?: "append" | "replace", filePaths?, fileIDs? } }`
  - Behavior: uploads `filePaths` with UploadTaskFile, then `POST /api/ai/UpdateTaskDescription`. Plain `text` (escaped) and the files (images inline, other files as links) are appended to the description, or replace it with `mode: "replace"`. Records a description-changed history row.
- `laviya_update_task_title`
  - Input: `{ payload: { taskID, title } }` (trimmed, 1-255 characters)
  - Behavior: `POST /api/ai/UpdateTaskTitle`. Replaces the title and records a title-changed history row (none when the title is the same). Retried like other idempotent calls.
  - Output: `{ taskID, customTaskID, title, previousTitle }`.
- `laviya_add_task_effort`
  - Input: `{ payload: { taskID, minutes, description, effortDate? } }` (`minutes` 1-1440, `description` 10-2000 characters, `effortDate` YYYY-MM-DD UTC, default today, not in the future)
  - Behavior: `POST /api/ai/AddTaskEffort`. Records AI effort of the api key owner for work no `laviya_start_task_work` session measured (e.g. the task was created after the work). Never retried: each call adds an entry.
  - Output: `{ taskID, customTaskID, minutes, effortDate, actualEffort }` (`actualEffort` = the task's total effort in minutes).
- `laviya_list_task_efforts`
  - Input: `{ payload: { taskID } }`
  - Behavior: `GET /api/ai/ListTaskEfforts`. Read-only list of the task's effort entries, newest first.
  - Output: `{ taskID, customTaskID, actualEffort, estimatedEffort, efforts: [{ effortID, minutes, effortDate, isAIEffort, contributorID, contributorName, description, sessionID, canEdit }] }` (`canEdit` = your own AI entry; `sessionID` = the work session that recorded it).
- `laviya_update_task_effort`
  - Input: `{ payload: { taskID, effortID, minutes, description?, effortDate? } }` (`minutes` 1-1440; omitted `description` / `effortDate` keep the stored value)
  - Behavior: `POST /api/ai/UpdateTaskEffort`. Corrects your own AI entry (e.g. a session left open for days); the task's actual and estimated effort move by the difference, and an entry of a work session also corrects that session's time. Other entries return HTTP 422.
  - Output: `{ taskID, customTaskID, effortID, previousMinutes, minutes, effortDate, removed: false, sessionID, actualEffort }`.
- `laviya_remove_task_effort`
  - Input: `{ payload: { taskID, effortID } }`
  - Behavior: `POST /api/ai/RemoveTaskEffort`. Removes your own AI entry (recorded twice or on the wrong task). Never retried.
  - Output: `{ taskID, customTaskID, effortID, previousMinutes, removed: true, sessionID, actualEffort }`.
- `laviya_assign_task`
  - Input: `{ payload: { taskID, assigneeEmails? } }`
  - Behavior: `POST /api/ai/AddTaskAssignees`. Without e-mails the api key owner is assigned. Assigning other tenant members requires PM permission (PM, Director or Admin; HTTP 403 otherwise). Existing assignees are kept.
- `laviya_list_sprints`
  - Input: `projectID`, `search?` (part of the folder name)
  - Behavior: `GET /api/ai/GetFolders?ProjectID=&Search=`. Sprints are Laviya folders. Folders of an accessible project that the api key owner can see (same rule as the Laviya folder list: project PM or folder security guard), max 200, in folder order. Read-only.
  - Output: `[{ id, projectID, name, startDate, endDate, sortOrder, taskCount }]`.
- `laviya_create_sprint`
  - Input: `{ payload: { approvedByUser: true, projectID, name, startDate?, endDate?, sortOrder? } }` (dates `YYYY-MM-DD`)
  - Behavior: `POST /api/ai/CreateFolder`. Creates a folder like the Site does (folder limit, default guard, sort order after the last folder). Idempotent by name: an active folder of the project with the same name (case and spaces ignored) is returned unchanged with `isExisting: true`. 403 for projects the api key owner cannot access, and when the same-named folder is hidden from them by its security guard.
  - Output: `{ id, projectID, name, startDate, endDate, sortOrder, taskCount, isExisting }`.
- `laviya_assign_tasks_to_sprint`
  - Input: `{ payload: { approvedByUser: true, folderID, taskIDs: number[] (1-100), remove? } }`
  - Behavior: `POST /api/ai/SetTaskFolders`. Adds the tasks to the folder (or removes them with `remove: true`) with task history. The folder must be visible and every task accessible (403) and of the folder's project (422); otherwise nothing is changed. Safe to retry.
  - Output: `{ folderID, folderName, projectID, remove, tasks: [{ taskID, customTaskID, result: "added" | "alreadyPresent" | "removed" | "notPresent" }] }`.
- `laviya_list_progress_payments`
  - Input: `projectID`, `search?` (part of the name or code)
  - Behavior: `GET /api/ai/GetProgressPayments?ProjectID=&Search=`. Progress payments (hakediş) of an accessible project, newest first, max 200. No budget or invoice amounts. Read-only.
  - Output: `[{ id, projectID, name, code, startDate, endDate, approvalStatus, effortTrackingType, isAssignable, isInPeriod, isInvoiced, taskCount }]` (`isAssignable`: manual task selection; `TrackEffortsAutomatically` ones collect the project's efforts by date and take no tasks. `isInPeriod: false` or `isInvoiced: true`: assigning needs the user's confirmation).
- `laviya_assign_tasks_to_progress_payment`
  - Input: `{ payload: { approvedByUser: true, progressPaymentID, taskIDs: number[] (1-100), remove?, confirmInactiveProgressPayment? } }`
  - Behavior: `POST /api/ai/SetTaskProgressPayment`. Sets the progress payment of the tasks (a task has one, so assigning moves it) or, with `remove: true`, clears it from the tasks that have it; each change is written to the task history (progress payment changed) and the efforts of the changed progress payments are recalculated. A progress payment that is in the past, not started yet or invoiced is rejected with 422 `Progress payment confirmation required: ...` and nothing is changed; resend with `confirmInactiveProgressPayment: true` only after the user was told why and explicitly confirmed. `laviya_create_tasks` applies the same rule to `progressPaymentID` and `tasks[].progressPaymentID`. The progress payment's project and every task must be accessible (403) and the tasks of that project (422); only `isAssignable` progress payments take tasks (422); otherwise nothing is changed. Safe to retry.
  - Output: `{ progressPaymentID, progressPaymentName, projectID, remove, tasks: [{ taskID, customTaskID, result: "assigned" | "alreadyAssigned" | "removed" | "notPresent", previousProgressPaymentID }] }`.
- `laviya_list_task_links`
  - Input: `{ payload: { taskID: number | "LVY-11262" } }`
  - Behavior: `GET /api/ai/GetTaskLinks?TaskID=`. The task's Links area (Figma, Visily, GitHub, other pages) for tasks the api key owner can access (403 otherwise). Read-only.
  - Output: `{ taskID, customTaskID, links: [{ id, taskID, provider, linkType, url, embedUrl, externalID, title, state, metadata, isAutoLinked, createdByName, dateCreated, externalUpdatedAt, canRemove }] }`.
- `laviya_add_task_link`
  - Input: `{ payload: { approvedByUser: true, taskID, url } }` (http/https, max 2048 characters)
  - Behavior: `POST /api/ai/AddTaskLink`. Adds the link like the task detail Links area (provider detection, max 50 links per task (422), link-added history; Figma preview only with the tenant's Figma add-on and the owner's Figma connection). If the task already has the link it is returned with `isExisting: true`, so retries are safe. 403 for tasks the api key owner cannot access.
  - Output: `{ taskID, isExisting, link: { id, provider, linkType, url, embedUrl, title, metadata, canRemove, ... } }`.
- `laviya_remove_task_link`
- `laviya_list_tags`
- `laviya_update_task_tags`
  - Input: `{ payload: { approvedByUser: true, taskID, linkID } }`
  - Behavior: `POST /api/ai/RemoveTaskLink`. The link must belong to `taskID` (404 otherwise); only its creator, the project PM or an Admin can remove it (403). A link that is already removed returns `true`, so retries are safe.
  - Output: `true`.
- `laviya_list_tags`
  - Input: `{ search? }` (part of the name; case, spaces, `-`, `_` and `.` ignored)
  - Behavior: `GET /api/ai/GetTags?Search=`. The active tags of the tenant (shared by all projects), ordered by name, at most 500. Read-only.
  - Output: `[{ id, name, colorCode }]`.
- `laviya_update_task_tags`
  - Input: `{ payload: { approvedByUser: true, taskID, tags: string[] (1-10, max 255 characters), remove? } }`
  - Behavior: `POST /api/ai/UpdateTaskTags`. Names match existing tags ignoring case, spaces, `-`, `_` and `.` (`Frontend` = `frontEnd` = `front-end`). An unknown name is created as a tenant tag (default color); a name within 1 edit (4-7 characters) or 2 edits (8+) of an existing tag (e.g. `Fronted`) is treated as a typo: nothing is created or changed and the call fails (422) naming the existing tag. `remove: true` removes matching tags and never creates any. Tag added/removed history is written like in the Site. 403 for tasks the api key owner cannot access. Safe to retry.
  - Output: `{ taskID, customTaskID, remove, results: [{ requestedName, tag: { id, name, colorCode } | null, result: "added" | "alreadyPresent" | "removed" | "notPresent", isNewTag }], tags: [{ id, name, colorCode }] }`.
- `laviya_list_test_cases`
  - Input: `{ payload: { taskID: number | "LVY-11262" } }`
  - Behavior: `GET /api/ai/GetTaskTestCases?TaskID=`. The task's Test cases area for tasks the api key owner can access (403 otherwise). Read-only.
  - Output: `{ taskID, customTaskID, testCases: [{ id, title, preconditions, steps (one per line), expectedResult, sortOrder, referenceID, isAICreated, createdByName, dateCreated, lastResult, lastRunAt, canRemove, recentRuns: [{ id, result, evidence, evidenceFiles: [{ fileID, fileName }], runByName, runAt, isAIAction }] (newest 5) }] }`.
- `laviya_create_test_cases`
  - Input: `{ payload: { approvedByUser: true, taskID, cases: [{ referenceID, title, preconditions?, steps?: string[], expectedResult?, sortOrder? }] (1-50) } }`
  - Behavior: `POST /api/ai/SaveTaskTestCases` (steps joined one per line). Upsert by `referenceID`: a case with the same referenceID on the task is updated, the others are added (max 200 per task, 422 above; test-case-added history for new cases). Safe to retry. 403 for tasks the api key owner cannot access.
  - Output: `{ taskID, createdCount, updatedCount, testCases: [...] }` (saved cases in request order, same shape as `laviya_list_test_cases`).
- `laviya_report_test_result`
  - Input: `{ payload: { taskID, testCaseID? | referenceID?, result: "passed" | "failed" | "blocked" | "skipped", evidence?, filePaths?, fileIDs? } }` (exactly one of testCaseID or referenceID)
  - Behavior: uploads `filePaths` with UploadTaskFile, then `POST /api/ai/AddTaskTestRun` with `evidenceFileIDs` (active files of the same task, max 20; 422 otherwise). Appends a run, sets the case's latest result and records a test-result history row. Not retried automatically; 404 when the case is not on the task.
  - Output: `{ id, taskTestCaseID, result, evidence, evidenceFiles, runByName, runAt, isAIAction }`.
- `laviya_list_wikis`
  - Input: `{ projectID? | project?, search?, parentWikiID? }` (`project` = name, part of it, or task prefix; exactly one project must match)
  - Behavior: `GET /api/ai/GetWikis?ProjectID=&Search=&ParentWikiID=`. Active wikis of a project the api key owner can access (403 otherwise), filtered by the wiki security guards like the Laviya wiki page; wikis under a deleted wiki are left out. Flat list in wiki order, max 500; `parentWikiID` 0 = top-level wikis, a wiki id = its direct sub wikis. Read-only.
  - Output: `[{ id, projectID, parentWikiID, name, sortOrder, childCount, dateModified }]`.
- `laviya_get_wiki`
  - Input: `{ payload: { wikiID } }`
  - Behavior: `GET /api/ai/GetWiki?WikiID=`. Only wikis the api key owner can see (project access + wiki security guard; 403 otherwise, 404 under a deleted wiki). Read-only.
  - Output: `{ id, name, content, contentHtml, projectID, projectName, parent, children: [{ id, name }], relatedTasks: [{ taskID, customTaskID, title, status }], author, dateCreated, dateModified }` (`content` is plain text).
- `laviya_create_wiki`
  - Input: `{ payload: { approvedByUser: true, projectID? | project?, parentWikiID?, name, content?, relatedTaskIDs?, requestKey? } }`
  - Behavior: `POST /api/ai/CreateWiki`. Creates the wiki through the Laviya wiki writer (wiki limit, default security guard, mentions); without `parentWikiID` it is a top-level wiki of the project, otherwise a sub wiki of a visible wiki of the same project (422 otherwise). `content` is stored as escaped plain text (line breaks kept, Markdown stays text); `relatedTaskIDs` (tasks of the same project, max 50) are mentioned at the end. Idempotent by project + parent + name (case and spaces ignored): an existing active wiki is returned unchanged with `isExisting: true` (403 if it is hidden from the caller), so retries are safe. `requestKey` (default: hash of the request) is echoed back.
  - Output: `{ id, projectID, parentWikiID, name, sortOrder, childCount, dateModified, isExisting, requestKey }`.
- `laviya_update_wiki`
  - Input: `{ payload: { approvedByUser: true, wikiID, name?, content?, mode?: "replace" | "append" } }` (name or content required)
  - Behavior: `POST /api/ai/UpdateWiki`. Only wikis the api key owner can see (403). `mode` replace (default) overwrites the content and its task mentions, append adds the plain text at the end; omitted fields are kept. Replace and rename are retried on transport failures, append is not.
  - Output: `{ id, projectID, parentWikiID, name, sortOrder, childCount, dateModified }`.
- `laviya_start_delivery_run`
  - Input: `{ payload: { taskIDs: number[] (1-100), title? } }`
  - Behavior: `POST /api/ai/StartDeliveryRun`. Groups existing tasks into a delivery run shown on the orchestration Delivery runs screen: reuses the caller's active run
    that already contains any of the tasks (adding the missing ones), otherwise creates a run. Does not use a credit by itself. Call it only right before working on the tasks.
  - Output: `{ id, title, runStatus, projectID, taskCount, completedTaskCount, aiEffortMinutes, isReplay, tasks: [...] }`.
- `laviya_start_task_work`
  - Input: `{ payload: { taskID, deliveryRunID? } }`
  - Behavior: `POST /api/ai/StartTaskWork`. Starts the server-measured AI work session (or returns the open one) and moves the task to the project's Processing status.
    The session joins `deliveryRunID`, else the caller's active run containing the task, else a new single-task run. A new session uses one unit of the plan's AI quota: the Agent Orchestration credit (403 when exhausted), or the monthly AI call quota once it is enforced (`E_MCP_CALL_LIMIT`).
  - Output: work session `{ sessionID, taskID, customTaskID, title, description, startedAt, status, ... }` (`description` is plain text).
- `laviya_complete_task_work`
  - Input: `{ payload: { taskID, sessionID, comment?, targetStatus?, methodologyStatusID?, workEndedAt?, requestKey? } }` (`sessionID` from `laviya_start_task_work`)
  - Behavior: `POST /api/ai/CompleteTaskWork`. Records the measured minutes as AI effort, moves the task to the Ready for deploy status (same resolution as AI run completion,
    or `targetStatus`; Rejected statuses are not allowed) and adds `comment` as a task comment. Each step is stored once per session; a retry for the same session resumes the missing steps,
    even with a reworded comment or a corrected target. The default request key is derived from `taskID` + `sessionID`.
    Each session records its own wall-clock time, also when sessions run in parallel; `workEndedAt` (ISO 8601) ends the measurement earlier when the call is late.
    AI effort counts toward the owner's daily effort, targets and overtime (marked as AI in reports).
  - Output: work session with `durationMinutes`, `status`, `targetStatus`, `effortRecorded`, `statusChanged`, `taskCommentID`.
- `laviya_get_my_work`
  - Input: `runId?`, `projectId?`, `includeFileBytes?`, `previousLogsLimit?`, `output?`
  - Behavior: resolves defaults from runtime/project config, polls work, captures the step `ExecutionPolicy`, and supports lite payload defaults.
  - Output: API envelope JSON (`HasFailed`, `Messages`, `Data`) as text; minified by default with optional field omission.
  - Error strategy: validation, backend envelope parsing, and MCP `isError` result.
- `laviya_start_execution`
  - Input: `runId`, `taskId`, `executionId?`
  - Behavior: starts execution and registers an independently keyed local lease.
  - Output: start execution API payload.
  - Error strategy: input validation + structured error logging.
- `laviya_complete_execution`
  - Input: `{ payload: { taskID, aiAgentFlowRunID, aiAgentTaskExecutionID, finalOutput, requestKey?, agentType?, agentVersion? } }` (no HTTP `Data` envelope).
  - `finalOutput` contains exactly one contract `1.0` result matching the work item's `ExpectedOutputType`; `<LAVIYA_RESULT>...</LAVIYA_RESULT>` is the preferred format.
  - Removed legacy keys such as `executionSummary`, `isFailed`, `logs`, `tasks`, `wikis`, `technicalAnalysis`, `lessons`, and `tokenUsages` are rejected.
  - Behavior: extracts, normalizes, deterministically repairs and validates the canonical result, generates a canonical idempotency key, pauses the matching
    lease, and removes it only after successful completion.
  - Output: completion API response.
  - Error strategy: fail fast on invalid payload or summary policy violation.
- `laviya_report_token_usage`
  - Input: `{ payload: <token usage payload> }` (no HTTP `Data` envelope).
  - Every usage item declares `measurement` as `exact`, `estimated`, or `unavailable`; exact data requires `measurementSource`, estimated data requires `estimationModelVersion`, and unavailable data contains no token/cost values.
  - Behavior: optional standalone reporting; validates supplied measured usage and posts with a
    canonical deterministic key.
  - Output: token report response.
  - Error strategy: validation + structured errors.
- `laviya_diagnostics`
  - Input: none.
  - Behavior: returns version, config sources, API host, warnings, and active lease summaries without secrets.
  - Annotation: read-only and idempotent.

# 10. Prompt Design

Base prompt location:

`src/prompts/orchestrator.system.md`

Prompt design principles:

- Keep lifecycle mechanics in runtime code, not prompt text.
- Require MCP tools; forbid raw arbitrary HTTP from agent.
- Require respecting `PreviousWorks` and orchestration context fields.
- Treat backend `ExecutionPolicy` as a binding capability boundary.
- Forbid workspace writes and implementation during `analysis` and `review` modes.
- Require truthful canonical `executionEvidence` for enforced read-only steps.
- Require honoring work-item language fields (`AgentWorkLanguageIsoCode` / `AgentWorkLanguageCultureCode`) for user-facing outputs.
- Require one schema-valid canonical result for the expected output type.
- Treat `agentReportedStatus` as an agent claim; Laviya calculates final status and routing server-side.
- Forbid invented token usage and invented API outputs.

Project override mechanism:

- Project config sets `promptOverridePath`.
- Runtime loads base prompt first.
- Runtime appends override block (`## Project Override`) without forking core prompt.

# 11. Project Customization

Allowed project-local customization:

- `projectId`
- `agentProfile`
- `pollMode`
- `runPinning`
- `promptOverridePath`
- optional coding rule references
- completion preferences

Not allowed in project-local config:

- API keys
- full runtime behavior duplication
- transport/client internals

# 12. Distribution and Installation

Recommended package names:

- `laviya-mcp-server`
- `laviya-mcp-server`

Commands:

```bash
npm install -g laviya-mcp-server
npm update -g laviya-mcp-server
npm run dev
npm run build && npm start
```

VS Code integration:

- Use `examples/vscode/mcp.json` as MCP server definition.

Codex integration:

- Register the server with `codex mcp add` and run `laviya-mcp-server` via `npx`.
- Reference: `../docs/InstallationAndUsage.md` (Client-Specific MCP Setup > Codex CLI).

Antigravity integration:

- Use the same stdio MCP server definition used for VS Code (`mcp.json` user config).
- Reference: `../docs/InstallationAndUsage.md` (Client-Specific MCP Setup > Antigravity).

Cursor integration:

- Use same MCP server plus repo-local rule file (`.cursor/rules/laviya-project.mdc`).

Claude Code integration:

- Install `examples/claude/SKILL.md` as `~/.claude/skills/laviya-orchestrator/SKILL.md` and `../claude/laviya-delivery-cycle/SKILL.md` as `~/.claude/skills/laviya-delivery-cycle/SKILL.md` and `../claude/laviya-prd-intake/SKILL.md` as `~/.claude/skills/laviya-prd-intake/SKILL.md` (Claude Code loads skills only from a `skills` folder; see "Install the Claude Code skills" in the repository README), and point tooling to the same MCP runtime.
- Reference: `../docs/InstallationAndUsage.md` (Client-Specific MCP Setup > Claude).

# 13. Production Readiness

Recommendations:

- Follow semver strictly (`MAJOR.MINOR.PATCH`).
- Keep structured logs JSON-first for ingestion.
- Add OpenTelemetry traces/metrics incrementally.
- Use exponential backoff with jitter for retriable responses.
- Keep request timeout default at 30s, override by global config.
- Validate all config/tool inputs at runtime.
- Maintain backward-compatible tool contracts across minor releases.
- Use local dev flow: `npm run dev` with staged backend.
- Run `npm run typecheck`, `npm test`, `npm run build`, and `npm pack --dry-run` before release.
- Keep the GitHub Actions MCP gate and dependency audit passing.
- Add staging API contract tests in addition to the local MCP integration suite.
- Automate changelog generation.
- Keep support runbooks for diagnostics and common failures.

# 14. Scaffolding Files

Implemented files in this scaffold:

```text
1.  package.json
2.  tsconfig.json
3.  src/index.ts
4.  src/server.ts
5.  src/config/loadGlobalConfig.ts
6.  src/config/loadProjectConfig.ts
7.  src/config/mergeConfig.ts
8.  src/client/laviyaApiClient.ts
9.  src/orchestration/getMyWork.ts
10. src/orchestration/startExecution.ts
11. src/orchestration/completeExecution.ts
12. src/orchestration/reportTokenUsage.ts
13. src/orchestration/feedTask.ts
14. src/orchestration/getLocalWorkStatus.ts
15. src/orchestration/cancelLocalWork.ts
16. src/orchestration/leaseManager.ts
17. src/tools/getMyWorkTool.ts
18. src/tools/startExecutionTool.ts
19. src/tools/completeExecutionTool.ts
20. src/tools/reportTokenUsageTool.ts
21. src/tools/feedTaskTool.ts
22. src/tools/getLocalWorkStatusTool.ts
23. src/tools/cancelLocalWorkTool.ts
24. src/prompts/orchestrator.system.md
25. src/utils/env.ts
26. src/utils/logger.ts
27. src/utils/requestKey.ts
28. src/utils/json.ts
29. src/schemas/projectConfig.schema.json
30. src/schemas/globalConfig.schema.json
31. src/schemas/executionSummary.schema.json
32. src/schemas/completeExecution.schema.json
33. examples/global.json
34. examples/project.json
35. examples/project-advanced.json
36. examples/override.system.md
37. examples/cursor/laviya-project.mdc
38. examples/claude/SKILL.md
39. examples/vscode/mcp.json
40. README.md
```

# 15. Usage Instructions

One-time machine setup:

1. Install Node.js 20+.
2. Install runtime package globally.
3. Create global config at `~/.laviya/config/global.json`.
4. Set environment variables (`LAVIYA_API_KEY` required).

Per-project setup:

1. Add `.laviya/project.json` (or `.laviya.json`).
2. Optionally add prompt override file and IDE rule files.
3. Start IDE/agent with MCP server reference.

Run locally:

```bash
cd mcp
npm install
npm run dev
```

Config discovery behavior:

- Runtime walks upward from current working directory.
- First match wins: `.laviya/project.json`, then `.laviya.json`.

IDE integration behavior:

- IDE sends MCP tool calls to runtime.
- Runtime resolves local project config automatically.
- Runtime calls Laviya backend and returns typed responses.

# 16. Non-Technical Summary

This design installs one shared AI runtime per machine and keeps each project configuration lightweight.  
It reduces maintenance cost because updates, bug fixes, and security improvements happen once, centrally.  
It also improves rollout and support by giving every team the same reliable behavior while still allowing project-specific settings.
