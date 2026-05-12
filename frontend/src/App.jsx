import { useState } from 'react';

import Login from './components/Login';
import DashboardLayout from './components/DashboardLayout';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  if (!isAuthenticated) {
    return <Login onLogin={() => setIsAuthenticated(true)} />;
  }
  return (
    <DashboardLayout onLogout={() => setIsAuthenticated(false)} />
  );
}
