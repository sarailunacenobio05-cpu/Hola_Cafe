import React from 'react';
import { Navigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { DEFAULT_ROUTE_BY_ROLE, ROUTES } from '../constants';
import { authService } from '../services';
import { UserRole } from '../types';

interface ProtegerRutaProps {
  rolesPermitidos: UserRole[];
  children: React.ReactNode;
}

export const ProtegerRuta: React.FC<ProtegerRutaProps> = ({ rolesPermitidos, children }) => {
  const { currentUser } = useApp();
  const hasSession = Boolean(currentUser && authService.getToken());

  if (!hasSession || !currentUser) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (!rolesPermitidos.includes(currentUser.role)) {
    const fallbackRoute = DEFAULT_ROUTE_BY_ROLE[currentUser.role] || ROUTES.MESAS;
    return <Navigate to={fallbackRoute} replace />;
  }

  return <>{children}</>;
};
