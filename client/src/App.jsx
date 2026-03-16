import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { isAuthenticated, getMe, clearToken } from './lib/api';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import RiskAssessments from './pages/RiskAssessments';
import RiskAssessmentForm from './pages/RiskAssessmentForm';
import Equipment from './pages/Equipment';
import FireLog from './pages/FireLog';
import Evacuation from './pages/Evacuation';
import EventFirePlans from './pages/EventFirePlans';
import EventFirePlanForm from './pages/EventFirePlanForm';
import Training from './pages/Training';
import Incidents from './pages/Incidents';
import Venues from './pages/Venues';

function ProtectedRoute({ children, user }) {
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated()) {
      getMe()
        .then(setUser)
        .catch(() => clearToken())
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    clearToken();
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-gray-400 text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login onLogin={handleLogin} />} />
        <Route
          path="/*"
          element={
            <ProtectedRoute user={user}>
              <Layout user={user} onLogout={handleLogout}>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/venues" element={<Venues />} />
                  <Route path="/risk-assessments" element={<RiskAssessments />} />
                  <Route path="/risk-assessments/new" element={<RiskAssessmentForm />} />
                  <Route path="/risk-assessments/:id" element={<RiskAssessmentForm />} />
                  <Route path="/equipment" element={<Equipment />} />
                  <Route path="/fire-log" element={<FireLog />} />
                  <Route path="/evacuation" element={<Evacuation />} />
                  <Route path="/events" element={<EventFirePlans />} />
                  <Route path="/events/new" element={<EventFirePlanForm />} />
                  <Route path="/events/:id" element={<EventFirePlanForm />} />
                  <Route path="/training" element={<Training />} />
                  <Route path="/incidents" element={<Incidents />} />
                </Routes>
              </Layout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
