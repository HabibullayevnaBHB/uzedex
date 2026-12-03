import { Navigate, Route, Routes } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { Spinner } from './components/ui';
import Landing from './pages/Landing';
import Auth from './pages/Auth';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Lecture = lazy(() => import('./pages/Lecture'));
const Notes = lazy(() => import('./pages/Notes'));
const Chat = lazy(() => import('./pages/Chat'));
const Flashcards = lazy(() => import('./pages/Flashcards'));
const Graph = lazy(() => import('./pages/Graph'));
const Career = lazy(() => import('./pages/Career'));
const MLLab = lazy(() => import('./pages/MLLab'));
const Settings = lazy(() => import('./pages/Settings'));
const Mentors = lazy(() => import('./pages/Mentors'));
const Internships = lazy(() => import('./pages/Internships'));
const Events = lazy(() => import('./pages/Events'));
const Profile = lazy(() => import('./pages/Profile'));
const Teams = lazy(() => import('./pages/Teams'));
const Pro = lazy(() => import('./pages/Pro'));
const Partner = lazy(() => import('./pages/Partner'));
// Admin console (separate login with a staff account)
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AdminRoutes = lazy(() => import('./pages/admin/routes'));

const Loading = () => <div className="flex min-h-[50vh] items-center justify-center"><Spinner className="h-8 w-8" /></div>;

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { user, loading } = useAuth();
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={!loading && user ? <Navigate to="/app" replace /> : <Auth mode="login" />} />
        <Route path="/signup" element={!loading && user ? <Navigate to="/app" replace /> : <Auth mode="signup" />} />
        <Route path="/app" element={<Protected><Layout /></Protected>}>
          <Route index element={<Dashboard />} />
          <Route path="lecture" element={<Lecture />} />
          <Route path="notes" element={<Notes />} />
          <Route path="chat" element={<Chat />} />
          <Route path="flashcards" element={<Flashcards />} />
          <Route path="graph" element={<Graph />} />
          <Route path="career" element={<Career />} />
          <Route path="ml" element={<MLLab />} />
          <Route path="settings" element={<Settings />} />
          <Route path="mentors" element={<Mentors />} />
          <Route path="internships" element={<Internships />} />
          <Route path="events" element={<Events />} />
          <Route path="profile" element={<Profile />} />
          <Route path="teams" element={<Teams />} />
          <Route path="teams/:id" element={<Teams />} />
          <Route path="pro" element={<Pro />} />
          <Route path="partner" element={<Partner />} />
        </Route>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/*" element={<AdminLayout />}>
          <Route path="*" element={<AdminRoutes />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
