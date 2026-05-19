import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Heart,
  Bookmark,
  MessageCircle,
  Eye,
  User,
  Calendar,
  Tag as TagIcon
} from 'lucide-react';
import { Card, CardContent } from '../ui/Card';
import Button from '../ui/Button';
import { formatRelativeTime, truncateText } from '../../utils/helpers';
import type { Prompt } from '../../types';

interface PromptCardProps {
  prompt: Prompt;
  onBookmark?: (promptId: string) => void;
  onVote?: (promptId: string, value: 1 | -1) => void;
  onComment?: (promptId: string) => void;
}

const PromptCard: React.FC<PromptCardProps> = ({
  prompt,
  onBookmark,
  onVote,
  onComment
}) => {
  const { t } = useTranslation();

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onBookmark) {
      onBookmark(prompt.id);
    }
  };

  const handleVote = (e: React.MouseEvent, value: 1 | -1) => {
    e.preventDefault();
    e.stopPropagation();
    if (onVote) {
      onVote(prompt.id, value);
    }
  };

  const handleComment = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onComment) {
      onComment(prompt.id);
    }
  };

  return (
    <Card className="hover:shadow-lg transition-all duration-200 group">
      <Link to={`/prompts/${prompt.slug}`}>
        <CardContent className="p-6">

          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${prompt.type === 'text'
                ? 'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300'
                : prompt.type === 'image'
                  ? 'bg-purple-100 text-purple-600 dark:bg-purple-900 dark:text-purple-300'
                  : 'bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-300'
                }`}>
                {t(`prompts.promptTypes.${prompt.type}`)}
              </span>
              {prompt.is_bookmarked && (
                <Bookmark className="w-4 h-4 text-yellow-500 fill-current" />
              )}
            </div>
            <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
              <Calendar className="w-4 h-4 mr-1" />
              {formatRelativeTime(prompt.created_at)}
            </div>
          </div>

          {prompt.type === 'image' && (
            <div
              className="w-full bg-gray-200 dark:bg-gray-700 rounded-lg mb-4"
              style={{ height: '150px' }}
            />
          )}
          {prompt.type === 'music' && (
            <div className="mb-4">
              <div className="flex items-center space-x-2">

                <button
                  className="w-8 h-8 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-full flex items-center justify-center transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <svg className="w-4 h-4 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  </svg>
                </button>


                <div className="flex-1 h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 w-1/3 rounded-full" />
                </div>
              </div>
            </div>
          )}

          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
            {prompt.title}
          </h3>


          <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 line-clamp-3">
            {truncateText(prompt.body, 150)}
          </p>


          {prompt.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-4">
              {prompt.tags.slice(0, 3).map((tag, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-md"
                >
                  <TagIcon className="w-3 h-3 mr-1" />
                  {tag}
                </span>
              ))}
              {prompt.tags.length > 3 && (
                <span className="px-2 py-1 text-xs text-gray-500">
                  +{prompt.tags.length - 3} more
                </span>
              )}
            </div>
          )}


          <div className="flex items-center justify-between">

            <div className="flex items-center space-x-2">
              <User className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-600 dark:text-gray-300">
                {prompt.author.full_name}
              </span>
            </div>


            <div className="flex items-center space-x-4">

              <div className="flex items-center text-sm text-gray-500">
                <Eye className="w-4 h-4 mr-1" />
                {prompt.views}
              </div>


              <div className="flex items-center text-sm text-gray-500">
                <Heart className="w-4 h-4 mr-1" />
                {prompt.vote_count}
              </div>


              {/*               <div className="flex items-center text-sm text-gray-500">
                <MessageCircle className="w-4 h-4 mr-1" />
                0
              </div> */}
            </div>
          </div>


          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-2">

              <Button
                size="sm"
                variant={prompt.user_vote === 1 ? 'primary' : 'ghost'}
                onClick={(e) => handleVote(e, 1)}
                className="p-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                </svg>
              </Button>


              <Button
                size="sm"
                variant={prompt.user_vote === -1 ? 'danger' : 'ghost'}
                onClick={(e) => handleVote(e, -1)}
                className="p-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </Button>


              {/*            <Button
                size="sm"
                variant="ghost"
                onClick={handleComment}
                className="p-1"
              >
                <MessageCircle className="w-4 h-4" />
              </Button> */}
            </div>

            <div className="flex items-center space-x-2">

              <Button
                size="sm"
                variant={prompt.is_bookmarked ? 'primary' : 'ghost'}
                onClick={handleBookmark}
                className="p-1"
              >
                <Bookmark className={`w-4 h-4 ${prompt.is_bookmarked ? 'fill-current' : ''}`} />
              </Button>


              {/*  <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  navigator.clipboard.writeText(`${window.location.origin}/prompts/${prompt.slug}`);
                }}
                className="p-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
              </Button> */}
            </div>
          </div>
        </CardContent>
      </Link>
    </Card>
  );
};

export default PromptCard;