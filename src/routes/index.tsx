import React, { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import RouteError from '../components/RouteError';


// Lazy load pages
const Dashboard = lazy(() => import('../pages/Dashboard'));
const Home = lazy(() => import('../pages/Home'));
const Login = lazy(() => import('../pages/Login'));
const Signup = lazy(() => import('../pages/Signup'));
const ForgotPassword = lazy(() => import('../pages/ForgotPassword'));
const OTPVerification = lazy(() => import('../pages/OTPVerification'));
const MemberDirectory = lazy(() => import('../pages/MemberDirectory'));
const Forums = lazy(() => import('../pages/Forums'));
const Articles = lazy(() => import('../pages/Articles'));
const Agenda = lazy(() => import('../pages/Agenda/Agenda'));
const Events = lazy(() => import('../pages/Events'));
const Trainings = lazy(() => import('../pages/Trainings'));
const DocumentLibrary = lazy(() => import('../pages/DocumentLibrary'));
const AdminPanel = lazy(() => import('../pages/AdminPanel'));
const Moderation = lazy(() => import('../pages/Moderation'));
const Profile = lazy(() => import('../pages/Profile'));
const ArticleDetail = lazy(() => import('../pages/ArticleDetail'));

const LoadingFallback = () => (
  <div className="flex items-center justify-center h-screen bg-slate-50">
    <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
  </div>
);

import ProtectedRoute from '../components/ProtectedRoute';
import PublicRoute from '../components/PublicRoute';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <PublicRoute><Suspense fallback={<LoadingFallback />}><Login /></Suspense></PublicRoute>,
    errorElement: <RouteError />,
  },
  {
    path: '/signup',
    element: <PublicRoute><Suspense fallback={<LoadingFallback />}><Signup /></Suspense></PublicRoute>,
    errorElement: <RouteError />,
  },
  {
    path: '/forgot-password',
    element: <PublicRoute><Suspense fallback={<LoadingFallback />}><ForgotPassword /></Suspense></PublicRoute>,
    errorElement: <RouteError />,
  },
  {
    path: '/verify-otp',
    element: <Suspense fallback={<LoadingFallback />}><OTPVerification /></Suspense>,
    errorElement: <RouteError />,
  },
  {
    path: '/',
    element: <ProtectedRoute><DashboardLayout /></ProtectedRoute>,
    errorElement: <RouteError />,
    children: [
      {
        index: true,
        element: <Suspense fallback={<LoadingFallback />}><Home /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'dashboard',
        element: <Suspense fallback={<LoadingFallback />}><Dashboard /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'directory',
        element: <Suspense fallback={<LoadingFallback />}><MemberDirectory /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'forums',
        element: <Suspense fallback={<LoadingFallback />}><Forums /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'forums/:forumId',
        element: <Suspense fallback={<LoadingFallback />}><Forums /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'forums/:forumId/topics/:topicId',
        element: <Suspense fallback={<LoadingFallback />}><Forums /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'articles',
        element: <Suspense fallback={<LoadingFallback />}><Articles /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'articles/:slug',
        element: <Suspense fallback={<LoadingFallback />}><ArticleDetail /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'agenda',
        element: <Suspense fallback={<LoadingFallback />}><Agenda /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'agenda/:agendaId',
        element: <Suspense fallback={<LoadingFallback />}><Agenda /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'events',
        element: <Suspense fallback={<LoadingFallback />}><Events /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'events/:eventId',
        element: <Suspense fallback={<LoadingFallback />}><Events /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'trainings',
        element: <Suspense fallback={<LoadingFallback />}><Trainings /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'trainings/:trainingId',
        element: <Suspense fallback={<LoadingFallback />}><Trainings /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'documents',
        element: <Suspense fallback={<LoadingFallback />}><DocumentLibrary /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'documents/folder/:folderId',
        element: <Suspense fallback={<LoadingFallback />}><DocumentLibrary /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'documents/folder/:folderId/file/:fileId',
        element: <Suspense fallback={<LoadingFallback />}><DocumentLibrary /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'moderation',
        element: <Suspense fallback={<LoadingFallback />}><Moderation /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'admin',
        element: <Suspense fallback={<LoadingFallback />}><AdminPanel /></Suspense>,
        errorElement: <RouteError />,
      },
      {
        path: 'profile',
        element: <Suspense fallback={<LoadingFallback />}><Profile /></Suspense>,
        errorElement: <RouteError />,
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
