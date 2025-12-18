
import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import StudentProfile from './pages/StudentProfile';
import TeacherProfile from './pages/TeacherProfile';
import AttendancePage from './pages/AttendancePage';
import AcademicsPage from './pages/AcademicsPage';

const App: React.FC = () => {
  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/students/new" element={<StudentProfile />} />
          <Route path="/students/:id" element={<StudentProfile />} />
          <Route path="/teachers" element={<TeacherProfile />} />
          {/* Fix: Removed invalid 'mode' prop from TeacherProfile */}
          <Route path="/teachers/new" element={<TeacherProfile />} /> {/* Reusing component for list/edit logic if needed, but likely handle list in main */}
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/academics" element={<AcademicsPage />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
};

export default App;