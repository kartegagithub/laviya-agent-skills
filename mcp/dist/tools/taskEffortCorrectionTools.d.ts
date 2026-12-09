import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LaviyaApiClient } from "../client/laviyaApiClient.js";
import type { Logger } from "../utils/logger.js";
export interface TaskEffortCorrectionToolDeps {
    server: McpServer;
    client: LaviyaApiClient;
    logger: Logger;
}
/** laviya_list_task_efforts, laviya_update_task_effort, laviya_remove_task_effort: find and fix a wrong AI effort entry. */
export declare function registerTaskEffortCorrectionTools(deps: TaskEffortCorrectionToolDeps): void;
//# sourceMappingURL=taskEffortCorrectionTools.d.ts.map