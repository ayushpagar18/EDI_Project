import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import UserLayout from '../layouts/UserLayout';
import AdminLayout from '../layouts/AdminLayout';

// Public / User Pages
import RoleHome from '../user/pages/RoleHome';
import About from '../user/pages/About';
import ReadMore from '../user/pages/ReadMore';
import Contact from '../user/pages/Contact';
import Complaints from '../user/pages/Complaints';
import MyPosts from '../user/pages/MyPosts';
import Profile from '../user/pages/Profile';
import Login from '../user/pages/Login';
import Register from '../user/pages/Register';

// Admin Pages
import ManageComplaints from '../admin/pages/ManageComplaints';

// Auth guard
import ProtectedRoute from './ProtectedRoute';

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ─── User / Public Routes ──────────────────────────────── */}
        <Route path="/" element={<UserLayout />}>
          <Route index element={<RoleHome />} />
          <Route path="about" element={<ProtectedRoute hideFromAdmins><About /></ProtectedRoute>} />
          <Route path="read-more" element={<ProtectedRoute hideFromAdmins><ReadMore /></ProtectedRoute>} />
          <Route path="contact" element={<Contact />} />
          <Route path="complaints" element={<Complaints />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />

          {/* Profile */}
          <Route path="my-posts" element={<ProtectedRoute><MyPosts /></ProtectedRoute>} />
          <Route path="profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        </Route>

        {/* ─── Admin Routes ──────────────────────────────────────── */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute adminOnly>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/" replace />} />
          <Route path="complaints" element={<ManageComplaints />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;
