import axios, { AxiosInstance, AxiosError } from 'axios';
import type {
  User, AuthResponse, RegisterData, Prompt, PromptCreate, PromptQueryParams,
  Blog, News, Tool, ToolType, Comment, Vote, Bookmark, Tag,
  PaginatedResponse, ApiError, CONTENT_TYPES
} from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.api.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as any;

        if (error.response?.status === 401 && !originalRequest._retry && !originalRequest._isRetryAttempt) {
          originalRequest._retry = true;
          originalRequest._isRetryAttempt = true;

          try {
            const refreshToken = localStorage.getItem('refresh_token');
            const response = await this.api.post(
              '/auth/token/refresh/',
              { refresh: refreshToken }
            );

            const { access } = response.data;
            localStorage.setItem('access_token', access);

            originalRequest.headers.Authorization = `Bearer ${access}`;
            return this.api(originalRequest);
          } catch (refreshError) {
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            window.location.href = '/login';
            return Promise.reject(refreshError);
          }
        }

        return Promise.reject(error);
      }
    );
  }

  // Authentication
  async register(data: RegisterData): Promise<User> {
    const response = await this.api.post('/auth/register/', data);
    return response.data;
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await this.api.post('/auth/login/', { email, password });
    return response.data;
  }

  async getCurrentUser(): Promise<User> {
    const response = await this.api.get('/auth/me/');
    return response.data;
  }

  async updateProfile(data: Partial<User>): Promise<User> {
    const response = await this.api.patch('/auth/me/', data);
    return response.data;
  }

  async getUserByUsername(username: string): Promise<User> {
    const response = await this.api.get(`/auth/users/${username}/`);
    return response.data;
  }

  // Prompts
  async getPrompts(params?: PromptQueryParams): Promise<PaginatedResponse<Prompt>> {
    const response = await this.api.get('/prompts/', { params });
    return response.data;
  }

  async getPrompt(slug: string): Promise<Prompt> {
    const response = await this.api.get(`/prompts/${slug}/`);
    return response.data;
  }

  async createPrompt(data: FormData): Promise<Prompt> {
    const response = await this.api.post('/prompts/', data, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  }

  async updatePrompt(slug: string, data: Partial<PromptCreate>): Promise<Prompt> {
    const response = await this.api.patch(`/prompts/${slug}/`, data);
    return response.data;
  }

  async deletePrompt(slug: string): Promise<void> {
    await this.api.delete(`/prompts/${slug}/`);
  }

  async getMyPrompts(): Promise<PaginatedResponse<Prompt>> {
    const response = await this.api.get('/prompts/my_prompts/');
    return response.data;
  }

  async votePrompt(promptId: string, vote: 1 | -1 | null): Promise<void> {
    if (vote === null) {
      await this.removeVote(1, promptId);
      return;
    }
    await this.vote(1, promptId, vote);
  }

  async bookmarkPrompt(promptId: string): Promise<Bookmark> {
    return this.addBookmark(1, promptId);
  }

  async unbookmarkPrompt(promptId: string): Promise<void> {
    return this.removeBookmark(1, promptId);
  }

  async incrementPromptView(slug: string): Promise<void> {
    await this.api.post(`/prompts/${slug}/increment_view/`);
    console.log('View increment requested for:', slug);
  }

  async getPromptRelations(slug: string): Promise<any[]> {
    const response = await this.api.get(`/prompts/${slug}/relations/`);
    return response.data;
  }

  // Blogs
  async getBlogs(params?: { search?: string; ordering?: string; page?: number; page_size?: number }):
    Promise<PaginatedResponse<Blog>> {
    const response = await this.api.get('/blogs/', { params });
    return response.data;
  }

  async getBlog(slug: string): Promise<Blog> {
    const response = await this.api.get(`/blogs/${slug}/`);
    return response.data;
  }

  async createBlog(data: { title: string; content: string; tags?: string[] }):
    Promise<Blog> {
    const response = await this.api.post('/blogs/', data);
    return response.data;
  }

  async updateBlog(slug: string, data: Partial<{ title: string; content: string; tags: string[] }>):
    Promise<Blog> {
    const response = await this.api.patch(`/blogs/${slug}/`, data);
    return response.data;
  }

  async deleteBlog(slug: string): Promise<void> {
    await this.api.delete(`/blogs/${slug}/`);
  }

  async voteBlog(blogId: string, vote: 1 | -1 | null): Promise<void> {
    if (vote === null) {
      await this.removeVote(4, blogId);
      return;
    }
    await this.vote(4, blogId, vote);
  }

  async bookmarkBlogById(blogId: string): Promise<Bookmark> {
    return this.addBookmark(4, blogId);
  }

  async unbookmarkBlogById(blogId: string): Promise<void> {
    return this.removeBookmark(4, blogId);
  }

  // News
  async getNews(params?: { search?: string; ordering?: string; page?: number; page_size?: number }):
    Promise<PaginatedResponse<News>> {
    const response = await this.api.get('/news/', { params });
    return response.data;
  }

  async getNewsItem(slug: string): Promise<News> {
    const response = await this.api.get(`/news/${slug}/`);
    return response.data;
  }

  async createNews(data: { title: string; content: string; tags?: string[] }):
    Promise<News> {
    const response = await this.api.post('/news/', data);
    return response.data;
  }

  async updateNews(slug: string, data: Partial<{ title: string; content: string; tags: string[] }>):
    Promise<News> {
    const response = await this.api.patch(`/news/${slug}/`, data);
    return response.data;
  }

  async deleteNews(slug: string): Promise<void> {
    await this.api.delete(`/news/${slug}/`);
  }

  async incrementNewsView(slug: string): Promise<void> {
    await this.api.post(`/news/${slug}/increment_view/`);
    console.log('News view increment requested for:', slug);
  }

  async voteNews(newsId: string, vote: 1 | -1 | null): Promise<void> {
    if (vote === null) {
      await this.removeVote(3, newsId);
      return;
    }
    await this.vote(3, newsId, vote);
  }

  async bookmarkNewsById(newsId: string): Promise<Bookmark> {
    return this.addBookmark(3, newsId);
  }

  async unbookmarkNewsById(newsId: string): Promise<void> {
    return this.removeBookmark(3, newsId);
  }

  // Tools
  async getTools(params?: { type?: string; search?: string; ordering?: string; page?: number; page_size?: number }):
    Promise<PaginatedResponse<Tool>> {
    const response = await this.api.get('/tools/', { params });
    return response.data;
  }

  async getTool(slug: string): Promise<Tool> {
    const response = await this.api.get(`/tools/${slug}/`);
    return response.data;
  }

  async getToolTypes(): Promise<ToolType[]> {
    const response = await this.api.get('/tool-types/');

    // Handle paginated response
    if (response.data.results) {
      return response.data.results;
    }

    // Handle direct array (fallback)
    return Array.isArray(response.data) ? response.data : [];
  }

  async createTool(data: {
    name: string;
    description: string;
    url: string;
    type_id: string;
    tags?: string[]
  }): Promise<Tool> {
    const response = await this.api.post('/tools/', data);
    return response.data;
  }

  async updateTool(slug: string, data: Partial<{
    name: string;
    description: string;
    url: string;
    type_id: string;
    tags: string[]
  }>): Promise<Tool> {
    const response = await this.api.patch(`/tools/${slug}/`, data);
    return response.data;
  }

  async deleteTool(slug: string): Promise<void> {
    await this.api.delete(`/tools/${slug}/`);
  }

  async voteTool(toolId: string, vote: 1 | -1 | null): Promise<void> {
    if (vote === null) {
      await this.removeVote(2, toolId);
      return;
    }
    await this.vote(2, toolId, vote);
  }

  async bookmarkToolById(toolId: string): Promise<Bookmark> {
    return this.addBookmark(2, toolId);
  }

  async unbookmarkToolById(toolId: string): Promise<void> {
    return this.removeBookmark(2, toolId);
  }

  // Comments
  async getComments(contentSlug: string, contentType: 'blog' | 'news' | 'tool' | 'prompt'):
    Promise<PaginatedResponse<Comment> | Comment[]> {

    // Map content type to backend integer
    const typeMapping: Record<string, number> = {
      'prompt': 1,
      'tool': 2,
      'news': 3,
      'blog': 4
    };

    const commentableType = typeMapping[contentType.toLowerCase()];

    if (!commentableType) {
      console.error('Invalid content type:', contentType);
      return { results: [], count: 0, next: null, previous: null };
    }

    try {
      // Determine whether the caller passed an ID (numeric or UUID) or a slug
      const identifier = contentSlug;
      const isNumericId = typeof identifier === 'string' && /^\d+$/.test(identifier);
      const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
      const isUuid = typeof identifier === 'string' && uuidRegex.test(identifier);

      const params: any = { commentable_type: commentableType };

      if (isNumericId || isUuid) {
        // If an id (numeric or uuid) was provided, query by commentable_id
        params.commentable_id = identifier;
      } else if (identifier) {
        // Otherwise include slug only as a last-resort (some backends may support it)
        params.content_slug = identifier;
      }

      // Fetch comments from backend using either id or slug
      const response = await this.api.get('/comments/', { params });

      // Debug log - helpful while diagnosing cross-content comment issues
      console.debug('GET /comments/', params, response.data);

      return response.data;
    } catch (error) {
      console.error('Error fetching comments:', error);
      return { results: [], count: 0, next: null, previous: null };
    }
  }

  async createComment(data: {
    content_type: string;
    object_id: string;
    content: string;
  }): Promise<Comment> {
    // Map frontend strings → backend integers
    const typeMapping: Record<string, number> = {
      'prompt': 1,
      'tool': 2,
      'news': 3,
      'blog': 4
    };

    const commentableType = typeMapping[data.content_type.toLowerCase()];

    if (!commentableType) {
      throw new Error(`Invalid content_type: ${data.content_type}`);
    }

    const backendData = {
      commentable_type: commentableType,
      commentable_id: data.object_id,
      body: data.content.trim()
    };

    const response = await this.api.post('/comments/', backendData);
    return response.data;
  }


  async updateComment(id: string, body: string): Promise<Comment> {
    const response = await this.api.patch(`/comments/${id}/`, { body });
    return response.data;
  }

  async deleteComment(id: string): Promise<void> {
    await this.api.delete(`/comments/${id}/`);
  }

  // Votes
  async vote(votableType: number, votableId: string, value: 1 | -1):
    Promise<Vote> {
    const response = await this.api.post('/votes/', {
      votable_type: votableType,
      votable_id: votableId,
      value
    });
    return response.data;
  }

  async removeVote(votableType: number, votableId: string): Promise<void> {
    await this.api.delete('/votes/remove_vote/', {
      params: { votable_type: votableType, votable_id: votableId }
    });
  }
  async getMyVotes(): Promise<Vote[]> {
    const response = await this.api.get('/votes/');

    // Handle different response formats
    if (response.data.results) {
      return response.data.results;
    }

    return Array.isArray(response.data) ? response.data : [];
  }

  // Bookmarks
  // In api.service.ts

  // Update the return type to match reality
  async getMyBookmarks(): Promise<PaginatedResponse<Bookmark>> {
    const response = await this.api.get('/bookmarks/');
    return response.data;
  }

  async addBookmark(bookmarkableType: number, bookmarkableId: string):
    Promise<Bookmark> {
    const response = await this.api.post('/bookmarks/', {
      bookmarkable_type: bookmarkableType,
      bookmarkable_id: bookmarkableId
    });
    return response.data;
  }

  async removeBookmark(bookmarkableType: number, bookmarkableId: string):
    Promise<void> {
    await this.api.delete('/bookmarks/remove_bookmark/', {
      params: { bookmarkable_type: bookmarkableType, bookmarkable_id: bookmarkableId }
    });
  }

  // Tags
  async getTags(params?: { search?: string; ordering?: string; type?: string; content_type?: string }): Promise<PaginatedResponse<Tag> | Tag[]> {
    const response = await this.api.get('/tags/', { params });
    return response.data;
  }

  async getTag(id: string): Promise<Tag> {
    const response = await this.api.get(`/tags/${id}/`);
    return response.data;
  }

  async createTag(name: string): Promise<Tag> {
    const response = await this.api.post('/tags/', { name });
    return response.data;
  }

  async getTaggedItems(tagId: string): Promise<any[]> {
    const response = await this.api.get(`/tags/${tagId}/items/`);
    return response.data;
  }
}

const apiServiceInstance = new ApiService();
export default apiServiceInstance;