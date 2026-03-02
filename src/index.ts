#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { WordPressClient } from './wordpress-client.js';
import { WordPressConfig } from './types.js';
import { registerContentTools } from './tools/content.js';
import { registerMediaTools } from './tools/media.js';
import { registerTaxonomyTools } from './tools/taxonomy.js';
import { registerCommentTools } from './tools/comments.js';
import { registerUserTools } from './tools/users.js';
import { registerPluginThemeTools } from './tools/plugins-themes.js';
import { registerSiteTools } from './tools/site.js';
import { registerMenuTools } from './tools/menus.js';
import { registerHealthTools } from './health/health-endpoints.js';

class WordPressMCPServer {
  private server: McpServer;
  private client: WordPressClient;

  constructor() {
    const config = this.loadConfig();
    this.client = new WordPressClient(config);

    this.server = new McpServer({
      name: 'wordpress-mcp',
      version: '0.1.0',
    });

    this.registerAllTools();

    process.on('SIGINT', async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  private loadConfig(): WordPressConfig {
    const siteUrl = process.env.WP_SITE_URL;
    const username = process.env.WP_USERNAME;
    const applicationPassword = process.env.WP_APPLICATION_PASSWORD;

    if (!siteUrl || !username || !applicationPassword) {
      console.error(
        'Missing required environment variables: WP_SITE_URL, WP_USERNAME, WP_APPLICATION_PASSWORD'
      );
      console.error('Generate an Application Password at: WP Admin -> Users -> Profile -> Application Passwords');
      process.exit(1);
    }

    return {
      siteUrl,
      username,
      applicationPassword,
      rateLimit: process.env.WP_RATE_LIMIT ? parseInt(process.env.WP_RATE_LIMIT, 10) : undefined,
      rateWindow: process.env.WP_RATE_WINDOW
        ? parseInt(process.env.WP_RATE_WINDOW, 10)
        : undefined,
      timeout: process.env.WP_TIMEOUT ? parseInt(process.env.WP_TIMEOUT, 10) : undefined,
    };
  }

  private registerAllTools(): void {
    registerContentTools(this.server, this.client);
    registerMediaTools(this.server, this.client);
    registerTaxonomyTools(this.server, this.client);
    registerCommentTools(this.server, this.client);
    registerUserTools(this.server, this.client);
    registerPluginThemeTools(this.server, this.client);
    registerSiteTools(this.server, this.client);
    registerMenuTools(this.server, this.client);
    registerHealthTools(this.server, this.client);
  }

  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('WordPress MCP Server running on stdio');
  }
}

const server = new WordPressMCPServer();
server.run().catch(error => {
  console.error('Failed to start WordPress MCP server:', error);
  process.exit(1);
});
