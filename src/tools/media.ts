import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { WordPressClient } from '../wordpress-client.js';

export function registerMediaTools(server: McpServer, client: WordPressClient): void {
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
    'list_media',
    {
      title: 'List Media',
      description: 'List items in the WordPress media library with optional filters.',
      inputSchema: {
        media_type: z
          .enum(['image', 'video', 'audio', 'application'])
          .optional()
          .describe('Filter by media type'),
        mime_type: z
          .string()
          .optional()
          .describe('Filter by MIME type (e.g., "image/jpeg", "application/pdf")'),
        search: z.string().optional().describe('Search term'),
        per_page: z.number().optional().describe('Number per page (default: 20, max: 100)'),
        page: z.number().optional().describe('Page number'),
      },
    },
    async (args) => {
      try {
        const media = await client.listMedia(args);
        const summary = media.map(m => ({
          id: m.id,
          title: m.title.rendered,
          media_type: m.media_type,
          mime_type: m.mime_type,
          source_url: m.source_url,
          alt_text: m.alt_text,
          date: m.date,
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
    'get_media',
    {
      title: 'Get Media',
      description:
        'Get a single media item by ID. Returns source URL, available sizes (thumbnail, medium, large, full), alt text, caption, and description.',
      inputSchema: {
        id: z.number().describe('The media item ID'),
      },
    },
    async ({ id }) => {
      try {
        const media = await client.getMedia(id);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(media, null, 2) }],
        };
      } catch (error) {
        return handleError(error);
      }
    }
  );

  server.registerTool(
    'upload_media',
    {
      title: 'Upload Media',
      description:
        'Upload a file to the WordPress media library from a URL or base64-encoded data. Does NOT read from local filesystem.',
      inputSchema: {
        source_url: z
          .string()
          .optional()
          .describe('URL to download the file from (provide this OR base64_data)'),
        base64_data: z
          .string()
          .optional()
          .describe('Base64-encoded file data (provide this OR source_url)'),
        filename: z
          .string()
          .optional()
          .describe('Filename for the upload (required with base64_data)'),
        mime_type: z
          .string()
          .optional()
          .describe('MIME type (required with base64_data, e.g., "image/png")'),
        alt_text: z.string().optional().describe('Alt text for the media item'),
        caption: z.string().optional().describe('Caption for the media item'),
        description: z.string().optional().describe('Description for the media item'),
        title: z.string().optional().describe('Title for the media item'),
      },
    },
    async ({ source_url, base64_data, filename, mime_type, alt_text, caption, description, title }) => {
      try {
        let buffer: Buffer;
        let finalFilename: string;
        let finalMimeType: string;

        if (source_url) {
          const downloaded = await client.downloadFile(source_url);
          buffer = downloaded.buffer;
          finalFilename = filename || downloaded.filename;
          finalMimeType = mime_type || downloaded.mimeType;
        } else if (base64_data) {
          if (!filename || !mime_type) {
            return {
              content: [
                {
                  type: 'text' as const,
                  text: 'Error: filename and mime_type are required when using base64_data',
                },
              ],
              isError: true,
            };
          }
          buffer = Buffer.from(base64_data, 'base64');
          finalFilename = filename;
          finalMimeType = mime_type;
        } else {
          return {
            content: [
              {
                type: 'text' as const,
                text: 'Error: Either source_url or base64_data must be provided',
              },
            ],
            isError: true,
          };
        }

        const meta: Record<string, unknown> = {};
        if (alt_text) meta.alt_text = alt_text;
        if (caption) meta.caption = caption;
        if (description) meta.description = description;
        if (title) meta.title = title;

        const media = await client.uploadMedia(buffer, finalFilename, finalMimeType, meta);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  id: media.id,
                  title: media.title.rendered,
                  source_url: media.source_url,
                  media_type: media.media_type,
                  mime_type: media.mime_type,
                  message: `Media uploaded successfully with ID ${media.id}`,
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
    'update_media',
    {
      title: 'Update Media',
      description:
        'Update metadata for an existing media item (alt text, caption, description, title). Does not re-upload the file.',
      inputSchema: {
        id: z.number().describe('The media item ID to update'),
        alt_text: z.string().optional().describe('New alt text'),
        caption: z.string().optional().describe('New caption'),
        description: z.string().optional().describe('New description'),
        title: z.string().optional().describe('New title'),
      },
    },
    async ({ id, ...data }) => {
      try {
        const media = await client.updateMedia(id, data);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  id: media.id,
                  title: media.title.rendered,
                  alt_text: media.alt_text,
                  source_url: media.source_url,
                  message: `Media ${media.id} updated successfully`,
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
