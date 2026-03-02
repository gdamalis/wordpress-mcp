export interface WordPressConfig {
  siteUrl: string;
  username: string;
  applicationPassword: string;
  rateLimit?: number;
  rateWindow?: number;
  timeout?: number;
}

export interface RateLimiter {
  canMakeRequest(): boolean;
  waitForAvailableToken(): Promise<void>;
}

// WordPress REST API response types

export interface WPPost {
  id: number;
  date: string;
  date_gmt: string;
  modified: string;
  modified_gmt: string;
  slug: string;
  status: WPPostStatus;
  type: string;
  link: string;
  title: WPRenderedField;
  content: WPRenderedField;
  excerpt: WPRenderedField;
  author: number;
  featured_media: number;
  comment_status: 'open' | 'closed';
  ping_status: 'open' | 'closed';
  sticky: boolean;
  template: string;
  format: string;
  meta: Record<string, unknown>;
  categories: number[];
  tags: number[];
}

export interface WPPage {
  id: number;
  date: string;
  date_gmt: string;
  modified: string;
  modified_gmt: string;
  slug: string;
  status: WPPostStatus;
  type: string;
  link: string;
  title: WPRenderedField;
  content: WPRenderedField;
  excerpt: WPRenderedField;
  author: number;
  featured_media: number;
  comment_status: 'open' | 'closed';
  parent: number;
  menu_order: number;
  template: string;
  meta: Record<string, unknown>;
}

export interface WPRenderedField {
  rendered: string;
  raw?: string;
  protected?: boolean;
}

export type WPPostStatus = 'publish' | 'draft' | 'pending' | 'private' | 'trash' | 'future';

export interface WPMedia {
  id: number;
  date: string;
  slug: string;
  status: string;
  type: string;
  link: string;
  title: WPRenderedField;
  author: number;
  description: WPRenderedField;
  caption: WPRenderedField;
  alt_text: string;
  media_type: 'image' | 'video' | 'audio' | 'application' | 'file';
  mime_type: string;
  source_url: string;
  media_details: WPMediaDetails;
}

export interface WPMediaDetails {
  width?: number;
  height?: number;
  file?: string;
  sizes?: Record<
    string,
    {
      file: string;
      width: number;
      height: number;
      mime_type: string;
      source_url: string;
    }
  >;
}

export interface WPUser {
  id: number;
  username: string;
  name: string;
  first_name: string;
  last_name: string;
  email: string;
  url: string;
  description: string;
  link: string;
  slug: string;
  roles: string[];
  registered_date: string;
  avatar_urls: Record<string, string>;
}

export interface WPComment {
  id: number;
  post: number;
  parent: number;
  author: number;
  author_name: string;
  author_email: string;
  author_url: string;
  date: string;
  content: WPRenderedField;
  link: string;
  status: WPCommentStatus;
  type: string;
}

export type WPCommentStatus = 'approved' | 'hold' | 'spam' | 'trash';

export interface WPCategory {
  id: number;
  count: number;
  description: string;
  link: string;
  name: string;
  slug: string;
  taxonomy: string;
  parent: number;
}

export interface WPTag {
  id: number;
  count: number;
  description: string;
  link: string;
  name: string;
  slug: string;
  taxonomy: string;
}

export interface WPPlugin {
  plugin: string;
  status: 'active' | 'inactive';
  name: string;
  plugin_uri: string;
  author: string;
  author_uri: string;
  description: WPRenderedField;
  version: string;
  network_only: boolean;
  requires_wp: string;
  requires_php: string;
  textdomain: string;
}

export interface WPTheme {
  stylesheet: string;
  template: string;
  name: WPRenderedField;
  status: 'active' | 'inactive';
  version: string;
  author: WPRenderedField;
  author_uri: WPRenderedField;
  description: WPRenderedField;
  theme_uri: WPRenderedField;
  tags: WPRenderedField;
  screenshot: string;
}

export interface WPSettings {
  title: string;
  description: string;
  url: string;
  email: string;
  timezone: string;
  date_format: string;
  time_format: string;
  start_of_week: number;
  language: string;
  use_smilies: boolean;
  default_category: number;
  default_post_format: string;
  posts_per_page: number;
  default_ping_status: 'open' | 'closed';
  default_comment_status: 'open' | 'closed';
}

export interface WPMenu {
  id: number;
  name: string;
  slug: string;
  description: string;
  locations: string[];
  auto_add: boolean;
  meta: Record<string, unknown>;
}

export interface WPPostType {
  slug: string;
  name: string;
  description: string;
  rest_base: string;
  rest_namespace: string;
  hierarchical: boolean;
  has_archive: boolean;
  taxonomies: string[];
  capabilities: Record<string, string>;
}

export interface WPSearchResult {
  id: number;
  title: string;
  url: string;
  type: string;
  subtype: string;
}

export interface WPSiteInfo {
  name: string;
  description: string;
  url: string;
  home: string;
  gmt_offset: string;
  timezone_string: string;
  namespaces: string[];
  authentication: Record<string, unknown>;
  routes: Record<string, unknown>;
}

export interface WPErrorResponse {
  code: string;
  message: string;
  data: {
    status: number;
    params?: Record<string, string>;
  };
}
