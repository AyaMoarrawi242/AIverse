import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ThumbsUp,
  ThumbsDown,
  Bookmark,
  Copy,
  Eye,
  User,
  Calendar,
  CheckCircle,
  AlertCircle,
  Plus,
  Send,
  MessageCircle
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PromptCard from '../../components/content/PromptCard';
import { useAuth } from '../../contexts/AuthContext';
import { formatDate } from '../../utils/helpers';
import { parsePromptPlaceholders } from '../../utils/helpers';
import apiService from '../../services/api.service';
import type { Prompt, Comment, PaginatedResponse } from '../../types';

const PromptDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [createdPrompts, setCreatedPrompts] = useState<Prompt[]>([]);
  const [isLoadingCreatedPrompts, setIsLoadingCreatedPrompts] = useState(false);
  const [placeholderValues, setPlaceholderValues] = useState<Record<string, string>>({});
  const [finalPrompt, setFinalPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isVoting, setIsVoting] = useState(false);
  const [isBookmarking, setIsBookmarking] = useState(false);
  const [showToast, setShowToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);

  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  const placeholders = parsePromptPlaceholders(prompt?.body || '');

  const fetchPrompt = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await apiService.getPrompt(slug!);
      setPrompt(data);

      apiService.incrementPromptView(slug!).catch(console.error);

      if (data.author?.id) {
        fetchCreatedPrompts(data.author.id);
      }

      // Immediately fetch comments using the numeric id (backend filters by commentable_id)
      try {
        const commentsResponse = await apiService.getComments(String(data.id), 'prompt');
        if ('results' in commentsResponse) {
          setComments(commentsResponse.results);
        } else {
          setComments(commentsResponse);
        }
      } catch (err) {
        console.error('Error fetching comments for prompt after fetchPrompt:', err);
      }
    } catch (error) {
      console.error('Error fetching prompt:', error);
      navigate('/prompts');
    } finally {
      setIsLoading(false);
    }
  }, [slug, navigate]);

  const fetchCreatedPrompts = async (authorId: string | number) => {
    try {
      setIsLoadingCreatedPrompts(true);

      const numericAuthorId = typeof authorId === 'string' ? parseInt(authorId, 10) : authorId;

      if (isNaN(numericAuthorId)) {
        console.warn('Invalid author ID:', authorId);
        setCreatedPrompts([]);
        setIsLoadingCreatedPrompts(false);
        return;
      }

      const response: PaginatedResponse<Prompt> = await apiService.getPrompts({
        author: numericAuthorId,
        page_size: 3,
        ordering: '-created_at'
      });

      const filteredPrompts = response.results.filter(p => p.slug !== slug).slice(0, 3);
      setCreatedPrompts(filteredPrompts);
    } catch (error) {
      console.error('Error fetching created prompts:', error);
      setCreatedPrompts([]);
    } finally {
      setIsLoadingCreatedPrompts(false);
    }
  };

  useEffect(() => {
    if (slug) {
      fetchPrompt();
    }
  }, [slug, fetchPrompt]);

  useEffect(() => {
    if (prompt) {
      let processed = prompt.body;
      Object.entries(placeholderValues).forEach(([key, value]) => {
        const regex = new RegExp(`\\[${key}\\]`, 'g');
        processed = processed.replace(regex, value || `[${key}]`);
      });
      setFinalPrompt(processed);
    }
  }, [prompt, placeholderValues]);

  const handleVote = async (voteType: 'up' | 'down') => {
    if (!isAuthenticated) {
      showToastMessage('Please log in to vote', 'error');
      return;
    }

    if (!prompt?.id) return;

    const newVote = voteType === 'up' ? 1 : -1;
    const currentVote = prompt.user_vote;
    const finalVote = currentVote === newVote ? null : newVote;

    const prev = prompt;

    setPrompt(prevP => prevP ? {
      ...prevP,
      user_vote: finalVote,
      vote_count: (prevP.vote_count || 0) - (currentVote || 0) + (finalVote || 0)
    } : null);

    try {
      setIsVoting(true);
      await apiService.votePrompt(prompt.id, finalVote);
      showToastMessage(finalVote ? `You ${voteType}voted this prompt` : 'Vote removed', 'success');
    } catch (error) {
      console.error('Error voting:', error);
      setPrompt(prev);
      showToastMessage('Error voting on prompt', 'error');
    } finally {
      setIsVoting(false);
    }
  };

  const handleBookmark = async () => {
    if (!isAuthenticated) {
      showToastMessage('Please log in to bookmark', 'error');
      return;
    }

    if (!prompt?.id) return;

    const prev = prompt;
    const isBookmarked = prompt.is_bookmarked;

    setPrompt(prevP => prevP ? { ...prevP, is_bookmarked: !isBookmarked } : null);

    try {
      setIsBookmarking(true);
      if (isBookmarked) {
        await apiService.unbookmarkPrompt(prompt.id);
        showToastMessage('Removed from bookmarks', 'success');
      } else {
        await apiService.bookmarkPrompt(prompt.id);
        showToastMessage('Added to bookmarks', 'success');
      }
    } catch (error) {
      console.error('Error bookmarking:', error);
      setPrompt(prev);
      showToastMessage('Error updating bookmark', 'error');
    } finally {
      setIsBookmarking(false);
    }
  };

  const handleUpdate = async () => {
    if (!isAuthenticated) {
      showToastMessage('Please log in to update', 'error');
      return;
    }

    if (!prompt || !user) {
      showToastMessage('Unable to update prompt', 'error');
      return;
    }

    if (user.id.toString() !== prompt.author.id.toString()) {
      showToastMessage('You do not have permission to update this prompt', 'error');
      return;
    }

    navigate(`/prompts/${slug}/edit`);
  };

  const handleDelete = async () => {
    if (!isAuthenticated) {
      showToastMessage('Please log in to delete', 'error');
      return;
    }

    if (!prompt || !user) {
      showToastMessage('Unable to delete prompt', 'error');
      return;
    }

    if (user.id.toString() !== prompt.author.id.toString()) {
      showToastMessage('You do not have permission to delete this prompt', 'error');
      return;
    }

    if (!window.confirm('Are you sure you want to delete this prompt? This action cannot be undone.')) {
      return;
    }

    try {
      await apiService.deletePrompt(slug!);
      showToastMessage('Prompt deleted successfully', 'success');
      setTimeout(() => {
        navigate('/prompts');
      }, 1000);
    } catch (error: any) {
      console.error('Error deleting prompt:', error);
      const errorMsg = error.response?.data?.detail || 'Error deleting prompt';
      showToastMessage(errorMsg, 'error');
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(finalPrompt);
      setCopySuccess(true);
      showToastMessage('Prompt copied to clipboard!', 'success');
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      showToastMessage('Failed to copy prompt', 'error');
    }
  };

  const showToastMessage = (message: string, type: 'success' | 'error') => {
    setShowToast({ message, type });
    setTimeout(() => setShowToast(null), 3000);
  };

  const handlePlaceholderChange = (placeholder: string, value: string) => {
    setPlaceholderValues(prev => ({
      ...prev,
      [placeholder]: value
    }));
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !newComment.trim()) return;

    try {
      setIsSubmittingComment(true);
      const commentData = {
        content_type: 'prompt',
        object_id: prompt!.id.toString(),
        content: newComment.trim()
      };

      const createdComment = await apiService.createComment(commentData);
      setComments(prev => [createdComment, ...prev]);
      setNewComment('');
      showToastMessage('Comment added successfully', 'success');
    } catch (error) {
      console.error('Error adding comment:', error);
      showToastMessage('Error adding comment', 'error');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  if (!prompt) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          Prompt not found
        </h2>
        <Button onClick={() => navigate('/prompts')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Prompts
        </Button>
      </div>
    );
  }

  const renderInlinePrompt = () => {
    if (!prompt.body) return null;

    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    const regex = /\[([^\]]+?)\]/g;
    let match;
    let keyCounter = 0;

    while ((match = regex.exec(prompt.body)) !== null) {
      if (match.index > lastIndex) {
        parts.push(
          <span key={`text-${keyCounter++}`}>
            {prompt.body.substring(lastIndex, match.index)}
          </span>
        );
      }

      const placeholderName = match[1];
      parts.push(
        <span key={`input-${keyCounter++}`} className="inline-block mx-1">
          <Input
            type="text"
            value={placeholderValues[placeholderName] || ''}
            onChange={(e) => handlePlaceholderChange(placeholderName, e.target.value)}
            placeholder={placeholderName}
            className="inline-block w-32 px-2 py-1 text-sm border-2 border-blue-300 rounded focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            aria-label={`Enter value for ${placeholderName}`}
          />
        </span>
      );

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < prompt.body.length) {
      parts.push(
        <span key={`text-final-${keyCounter}`}>
          {prompt.body.substring(lastIndex)}
        </span>
      );
    }

    return <div className="text-lg leading-relaxed whitespace-pre-wrap">{parts}</div>;
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">

      <Button
        variant="ghost"
        onClick={() => navigate('/prompts')}
        className="mb-6"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Prompts
      </Button>

      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-4">
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${prompt.type === 'text' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                  prompt.type === 'image' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' :
                    'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                  }`}>
                  {prompt.type.charAt(0).toUpperCase() + prompt.type.slice(1)}
                </span>

                {prompt.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {prompt.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-1 bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 rounded text-xs"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                {prompt.title}
              </h1>

              <div className="flex items-center text-sm text-gray-600 dark:text-gray-400 space-x-6">
                <div className="flex items-center">
                  <User className="w-4 h-4 mr-2" />
                  <Link
                    to={`/users/${prompt.author.username}`}
                    className="hover:text-blue-600 dark:hover:text-blue-400"
                  >
                    {prompt.author.full_name}
                  </Link>
                </div>
                <div className="flex items-center">
                  <Calendar className="w-4 h-4 mr-2" />
                  {formatDate(prompt.created_at)}
                </div>
                <div className="flex items-center">
                  <Eye className="w-4 h-4 mr-2" />
                  {prompt.views} views
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-2 ml-6">

              <Button
                variant="primary"
                size="sm"
                onClick={() => handleUpdate()}
                className={'bg-green-50 border-green-300 text-green-700 dark:bg-green-900 dark:text-green-200'}
              >
                Update
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => handleDelete()}
                className={'bg-red-50 border-red-300 text-red-700 dark:bg-red-900 dark:text-red-200'}
              >
                Delete
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => handleVote('up')}
                disabled={isVoting}
                className={prompt.user_vote === 1 ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-900 dark:text-blue-200' : ''}
              >
                <ThumbsUp className="w-4 h-4" />
              </Button>

              <span className="px-2 py-1 text-sm font-medium">
                {prompt.vote_count || 0}
              </span>

              <Button
                variant="outline"
                size="sm"
                onClick={() => handleVote('down')}
                disabled={isVoting}
                className={prompt.user_vote === -1 ? 'bg-red-50 border-red-300 text-red-700 dark:bg-red-900 dark:text-red-200' : ''}
              >
                <ThumbsDown className="w-4 h-4" />
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleBookmark}
                disabled={isBookmarking}
                className={prompt.is_bookmarked ? 'bg-yellow-50 border-yellow-300 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200' : ''}
              >
                <Bookmark className="w-4 h-4" />
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleCopy}
                className={copySuccess ? 'bg-green-50 border-green-300 text-green-700 dark:bg-green-900 dark:text-green-200' : ''}
              >
                <Copy className="w-4 h-4 mr-2" />
                {copySuccess ? 'Copied!' : 'Copy'}
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {placeholders.length > 0 && (
        <Card className="mb-8">
          <CardHeader>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Interactive Prompt
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Fill in the placeholders below to customize your prompt:
            </p>
          </CardHeader>
          <CardContent>
            <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700">
              {renderInlinePrompt()}
            </div>

            <div className="mt-4 text-sm text-gray-600 dark:text-gray-400">
              <strong>Status:</strong> {Object.values(placeholderValues).filter(v => v.trim()).length} of {placeholders.length} placeholders filled
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="mb-8">
        <CardHeader>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Final Prompt
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            This is your completed prompt ready to use:
          </p>
        </CardHeader>
        <CardContent>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <pre className="whitespace-pre-wrap text-sm text-gray-900 dark:text-white font-mono">
              {finalPrompt || 'Fill in the placeholders above to see your final prompt here...'}
            </pre>
          </div>
        </CardContent>
      </Card>

      {createdPrompts.length > 0 && (
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  More by {prompt?.author.full_name}
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Other prompts created by this author
                </p>
              </div>
              <Link to={`/users/${prompt?.author.username}`}>
                <Button variant="outline" size="sm">
                  <User className="w-4 h-4 mr-2" />
                  View Profile
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {isLoadingCreatedPrompts ? (
              <div className="flex justify-center py-8">
                <LoadingSpinner />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {createdPrompts.map((createdPrompt) => (
                  <PromptCard
                    key={createdPrompt.id}
                    prompt={createdPrompt}
                    onBookmark={async (promptId) => {
                      if (!isAuthenticated) return;

                    }}
                    onVote={async (promptId, value) => {
                      if (!isAuthenticated) return;

                    }}
                    onComment={(promptId) => {
                      navigate(`/prompts/${createdPrompt.slug}#comments`);
                    }}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Comments ({comments.length})
            </h2>
          </div>
        </CardHeader>
        <CardContent>

          {isAuthenticated ? (
            <form onSubmit={handleAddComment} className="mb-6">
              <div className="flex gap-3">
                <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                  <User className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <Input
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Share your thoughts about this prompt..."
                    className="mb-3"
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">
                      {newComment.length}/500 characters
                    </span>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={!newComment.trim() || isSubmittingComment}
                    >
                      {isSubmittingComment ? (
                        <LoadingSpinner className="w-4 h-4 mr-2" />
                      ) : (
                        <Send className="w-4 h-4 mr-2" />
                      )}
                      {isSubmittingComment ? 'Posting...' : 'Post Comment'}
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          ) : (
            <div className="text-center py-4 mb-6">
              <p className="text-gray-600 dark:text-gray-400">
                <Link to="/login" className="text-blue-600 hover:text-blue-700">
                  Log in
                </Link>{' '}
                to join the conversation
              </p>
            </div>
          )}

          {isLoadingComments ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner />
            </div>
          ) : comments.length === 0 ? (
            <div className="text-center py-8">
              <MessageCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No comments yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Be the first to share your thoughts about this prompt!
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {comments.map((comment) => (
                <div key={comment.id} className="flex gap-3">
                  <div className="w-10 h-10 bg-gray-300 dark:bg-gray-600 rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                  </div>
                  <div className="flex-1">
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-medium text-gray-900 dark:text-white">
                          {comment.author?.full_name || comment.author?.username || 'Anonymous'}
                        </span>
                        <span className="text-xs text-gray-500">
                          {formatDate(comment.created_at)}
                        </span>
                      </div>
                      <p className="text-gray-700 dark:text-gray-300 text-sm">
                        {comment.body || comment.content || 'No content'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {showToast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-2 rounded-lg shadow-lg ${showToast.type === 'success'
          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
          : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
          }`}>
          <div className="flex items-center">
            {showToast.type === 'success' ? (
              <CheckCircle className="w-4 h-4 mr-2" />
            ) : (
              <AlertCircle className="w-4 h-4 mr-2" />
            )}
            {showToast.message}
          </div>
        </div>
      )}
    </div>
  );
};

export default PromptDetailPage;