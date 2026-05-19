import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import {
  User,
  Mail,
  Calendar,
  Edit3,
  Save,
  X,
  PenTool,
  Bookmark as BookmarkIcon,
  Heart
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import apiService from '../../services/api.service';
import { formatDate, getUserInitials } from '../../utils/helpers';
import type { User as UserType, ProfileFormData, Prompt, Bookmark, Vote } from '../../types';

const profileSchema = yup.object({
  first_name: yup.string().max(50),
  last_name: yup.string().max(50),
  bio: yup.string().max(500, 'Bio must be less than 500 characters'),
});

const ProfilePage: React.FC = () => {
  const { t } = useTranslation();
  const { user, updateUserProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [myPrompts, setMyPrompts] = useState<Prompt[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'prompts' | 'bookmarks' | 'activity'>('overview');
  const [isLoadingPrompts, setIsLoadingPrompts] = useState(false);

  const [myBookmarks, setMyBookmarks] = useState<Bookmark[]>([]);
  const [isLoadingBookmarks, setIsLoadingBookmarks] = useState(false);
  const [hasFetchedBookmarks, setHasFetchedBookmarks] = useState(false);
  const [hasFetchedPrompts, setHasFetchedPrompts] = useState(false);

  const [myVotes, setMyVotes] = useState<Vote[]>([]);
  const [isLoadingVotes, setIsLoadingVotes] = useState(false);
  const [hasFetchedVotes, setHasFetchedVotes] = useState(false);


  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
  } = useForm<ProfileFormData>({
    resolver: yupResolver(profileSchema),
  });

  const fetchMyVotes = useCallback(async () => {
    try {
      setIsLoadingVotes(true);
      const votes = await apiService.getMyVotes();
      setMyVotes(Array.isArray(votes) ? votes : []);
    } catch (error) {
      console.error('Error fetching my votes:', error);
      setMyVotes([]);
    } finally {
      setIsLoadingVotes(false);
    }
  }, []);


  const fetchMyPrompts = useCallback(async () => {
    try {
      setIsLoadingPrompts(true);
      const response = await apiService.getMyPrompts();

      console.log('My prompts response:', response);


      if ('results' in response && Array.isArray(response.results)) {
        setMyPrompts(response.results);
      } else if (Array.isArray(response)) {
        setMyPrompts(response);
      } else {
        setMyPrompts([]);
      }
    } catch (error) {
      console.error('Error fetching my prompts:', error);
      setMyPrompts([]);
    } finally {
      setIsLoadingPrompts(false);
    }
  }, []);



  const fetchMyBookmarks = useCallback(async () => {
    try {
      setIsLoadingBookmarks(true);
      const response = await apiService.getMyBookmarks();

      setMyBookmarks(response.results || []);
    } catch (error) {
      console.error('Error fetching my bookmarks:', error);
      setMyBookmarks([]);
    } finally {
      setIsLoadingBookmarks(false);
    }
  }, []);



  useEffect(() => {
    if (user) {
      setValue('first_name', user.first_name || '');
      setValue('last_name', user.last_name || '');
      setValue('bio', user.bio || '');
    }
  }, [user, setValue]);


  useEffect(() => {
    if (activeTab === 'prompts' && !hasFetchedPrompts) {
      setHasFetchedPrompts(true);
      fetchMyPrompts();
    }
    if (activeTab === 'bookmarks' && !hasFetchedBookmarks) {
      setHasFetchedBookmarks(true);
      fetchMyBookmarks();
    }

    if (activeTab === 'overview') {
      if (!hasFetchedPrompts) {
        setHasFetchedPrompts(true);
        fetchMyPrompts();
      }
      if (!hasFetchedBookmarks) {
        setHasFetchedBookmarks(true);
        fetchMyBookmarks();
      }
      if (!hasFetchedVotes) {
        setHasFetchedVotes(true);
        fetchMyVotes();
      }
    }
  }, [activeTab, hasFetchedPrompts, hasFetchedBookmarks, hasFetchedVotes, fetchMyPrompts, fetchMyBookmarks, fetchMyVotes]);

  const onSubmit = async (data: ProfileFormData) => {
    try {
      await updateUserProfile(data);
      setIsEditing(false);
    } catch (error) {
      console.error('Profile update error:', error);
    }
  };

  const handleCancel = () => {
    if (user) {
      setValue('first_name', user.first_name || '');
      setValue('last_name', user.last_name || '');
      setValue('bio', user.bio || '');
    }
    setIsEditing(false);
  };

  if (!user) {
    return <LoadingSpinner />;
  }

  const initials = getUserInitials(user.first_name, user.last_name);
  const getContentTypeRoute = (type: number): string => {
    switch (type) {
      case 1: return 'prompts';
      case 2: return 'tools';
      case 3: return 'news';
      case 4: return 'blogs';
      default: return 'prompts';
    }
  };
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      <Card className="mb-8">
        <CardContent className="p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">

            <div className="w-24 h-24 bg-blue-500 rounded-full flex items-center justify-center text-white text-2xl font-bold">
              {initials}
            </div>


            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                {user.full_name}
              </h1>
              <p className="text-gray-600 dark:text-gray-300 mb-2">
                @{user.username}
              </p>
              <div className="flex items-center text-sm text-gray-500 mb-3">
                <Mail className="w-4 h-4 mr-1" />
                {user.email}
              </div>
              <div className="flex items-center text-sm text-gray-500">
                <Calendar className="w-4 h-4 mr-1" />
                {t('profile.memberSince')} {formatDate(user.date_joined)}
              </div>


              {user.bio && (
                <p className="text-gray-700 dark:text-gray-300 mt-3">
                  {user.bio}
                </p>
              )}


              <div className="flex items-center space-x-2 mt-3">
                {user.is_superuser && (
                  <span className="px-2 py-1 bg-purple-100 text-purple-600 dark:bg-purple-900 dark:text-purple-300 text-xs font-medium rounded-full">
                    Admin
                  </span>
                )}
                {user.is_moderator && !user.is_superuser && (
                  <span className="px-2 py-1 bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-300 text-xs font-medium rounded-full">
                    Moderator
                  </span>
                )}
                {user.is_pro && !user.is_moderator && !user.is_superuser && (
                  <span className="px-2 py-1 bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300 text-xs font-medium rounded-full">
                    Pro
                  </span>
                )}
                <span className="px-2 py-1 bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 text-xs font-medium rounded-full">
                  User
                </span>
              </div>
            </div>


            <Button
              onClick={() => setIsEditing(true)}
              variant="outline"
              disabled={isEditing}
            >
              <Edit3 className="w-4 h-4 mr-2" />
              {t('profile.editProfile')}
            </Button>
          </div>
        </CardContent>
      </Card>


      {isEditing && (
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {t('profile.editProfile')}
              </h2>
              <Button
                onClick={handleCancel}
                variant="ghost"
                size="sm"
              >
                <X className="w-4 h-4 mr-2" />
                {t('auth.cancel')}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input
                  label={t('auth.firstName')}
                  error={errors.first_name?.message}
                  {...register('first_name')}
                />
                <Input
                  label={t('auth.lastName')}
                  error={errors.last_name?.message}
                  {...register('last_name')}
                />
              </div>

              <Textarea
                label={t('auth.bio')}
                rows={4}
                error={errors.bio?.message}
                helpText="Tell others about yourself (max 500 characters)"
                {...register('bio')}
              />

              <div className="flex items-center space-x-4">
                <Button
                  type="submit"
                  isLoading={isSubmitting}
                  disabled={isSubmitting}
                >
                  <Save className="w-4 h-4 mr-2" />
                  {t('profile.updateProfile')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                >
                  {t('auth.cancel')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}


      <Card className="mb-8">
        <CardContent className="p-0">
          <div className="flex space-x-1 p-1">
            {[
              { key: 'overview', label: 'Overview', icon: User },
              { key: 'prompts', label: t('profile.myPrompts'), icon: PenTool },
              { key: 'bookmarks', label: t('profile.myBookmarks'), icon: BookmarkIcon },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab.key
                  ? 'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
              >
                <tab.icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>


      <Card>
        <CardContent className="p-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {t('profile.myProfile')}
              </h3>



              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-lg">
                  <div className="flex items-center">
                    <PenTool className="w-8 h-8 text-blue-500 mr-3" />
                    <div>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {myPrompts.length}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        {t('profile.totalPrompts')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-yellow-50 dark:bg-yellow-900/20 p-6 rounded-lg">
                  <div className="flex items-center">
                    <BookmarkIcon className="w-8 h-8 text-yellow-500 mr-3" />
                    <div>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {myBookmarks.length}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        {t('profile.totalBookmarks')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-lg">
                  <div className="flex items-center">
                    <Heart className="w-8 h-8 text-red-500 mr-3" />
                    <div>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {myVotes.length}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        {t('profile.totalVotes')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>


              {/*  <div>
                <h4 className="text-md font-medium text-gray-900 dark:text-white mb-4">
                  Recent Activity
                </h4>
                <div className="text-gray-600 dark:text-gray-300 text-center py-8">
                  <p>No recent activity to show.</p>
                </div>
              </div> */}
            </div>
          )}

          {activeTab === 'prompts' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {t('profile.myPrompts')}
                </h3>
                <Link to="/prompts/create">
                  <Button>
                    <PenTool className="w-4 h-4 mr-2" />
                    {t('prompts.create')}
                  </Button>
                </Link>
              </div>

              {isLoadingPrompts ? (
                <LoadingSpinner />
              ) : myPrompts.length === 0 ? (
                <div className="text-center py-8">
                  <PenTool className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    No prompts yet
                  </h4>
                  <p className="text-gray-600 dark:text-gray-300 mb-4">
                    Start creating your first prompt to share with the community.
                  </p>
                  <Link to="/prompts/create">
                    <Button>
                      <PenTool className="w-4 h-4 mr-2" />
                      {t('prompts.create')}
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {myPrompts.map((prompt) => (
                    <div
                      key={prompt.id}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900 dark:text-white mb-1">
                            {prompt.title}
                          </h4>
                          <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                            {prompt.body}
                          </p>
                          <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                            <span>{prompt.vote_count} votes</span>
                            <span>{prompt.views} views</span>
                            <span>{formatDate(prompt.created_at)}</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Link to={`/prompts/${prompt.slug}/edit`}>
                            <Button variant="outline" size="sm">
                              Edit
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'bookmarks' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {t('profile.myBookmarks')}
                </h3>
              </div>

              {isLoadingBookmarks ? (
                <LoadingSpinner />
              ) : myBookmarks.length === 0 ? (
                <div className="text-center py-8">
                  <BookmarkIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    No bookmarks yet
                  </h4>
                  <p className="text-gray-600 dark:text-gray-300">
                    Bookmark prompts and content to find them later.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {myBookmarks.map((bookmark) => {

                    const contentRoute = getContentTypeRoute(bookmark.bookmarkable_type);


                    const title = bookmark.content_object?.title ||
                      bookmark.content_object?.name ||
                      'Untitled';


                    const description = bookmark.content_object?.body ||
                      bookmark.content_object?.description ||
                      '';


                    // Prefer slug from content_object when available; otherwise fallback to bookmarkable_id
                    const identifier = bookmark.content_object?.slug || bookmark.bookmarkable_id;

                    return (
                      <div
                        key={`${bookmark.bookmarkable_type}-${bookmark.bookmarkable_id}`}
                        className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <span className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 text-xs font-medium rounded-full">
                                {bookmark.bookmarkable_type === 1 && 'Prompt'}
                                {bookmark.bookmarkable_type === 2 && 'Tool'}
                                {bookmark.bookmarkable_type === 3 && 'News'}
                                {bookmark.bookmarkable_type === 4 && 'Blog'}
                              </span>
                            </div>

                            <h4 className="font-medium text-gray-900 dark:text-white mb-1">
                              {title}
                            </h4>

                            {description && (
                              <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2 mb-2">
                                {description}
                              </p>
                            )}

                            <div className="text-xs text-gray-500">
                              Bookmarked {formatDate(bookmark.created_at)}
                            </div>
                          </div>

                          <div className="flex items-center space-x-2 ml-4">
                            <Link to={`/${contentRoute}/${identifier}`}>
                              <Button variant="outline" size="sm">
                                View
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'activity' && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                {t('profile.myActivity')}
              </h3>
              <div className="text-center py-8">
                <Heart className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  No activity yet
                </h4>
                <p className="text-gray-600 dark:text-gray-300">
                  Your votes and comments will appear here.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfilePage;