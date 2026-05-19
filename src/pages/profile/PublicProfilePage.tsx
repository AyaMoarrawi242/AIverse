import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Users as UserIcon, PenTool, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import apiService from '../../services/api.service';
import { formatDate } from '../../utils/helpers';
import type { User as UserType, Prompt, PaginatedResponse } from '../../types';

const PublicProfilePage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const { t } = useTranslation();

  const [user, setUser] = useState<UserType | null>(null);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (username) {
      fetchProfile();
    }
  }, [username]);

  const fetchProfile = async () => {
    try {
      setLoading(true);


      const userData = await apiService.getUserByUsername(username!);
      setUser(userData);



      const authorId = parseInt(userData.id);

      if (!isNaN(authorId)) {
        const promptsResponse: PaginatedResponse<Prompt> = await apiService.getPrompts({
          author: authorId,
          ordering: '-created_at',
          page_size: 100
        });

        setPrompts(promptsResponse.results || []);
      }

    } catch (error) {
      console.error('Error fetching profile:', error);
      setPrompts([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!user) return <div className="text-center py-12">User not found</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Card className="mb-8">
        <CardHeader className="p-8">
          <div className="flex items-center space-x-6">
            <div className="w-24 h-24 bg-blue-500 rounded-full flex items-center justify-center text-white text-2xl font-bold">
              {user.first_name?.[0]}{user.last_name?.[0] || '?'}
            </div>
            <div>
              <h1 className="text-3xl font-bold">{user.full_name || user.username}</h1>
              <p className="text-xl text-gray-600 mt-1">@{user.username}</p>
              {user.bio && <p className="text-gray-700 mt-3">{user.bio}</p>}
              <div className="flex items-center space-x-4 mt-4 text-sm text-gray-500">
                <Calendar className="w-4 h-4" />
                <span>Member since {formatDate(user.date_joined)}</span>
                <span>• {prompts.length} prompts</span>
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-2xl font-bold">Prompts ({prompts.length})</h2>
        </CardHeader>
        <CardContent className="p-6">
          {prompts.length === 0 ? (
            <div className="text-center py-16">
              <PenTool className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 text-lg">No prompts yet</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {prompts.map((prompt) => (
                <Link key={prompt.id} to={`/prompts/${prompt.slug}`} className="block">
                  <Card className="h-full p-6 hover:shadow-lg transition-all">
                    <h3 className="font-semibold mb-2 line-clamp-2">{prompt.title}</h3>
                    <p className="text-sm text-gray-600 line-clamp-2 mb-4">{prompt.body}</p>
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>{prompt.views} views</span>
                      <span>{formatDate(prompt.created_at)}</span>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PublicProfilePage;
