import React, { useState, useCallback, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { ArrowLeft, Plus, X, Upload, FileText } from 'lucide-react';
import apiService from '../../services/api.service';
import type { Tag } from '../../types';

const CreatePromptPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    title: '',
    body: '',
    type: 'text' as 'text' | 'image' | 'music',
    tags: [] as string[],
    sampleFile: null as File | null,
  });
  const [currentTag, setCurrentTag] = useState('');
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const fetchAvailableTags = useCallback(async () => {
    try {
      const response = await apiService.getTags({ type: formData.type });
      if ('results' in response) {
        setAvailableTags(response.results);
      } else {
        setAvailableTags(response);
      }
    } catch (error) {
      console.error('Error fetching tags:', error);
    }
  }, [formData.type]);

  useEffect(() => {
    fetchAvailableTags();
    setFormData(prev => ({ ...prev, tags: [] }));
  }, [fetchAvailableTags]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setFormData(prev => ({ ...prev, sampleFile: file }));


    if (errors.sampleFile) {
      setErrors(prev => ({ ...prev, sampleFile: '' }));
    }
  };

  const handleAddPredefinedTag = (tagName: string) => {
    if (!formData.tags.includes(tagName) && formData.tags.length < 10) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagName]
      }));
    }
  };

  const handleAddTag = () => {
    const trimmedTag = currentTag.trim();
    if (trimmedTag && !formData.tags.includes(trimmedTag) && formData.tags.length < 10) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, trimmedTag]
      }));
      setCurrentTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!formData.body.trim()) {
      newErrors.body = 'Content is required';
    }

    if (formData.title.length > 200) {
      newErrors.title = 'Title must be less than 200 characters';
    }

    if (formData.body.length > 10000) {
      newErrors.body = 'Content must be less than 10,000 characters';
    }


    if ((formData.type === 'image' || formData.type === 'music') && !formData.sampleFile) {
      newErrors.sampleFile = `A sample ${formData.type} file is required for ${formData.type} prompts`;
    }


    if (formData.sampleFile && formData.sampleFile.size > 10 * 1024 * 1024) {
      newErrors.sampleFile = 'File size must be less than 10MB';
    }


    if (formData.sampleFile) {
      if (formData.type === 'image' && !formData.sampleFile.type.startsWith('image/')) {
        newErrors.sampleFile = 'Please select a valid image file';
      }
      if (formData.type === 'music' && !formData.sampleFile.type.startsWith('audio/')) {
        newErrors.sampleFile = 'Please select a valid audio file';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      setIsLoading(true);


      const promptData = new FormData();
      promptData.append('title', formData.title.trim());
      promptData.append('body', formData.body.trim());
      promptData.append('type', formData.type);
      formData.tags.forEach(tag => promptData.append('tags', tag));


      if (formData.sampleFile) {
        promptData.append('sample_file', formData.sampleFile);
      }

      const createdPrompt = await apiService.createPrompt(promptData);


      navigate(`/prompts/${createdPrompt.slug}`);
    } catch (error: any) {
      console.error('Error creating prompt:', error);


      if (error.response?.data) {
        const apiErrors: Record<string, string> = {};
        Object.keys(error.response.data).forEach(field => {
          apiErrors[field] = Array.isArray(error.response.data[field])
            ? error.response.data[field][0]
            : error.response.data[field];
        });
        setErrors(apiErrors);
      } else {
        setErrors({ submit: 'Failed to create prompt. Please try again.' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      <Link
        to="/prompts"
        className="inline-flex items-center text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 mb-6"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Prompts
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Create New Prompt
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Share your creativity with the community
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">

                <div>
                  <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Title *
                  </label>
                  <Input
                    id="title"
                    name="title"
                    type="text"
                    value={formData.title}
                    onChange={handleInputChange}
                    placeholder="Enter a descriptive title for your prompt"
                    className={errors.title ? 'border-red-500' : ''}
                    maxLength={200}
                  />
                  {errors.title && (
                    <p className="text-red-500 text-sm mt-1">{errors.title}</p>
                  )}
                  <p className="text-gray-500 text-sm mt-1">
                    {formData.title.length}/200 characters
                  </p>
                </div>


                <div>
                  <label htmlFor="type" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Prompt Type *
                  </label>
                  <select
                    id="type"
                    name="type"
                    value={formData.type}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="text">Text Prompt</option>
                    <option value="image">Image Prompt</option>
                    <option value="music">Music Prompt</option>
                  </select>
                </div>


                <div>
                  <label htmlFor="body" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Content *
                  </label>
                  <textarea
                    id="body"
                    name="body"
                    value={formData.body}
                    onChange={handleInputChange}
                    placeholder="Enter your prompt content. Use [placeholder] syntax for interactive elements..."
                    rows={12}
                    className={`w-full px-3 py-2 border rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.body ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
                      }`}
                    maxLength={10000}
                  />
                  {errors.body && (
                    <p className="text-red-500 text-sm mt-1">{errors.body}</p>
                  )}
                  <p className="text-gray-500 text-sm mt-1">
                    {formData.body.length}/10,000 characters
                  </p>
                  <p className="text-gray-500 text-xs mt-1">
                    Tip: Use [variable_name] to create interactive placeholders that users can fill in
                  </p>
                </div>


                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Tags (Select from available tags)
                  </label>


                  {availableTags.length > 0 && (
                    <div className="mb-3">
                      <p className="text-xs text-gray-500 mb-2">Available tags for {formData.type} prompts:</p>
                      <div className="flex flex-wrap gap-2">
                        {availableTags.map((tag) => (
                          <Button
                            key={tag.id}
                            type="button"
                            variant={formData.tags.includes(tag.name) ? 'primary' : 'outline'}
                            size="sm"
                            onClick={() => handleAddPredefinedTag(tag.name)}
                            disabled={formData.tags.includes(tag.name) || formData.tags.length >= 10}
                            className="text-xs"
                          >
                            #{tag.name}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}


                  <div className="flex flex-wrap gap-2 mb-2">
                    {formData.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(tag)}
                          className="ml-2 text-blue-600 hover:text-blue-800 dark:text-blue-300 dark:hover:text-blue-100"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>

                  {availableTags.length === 0 && (
                    <p className="text-gray-500 text-sm mb-2">
                      No predefined tags available for this prompt type. Contact an admin to add tags.
                    </p>
                  )}

                  <p className="text-gray-500 text-sm">
                    {formData.tags.length}/10 tags selected (optional)
                  </p>
                </div>


                {(formData.type === 'image' || formData.type === 'music') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Sample {formData.type === 'image' ? 'Image' : 'Audio'} File *
                    </label>
                    <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6">
                      <div className="text-center">
                        <Upload className="mx-auto h-12 w-12 text-gray-400" />
                        <div className="mt-4">
                          <label htmlFor="sample-file" className="cursor-pointer">
                            <span className="mt-2 block text-sm font-medium text-gray-900 dark:text-white">
                              Upload a sample {formData.type === 'image' ? 'image' : 'audio'} file
                            </span>
                            <input
                              id="sample-file"
                              name="sample-file"
                              type="file"
                              className="sr-only"
                              accept={formData.type === 'image' ? 'image/*' : 'audio/*'}
                              onChange={handleFileChange}
                            />
                          </label>
                          <p className="mt-1 text-xs text-gray-500">
                            PNG, JPG, GIF up to 10MB for images • MP3, WAV up to 10MB for audio
                          </p>
                        </div>
                      </div>

                      {formData.sampleFile && (
                        <div className="mt-4 flex items-center justify-center p-3 bg-green-50 dark:bg-green-900 rounded-md">
                          <FileText className="h-5 w-5 text-green-400 mr-2" />
                          <span className="text-sm text-green-700 dark:text-green-300">
                            {formData.sampleFile.name} ({(formData.sampleFile.size / 1024 / 1024).toFixed(2)} MB)
                          </span>
                          <button
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, sampleFile: null }))}
                            className="ml-2 text-green-600 hover:text-green-800 dark:text-green-300 dark:hover:text-green-100"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                    {errors.sampleFile && (
                      <p className="text-red-500 text-sm mt-1">{errors.sampleFile}</p>
                    )}
                    <p className="text-gray-500 text-xs mt-1">
                      A sample file helps users understand the expected {formData.type} output
                    </p>
                  </div>
                )}


                {errors.submit && (
                  <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 rounded-md p-3">
                    <p className="text-red-700 dark:text-red-300 text-sm">{errors.submit}</p>
                  </div>
                )}


                <div className="flex items-center justify-end space-x-4">
                  <Link to="/prompts">
                    <Button variant="outline" type="button">
                      Cancel
                    </Button>
                  </Link>
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="min-w-[120px]"
                  >
                    {isLoading ? (
                      <>
                        <LoadingSpinner className="w-4 h-4 mr-2" />
                        Creating...
                      </>
                    ) : (
                      'Create Prompt'
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>


        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Tips for Great Prompts
              </h3>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 text-sm text-gray-600 dark:text-gray-400">
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white mb-1">Be Clear</h4>
                  <p>Make your prompt easy to understand and follow.</p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white mb-1">Use Placeholders</h4>
                  <p>Add [variable] syntax for interactive elements users can customize.</p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white mb-1">Add Tags</h4>
                  <p>Use relevant tags to help others discover your prompt.</p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white mb-1">Be Specific</h4>
                  <p>Provide clear instructions and expected outputs.</p>
                </div>
              </div>
            </CardContent>
          </Card>


          <Card className="mt-6">
            <CardHeader>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Prompt Types
              </h3>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white">Text Prompts</h4>
                  <p className="text-gray-600 dark:text-gray-400">Written prompts for AI text generation, storytelling, etc.</p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white">Image Prompts</h4>
                  <p className="text-gray-600 dark:text-gray-400">Prompts for AI image generation tools like DALL-E, Midjourney, etc.</p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white">Music Prompts</h4>
                  <p className="text-gray-600 dark:text-gray-400">Prompts for AI music generation and composition tools.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CreatePromptPage;