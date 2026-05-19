import { type ClassValue, clsx } from 'clsx';


export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}


export function parsePromptPlaceholders(promptBody: string): string[] {
  const regex = /\[([^\]]+?)\]|\{([^\}]+?)\}/g;
  const placeholders: string[] = [];
  let match;

  while ((match = regex.exec(promptBody)) !== null) {
    const placeholder = match[1] || match[2];
    if (!placeholders.includes(placeholder)) {
      placeholders.push(placeholder);
    }
  }

  return placeholders;
}


export function extractPlaceholders(promptBody: string): string[] {
  const regex = /\{([A-Z_]+)\}/g;
  const placeholders: string[] = [];
  let match;

  while ((match = regex.exec(promptBody)) !== null) {
    if (!placeholders.includes(match[1])) {
      placeholders.push(match[1]);
    }
  }

  return placeholders;
}


export function replacePlaceholders(
  promptBody: string,
  placeholderValues: Record<string, string>
): string {
  let result = promptBody;

  Object.entries(placeholderValues).forEach(([key, value]) => {

    const bracketRegex = new RegExp(`\\[${key}\\]`, 'g');
    const braceRegex = new RegExp(`\\{${key}\\}`, 'g');

    result = result.replace(bracketRegex, value || `[${key}]`);
    result = result.replace(braceRegex, value || `{${key}}`);
  });

  return result;
}


export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  } else {
    return date.toLocaleDateString();
  }
}


export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return 'just now';
  } else if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  } else if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  } else if (diffInSeconds < 604800) {
    const days = Math.floor(diffInSeconds / 86400);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  } else {
    return date.toLocaleDateString();
  }
}


export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}


export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {

    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      return true;
    } catch (fallbackErr) {
      console.error('Failed to copy to clipboard:', fallbackErr);
      return false;
    }
  }
}


export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}


export function formatNumber(num: number): string {
  return num.toLocaleString();
}


export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}


export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}


export function getContentTypeName(contentTypeId: number): string {
  const types = {
    1: 'Prompt',
    2: 'Tool',
    3: 'News',
    4: 'Blog',
  };
  return types[contentTypeId as keyof typeof types] || 'Unknown';
}


export function getUserInitials(firstName: string, lastName: string): string {
  const first = firstName.charAt(0).toUpperCase();
  const last = lastName.charAt(0).toUpperCase();
  return `${first}${last}`;
}


export function canPerformAction(
  user: any,
  action: string,
  resource?: any
): boolean {
  if (!user) return false;

  switch (action) {
    case 'create:prompt':
      return !!user;
    case 'create:blog':
    case 'create:news':
    case 'create:tool':
    case 'create:tag':
      return user.is_moderator || user.is_superuser;
    case 'edit:own:prompt':
      return !!user && resource?.author?.id === user.id;
    case 'edit:any:prompt':
      return user.is_moderator || user.is_superuser;
    case 'edit:any:blog':
    case 'edit:any:news':
    case 'edit:any:tool':
      return user.is_moderator || user.is_superuser;
    case 'delete:any:comment':
      return user.is_moderator || user.is_superuser;
    case 'moderate':
      return user.is_moderator || user.is_superuser;
    case 'admin':
      return user.is_superuser;
    default:
      return false;
  }
}


export function parseQueryParams(search: string): Record<string, string> {
  const params = new URLSearchParams(search);
  const result: Record<string, string> = {};
  params.forEach((value, key) => {
    result[key] = value;
  });
  return result;
}


export function buildQueryString(params: Record<string, any>): string {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value));
    }
  });
  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : '';
}


export function canViewContentAnonymously(): boolean {


  return true;
}


export function getUnauthorizedMessage(contentType: string): string {
  return `Please log in to view ${contentType}`;
}