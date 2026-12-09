import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LaviyaApiClient } from "../client/laviyaApiClient.js";
import { executeTool } from "../mcp/result.js";
import { destructiveMutationAnnotations, readOnlyToolAnnotations, toolResultOutputSchema } from "../mcp/toolMetadata.js";
import {
  listTaskEfforts,
  listTaskEffortsPayloadSchema,
  removeTaskEffort,
  removeTaskEffortPayloadSchema,
  updateTaskEffort,
  updateTaskEffortPayloadSchema
} from "../orchestration/taskContent.js";
import type { Logger } from "../utils/logger.js";

export interface TaskEffortCorrectionToolDeps {
  server: McpServer;
  client: LaviyaApiClient;
  logger: Logger;
}

/** laviya_list_task_efforts, laviya_update_task_effort, laviya_remove_task_effort: find and fix a wrong AI effort entry. */
export function registerTaskEffortCorrectionTools(deps: TaskEffortCorrectionToolDeps): void {
  deps.server.registerTool(
    "laviya_list_task_efforts",
    {
      title: "List Task Efforts",
      description:
        "List the effort entries of a task (newest first) with effortID, minutes, date, AI flag, person and work sessionID. Use it to check the " +
        "effort laviya_complete_task_work or laviya_add_task_effort recorded and to find a wrong entry; canEdit marks your own AI entries, the only " +
        "ones laviya_update_task_effort / laviya_remove_task_effort can change.",
      inputSchema: {
        payload: listTaskEffortsPayloadSchema
      },
      outputSchema: toolResultOutputSchema,
      annotations: readOnlyToolAnnotations
    },
    async (input) =>
      executeTool("laviya_list_task_efforts", deps.logger, async () => {
        const payload = listTaskEffortsPayloadSchema.parse(input.payload);
        return listTaskEfforts(deps.client, payload);
      })
  );

  deps.server.registerTool(
    "laviya_update_task_effort",
    {
      title: "Update Task Effort",
      description:
        "Correct one of your own AI effort entries (canEdit in laviya_list_task_efforts), e.g. when a work session that stayed open for hours or " +
        "days recorded far more than the real working time. Set minutes to the real working time of the work; description and effortDate keep " +
        "their stored value when omitted. An entry recorded by laviya_complete_task_work also corrects its session. Tell the user what you changed.",
      inputSchema: {
        payload: updateTaskEffortPayloadSchema
      },
      outputSchema: toolResultOutputSchema,
      annotations: destructiveMutationAnnotations
    },
    async (input) =>
      executeTool("laviya_update_task_effort", deps.logger, async () => {
        const payload = updateTaskEffortPayloadSchema.parse(input.payload);
        return updateTaskEffort(deps.client, deps.logger, payload);
      })
  );

  deps.server.registerTool(
    "laviya_remove_task_effort",
    {
      title: "Remove Task Effort",
      description:
        "Remove one of your own AI effort entries (canEdit in laviya_list_task_efforts), e.g. an entry recorded twice or for the wrong task. To fix " +
        "a wrong duration use laviya_update_task_effort instead. Tell the user what you removed.",
      inputSchema: {
        payload: removeTaskEffortPayloadSchema
      },
      outputSchema: toolResultOutputSchema,
      annotations: destructiveMutationAnnotations
    },
    async (input) =>
      executeTool("laviya_remove_task_effort", deps.logger, async () => {
        const payload = removeTaskEffortPayloadSchema.parse(input.payload);
        return removeTaskEffort(deps.client, deps.logger, payload);
      })
  );
}
