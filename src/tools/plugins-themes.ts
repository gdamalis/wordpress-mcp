import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { WordPressClient } from '../wordpress-client.js';

export function registerPluginThemeTools(server: McpServer, client: WordPressClient): void {
  const handleError = (error: unknown) => ({
    content: [
      {
        type: 'text' as const,
        text: `Error: ${error instanceof Error ? error.message : 'Unknown error occurred'}`,
      },
    ],
    isError: true,
  });

  // ─── Plugins ───

  server.registerTool(
    'list_plugins',
    {
      title: 'List Plugins',
      description:
        'List all installed WordPress plugins with their status (active/inactive), version, and author. Requires administrator role.',
      inputSchema: {},
    },
    async () => {
      try {
        const plugins = await client.listPlugins();
        const summary = plugins.map(p => ({
          plugin: p.plugin,
          name: p.name,
          status: p.status,
          version: p.version,
          author: p.author,
          requires_wp: p.requires_wp,
          requires_php: p.requires_php,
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
    'toggle_plugin',
    {
      title: 'Toggle Plugin',
      description:
        'Activate or deactivate a WordPress plugin. This is a reversible operation. Requires administrator role.',
      inputSchema: {
        plugin: z
          .string()
          .describe(
            'Plugin identifier in "folder/file.php" format (as returned by list_plugins)'
          ),
        status: z.enum(['active', 'inactive']).describe('Desired plugin status'),
      },
    },
    async ({ plugin, status }) => {
      try {
        const result = await client.updatePlugin(plugin, { status });
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  plugin: result.plugin,
                  name: result.name,
                  status: result.status,
                  message: `Plugin "${result.name}" is now ${result.status}`,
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

  // ─── Themes ───

  server.registerTool(
    'list_themes',
    {
      title: 'List Themes',
      description: 'List all installed WordPress themes with their status and version.',
      inputSchema: {},
    },
    async () => {
      try {
        const themes = await client.listThemes();
        const summary = themes.map(t => ({
          stylesheet: t.stylesheet,
          name: t.name.rendered,
          status: t.status,
          version: t.version,
          author: t.author.rendered,
          screenshot: t.screenshot,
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
    'get_active_theme',
    {
      title: 'Get Active Theme',
      description: 'Get details of the currently active WordPress theme.',
      inputSchema: {},
    },
    async () => {
      try {
        const theme = await client.getActiveTheme();
        if (!theme) {
          return {
            content: [{ type: 'text' as const, text: 'No active theme found' }],
            isError: true,
          };
        }
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(theme, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );

  server.registerTool(
    'switch_theme',
    {
      title: 'Switch Theme',
      description:
        'Activate a different installed theme. WARNING: This changes the site\'s appearance immediately. Requires administrator role.',
      inputSchema: {
        stylesheet: z
          .string()
          .describe('The theme stylesheet slug to activate (as returned by list_themes)'),
      },
    },
    async ({ stylesheet }) => {
      try {
        await client.switchTheme(stylesheet);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  stylesheet,
                  message: `Theme "${stylesheet}" activated successfully`,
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
