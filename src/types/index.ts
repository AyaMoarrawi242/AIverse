export interface User {
  id: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  bio: string;
  role: 'user' | 'pro' | 'moderator' | 'admin';
  full_name: string;
  is_pro: boolean;
  is_moderator: boolean;
  is_superuser: boolean;
  date_joined: string;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user: User;
}

export interface RegisterData {
  email: string;
  username: string;
  password: string;
  password_confirm: string;
  first_name: string;
  last_name: string;
}


export interface Prompt {
  id: string;
  type: 'text' | 'image' | 'music';
  title: string;
  slug: string;
  body: string;
  context: Record<string, any> | null;
  author: {
    id: string;
    username: string;
    full_name: string;
  };
  views: number;
  vote_count: number;
  tags: string[];
  is_bookmarked: boolean;
  user_vote: 1 | -1 | null;
  created_at: string;
  updated_at: string;
}

export interface PromptCreate {
  type: 'text' | 'image' | 'music';
  title: string;
  body: string;
  context?: Record<string, any>;
  tags?: string[];
}

export interface Bookmark {
  bookmarkable_type: 1 | 2 | 3 | 4;
  bookmarkable_id: string;
  created_at: string;

  content_object?: {
    id: string;
    slug?: string;
    title?: string;
    name?: string;
    body?: string;
    description?: string;
  };
}


export interface Blog {
  id: string;
  title: string;
  slug: string;
  content: string;
  category?: string;
  author: {
    id: string;
    username: string;
    full_name: string;
  };
  tags: string[];
  views: number;
  vote_count: number;
  is_bookmarked: boolean;
  user_vote: 1 | -1 | null;
  created_at: string;
  updated_at: string;
}

export interface News {
  id: string;
  title: string;
  slug: string;
  content: string;
  author: {
    id: string;
    username: string;
    full_name: string;
  };
  tags: string[];
  views: number;
  created_at: string;
  updated_at: string;
  // optional interaction fields
  vote_count?: number;
  user_vote?: 1 | -1 | null;
  is_bookmarked?: boolean;
}

export interface Tool {
  id: string;
  name: string;
  slug: string;
  description: string;
  url: string;
  type: {
    id: string;
    name: string;
    description: string;
  } | null;
  author: {
    id: string;
    username: string;
    full_name: string;
  };
  tags: string[];
  views: number;
  created_at: string;
  updated_at: string;
  // optional interaction fields
  vote_count?: number;
  user_vote?: 1 | -1 | null;
  is_bookmarked?: boolean;
}

export interface ToolType {
  id: string;
  name: string;
  description: string;
}


export interface Comment {
  id: number;
  body?: string;
  content?: string;
  author: {
    id: number;
    username: string;
    full_name: string;
    avatar?: string;
  };
  created_at: string;
  updated_at: string;
}

export interface Vote {
  votable_type: 1 | 2 | 3 | 4;
  votable_id: string;
  value: 1 | -1;
  created_at: string;
}

export interface Bookmark {
  bookmarkable_type: 1 | 2 | 3 | 4;
  bookmarkable_id: string;
  created_at: string;
}


export interface Tag {
  id: string;
  name: string;
  usage_count: number;
  created_at: string;
}


export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}


export type ApiResponse<T> = {
  data: T;
  status: number;
  message?: string;
};

export type ApiError = {
  detail: string;
  errors?: Record<string, string[]>;
};


export interface ListQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  ordering?: string;
}

export interface PromptQueryParams extends ListQueryParams {
  type?: 'text' | 'image' | 'music';
  tags?: string;
  author?: number | string;
}


export const CONTENT_TYPES = {
  PROMPTS: 1,
  TOOLS: 2,
  NEWS: 3,
  BLOGS: 4
} as const;


export type Theme = 'light' | 'dark';
export type Language = 'en' | 'ar';


export interface LoginFormData {
  email: string;
  password: string;
}

export interface ProfileFormData {
  first_name?: string;
  last_name?: string;
  bio?: string;
}

export interface CommentFormData {
  body: string;
}