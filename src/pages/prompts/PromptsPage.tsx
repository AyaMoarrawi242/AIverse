import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import {
  Plus,
  Search,
  Grid,
  List,
  SlidersHorizontal
} from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import PromptCard from '../../components/content/PromptCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import apiService from '../../services/api.service';
import { debounce } from '../../utils/helpers';
import type { Prompt, Tag, PaginatedResponse } from '../../types';

const PromptsPage: React.FC = () => {
  const { type } = useParams<{ type: string }>();
  const { t } = useTranslation();
  const { isAuthenticated, hasPermission } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);


  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 20;

  const promptType = type as 'text' | 'image' | 'music' | undefined;


  const fetchAvailableTags = useCallback(async () => {
    try {
      const params = promptType ? { type: promptType } : {};
      const response = await apiService.getTags(params);
      if ('results' in response) {
        setAvailableTags(response.results);
      } else {
        setAvailableTags(response);
      }
    } catch (error) {
      console.error('Error fetching tags:', error);
    }
  }, [promptType]);


  const fetchPrompts = useCallback(async (query: string, page: number = 1, tags: string[] = []) => {
    try {
      setIsLoading(true);

      const params = {
        page,
        page_size: pageSize,
        search: query || undefined,
        ordering: '-created_at',
      };


      if (promptType) {
        (params as any).type = promptType;
      }


      if (tags.length > 0) {
        (params as any).tags = tags.join(',');
      }

      const response: PaginatedResponse<Prompt> = await apiService.getPrompts(params);

      setPrompts(response.results);
      setTotalCount(response.count);
      setCurrentPage(page);


      const newParams = new URLSearchParams();
      if (query) newParams.set('search', query);
      if (promptType) newParams.set('type', promptType);
      if (tags.length > 0) newParams.set('tags', tags.join(','));
      if (page > 1) newParams.set('page', page.toString());
      setSearchParams(newParams);

    } catch (error) {
      console.error('Error fetching prompts:', error);
    } finally {
      setIsLoading(false);
    }
  }, [promptType, pageSize, setSearchParams]);


  const debouncedSearch = useCallback(
    debounce((query: string) => {
      fetchPrompts(query, 1, selectedTags);
    }, 300),
    [fetchPrompts, selectedTags]
  );


  useEffect(() => {
    fetchPrompts(searchQuery, 1, selectedTags);
  }, [searchQuery, selectedTags, fetchPrompts]);


  useEffect(() => {
    fetchAvailableTags();
    setSelectedTags([]);
  }, [fetchAvailableTags]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    debouncedSearch(value);
  };

  const handlePageChange = (page: number) => {
    fetchPrompts(searchQuery, page, selectedTags);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTagToggle = (tag: string) => {
    setSelectedTags(prev => {
      const newTags = prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : [...prev, tag];
      return newTags;
    });
  };

  const handleClearTags = () => {
    setSelectedTags([]);
  };

  const handleBookmark = async (promptId: string) => {
    if (!isAuthenticated) return;

    try {
      const prompt = prompts.find(p => p.id === promptId);
      if (!prompt) return;

      if (prompt.is_bookmarked) {
        await apiService.removeBookmark(1, promptId);
      } else {
        await apiService.addBookmark(1, promptId);
      }


      setPrompts(prev => prev.map(p =>
        p.id === promptId
          ? { ...p, is_bookmarked: !p.is_bookmarked }
          : p
      ));
    } catch (error) {
      console.error('Error toggling bookmark:', error);
    }
  };

  const handleVote = async (promptId: string, value: 1 | -1) => {
    if (!isAuthenticated) return;

    try {
      const prompt = prompts.find(p => p.id === promptId);
      if (!prompt) return;

      const currentVote = prompt.user_vote;

      if (currentVote === value) {

        await apiService.removeVote(1, promptId);
        setPrompts(prev => prev.map(p =>
          p.id === promptId
            ? { ...p, user_vote: null, vote_count: p.vote_count - value }
            : p
        ));
      } else {

        await apiService.vote(1, promptId, value);
        setPrompts(prev => prev.map(p =>
          p.id === promptId
            ? {
              ...p,
              user_vote: value,
              vote_count: currentVote ? p.vote_count : p.vote_count + value
            }
            : p
        ));
      }
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {promptType ? t(`prompts.promptTypes.${promptType}`) : t('prompts.title')}
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            {totalCount} {totalCount === 1 ? 'prompt' : 'prompts'} found
          </p>
        </div>

        {isAuthenticated && hasPermission('create:prompt') && (
          <Link to="/prompts/create">
            <Button className="mt-4 lg:mt-0">
              <Plus className="w-4 h-4 mr-2" />
              {t('prompts.create')}
            </Button>
          </Link>
        )}
      </div>


      <Card className="mb-8">
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">

            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder={t('prompts.search')}
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="pl-10"
                />
              </div>
            </div>


            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
              >
                <SlidersHorizontal className="w-4 h-4 mr-2" />
                {t('common.filter')}
              </Button>


              <div className="flex rounded-lg border border-gray-300 dark:border-gray-600 overflow-hidden">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 ${viewMode === 'grid'
                    ? 'bg-blue-500 text-white'
                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                >
                  <Grid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 ${viewMode === 'list'
                    ? 'bg-blue-500 text-white'
                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>


          {showFilters && (
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">

              {/*               <div className="mb-4">
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Prompt Type</h4>
                <div className="flex flex-wrap gap-2">
                  <Link to="/prompts">
                    <Button variant={!promptType ? 'primary' : 'outline'} size="sm">
                      {t('common.all')}
                    </Button>
                  </Link>
                  <Link to="/prompts/type/text">
                    <Button variant={promptType === 'text' ? 'primary' : 'outline'} size="sm">
                      {t('prompts.promptTypes.text')}
                    </Button>
                  </Link>
                  <Link to="/prompts/type/image">
                    <Button variant={promptType === 'image' ? 'primary' : 'outline'} size="sm">
                      {t('prompts.promptTypes.image')}
                    </Button>
                  </Link>
                  <Link to="/prompts/type/music">
                    <Button variant={promptType === 'music' ? 'primary' : 'outline'} size="sm">
                      {t('prompts.promptTypes.music')}
                    </Button>
                  </Link>
                </div>
              </div> */}


              {availableTags.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Available Tags {promptType ? `(${promptType})` : ''}
                    </h4>
                    {selectedTags.length > 0 && (
                      <Button variant="ghost" size="sm" onClick={handleClearTags}>
                        Clear All
                      </Button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {availableTags.map((tag) => (
                      <Button
                        key={tag.id}
                        variant={selectedTags.includes(tag.name) ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => handleTagToggle(tag.name)}
                        className="text-xs"
                      >
                        #{tag.name}
                      </Button>
                    ))}
                  </div>


                  {selectedTags.length > 0 && (
                    <div className="mt-2">
                      <span className="text-xs text-gray-600 dark:text-gray-400">Selected: </span>
                      <div className="inline-flex flex-wrap gap-1">
                        {selectedTags.map((tagName) => (
                          <span
                            key={tagName}
                            className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          >
                            #{tagName}
                            <button
                              onClick={() => handleTagToggle(tagName)}
                              className="ml-1 text-blue-600 hover:text-blue-800 dark:text-blue-300 dark:hover:text-blue-100"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>


      {isLoading ? (
        <LoadingSpinner />
      ) : prompts.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <Search className="w-12 h-12 mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No prompts found
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              {searchQuery
                ? `No prompts match your search for "${searchQuery}"`
                : 'No prompts available yet'
              }
            </p>
            {isAuthenticated && hasPermission('create:prompt') && (
              <Link to="/prompts/create">
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  {t('prompts.create')}
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <>

          <div className={viewMode === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
            : 'space-y-6'
          }>
            {prompts.map((prompt) => (
              <PromptCard
                key={prompt.id}
                prompt={prompt}
                onBookmark={handleBookmark}
                onVote={handleVote}
                onComment={(promptId) => {

                  window.location.href = `/prompts/detail/${prompt.slug}#comments`;
                }}
              />
            ))}
          </div>


          {totalPages > 1 && (
            <div className="flex justify-center items-center space-x-2 mt-8">
              <Button
                variant="outline"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage <= 1}
              >
                {t('common.previous')}
              </Button>

              <div className="flex space-x-1">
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
              </div>

              <Button
                variant="outline"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage >= totalPages}
              >
                {t('common.next')}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default PromptsPage;