import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { LaviyaApiClient } from "../client/laviyaApiClient.js";
import type { Logger } from "../utils/logger.js";
export interface UpdateTaskTitleToolDeps {
    server: McpServer;
    client: LaviyaApiClient;
    logger: Logger;
}
export declare function registerUpdateTaskTitleTool(deps: UpdateTaskTitleToolDeps): void;
//# sourceMappingURL=updateTaskTitleTool.d.ts.map