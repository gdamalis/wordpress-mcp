import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { WordPressClient } from '../wordpress-client.js';

export function registerSiteTools(server: McpServer, client: WordPressClient): void {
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
    'get_site_info',
    {
      title: 'Get Site Info',
      description:
        'Get WordPress site information including name, description, URL, WordPress version, available namespaces, and API routes. Use this to discover what the site supports.',
      inputSchema: {},
    },
    async () => {
      try {
        const info = await client.getSiteInfo();
        // Return a useful subset rather than the full routes object
        const summary = {
          name: info.name,
          description: info.description,
          url: info.url,
          home: info.home,
          gmt_offset: info.gmt_offset,
          timezone_string: info.timezone_string,
          namespaces: info.namespaces,
        };
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(summary, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );

  server.registerTool(
    'get_settings',
    {
      title: 'Get Settings',
      description:
        'Get WordPress site settings: title, tagline, timezone, date/time format, posts per page, and default category/comment/ping status.',
      inputSchema: {},
    },
    async () => {
      try {
        const settings = await client.getSettings();
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(settings, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );

  server.registerTool(
    'update_settings',
    {
      title: 'Update Settings',
      description: 'Update WordPress site settings. Only provided fields will be changed. Requires administrator role.',
      inputSchema: {
        title: z.string().optional().describe('Site title'),
        description: z.string().optional().describe('Site tagline/description'),
        timezone: z.string().optional().describe('Timezone string (e.g., "America/New_York")'),
        date_format: z.string().optional().describe('PHP date format string'),
        time_format: z.string().optional().describe('PHP time format string'),
        start_of_week: z.number().optional().describe('Start of week (0=Sunday, 1=Monday, etc.)'),
        language: z.string().optional().describe('Site language code'),
        posts_per_page: z.number().optional().describe('Posts per page'),
        default_comment_status: z.enum(['open', 'closed']).optional().describe('Default comment status for new posts'),
        default_ping_status: z.enum(['open', 'closed']).optional().describe('Default ping status for new posts'),
      },
    },
    async (args) => {
      try {
        const settings = await client.updateSettings(args);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                { ...settings, message: 'Settings updated successfully' },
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

  server.registerTool(
    'get_post_types',
    {
      title: 'Get Post Types',
      description:
        'List all registered post types with their REST base routes and capabilities. Useful for discovering custom post types including Divi\'s "et_pb_layout" (Divi Library layouts).',
      inputSchema: {},
    },
    async () => {
      try {
        const types = await client.getPostTypes();
        const summary = Object.entries(types).map(([slug, type]) => ({
          slug,
          name: type.name,
          description: type.description,
          rest_base: type.rest_base,
          rest_namespace: type.rest_namespace,
          hierarchical: type.hierarchical,
          taxonomies: type.taxonomies,
        }));
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(summary, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );
}
