import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import {
  ArrowLeft,
  ThumbsUp,
  ThumbsDown,
  Bookmark,
  Eye,
  User,
  Calendar,
  MessageCircle,
  Send,
  CheckCircle,
  AlertCircle,
  ExternalLink
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatDate } from '../../utils/helpers';
import apiService from '../../services/api.service';
import type { Tool, Comment } from '../../types';

const ToolDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuth();

  const [tool, setTool] = useState<Tool | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isVoting, setIsVoting] = useState(false);
  const [isBookmarking, setIsBookmarking] = useState(false);
  const [showToast, setShowToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchTool = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await apiService.getTool(slug!);
      setTool(data);

      // Immediately fetch comments using the numeric/uuid id so backend filters correctly
      try {
        const commentsResponse = await apiService.getComments(String(data.id), 'tool');
        if ('results' in commentsResponse) {
          setComments(commentsResponse.results);
        } else {
          setComments(commentsResponse);
        }
      } catch (err) {
        console.error('Error fetching comments for tool after fetchTool:', err);
      }

    } catch (error) {
      console.error('Error fetching tool:', error);
      navigate('/tools');
    } finally {
      setIsLoading(false);
    }
  }, [slug, navigate]);

  useEffect(() => {
    if (slug) {
      fetchTool();
    }
  }, [slug, fetchTool]);

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      showToastMessage('Please log in to comment', 'error');
      return;
    }

    if (!newComment.trim()) {
      return;
    }

    try {
      setIsSubmittingComment(true);

      const commentData = {
        content: newComment.trim(),
        content_type: 'tool',
        object_id: tool?.id || ''
      };

      const createdComment = await apiService.createComment(commentData);

      setComments(prev => [createdComment, ...prev]);
      setNewComment('');
      showToastMessage('Comment added successfully', 'success');
    } catch (error) {
      console.error('Error creating comment:', error);
      showToastMessage('Error adding comment', 'error');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleVote = async (voteType: 'up' | 'down') => {
    if (!isAuthenticated) {
      showToastMessage('Please log in to vote', 'error');
      return;
    }

    if (!tool?.id) return;

    const newVote = voteType === 'up' ? 1 : -1;
    const currentVote = tool.user_vote;
    const finalVote = currentVote === newVote ? null : newVote;

    const prev = tool;

    setTool(prevT => prevT ? {
      ...prevT,
      user_vote: finalVote,
      vote_count: (prevT.vote_count || 0) - (currentVote || 0) + (finalVote || 0)
    } : null);

    try {
      setIsVoting(true);
      await apiService.voteTool(tool.id, finalVote);
      showToastMessage(finalVote ? `You ${voteType}voted this tool` : 'Vote removed', 'success');
    } catch (error) {
      console.error('Error voting on tool:', error);
      setTool(prev);
      showToastMessage('Error voting on tool', 'error');
    } finally {
      setIsVoting(false);
    }
  };

  const handleBookmark = async () => {
    if (!isAuthenticated) {
      showToastMessage('Please log in to bookmark', 'error');
      return;
    }

    if (!tool?.id) return;

    const prev = tool;
    const isBookmarked = tool.is_bookmarked;

    setTool(prevT => prevT ? { ...prevT, is_bookmarked: !isBookmarked } : null);

    try {
      setIsBookmarking(true);
      if (isBookmarked) {
        await apiService.unbookmarkToolById(tool.id);
        showToastMessage('Removed from bookmarks', 'success');
      } else {
        await apiService.bookmarkToolById(tool.id);
        showToastMessage('Added to bookmarks', 'success');
      }
    } catch (error) {
      console.error('Error bookmarking tool:', error);
      setTool(prev);
      showToastMessage('Error updating bookmark', 'error');
    } finally {
      setIsBookmarking(false);
    }
  };

  const showToastMessage = (message: string, type: 'success' | 'error') => {
    setShowToast({ message, type });
    setTimeout(() => setShowToast(null), 3000);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  if (!tool) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          Tool not found
        </h2>
        <Button onClick={() => navigate('/tools')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Tools
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">

      <Button
        variant="ghost"
        onClick={() => navigate('/tools')}
        className="mb-6"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Tools
      </Button>

      <article className="prose dark:prose-invert max-w-none">

        <header className="mb-8">
          <div className="flex items-center gap-3 mb-4">

            {tool.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {tool.tags.map((tag) => (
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

          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-6 leading-tight">
            {tool.name}
          </h1>

          <div className="flex items-center text-sm text-gray-600 dark:text-gray-400 space-x-6 mb-6">
            <div className="flex items-center">
              <User className="w-4 h-4 mr-2" />
            </div>
            <div className="flex items-center">
              <Calendar className="w-4 h-4 mr-2" />
              {formatDate(tool.created_at)}
            </div>
            {tool?.url && (
              <div className="flex items-center">
                <ExternalLink className="w-4 h-4 mr-2 text-gray-500" />
                <a
                  href={tool.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 dark:text-blue-400 hover:underline break-words"
                >
                  {tool.url}
                </a>
              </div>
            )}
          </div>
        </header>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-8 border border-gray-200 dark:border-gray-700 mb-8">
          <div
            className="text-gray-900 dark:text-gray-100 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: tool.description }}
          />
        </div>
      </article>

      <Card className="mt-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
              <MessageCircle className="w-6 h-6 mr-2" />
              Comments ({comments.length})
            </h2>
          </div>
        </CardHeader>
        <CardContent>

          {isAuthenticated ? (
            <form onSubmit={handleCommentSubmit} className="mb-8">
              <div className="flex gap-4">
                <div className="flex-1">
                  <Input
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Share your thoughts..."
                    className="w-full"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={!newComment.trim() || isSubmittingComment}
                >
                  {isSubmittingComment ? (
                    <LoadingSpinner className="w-4 h-4" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </form>
          ) : (
            <div className="mb-8 p-4 bg-blue-50 dark:bg-blue-900 border border-blue-200 dark:border-blue-700 rounded-lg">
              <p className="text-blue-800 dark:text-blue-200">
                Please <Link to="/login" className="underline font-medium">log in</Link> to join the discussion.
              </p>
            </div>
          )}

          {isLoadingComments ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner />
            </div>
          ) : comments.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No comments yet. Be the first to share your thoughts!</p>
            </div>
          ) : (
            <div className="space-y-6">
              {comments.map((comment) => (
                <div key={comment.id} className="border-b border-gray-200 dark:border-gray-700 pb-6 last:border-b-0">
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      <div className="w-10 h-10 bg-gray-300 dark:bg-gray-600 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        {comment.author ? (
                          <Link
                            to={`/users/${comment.author.username}`}
                            className="font-medium text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400"
                          >
                            {comment.author.full_name || comment.author.username}
                          </Link>
                        ) : (
                          <span className="font-medium text-gray-900 dark:text-white">
                            Anonymous
                          </span>
                        )}
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {formatDate(comment.created_at)}
                        </span>
                      </div>
                      <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                        {comment.body || comment.content}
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

export default ToolDetailPage;