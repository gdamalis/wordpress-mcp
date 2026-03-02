import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WordPressClient } from '../wordpress-client.js';

export function registerHealthTools(server: McpServer, client: WordPressClient): void {
  const handleError = (error: unknown) => ({
    content: [
      {
        type: 'text' as const,
        text: `Error: ${error instanceof Error ? error.message : 'Unknown error occurred'}`,
      },
    ],
    isError: true,
  });

  server.registerTool(
    'get_health',
    {
      title: 'Health Check',
      description:
        'Check the health of the WordPress MCP connection. Verifies authentication, site reachability, and returns basic diagnostics.',
      inputSchema: {},
    },
    async () => {
      try {
        const startTime = Date.now();

        // Test authentication
        const user = await client.validateConnection();
        const authTime = Date.now() - startTime;

        // Test site info
        const siteStart = Date.now();
        const siteInfo = await client.getSiteInfo();
        const siteTime = Date.now() - siteStart;

        const health = {
          status: 'healthy',
          connection: {
            authenticated: true,
            user: {
              id: user.id,
              username: user.username,
              name: user.name,
              roles: user.roles,
            },
            response_time_ms: authTime,
          },
          site: {
            name: siteInfo.name,
            url: siteInfo.url,
            namespaces: siteInfo.namespaces,
            response_time_ms: siteTime,
          },
          timestamp: new Date().toISOString(),
        };

        return {
          content: [{ type: 'text' as const, text: JSON.stringify(health, null, 2) }],
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  status: 'unhealthy',
                  error: error instanceof Error ? error.message : 'Unknown error',
                  timestamp: new Date().toISOString(),
                },
                null,
                2
              ),
            },
          ],
          isError: true,
        };
      }
    }
  );

  server.registerTool(
    'get_health_detailed',
    {
      title: 'Detailed Health Check',
      description:
        'Run a comprehensive health check that tests all major API endpoints: authentication, posts, pages, media, comments, users, categories, tags, plugins, themes, and menus.',
      inputSchema: {},
    },
    async () => {
      const results: Record<string, { status: string; response_time_ms: number; error?: string }> = {};

      const endpoints = [
        { name: 'authentication', fn: () => client.validateConnection() },
        { name: 'site_info', fn: () => client.getSiteInfo() },
        { name: 'settings', fn: () => client.getSettings() },
        { name: 'posts', fn: () => client.listPosts({ per_page: 1 }) },
        { name: 'pages', fn: () => client.listPages({ per_page: 1 }) },
        { name: 'media', fn: () => client.listMedia({ per_page: 1 }) },
        { name: 'comments', fn: () => client.listComments({ per_page: 1 }) },
        { name: 'users', fn: () => client.listUsers({ per_page: 1 }) },
        { name: 'categories', fn: () => client.listCategories({ per_page: 1 }) },
        { name: 'tags', fn: () => client.listTags({ per_page: 1 }) },
        { name: 'post_types', fn: () => client.getPostTypes() },
      ];

      // Test plugins and themes separately (require admin)
      const adminEndpoints = [
        { name: 'plugins', fn: () => client.listPlugins() },
        { name: 'themes', fn: () => client.listThemes() },
        { name: 'menus', fn: () => client.listMenus({ per_page: 1 }) },
      ];

      for (const endpoint of [...endpoints, ...adminEndpoints]) {
        const start = Date.now();
        try {
          await endpoint.fn();
          results[endpoint.name] = {
            status: 'ok',
            response_time_ms: Date.now() - start,
          };
        } catch (error) {
          results[endpoint.name] = {
            status: 'error',
            response_time_ms: Date.now() - start,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      }

      const allOk = Object.values(results).every(r => r.status === 'ok');
      const health = {
        status: allOk ? 'healthy' : 'degraded',
        endpoints: results,
        timestamp: new Date().toISOString(),
      };

      return {
        content: [{ type: 'text' as const, text: JSON.stringify(health, null, 2) }],
        isError: !allOk,
      };
    }
  );
}
