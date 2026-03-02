import axios, { AxiosInstance } from 'axios';
import {
  WordPressConfig,
  WPPost,
  WPPage,
  WPMedia,
  WPUser,
  WPComment,
  WPCategory,
  WPTag,
  WPPlugin,
  WPTheme,
  WPSettings,
  WPMenu,
  WPPostType,
  WPSearchResult,
  WPSiteInfo,
} from './types.js';
import { createWordPressRateLimiter } from './rate-limiter.js';
import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js';

export class WordPressClient {
  private axiosInstance: AxiosInstance;
  private rateLimiter;

  constructor(private config: WordPressConfig) {
    // Enforce HTTPS (except localhost for development)
    const url = new URL(config.siteUrl);
    if (url.protocol !== 'https:' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
      throw new Error(
        'WP_SITE_URL must use HTTPS. Application Passwords are transmitted as Base64-encoded plaintext and require HTTPS for security.'
      );
    }

    const authToken = Buffer.from(
      `${config.username}:${config.applicationPassword}`
    ).toString('base64');

    this.axiosInstance = axios.create({
      baseURL: `${config.siteUrl.replace(/\/+$/, '')}/wp-json`,
      headers: {
        Authorization: `Basic ${authToken}`,
        'Content-Type': 'application/json',
      },
      timeout: config.timeout || 30000,
    });

    this.rateLimiter = createWordPressRateLimiter();

    // Rate limiting interceptor
    this.axiosInstance.interceptors.request.use(async axiosConfig => {
      await this.rateLimiter.waitForAvailableToken();
      return axiosConfig;
    });
  }

