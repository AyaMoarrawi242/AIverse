import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import {
  FileText,
  Search,
  Calendar,
  User,
  Eye,
  Tag as TagIcon,
  Plus,
  Filter,
  ThumbsUp,
  ThumbsDown,
  Bookmark
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import apiService from '../../services/api.service';
import { formatRelativeTime, canViewContentAnonymously } from '../../utils/helpers';
import type { Blog, PaginatedResponse } from '../../types';

const BlogsPage: React.FC = () => {
  const { t } = useTranslation();
  const { isAuthenticated, hasPermission } = useAuth();
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 12;

  const fetchBlogs = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = {
        search: searchQuery || undefined,
        page: currentPage,
        page_size: pageSize,
        ordering: '-created_at'
      };

      const response: PaginatedResponse<Blog> = await apiService.getBlogs(params);
      setBlogs(response.results);
      setTotalCount(response.count);
    } catch (error) {
      console.error('Error fetching blogs:', error);

      if (isAuthenticated) {

      }
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, currentPage, pageSize, isAuthenticated]);

  useEffect(() => {
    fetchBlogs();
  }, [fetchBlogs]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchBlogs();
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo(0, 0);
  };

  const handleVoteOnList = async (blogId: string, voteType: 'up' | 'down') => {
    if (!isAuthenticated) return;

    setBlogs(prev => {
      const blog = prev.find(b => b.id === blogId);
      if (!blog) return prev;
      const newVote = voteType === 'up' ? 1 : -1;
      const currentVote = blog.user_vote;
      const finalVote = currentVote === newVote ? null : newVote;

      return prev.map(b => b.id === blogId ? {
        ...b,
        user_vote: finalVote,
        vote_count: (b.vote_count || 0) - (currentVote || 0) + (finalVote || 0)
      } : b);
    });

    try {
      const blog = blogs.find(b => b.id === blogId);
      const finalVote = blog?.user_vote ?? null;
      await apiService.voteBlog(blogId, finalVote);
    } catch (error) {
      console.error('Error voting on blog list item:', error);
      // Re-fetch to restore correct state
      fetchBlogs();
    }
  };

  const handleBookmarkOnList = async (blogId: string) => {
    if (!isAuthenticated) return;

    setBlogs(prev => prev.map(b => b.id === blogId ? { ...b, is_bookmarked: !b.is_bookmarked } : b));

    try {
      const blog = blogs.find(b => b.id === blogId);
      if (blog?.is_bookmarked) {
        await apiService.unbookmarkBlogById(blogId);
      } else {
        await apiService.bookmarkBlogById(blogId);
      }
    } catch (error) {
      console.error('Error toggling bookmark on blog list item:', error);
      fetchBlogs();
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  if (!canViewContentAnonymously() && !isAuthenticated) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardContent className="p-12 text-center">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Login Required
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Please log in to view blog posts.
            </p>
            <Link to="/login">
              <Button>Login to Continue</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {t('content.blogs')}
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            {totalCount} {totalCount === 1 ? 'blog post' : 'blog posts'} found
          </p>
        </div>

        {isAuthenticated && hasPermission('create:blog') && (
          <Link to="/blogs/create">
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Create Blog
            </Button>
          </Link>
        )}
      </div>


      <Card className="mb-8">
        <CardContent className="p-6">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                type="search"
                placeholder="Search blogs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full"
              />
            </div>
            <Button type="submit" variant="outline">
              <Search className="w-4 h-4 mr-2" />
              Search
            </Button>
          </form>
        </CardContent>
      </Card>


      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <LoadingSpinner />
        </div>
      ) : blogs.length > 0 ? (
        <>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {blogs.map((blog) => (
              <Card key={blog.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <Link to={`/blogs/${blog.slug}`} className="block">
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300 rounded-full">
                        Blog
                      </span>
                      <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                        <Calendar className="w-4 h-4 mr-1" />
                        {formatRelativeTime(blog.created_at)}
                      </div>
                    </div>

                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2">
                      {blog.title}
                    </h3>

                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-3">
                      {blog.content}
                    </p>

                    {blog.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-4">
                        {blog.tags.slice(0, 3).map((tag, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-md"
                          >
                            <TagIcon className="w-3 h-3 mr-1" />
                            {tag}
                          </span>
                        ))}
                        {blog.tags.length > 3 && (
                          <span className="px-2 py-1 text-xs text-gray-500">
                            +{blog.tags.length - 3} more
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center space-x-2">
                      <User className="w-4 h-4 text-gray-400" />
                      {blog.author ? (
                        <span className="text-sm text-gray-600 dark:text-gray-300">{blog.author.full_name || blog.author.username}</span>
                      ) : (
                        <span className="text-sm text-gray-600 dark:text-gray-300">Anonymous</span>
                      )}
                    </div>
                  </Link>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleVoteOnList(blog.id, 'up')}
                      >
                        <ThumbsUp className="w-4 h-4 mr-1" />
                        {blog.vote_count || 0}
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleVoteOnList(blog.id, 'down')}
                      >
                        <ThumbsDown className="w-4 h-4" />
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleBookmarkOnList(blog.id)}
                        className={blog.is_bookmarked ? 'bg-yellow-50 border-yellow-300 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200' : ''}
                      >
                        <Bookmark className="w-4 h-4 mr-1" />
                        {blog.is_bookmarked ? 'Bookmarked' : 'Bookmark'}
                      </Button>
                    </div>

                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {formatRelativeTime(blog.created_at)}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>


          {totalPages > 1 && (
            <div className="flex justify-center">
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>

                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }

                  return (
                    <Button
                      key={pageNum}
                      variant={currentPage === pageNum ? 'primary' : 'outline'}
                      onClick={() => handlePageChange(pageNum)}
                      className="w-10"
                    >
                      {pageNum}
                    </Button>
                  );
                })}

                <Button
                  variant="outline"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              {isAuthenticated ? 'No blogs found' : 'No blogs available'}
            </h3>
            <p className="text-gray-600 dark:text-gray-300">
              {isAuthenticated
                ? 'Try adjusting your search terms or check back later for new content.'
                : 'Blog posts may require authentication to view. Please log in to see more content.'
              }
            </p>
            {!isAuthenticated && (
              <Link to="/login" className="mt-4 inline-block">
                <Button>Login to View Content</Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default BlogsPage;