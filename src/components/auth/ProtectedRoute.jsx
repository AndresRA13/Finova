import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import FinovaLoader from '../common/FinovaLoader';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <FinovaLoader text="Conectando con Finova..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

