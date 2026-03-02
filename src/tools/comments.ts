import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { WordPressClient } from '../wordpress-client.js';

export function registerCommentTools(server: McpServer, client: WordPressClient): void {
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
    'list_comments',
    {
      title: 'List Comments',
      description: 'List WordPress comments with optional filters for moderation.',
      inputSchema: {
        status: z
          .enum(['approved', 'hold', 'spam', 'trash'])
          .optional()
          .describe('Filter by comment status'),
        post: z.number().optional().describe('Filter by post ID'),
        search: z.string().optional().describe('Search term'),
        per_page: z.number().optional().describe('Number per page (default: 20, max: 100)'),
        page: z.number().optional().describe('Page number'),
        orderby: z
          .enum(['date', 'date_gmt', 'id'])
          .optional()
          .describe('Sort field'),
        order: z.enum(['asc', 'desc']).optional().describe('Sort direction'),
      },
    },
    async (args) => {
      try {
        const comments = await client.listComments(args);
        const summary = comments.map(c => ({
          id: c.id,
          post: c.post,
          author_name: c.author_name,
          date: c.date,
          status: c.status,
          content: c.content.rendered,
          parent: c.parent,
          link: c.link,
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
    'get_comment',
    {
      title: 'Get Comment',
      description: 'Get a single comment by ID with full content and author information.',
      inputSchema: {
        id: z.number().describe('The comment ID'),
      },
    },
    async ({ id }) => {
      try {
        const comment = await client.getComment(id);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(comment, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );

  server.registerTool(
    'moderate_comment',
    {
      title: 'Moderate Comment',
      description:
        'Change the status of a comment. Use this for comment moderation: approve, hold, mark as spam, or trash.',
      inputSchema: {
        id: z.number().describe('The comment ID to moderate'),
        status: z
          .enum(['approved', 'hold', 'spam', 'trash'])
          .describe('New comment status'),
      },
    },
    async ({ id, status }) => {
      try {
        const comment = await client.updateComment(id, { status });
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  id: comment.id,
                  status: comment.status,
                  post: comment.post,
                  author_name: comment.author_name,
                  message: `Comment ${comment.id} status changed to "${status}"`,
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

  server.registerTool(
    'reply_to_comment',
    {
      title: 'Reply to Comment',
      description: 'Reply to a comment as the authenticated WordPress user.',
      inputSchema: {
        post: z.number().describe('The post ID the comment belongs to'),
        parent: z.number().describe('The parent comment ID to reply to'),
        content: z.string().describe('Reply content (HTML supported)'),
      },
    },
    async (args) => {
      try {
        const comment = await client.createComment(args);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  id: comment.id,
                  post: comment.post,
                  parent: comment.parent,
                  status: comment.status,
                  message: `Reply posted as comment ${comment.id}`,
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
