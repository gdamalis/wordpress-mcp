import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { WordPressClient } from '../wordpress-client.js';

export function registerUserTools(server: McpServer, client: WordPressClient): void {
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
    'list_users',
    {
      title: 'List Users',
      description: 'List WordPress users with optional filters. Returns name, email, roles, and registration date.',
      inputSchema: {
        roles: z
          .string()
          .optional()
          .describe('Filter by role (e.g., "administrator", "editor", "author", "subscriber")'),
        search: z.string().optional().describe('Search by name, username, or email'),
        per_page: z.number().optional().describe('Number per page (default: 20, max: 100)'),
        page: z.number().optional().describe('Page number'),
        orderby: z
          .enum(['id', 'name', 'slug', 'registered_date', 'email'])
          .optional()
          .describe('Sort field'),
        order: z.enum(['asc', 'desc']).optional().describe('Sort direction'),
      },
    },
    async (args) => {
      try {
        const users = await client.listUsers(args);
        const summary = users.map(u => ({
          id: u.id,
          username: u.username,
          name: u.name,
          email: u.email,
          roles: u.roles,
          registered_date: u.registered_date,
          link: u.link,
        }));
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(summary, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );

  server.registerTool(
    'get_user',
    {
      title: 'Get User',
      description: 'Get a single WordPress user by ID with full profile information.',
      inputSchema: {
        id: z.number().describe('The user ID'),
      },
    },
    async ({ id }) => {
      try {
        const user = await client.getUser(id);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(user, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );

  server.registerTool(
    'get_current_user',
    {
      title: 'Get Current User',
      description:
        'Get the authenticated user\'s profile. Useful for verifying the connection and understanding the current user\'s permissions and role.',
      inputSchema: {},
    },
    async () => {
      try {
        const user = await client.getCurrentUser();
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(user, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );
}
