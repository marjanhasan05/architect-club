export interface ArticleCategory {
  id: string;
  name: string;
  color_code: string;
  created_at: string;
}

export interface Article {
  id: string;
  title: string;
  excerpt: string;
  body: string;
  category_id: string;
  status: 'draft' | 'published' | 'archived';
  youtube_url: string | null;
  pdf_url: string | null;
  author_id: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  structured_fields: {
    file_urls?: string[];
    tags?: string[];
    author?: string;
    difficulty?: string;
    estimated_read_time_minutes?: number;
  };
  category?: ArticleCategory;
}

export interface PaginatedArticles {
  total: number;
  page: number;
  page_size?: number;
  total_pages?: number;
  results: Article[];
}

export interface GetArticlesQueryParams {
  page?: number;
  pageSize?: number;
  status?: "draft" | "published" | "archived";
}

export interface CreateArticleRequest {
  title: string;
  category_id: string;
  excerpt: string;
  body: string;
  youtube_url?: string;
  structured_fields?: string;
  files?: File[];
}

export interface PublishArticleResponse {
  status: string;
}

export interface FileUploadResponse {
  url: string;
}

export interface FileDeleteResponse {
  deleted: string[];
}
