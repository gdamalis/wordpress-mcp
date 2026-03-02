import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { WordPressClient } from '../wordpress-client.js';

export function registerTaxonomyTools(server: McpServer, client: WordPressClient): void {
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
    'list_categories',
    {
      title: 'List Categories',
      description: 'List all WordPress categories with optional filters.',
      inputSchema: {
        search: z.string().optional().describe('Search term'),
        parent: z.number().optional().describe('Filter by parent category ID'),
        hide_empty: z.boolean().optional().describe('Hide categories with no posts (default: false)'),
        per_page: z.number().optional().describe('Number per page (default: 100)'),
        page: z.number().optional().describe('Page number'),
        orderby: z
          .enum(['id', 'name', 'slug', 'count'])
          .optional()
          .describe('Sort field'),
        order: z.enum(['asc', 'desc']).optional().describe('Sort direction'),
      },
    },
    async (args) => {
      try {
        const categories = await client.listCategories(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(categories, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );

  server.registerTool(
    'create_category',
    {
      title: 'Create Category',
      description: 'Create a new WordPress category.',
      inputSchema: {
        name: z.string().describe('Category name'),
        description: z.string().optional().describe('Category description'),
        parent: z.number().optional().describe('Parent category ID for nested categories'),
        slug: z.string().optional().describe('URL slug (auto-generated from name if omitted)'),
      },
    },
    async (args) => {
      try {
        const category = await client.createCategory(args);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  id: category.id,
                  name: category.name,
                  slug: category.slug,
                  parent: category.parent,
                  message: `Category "${category.name}" created with ID ${category.id}`,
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
    'list_tags',
    {
      title: 'List Tags',
      description: 'List all WordPress tags with optional filters.',
      inputSchema: {
        search: z.string().optional().describe('Search term'),
        hide_empty: z.boolean().optional().describe('Hide tags with no posts (default: false)'),
        per_page: z.number().optional().describe('Number per page (default: 100)'),
        page: z.number().optional().describe('Page number'),
        orderby: z
          .enum(['id', 'name', 'slug', 'count'])
          .optional()
          .describe('Sort field'),
        order: z.enum(['asc', 'desc']).optional().describe('Sort direction'),
      },
    },
    async (args) => {
      try {
        const tags = await client.listTags(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(tags, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );

  server.registerTool(
    'create_tag',
    {
      title: 'Create Tag',
      description: 'Create a new WordPress tag.',
      inputSchema: {
        name: z.string().describe('Tag name'),
        description: z.string().optional().describe('Tag description'),
        slug: z.string().optional().describe('URL slug (auto-generated from name if omitted)'),
      },
    },
    async (args) => {
      try {
        const tag = await client.createTag(args);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  id: tag.id,
                  name: tag.name,
                  slug: tag.slug,
                  message: `Tag "${tag.name}" created with ID ${tag.id}`,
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
    'manage_post_terms',
    {
      title: 'Manage Post Terms',
      description:
        'Set categories and/or tags on a post in one call. Replaces existing assignments for the provided taxonomy.',
      inputSchema: {
        post_id: z.number().describe('The post ID'),
        categories: z.array(z.number()).optional().describe('Category IDs to assign (replaces existing)'),
        tags: z.array(z.number()).optional().describe('Tag IDs to assign (replaces existing)'),
      },
    },
    async ({ post_id, categories, tags }) => {
      try {
        const data: Record<string, unknown> = {};
        if (categories !== undefined) data.categories = categories;
        if (tags !== undefined) data.tags = tags;

        const post = await client.updatePost(post_id, data);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  id: post.id,
                  title: post.title.raw || post.title.rendered,
                  categories: post.categories,
                  tags: post.tags,
                  message: `Terms updated for post ${post.id}`,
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
