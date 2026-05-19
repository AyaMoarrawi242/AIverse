import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Save, Loader, X } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../contexts/AuthContext';
import apiService from '../../services/api.service';
import type { Prompt, Tag } from '../../types';

const EditPromptPage: React.FC = () => {
  const { t } = useTranslation();
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);


  const [availableTags, setAvailableTags] = useState<Tag[]>([]);
  const [isLoadingTags, setIsLoadingTags] = useState(false);
  const [tagSearch, setTagSearch] = useState('');
  const [showTagDropdown, setShowTagDropdown] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    body: '',
    type: 'text' as 'text' | 'image' | 'music',
    tags: [] as string[],
  });

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    fetchPrompt();
    fetchTags();
  }, [slug, isAuthenticated]);

  const fetchPrompt = async () => {
    try {
      setIsLoading(true);
      const data = await apiService.getPrompt(slug!);

      if (user && user.id.toString() !== data.author.id.toString()) {
        setError('You do not have permission to edit this prompt');
        setTimeout(() => navigate(`/prompts/${slug}`), 2000);
        return;
      }

      setFormData({
        title: data.title,
        body: data.body,
        type: data.type,
        tags: data.tags || [],
      });
    } catch (err: any) {
      console.error('Error fetching prompt:', err);
      setError(err.response?.data?.detail || 'Failed to load prompt');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTags = async () => {
    try {
      setIsLoadingTags(true);
      const response = await apiService.getTags({
        content_type: 'prompt',
        ordering: '-usage_count'
      });

      if ('results' in response) {
        setAvailableTags(response.results);
      } else {
        setAvailableTags(response);
      }
    } catch (err) {
      console.error('Error fetching tags:', err);
    } finally {
      setIsLoadingTags(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim() || !formData.body.trim()) {
      setError('Title and body are required');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      await apiService.updatePrompt(slug!, {
        title: formData.title.trim(),
        body: formData.body.trim(),
        type: formData.type,
        tags: formData.tags,
      });

      setSuccess(true);
      setTimeout(() => {
        navigate(`/prompts/${slug}`);
      }, 1500);
    } catch (err: any) {
      console.error('Error updating prompt:', err);
      setError(err.response?.data?.detail || 'Failed to update prompt');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddTag = (tagName: string) => {
    const tag = tagName.trim().toLowerCase();
    if (tag && !formData.tags.includes(tag)) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tag]
      }));
      setTagSearch('');
      setShowTagDropdown(false);
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };


  const filteredTags = availableTags.filter(tag =>
    tag.name.toLowerCase().includes(tagSearch.toLowerCase()) &&
    !formData.tags.includes(tag.name)
  );

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Button
        variant="ghost"
        onClick={() => navigate(`/prompts/${slug}`)}
        className="mb-6"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        {t('common.back') || 'Back'}
      </Button>

      <Card>
        <CardHeader>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {t('prompts.edit') || 'Edit Prompt'}
          </h1>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 rounded-lg">
              <p className="text-red-800 dark:text-red-200">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 bg-green-50 dark:bg-green-900 border border-green-200 dark:border-green-700 rounded-lg">
              <p className="text-green-800 dark:text-green-200">
                ✅ Prompt updated successfully! Redirecting...
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Title *
              </label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Enter prompt title"
                required
              />
            </div>


            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Type *
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  type: e.target.value as 'text' | 'image' | 'music'
                }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                required
              >
                <option value="text">Text</option>
                <option value="image">Image</option>
                <option value="music">Music</option>
              </select>
            </div>


            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Prompt Body *
              </label>
              <textarea
                value={formData.body}
                onChange={(e) => setFormData(prev => ({ ...prev, body: e.target.value }))}
                placeholder="Enter your prompt here. Use [PLACEHOLDER] for dynamic values."
                rows={10}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-y"
                required
              />
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Tip: Use [PLACEHOLDER_NAME] to create dynamic placeholders
              </p>
            </div>


            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Tags
              </label>


              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {formData.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full text-sm flex items-center gap-2"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="text-blue-600 dark:text-blue-300 hover:text-blue-800 dark:hover:text-blue-100"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}


              <div className="relative">
                <Input
                  value={tagSearch}
                  onChange={(e) => {
                    setTagSearch(e.target.value);
                    setShowTagDropdown(true);
                  }}
                  onFocus={() => setShowTagDropdown(true)}
                  placeholder="Search existing tags..."
                />


                {showTagDropdown && tagSearch && (
                  <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    {isLoadingTags ? (
                      <div className="p-4 text-center text-gray-500">
                        Loading tags...
                      </div>
                    ) : filteredTags.length > 0 ? (
                      <>
                        {filteredTags.map((tag) => (
                          <button
                            key={tag.id}
                            type="button"
                            onClick={() => handleAddTag(tag.name)}
                            className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-between"
                          >
                            <span className="text-gray-900 dark:text-white">
                              #{tag.name}
                            </span>
                            <span className="text-xs text-gray-500">
                              {tag.usage_count} uses
                            </span>
                          </button>
                        ))}
                      </>
                    ) : (
                      <div className="p-4 text-center text-gray-500">
                        No tags found. Create "{tagSearch}"?
                        <button
                          type="button"
                          onClick={() => handleAddTag(tagSearch)}
                          className="ml-2 text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Add new tag
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Search and select from existing tags, or create new ones
              </p>
            </div>


            <div className="flex gap-4">
              <Button
                type="submit"
                disabled={isSaving}
                className="flex-1"
              >
                {isSaving ? (
                  <>
                    <Loader className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(`/prompts/${slug}`)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default EditPromptPage;