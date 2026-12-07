import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LaviyaApiClient } from "../client/laviyaApiClient.js";
import { executeTool } from "../mcp/result.js";
import { mutatingToolAnnotations, toolResultOutputSchema } from "../mcp/toolMetadata.js";
import { addTaskEffort, addTaskEffortPayloadSchema } from "../orchestration/taskContent.js";
import type { Logger } from "../utils/logger.js";

export interface AddTaskEffortToolDeps {
  server: McpServer;
  client: LaviyaApiClient;
  logger: Logger;
}

export function registerAddTaskEffortTool(deps: AddTaskEffortToolDeps): void {
  deps.server.registerTool(
    "laviya_add_task_effort",
    {
      title: "Add Task Effort",
      description:
        "Record AI effort on a task for work that laviya_start_task_work / laviya_complete_task_work did not measure, e.g. work done before the " +
        "task was created or a session that was never started. Do not use it for time a work session already measured. Report only the real " +
        "working time of this conversation (not an estimate of how long a person would need); each call adds a new entry, so do not repeat it.",
      inputSchema: {
        payload: addTaskEffortPayloadSchema
      },
      outputSchema: toolResultOutputSchema,
      annotations: mutatingToolAnnotations
    },
    async (input) =>
      executeTool("laviya_add_task_effort", deps.logger, async () => {
        const payload = addTaskEffortPayloadSchema.parse(input.payload);
        return addTaskEffort(deps.client, deps.logger, payload);
      })
  );
}
