import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import './i18n';

// Layout components
import MainLayout from './components/layout/MainLayout';
import AuthLayout from './components/layout/AuthLayout';
import ProtectedRoute from './components/common/ProtectedRoute';

// Page components
import HomePage from './pages/HomePage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import PromptsPage from './pages/prompts/PromptsPage';
import PromptDetailPage from './pages/prompts/PromptDetailPage';
import CreatePromptPage from './pages/prompts/CreatePromptPage';
import EditPromptPage from './pages/prompts/EditPromptPage';
import ProfilePage from './pages/profile/ProfilePage';
import PublicProfilePage from './pages/profile/PublicProfilePage';
import BlogsPage from './pages/content/BlogsPage';
import BlogDetailPage from './pages/content/BlogDetailPage';
import CreateBlogPage from './pages/content/CreateBlogPage';
import NewsPage from './pages/content/NewsPage';
import NewsDetailPage from './pages/content/NewsDetailPage';
import CreateNewsPage from './pages/content/CreateNewsPage';
import ToolsPage from './pages/content/ToolsPage';
import ToolDetailPage from './pages/content/ToolDetailPage';
import CreateToolPage from './pages/content/CreateToolPage';
import BookmarksPage from './pages/profile/BookmarksPage';
import LoadingSpinner from './components/common/LoadingSpinner';
import ErrorBoundary from './components/common/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <Router
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true
            }}
          >
            <div className="min-h-screen bg-white dark:bg-gray-900 transition-colors">
              <Suspense fallback={<LoadingSpinner />}>
                <Routes>

                  <Route path="/" element={<MainLayout />}>
                    <Route index element={<HomePage />} />
                    <Route path="prompts" element={<PromptsPage />} />
                    <Route path="prompts/type/:type" element={<PromptsPage />} />
                    <Route path="prompts/:slug" element={<PromptDetailPage />} />
                    <Route path="blogs" element={<BlogsPage />} />
                    <Route path="blogs/:slug" element={<BlogDetailPage />} />
                    <Route path="news" element={<NewsPage />} />
                    <Route path="news/:slug" element={<NewsDetailPage />} />
                    <Route path="tools" element={<ToolsPage />} />
                    <Route path="tools/:slug" element={<ToolDetailPage />} />
                    <Route path="users/:username" element={<PublicProfilePage />} />

                    <Route path="/prompts/create" element={
                      <ProtectedRoute>
                        <CreatePromptPage />
                      </ProtectedRoute>
                    } />
                    <Route path="/prompts/:slug/edit" element={
                      <ProtectedRoute>
                        <EditPromptPage />
                      </ProtectedRoute>
                    } />
                    <Route path="/blogs/create" element={
                      <ProtectedRoute requiredRole="moderator">
                        <CreateBlogPage />
                      </ProtectedRoute>
                    } />
                    <Route path="/blogs/:slug/edit" element={
                      <ProtectedRoute requiredRole="moderator">
                        <CreateBlogPage />
                      </ProtectedRoute>
                    } />
                    <Route path="/news/create" element={
                      <ProtectedRoute requiredRole="moderator">
                        <CreateNewsPage />
                      </ProtectedRoute>
                    } />
                    <Route path="/news/:slug/edit" element={
                      <ProtectedRoute requiredRole="moderator">
                        <CreateNewsPage />
                      </ProtectedRoute>
                    } />
                    <Route path="/tools/create" element={
                      <ProtectedRoute requiredRole="moderator">
                        <CreateToolPage />
                      </ProtectedRoute>
                    } />
                    <Route path="/tools/:slug/edit" element={
                      <ProtectedRoute requiredRole="moderator">
                        <CreateToolPage />
                      </ProtectedRoute>
                    } />
                    <Route path="/profile" element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    } />
                    <Route path="/bookmarks" element={
                      <ProtectedRoute>
                        <BookmarksPage />
                      </ProtectedRoute>
                    } />


                    <Route path="/login" element={
                      <AuthLayout>
                        <LoginPage />
                      </AuthLayout>
                    } />
                    <Route path="/register" element={
                      <AuthLayout>
                        <RegisterPage />
                      </AuthLayout>
                    } />
                  </Route>


                </Routes>
              </Suspense>
            </div>
          </Router>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;