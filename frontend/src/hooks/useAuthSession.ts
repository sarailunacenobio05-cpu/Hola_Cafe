import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ActiveView, User } from '../types';
import { DEFAULT_VIEW_BY_ROLE, PATH_TO_VIEW, ROUTES, VIEW_TO_PATH } from '../constants';
import { Usuario } from '../models';
import { authService } from '../services';
import { showLogoutConfirm, showMascotError } from '../utils/alerts';

interface UseAuthSessionOptions {
  onBeforeLogout?: () => void;
}

export function useAuthSession(options: UseAuthSessionOptions = {}) {
  const navigate = useNavigate();
  const location = useLocation();

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const backendUser = authService.getUsuarioActual();
    return backendUser ? Usuario.fromJson(backendUser) : null;
  });

  const [activeView, setActiveViewState] = useState<ActiveView>(
    PATH_TO_VIEW[location.pathname] || 'login',
  );

  const setActiveView = (view: ActiveView) => {
    setActiveViewState(view);
    const targetPath = VIEW_TO_PATH[view];
    if (targetPath && location.pathname !== targetPath) {
      navigate(targetPath);
    }
  };

  useEffect(() => {
    const matchedView = PATH_TO_VIEW[location.pathname];
    if (matchedView && matchedView !== activeView) {
      setActiveViewState(matchedView);
    }

    if (location.pathname === ROUTES.LOGIN && authService.getToken()) {
      authService.logout();
      setCurrentUser(null);
    }
  }, [location.pathname]);

  useEffect(() => {
    const handleUnauthorized = () => {
      options.onBeforeLogout?.();
      setCurrentUser(null);
      setActiveViewState('login');
      navigate(ROUTES.LOGIN, { replace: true });
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [navigate]);

  const navigateAfterLogin = (user: Usuario) => {
    setCurrentUser(user);
    setActiveView(DEFAULT_VIEW_BY_ROLE[user.role] || 'mapa-mesas');
  };

  const extractLoginError = (error: unknown, fallback: string): string => {
    const err = error as { message?: string; response?: { data?: { message?: string } } };
    return err?.message || err?.response?.data?.message || fallback;
  };

  const login = async (
    correo: string,
    password: string,
    remember = true,
  ): Promise<boolean> => {
    try {
      const response = await authService.login({ correo, password, remember });
      navigateAfterLogin(Usuario.fromJson(response.usuario));
      return true;
    } catch (error) {
      showMascotError(
        'Error de Inicio de Sesión',
        extractLoginError(error, 'Correo electrónico o contraseña incorrectos'),
      );
      return false;
    }
  };

  const loginWithGoogle = async (credential: string, remember = true): Promise<boolean> => {
    try {
      const response = await authService.loginWithGoogle(credential, remember);
      navigateAfterLogin(Usuario.fromJson(response.usuario));
      return true;
    } catch (error) {
      showMascotError(
        'Error de Inicio de Sesión',
        extractLoginError(error, 'No se pudo iniciar sesión con Google'),
      );
      return false;
    }
  };

  const logout = () => {
    showLogoutConfirm().then((confirmed) => {
      if (!confirmed) return;
      options.onBeforeLogout?.();
      authService.logout();
      setCurrentUser(null);
      setActiveViewState('login');
      navigate(ROUTES.LOGIN, { replace: true });
    });
  };

  return {
    currentUser,
    activeView,
    setActiveView,
    login,
    loginWithGoogle,
    logout,
  };
}
