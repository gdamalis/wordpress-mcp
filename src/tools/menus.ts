import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { WordPressClient } from '../wordpress-client.js';

export function registerMenuTools(server: McpServer, client: WordPressClient): void {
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
    'list_menus',
    {
      title: 'List Menus',
      description: 'List all WordPress navigation menus with their assigned locations.',
      inputSchema: {
        per_page: z.number().optional().describe('Number per page (default: 100)'),
        page: z.number().optional().describe('Page number'),
      },
    },
    async (args) => {
      try {
        const menus = await client.listMenus(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(menus, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );

  server.registerTool(
    'get_menu',
    {
      title: 'Get Menu',
      description: 'Get a single navigation menu by ID with its details and assigned locations.',
      inputSchema: {
        id: z.number().describe('The menu ID'),
      },
    },
    async ({ id }) => {
      try {
        const menu = await client.getMenu(id);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(menu, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );

  server.registerTool(
    'update_menu',
    {
      title: 'Update Menu',
      description: 'Update a navigation menu\'s name, description, or assigned locations.',
      inputSchema: {
        id: z.number().describe('The menu ID to update'),
        name: z.string().optional().describe('New menu name'),
        description: z.string().optional().describe('New menu description'),
        locations: z.array(z.string()).optional().describe('Theme locations to assign this menu to'),
        auto_add: z.boolean().optional().describe('Whether to auto-add new top-level pages'),
      },
    },
    async ({ id, ...data }) => {
      try {
        const menu = await client.updateMenu(id, data);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  id: menu.id,
                  name: menu.name,
                  locations: menu.locations,
                  message: `Menu "${menu.name}" updated successfully`,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );
}
