import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LaviyaApiClient } from "../client/laviyaApiClient.js";
import type { Logger } from "../utils/logger.js";
export interface AddTaskEffortToolDeps {
    server: McpServer;
    client: LaviyaApiClient;
    logger: Logger;
}
export declare function registerAddTaskEffortTool(deps: AddTaskEffortToolDeps): void;
//# sourceMappingURL=addTaskEffortTool.d.ts.map