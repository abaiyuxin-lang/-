
import React, { useState, useEffect } from 'react';
import { User } from './types';
import Login from './components/Login';
import TrainerDashboard from './components/TrainerDashboard';
import StudentView from './components/StudentView';

const App: React.FC = () => {
  const [view, setView] = useState<'login' | 'trainer' | 'student'>('login');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeActivityId, setActiveActivityId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const act = params.get('act');
    if (act) {
      setActiveActivityId(act);
      setView('student');
    }
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setView('trainer');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setView('login');
  };

  const openStudentView = (id: string) => {
    setActiveActivityId(id);
    setView('student');
  };

  return (
    <div className="min-h-screen">
      {view === 'login' && <Login onLogin={handleLogin} />}
      {view === 'trainer' && currentUser && (
        <TrainerDashboard 
          user={currentUser} 
          onLogout={handleLogout} 
          onStudentView={openStudentView}
        />
      )}
      {view === 'student' && activeActivityId && (
        <StudentView 
          activityId={activeActivityId} 
          onBack={() => setView(currentUser ? 'trainer' : 'login')} 
        />
      )}
    </div>
  );
};

export default App;
