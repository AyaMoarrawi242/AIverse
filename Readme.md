# AIverse - AI Prompt Platform

A modern React application for discovering, creating, and sharing AI prompts for text, image, and music generation.

## Features

- **Authentication System**: Login, registration, and JWT token management
- **Prompt Management**: Create, edit, view, and manage AI prompts with placeholder system
- **Content Types**: Support for text, image, and music prompts
- **User Interactions**: Voting, bookmarking, commenting system
- **Content Management**: Blogs, news, and tools sections
- **User Profiles**: Public and private profile management
- **Multi-language Support**: English and Arabic (RTL) support
- **Dark/Light Theme**: System preference detection and manual toggle
- **Responsive Design**: Mobile-first responsive design
- **API Integration**: Complete integration with Django REST backend

## Tech Stack

- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with custom design system
- **Routing**: React Router v6
- **State Management**: Context API with useReducer
- **HTTP Client**: Axios with interceptors
- **Form Handling**: React Hook Form with Yup validation
- **Icons**: Lucide React
- **Internationalization**: react-i18next
- **Build Tool**: Create React App

## Project Structure

```
src/
├── components/          # Reusable components
│   ├── layout/         # Layout components
│   ├── ui/             # UI primitives
│   ├── common/         # Common components
│   └── content/        # Content-specific components
├── contexts/           # React contexts
├── hooks/              # Custom hooks
├── i18n/               # Internationalization
├── pages/              # Page components
├── services/           # API services
├── types/              # TypeScript types
├── utils/              # Utility functions
└── styles/             # Global styles
```

## Getting Started

### Prerequisites

- Node.js 16+ 
- npm or yarn
- Django backend running on `http://localhost:8000`

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd prompt-platform
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and set your API URL:
   ```
   REACT_APP_API_URL=http://localhost:8000/api
   ```

4. **Start the development server**
   ```bash
   npm start
   ```

   The app will open at `http://localhost:3000`

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `REACT_APP_API_URL` | Backend API URL | `http://localhost:8000/api` |
| `REACT_APP_DEFAULT_PAGE_SIZE` | Default pagination size | `20` |
| `REACT_APP_GOOGLE_ANALYTICS_ID` | Google Analytics ID | (optional) |
| `REACT_APP_SENTRY_DSN` | Sentry error monitoring DSN | (optional) |

## API Integration

This application is designed to work with the Django REST API documented in the provided API documentation. It includes:

- **Authentication**: JWT token-based authentication
- **Prompts CRUD**: Full CRUD operations for prompts
- **Content Management**: Blogs, news, and tools
- **User Interactions**: Comments, votes, and bookmarks
- **User Management**: Profile and permission system

## Features Implementation

### 1. Placeholder System for Prompts

The application includes a sophisticated placeholder system for AI prompts:

- **Automatic Detection**: Extracts placeholders from prompt text using `{PLACEHOLDER_NAME}` format
- **Inline Rendering**: Renders placeholders as inline input fields
- **Form Rendering**: Alternative form-based approach for complex prompts
- **Copy to Clipboard**: Generate final prompts with filled placeholders

### 2. Permission System

Role-based access control with the following user types:

- **Anonymous**: View only
- **User**: CRUD own prompts, vote, comment, bookmark
- **Pro**: User features + premium features
- **Moderator**: Pro + create blogs/news/tools, moderate content
- **Admin**: Full access

### 3. Internationalization

Full support for English and Arabic:

- **Language Switching**: Toggle between languages
- **RTL Support**: Right-to-left layout for Arabic
- **Localized Content**: All UI text is translated
- **Dynamic Language**: Change language without page reload

### 4. Theme System

Dark/light mode with:

- **System Detection**: Automatically detects system preference
- **Manual Toggle**: User can switch themes
- **Persistence**: Theme preference is saved
- **Smooth Transitions**: CSS transitions between themes

## API Endpoints

The application integrates with the following API endpoints:

### Authentication
- `POST /auth/register/` - Register new user
- `POST /auth/login/` - Login user
- `POST /auth/token/refresh/` - Refresh JWT token
- `GET /auth/me/` - Get current user
- `PATCH /auth/me/` - Update profile

### Prompts
- `GET /prompts/` - List prompts (with filters)
- `GET /prompts/{slug}/` - Get single prompt
- `POST /prompts/` - Create prompt (auth required)
- `PATCH /prompts/{slug}/` - Update prompt (owner/mod)
- `DELETE /prompts/{slug}/` - Delete prompt (owner/mod)
- `GET /prompts/my_prompts/` - Get user's prompts

### Content
- `GET /blogs/` - List blogs
- `GET /news/` - List news
- `GET /tools/` - List tools

### Interactions
- `POST /comments/` - Create comment
- `POST /votes/` - Vote on content
- `POST /bookmarks/` - Bookmark content

## Building for Production

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Serve the build** (using any static file server)
   ```bash
   npx serve -s build
   ```

## Testing

Run the test suite:
```bash
npm test
```

## Deployment

### Static Hosting (Netlify, Vercel, etc.)

1. Build the application: `npm run build`
2. Deploy the `build` folder to your hosting provider
3. Set environment variables on your hosting platform

### Docker

Create a `Dockerfile`:

```dockerfile
FROM node:16-alpine as build
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## Troubleshooting

### Common Issues

1. **CORS Errors**: Ensure your Django backend has CORS enabled
2. **API Connection**: Check that `REACT_APP_API_URL` is correct
3. **Token Expiration**: The app automatically handles token refresh

### Development Tips

- Use React Developer Tools for debugging
- Check browser console for API errors
- Use the network tab to debug API calls

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support, please open an issue on GitHub or contact the development team.