import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Save, Loader, X, Wrench } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../contexts/AuthContext';
import apiService from '../../services/api.service';
import type { Tag, ToolType } from '../../types';

const CreateToolPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated, hasPermission } = useAuth();

  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingTypes, setIsLoadingTypes] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Tool Types
  const [toolTypes, setToolTypes] = useState<ToolType[]>([]);

  // Tags state
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);
  const [isLoadingTags, setIsLoadingTags] = useState(false);
  const [tagSearch, setTagSearch] = useState('');
  const [showTagDropdown, setShowTagDropdown] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    url: '',
    type_id: '',
    tags: [] as string[],
  });

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (!hasPermission('create:tool')) {
      setError('You do not have permission to create tools. Moderator access required.');
      setTimeout(() => navigate('/tools'), 2000);
      return;
    }

    fetchToolTypes();
    fetchTags();
  }, [isAuthenticated, hasPermission]);

  const fetchToolTypes = async () => {
    try {
      setIsLoadingTypes(true);
      const response = await apiService.getToolTypes();

      console.log('Tool types response:', response);

      // Handle paginated response
      let types: ToolType[] = [];

      if (response && typeof response === 'object' && 'results' in response) {
        types = (response as any).results;
      } else if (Array.isArray(response)) {
        types = response;
      }

      console.log('Processed types:', types);

      setToolTypes(types);

      // Auto-select first type if available
      if (types.length > 0) {
        setFormData(prev => ({ ...prev, type_id: types[0].id }));
      } else {
        setError('No tool types available. Please contact an administrator.');
      }
    } catch (err: any) {
      console.error('Error fetching tool types:', err);
      setError(err.response?.data?.detail || 'Failed to load tool types');
    } finally {
      setIsLoadingTypes(false);
    }
  };

  const fetchTags = async () => {
    try {
      setIsLoadingTags(true);
      const response = await apiService.getTags({
        content_type: 'tool',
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

    // Validation
    if (!formData.name.trim()) {
      setError('Tool name is required');
      return;
    }

    if (!formData.description.trim()) {
      setError('Description is required');
      return;
    }

    if (!formData.url.trim()) {
      setError('URL is required');
      return;
    }

    // Validate URL format
    try {
      new URL(formData.url);
    } catch {
      setError('Please enter a valid URL (e.g., https://example.com)');
      return;
    }

    if (!formData.type_id) {
      setError('Please select a tool type');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      const createdTool = await apiService.createTool({
        name: formData.name.trim(),
        description: formData.description.trim(),
        url: formData.url.trim(),
        type_id: formData.type_id,
        tags: formData.tags,
      });

      // Navigate to the created tool
      navigate(`/tools/${createdTool.slug}`);
    } catch (err: any) {
      console.error('Error creating tool:', err);
      setError(err.response?.data?.detail || 'Failed to create tool');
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

  if (isLoadingTypes) {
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
        onClick={() => navigate('/tools')}
        className="mb-6"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        {t('common.back') || 'Back to Tools'}
      </Button>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
              <Wrench className="w-6 h-6 text-purple-600 dark:text-purple-300" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                {t('tools.create') || 'Add New Tool'}
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Share a helpful AI tool with the community
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 rounded-lg">
              <p className="text-red-800 dark:text-red-200">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Tool Name *
              </label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., ChatGPT, Midjourney, Stable Diffusion"
                required
                maxLength={100}
              />
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {formData.name.length}/100 characters
              </p>
            </div>



            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Tool Type *
              </label>
              <select
                value={formData.type_id}
                onChange={(e) => setFormData(prev => ({ ...prev, type_id: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                required
              >
                <option value="">Select a type</option>
                {Array.isArray(toolTypes) && toolTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>


              {formData.type_id && Array.isArray(toolTypes) && (
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                  {toolTypes.find(t => t.id === formData.type_id)?.description}
                </p>
              )}
            </div>


            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Tool URL *
              </label>
              <Input
                type="url"
                value={formData.url}
                onChange={(e) => setFormData(prev => ({ ...prev, url: e.target.value }))}
                placeholder="https://example.com"
                required
              />
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Full URL to the tool's website
              </p>
            </div>


            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Description *
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe what this tool does, its key features, and who should use it..."
                rows={6}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-y"
                required
              />
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {formData.description.length} characters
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
                      className="px-3 py-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 rounded-full text-sm flex items-center gap-2"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="text-purple-600 dark:text-purple-300 hover:text-purple-800 dark:hover:text-purple-100"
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
                  onBlur={() => setTimeout(() => setShowTagDropdown(false), 200)}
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
                Add relevant tags like "free", "paid", "open-source", etc.
              </p>
            </div>


            <div className="flex gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <Button
                type="submit"
                disabled={isSaving}
                className="flex-1"
              >
                {isSaving ? (
                  <>
                    <Loader className="w-4 h-4 mr-2 animate-spin" />
                    Adding Tool...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Add Tool
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/tools')}
                disabled={isSaving}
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

export default CreateToolPage;