import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { WordPressClient } from '../wordpress-client.js';

export function registerContentTools(server: McpServer, client: WordPressClient): void {
  const handleError = (error: unknown) => ({
    content: [
      {
        type: 'text' as const,
        text: `Error: ${error instanceof Error ? error.message : 'Unknown error occurred'}`,
      },
    ],
    isError: true,
  });

  // ─── Posts ───

  server.registerTool(
    'list_posts',
    {
      title: 'List Posts',
      description:
        'List WordPress posts with optional filters. Returns title, excerpt, status, date, categories, and tags for each post.',
      inputSchema: {
        status: z
          .enum(['publish', 'draft', 'pending', 'private', 'future', 'trash'])
          .optional()
          .describe('Filter by post status'),
        search: z.string().optional().describe('Search term to filter posts'),
        categories: z.array(z.number()).optional().describe('Filter by category IDs'),
        tags: z.array(z.number()).optional().describe('Filter by tag IDs'),
        author: z.number().optional().describe('Filter by author user ID'),
        after: z.string().optional().describe('Filter posts published after this ISO 8601 date'),
        before: z.string().optional().describe('Filter posts published before this ISO 8601 date'),
        per_page: z.number().optional().describe('Number of posts per page (default: 20, max: 100)'),
        page: z.number().optional().describe('Page number for pagination'),
        orderby: z
          .enum(['date', 'title', 'slug', 'modified', 'id'])
          .optional()
          .describe('Sort field'),
        order: z.enum(['asc', 'desc']).optional().describe('Sort direction'),
      },
    },
    async (args) => {
      try {
        const posts = await client.listPosts(args);
        const summary = posts.map(p => ({
          id: p.id,
          title: p.title.raw || p.title.rendered,
          status: p.status,
          date: p.date,
          modified: p.modified,
          slug: p.slug,
          link: p.link,
          author: p.author,
          categories: p.categories,
          tags: p.tags,
          excerpt: p.excerpt.raw || p.excerpt.rendered,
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
    'get_post',
    {
      title: 'Get Post',
      description:
        'Get a single WordPress post by ID. Returns full content including raw HTML/shortcodes (useful for Divi pages), meta, featured image, categories, and tags.',
      inputSchema: {
        id: z.number().describe('The post ID'),
      },
    },
    async ({ id }) => {
      try {
        const post = await client.getPost(id);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(post, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );

  server.registerTool(
    'create_post',
    {
      title: 'Create Post',
      description:
        'Create a new WordPress post. Content should be HTML. For Divi pages, use Divi shortcodes in content (e.g., [et_pb_section]...[/et_pb_section]).',
      inputSchema: {
        title: z.string().describe('Post title'),
        content: z.string().optional().describe('Post content (HTML or Divi shortcodes)'),
        status: z
          .enum(['publish', 'draft', 'pending', 'private', 'future'])
          .optional()
          .describe('Post status (default: draft)'),
        excerpt: z.string().optional().describe('Post excerpt'),
        slug: z.string().optional().describe('URL slug'),
        categories: z.array(z.number()).optional().describe('Category IDs to assign'),
        tags: z.array(z.number()).optional().describe('Tag IDs to assign'),
        featured_media: z.number().optional().describe('Featured image media ID'),
        comment_status: z.enum(['open', 'closed']).optional().describe('Comment status'),
        meta: z.record(z.unknown()).optional().describe('Post meta fields'),
      },
    },
    async (args) => {
      try {
        const post = await client.createPost(args);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  id: post.id,
                  title: post.title.raw || post.title.rendered,
                  status: post.status,
                  link: post.link,
                  message: `Post created successfully with ID ${post.id}`,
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
    'update_post',
    {
      title: 'Update Post',
      description: 'Update an existing WordPress post. Only provided fields will be changed.',
      inputSchema: {
        id: z.number().describe('The post ID to update'),
        title: z.string().optional().describe('New title'),
        content: z.string().optional().describe('New content (HTML or Divi shortcodes)'),
        status: z
          .enum(['publish', 'draft', 'pending', 'private', 'future'])
          .optional()
          .describe('New status'),
        excerpt: z.string().optional().describe('New excerpt'),
        slug: z.string().optional().describe('New URL slug'),
        categories: z.array(z.number()).optional().describe('New category IDs'),
        tags: z.array(z.number()).optional().describe('New tag IDs'),
        featured_media: z.number().optional().describe('New featured image media ID'),
        meta: z.record(z.unknown()).optional().describe('Post meta fields to update'),
      },
    },
    async ({ id, ...data }) => {
      try {
        const post = await client.updatePost(id, data);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  id: post.id,
                  title: post.title.raw || post.title.rendered,
                  status: post.status,
                  link: post.link,
                  message: `Post ${post.id} updated successfully`,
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
    'delete_post',
    {
      title: 'Delete Post',
      description:
        'Trash or permanently delete a WordPress post. By default moves to trash. Use force=true for permanent deletion (irreversible).',
      inputSchema: {
        id: z.number().describe('The post ID to delete'),
        force: z
          .boolean()
          .optional()
          .describe('If true, permanently deletes the post. Default: false (moves to trash)'),
      },
    },
    async ({ id, force }) => {
      try {
        const result = await client.deletePost(id, force);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  id: result.id,
                  status: result.status,
                  message: force
                    ? `Post ${id} permanently deleted`
                    : `Post ${id} moved to trash`,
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

  // ─── Pages ───

  server.registerTool(
    'list_pages',
    {
      title: 'List Pages',
      description: 'List WordPress pages with optional filters.',
      inputSchema: {
        status: z
          .enum(['publish', 'draft', 'pending', 'private', 'trash'])
          .optional()
          .describe('Filter by page status'),
        search: z.string().optional().describe('Search term'),
        parent: z.number().optional().describe('Filter by parent page ID'),
        per_page: z.number().optional().describe('Number per page (default: 20, max: 100)'),
        page: z.number().optional().describe('Page number'),
        orderby: z
          .enum(['date', 'title', 'slug', 'modified', 'id', 'menu_order'])
          .optional()
          .describe('Sort field'),
        order: z.enum(['asc', 'desc']).optional().describe('Sort direction'),
      },
    },
    async (args) => {
      try {
        const pages = await client.listPages(args);
        const summary = pages.map(p => ({
          id: p.id,
          title: p.title.raw || p.title.rendered,
          status: p.status,
          date: p.date,
          slug: p.slug,
          link: p.link,
          parent: p.parent,
          template: p.template,
          menu_order: p.menu_order,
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
    'get_page',
    {
      title: 'Get Page',
      description:
        'Get a single WordPress page by ID. Returns full content including raw HTML/shortcodes. For Divi pages, the raw content contains the Divi Builder shortcode structure.',
      inputSchema: {
        id: z.number().describe('The page ID'),
      },
    },
    async ({ id }) => {
      try {
        const page = await client.getPage(id);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(page, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );

  server.registerTool(
    'create_page',
    {
      title: 'Create Page',
      description:
        'Create a new WordPress page. For Divi pages, use Divi shortcodes in content.',
      inputSchema: {
        title: z.string().describe('Page title'),
        content: z.string().optional().describe('Page content (HTML or Divi shortcodes)'),
        status: z
          .enum(['publish', 'draft', 'pending', 'private'])
          .optional()
          .describe('Page status (default: draft)'),
        parent: z.number().optional().describe('Parent page ID for hierarchical pages'),
        template: z.string().optional().describe('Page template file name'),
        menu_order: z.number().optional().describe('Menu order for page ordering'),
        slug: z.string().optional().describe('URL slug'),
        meta: z.record(z.unknown()).optional().describe('Page meta fields'),
      },
    },
    async (args) => {
      try {
        const page = await client.createPage(args);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  id: page.id,
                  title: page.title.raw || page.title.rendered,
                  status: page.status,
                  link: page.link,
                  message: `Page created successfully with ID ${page.id}`,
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
    'update_page',
    {
      title: 'Update Page',
      description: 'Update an existing WordPress page. Only provided fields will be changed.',
      inputSchema: {
        id: z.number().describe('The page ID to update'),
        title: z.string().optional().describe('New title'),
        content: z.string().optional().describe('New content (HTML or Divi shortcodes)'),
        status: z
          .enum(['publish', 'draft', 'pending', 'private'])
          .optional()
          .describe('New status'),
        parent: z.number().optional().describe('New parent page ID'),
        template: z.string().optional().describe('New page template'),
        menu_order: z.number().optional().describe('New menu order'),
        slug: z.string().optional().describe('New URL slug'),
        meta: z.record(z.unknown()).optional().describe('Page meta fields to update'),
      },
    },
    async ({ id, ...data }) => {
      try {
        const page = await client.updatePage(id, data);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  id: page.id,
                  title: page.title.raw || page.title.rendered,
                  status: page.status,
                  link: page.link,
                  message: `Page ${page.id} updated successfully`,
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

  // ─── Search ───

  server.registerTool(
    'search_content',
    {
      title: 'Search Content',
      description:
        'Search across all WordPress content types (posts, pages, custom post types). Returns unified results with title, URL, and content type.',
      inputSchema: {
        search: z.string().describe('Search term'),
        type: z
          .enum(['post', 'term', 'post-format'])
          .optional()
          .describe('Limit search to a specific type'),
        subtype: z
          .string()
          .optional()
          .describe('Limit to specific subtype (e.g., "post", "page", or custom post type slug)'),
        per_page: z.number().optional().describe('Number of results (default: 20, max: 100)'),
        page: z.number().optional().describe('Page number'),
      },
    },
    async (args) => {
      try {
        const results = await client.searchContent(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(results, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );
}
