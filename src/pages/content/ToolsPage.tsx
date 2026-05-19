/* import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '../../components/ui/Card';
import { Wrench } from 'lucide-react';

const ToolsPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          {t('content.tools')}
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          Useful AI tools and resources to enhance your prompting workflow.
        </p>
      </div>

      <Card>
        <CardContent className="p-12">
          <div className="text-center">
            <Wrench className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Tools Section Coming Soon
            </h3>
            <p className="text-gray-600 dark:text-gray-300">
              Tools directory will be available soon. Check back for AI tools and resources.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ToolsPage; */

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
  Filter
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import apiService from '../../services/api.service';
import { formatRelativeTime, canViewContentAnonymously } from '../../utils/helpers';
import type { Tool, PaginatedResponse } from '../../types';

const ToolsPage: React.FC = () => {
  const { t } = useTranslation();
  const { isAuthenticated, hasPermission } = useAuth();
  const [tools, setTools] = useState<Tool[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 12;

  const fetchTools = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = {
        search: searchQuery || undefined,
        page: currentPage,
        page_size: pageSize,
        ordering: '-created_at'
      };

      const response: PaginatedResponse<Tool> = await apiService.getTools(params);
      setTools(response.results);
      setTotalCount(response.count);
    } catch (error) {
      console.error('Error fetching tools:', error);

      if (isAuthenticated) {

      }
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, currentPage, pageSize, isAuthenticated]);

  useEffect(() => {
    fetchTools();
  }, [fetchTools]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchTools();
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo(0, 0);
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
              Please log in to view tool posts.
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
            {t('content.tools')}
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            {totalCount} {totalCount === 1 ? 'tool post' : 'tool posts'} found
          </p>
        </div>

        {isAuthenticated && hasPermission('create:tool') && (
          <Link to="/tools/create">
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Create Tool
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
                placeholder="Search tools..."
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
      ) : tools.length > 0 ? (
        <>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {tools.map((tool) => (
              <Card key={tool.id} className="hover:shadow-lg transition-shadow">
                <Link to={`/tools/${tool.slug}`}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300 rounded-full">
                        Tool
                      </span>
                      <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                        <Calendar className="w-4 h-4 mr-1" />
                        {formatRelativeTime(tool.created_at)}
                      </div>
                    </div>

                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2">
                      {tool.name}
                    </h3>

                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-3">
                      {tool.description}
                    </p>


                    {tool.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-4">
                        {tool.tags.slice(0, 3).map((tag, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-md"
                          >
                            <TagIcon className="w-3 h-3 mr-1" />
                            {tag}
                          </span>
                        ))}
                        {tool.tags.length > 3 && (
                          <span className="px-2 py-1 text-xs text-gray-500">
                            +{tool.tags.length - 3} more
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      {/*                       <div className="flex items-center space-x-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <span className="text-sm text-gray-600 dark:text-gray-300">
                          {tool.author.full_name}
                        </span>
                      </div> */}

                      {/*                       <div className="flex items-center text-sm text-gray-500">
                        <Eye className="w-4 h-4 mr-1" />
                        {tool.views || 0}
                      </div> */}
                    </div>
                  </CardContent>
                </Link>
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
              {isAuthenticated ? 'No tools found' : 'No tools available'}
            </h3>
            <p className="text-gray-600 dark:text-gray-300">
              {isAuthenticated
                ? 'Try adjusting your search terms or check back later for new content.'
                : 'Tool posts may require authentication to view. Please log in to see more content.'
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

export default ToolsPage;