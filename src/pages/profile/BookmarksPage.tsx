import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '../../components/ui/Card';
import { Bookmark } from 'lucide-react';
import Button from '../../components/ui/Button';

const BookmarksPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Card>
        <CardContent className="p-8">
          <div className="text-center">
            <Bookmark className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              {t('nav.bookmarks')}
            </h1>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Your bookmarked prompts and content will appear here.
            </p>
            <Button>
              {t('prompts.browse')}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default BookmarksPage;