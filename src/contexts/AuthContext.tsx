import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import apiService from '../services/api.service';
import type { User, RegisterData } from '../types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateUserProfile: (data: Partial<User>) => Promise<void>;
  hasPermission: (permission: string) => boolean;
  isModerator: boolean;
  isAdmin: boolean;
  isPro: boolean;
  clearError: () => void;
}

type AuthAction = 
  | { type: 'AUTH_START' }
  | { type: 'AUTH_SUCCESS'; payload: User }
  | { type: 'AUTH_ERROR'; payload: string }
  | { type: 'AUTH_LOGOUT' }
  | { type: 'CLEAR_ERROR' };

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
};

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'AUTH_START':
      return { ...state, isLoading: true, error: null };
    case 'AUTH_SUCCESS':
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      };
    case 'AUTH_ERROR':
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: action.payload,
      };
    case 'AUTH_LOGOUT':
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('access_token');
      if (token) {
        try {
          dispatch({ type: 'AUTH_START' });
          const user = await apiService.getCurrentUser(); 
          dispatch({ type: 'AUTH_SUCCESS', payload: user });
        } catch (error) {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          dispatch({ type: 'AUTH_ERROR', payload: 'Session expired' });
        }
      } else {
        dispatch({ type: 'AUTH_LOGOUT' });
      }
    };

    initializeAuth();
  }, []);

  const login = async (email: string, password: string): Promise<void> => {
    try {
      dispatch({ type: 'AUTH_START' });
      const response = await apiService.login(email, password);
    
      localStorage.setItem('access_token', response.access);
      localStorage.setItem('refresh_token', response.refresh);  
      
      dispatch({ type: 'AUTH_SUCCESS', payload: response.user });
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Login failed';
      dispatch({ type: 'AUTH_ERROR', payload: errorMessage });
      throw error;
    }
  };

  const register = async (userData: RegisterData): Promise<void> => {
    try {
      dispatch({ type: 'AUTH_START' });
      await apiService.register(userData);
      
      try {
        const response = await apiService.login(userData.email, userData.password);
        localStorage.setItem('access_token', response.access);
        localStorage.setItem('refresh_token', response.refresh);
        dispatch({ type: 'AUTH_SUCCESS', payload: response.user });
      } catch (loginError) {
        console.warn('Auto-login after registration failed:', loginError);
        dispatch({ type: 'AUTH_LOGOUT' });
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Registration failed';
      dispatch({ type: 'AUTH_ERROR', payload: errorMessage });
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    dispatch({ type: 'AUTH_LOGOUT' }); 
  };

  const refreshUser = async (): Promise<void> => {
    try { 
      const user = await apiService.getCurrentUser();
      dispatch({ type: 'AUTH_SUCCESS', payload: user });
    } catch (error) {
      logout();
      throw error;
    }
  };

  const updateUserProfile = async (data: Partial<User>): Promise<void> => {
    try {
      const updatedUser = await apiService.updateProfile(data);
      dispatch({ type: 'AUTH_SUCCESS', payload: updatedUser });
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Profile update failed';
      dispatch({ type: 'AUTH_ERROR', payload: errorMessage });
      throw error;
    }
  };

  const hasPermission = (permission: string): boolean => {
    if (!state.user) return false;

    const permissions: Record<string, boolean> = {
      'create:prompt': !!state.user,
      'create:blog': state.user.is_moderator || state.user.is_superuser,
      'create:news': state.user.is_moderator || state.user.is_superuser,
      'create:tool': state.user.is_moderator || state.user.is_superuser,
      'create:tag': state.user.is_moderator || state.user.is_superuser,
      'edit:own:prompt': !!state.user,
      'edit:any:prompt': state.user.is_moderator || state.user.is_superuser,
      'edit:any:blog': state.user.is_moderator || state.user.is_superuser,
      'edit:any:news': state.user.is_moderator || state.user.is_superuser,
      'edit:any:tool': state.user.is_moderator || state.user.is_superuser,
      'delete:any:comment': state.user.is_moderator || state.user.is_superuser,
      'moderate': state.user.is_moderator || state.user.is_superuser,
      'admin': state.user.is_superuser,
    };

    return permissions[permission] || false;
  };

  const isModerator = state.user?.is_moderator || false;
  const isAdmin = state.user?.is_superuser || false;
  const isPro = state.user?.is_pro || state.user?.is_moderator || state.user?.is_superuser || false;

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const value: AuthContextType = {
    ...state,
    login,
    register,
    logout,
    refreshUser,
    updateUserProfile,
    hasPermission,
    isModerator,
    isAdmin,
    isPro,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};