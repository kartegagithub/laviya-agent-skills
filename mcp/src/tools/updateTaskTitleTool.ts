import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LaviyaApiClient } from "../client/laviyaApiClient.js";
import { executeTool } from "../mcp/result.js";
import { destructiveMutationAnnotations, toolResultOutputSchema } from "../mcp/toolMetadata.js";
import { updateTaskTitle, updateTaskTitlePayloadSchema } from "../orchestration/taskContent.js";
import type { Logger } from "../utils/logger.js";

export interface UpdateTaskTitleToolDeps {
  server: McpServer;
  client: LaviyaApiClient;
  logger: Logger;
}

export function registerUpdateTaskTitleTool(deps: UpdateTaskTitleToolDeps): void {
  deps.server.registerTool(
    "laviya_update_task_title",
    {
      title: "Update Task Title",
      description:
        "Replace the title of a Laviya task, e.g. to fix characters that were lost when the task was created. " +
        "Returns the new and the previous title. Confirm a new wording with the user first.",
      inputSchema: {
        payload: updateTaskTitlePayloadSchema
      },
      outputSchema: toolResultOutputSchema,
      annotations: destructiveMutationAnnotations
    },
    async (input) =>
      executeTool("laviya_update_task_title", deps.logger, async () => {
        const payload = updateTaskTitlePayloadSchema.parse(input.payload);
        return updateTaskTitle(deps.client, deps.logger, payload);
      })
  );
}