  private async handleRequest<T>(requestFn: () => Promise<T>): Promise<T> {
    try {
      return await requestFn();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const wpError = error.response?.data as { code?: string; message?: string } | undefined;
        const message = wpError?.message || error.message;

        if (status === 401) {
          throw new McpError(
            ErrorCode.InvalidRequest,
            'Authentication failed. Check WP_USERNAME and WP_APPLICATION_PASSWORD.'
          );
        }
        if (status === 403) {
          throw new McpError(
            ErrorCode.InvalidRequest,
            `Insufficient permissions: ${message}`
          );
        }
        if (status === 404) {
          throw new McpError(
            ErrorCode.InvalidRequest,
            `Resource not found: ${message}`
          );
        }
        if (status === 429) {
          await new Promise(resolve => setTimeout(resolve, 2000));
          return this.handleRequest(requestFn);
        }
        throw new McpError(
          ErrorCode.InternalError,
          `WordPress API Error: ${status} - ${message}`
        );
      }
      throw new McpError(ErrorCode.InternalError, 'An unexpected error occurred');
    }
  }

  // ─── Connection Validation ───

  async validateConnection(): Promise<WPUser> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPUser>('/wp/v2/users/me', {
        params: { context: 'edit' },
      });
      return response.data;
    });
  }

  // ─── Site Info ───

  async getSiteInfo(): Promise<WPSiteInfo> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPSiteInfo>('/');
      return response.data;
    });
  }

  async getSettings(): Promise<WPSettings> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPSettings>('/wp/v2/settings');
      return response.data;
    });
  }

  async updateSettings(settings: Partial<WPSettings>): Promise<WPSettings> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post<WPSettings>('/wp/v2/settings', settings);
      return response.data;
    });
  }

  async getPostTypes(): Promise<Record<string, WPPostType>> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<Record<string, WPPostType>>('/wp/v2/types');
      return response.data;
    });
  }

  // ─── Posts ───

  async listPosts(params: Record<string, unknown> = {}): Promise<WPPost[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPPost[]>('/wp/v2/posts', {
        params: { context: 'edit', per_page: 20, ...params },
      });
      return response.data;
    });
  }

  async getPost(id: number): Promise<WPPost> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPPost>(`/wp/v2/posts/${id}`, {
        params: { context: 'edit' },
      });
      return response.data;
    });
  }

  async createPost(data: Record<string, unknown>): Promise<WPPost> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post<WPPost>('/wp/v2/posts', data);
      return response.data;
    });
  }

  async updatePost(id: number, data: Record<string, unknown>): Promise<WPPost> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post<WPPost>(`/wp/v2/posts/${id}`, data);
      return response.data;
    });
  }

  async deletePost(id: number, force: boolean = false): Promise<WPPost> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.delete<WPPost>(`/wp/v2/posts/${id}`, {
        params: { force },
      });
      return response.data;
    });
  }

  // ─── Pages ───

  async listPages(params: Record<string, unknown> = {}): Promise<WPPage[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPPage[]>('/wp/v2/pages', {
        params: { context: 'edit', per_page: 20, ...params },
      });
      return response.data;
    });
  }

  async getPage(id: number): Promise<WPPage> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPPage>(`/wp/v2/pages/${id}`, {
        params: { context: 'edit' },
      });
      return response.data;
    });
  }

  async createPage(data: Record<string, unknown>): Promise<WPPage> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post<WPPage>('/wp/v2/pages', data);
      return response.data;
    });
  }

  async updatePage(id: number, data: Record<string, unknown>): Promise<WPPage> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post<WPPage>(`/wp/v2/pages/${id}`, data);
      return response.data;
    });
  }

  // ─── Search ───

  async searchContent(params: Record<string, unknown> = {}): Promise<WPSearchResult[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPSearchResult[]>('/wp/v2/search', {
        params: { per_page: 20, ...params },
      });
      return response.data;
    });
  }

  // ─── Media ───

  async listMedia(params: Record<string, unknown> = {}): Promise<WPMedia[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPMedia[]>('/wp/v2/media', {
        params: { per_page: 20, ...params },
      });
      return response.data;
    });
  }

  async getMedia(id: number): Promise<WPMedia> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPMedia>(`/wp/v2/media/${id}`);
      return response.data;
    });
  }

  async uploadMedia(
    fileBuffer: Buffer,
    filename: string,
    mimeType: string,
    meta?: Record<string, unknown>
  ): Promise<WPMedia> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post<WPMedia>('/wp/v2/media', fileBuffer, {
        headers: {
          'Content-Type': mimeType,
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      });
      // Update metadata if provided
      if (meta && Object.keys(meta).length > 0) {
        const updateResponse = await this.axiosInstance.post<WPMedia>(
          `/wp/v2/media/${response.data.id}`,
          meta
        );
        return updateResponse.data;
      }
      return response.data;
    });
  }

  async updateMedia(id: number, data: Record<string, unknown>): Promise<WPMedia> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post<WPMedia>(`/wp/v2/media/${id}`, data);
      return response.data;
    });
  }

  // ─── Categories ───

  async listCategories(params: Record<string, unknown> = {}): Promise<WPCategory[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPCategory[]>('/wp/v2/categories', {
        params: { per_page: 100, ...params },
      });
      return response.data;
    });
  }

  async createCategory(data: Record<string, unknown>): Promise<WPCategory> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post<WPCategory>('/wp/v2/categories', data);
      return response.data;
    });
  }

  // ─── Tags ───

  async listTags(params: Record<string, unknown> = {}): Promise<WPTag[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPTag[]>('/wp/v2/tags', {
        params: { per_page: 100, ...params },
      });
      return response.data;
    });
  }

  async createTag(data: Record<string, unknown>): Promise<WPTag> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post<WPTag>('/wp/v2/tags', data);
      return response.data;
    });
  }

  // ─── Comments ───

  async listComments(params: Record<string, unknown> = {}): Promise<WPComment[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPComment[]>('/wp/v2/comments', {
        params: { per_page: 20, ...params },
      });
      return response.data;
    });
  }

  async getComment(id: number): Promise<WPComment> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPComment>(`/wp/v2/comments/${id}`);
      return response.data;
    });
  }

  async updateComment(id: number, data: Record<string, unknown>): Promise<WPComment> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post<WPComment>(`/wp/v2/comments/${id}`, data);
      return response.data;
    });
  }

  async createComment(data: Record<string, unknown>): Promise<WPComment> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post<WPComment>('/wp/v2/comments', data);
      return response.data;
    });
  }

  // ─── Users ───

  async listUsers(params: Record<string, unknown> = {}): Promise<WPUser[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPUser[]>('/wp/v2/users', {
        params: { context: 'edit', per_page: 20, ...params },
      });
      return response.data;
    });
  }

  async getUser(id: number): Promise<WPUser> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPUser>(`/wp/v2/users/${id}`, {
        params: { context: 'edit' },
      });
      return response.data;
    });
  }

  async getCurrentUser(): Promise<WPUser> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPUser>('/wp/v2/users/me', {
        params: { context: 'edit' },
      });
      return response.data;
    });
  }

  // ─── Plugins ───

  async listPlugins(): Promise<WPPlugin[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPPlugin[]>('/wp/v2/plugins');
      return response.data;
    });
  }

  async updatePlugin(plugin: string, data: Record<string, unknown>): Promise<WPPlugin> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post<WPPlugin>(
        `/wp/v2/plugins/${encodeURIComponent(plugin)}`,
        data
      );
      return response.data;
    });
  }

  // ─── Themes ───

  async listThemes(): Promise<WPTheme[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPTheme[]>('/wp/v2/themes');
      return response.data;
    });
  }

  async getActiveTheme(): Promise<WPTheme | undefined> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPTheme[]>('/wp/v2/themes', {
        params: { status: 'active' },
      });
      return response.data[0];
    });
  }

  async switchTheme(stylesheet: string): Promise<void> {
    // WP REST API switches theme by activating via the themes endpoint
    return this.handleRequest(async () => {
      await this.axiosInstance.post(`/wp/v2/themes/${encodeURIComponent(stylesheet)}`, {
        status: 'active',
      });
    });
  }

  // ─── Menus ───

  async listMenus(params: Record<string, unknown> = {}): Promise<WPMenu[]> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPMenu[]>('/wp/v2/menus', {
        params: { per_page: 100, ...params },
      });
      return response.data;
    });
  }

  async getMenu(id: number): Promise<WPMenu> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.get<WPMenu>(`/wp/v2/menus/${id}`);
      return response.data;
    });
  }

  async updateMenu(id: number, data: Record<string, unknown>): Promise<WPMenu> {
    return this.handleRequest(async () => {
      const response = await this.axiosInstance.post<WPMenu>(`/wp/v2/menus/${id}`, data);
      return response.data;
    });
  }

  // ─── Utility: Download file from URL for media upload ───

  async downloadFile(url: string): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    return this.handleRequest(async () => {
      const response = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: this.config.timeout || 30000,
      });
      const contentType = response.headers['content-type'] || 'application/octet-stream';
      const urlPath = new URL(url).pathname;
      const filename = urlPath.split('/').pop() || 'upload';
      return {
        buffer: Buffer.from(response.data),
        mimeType: contentType,
        filename,
      };
    });
  }
}
