import React, { useState } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import RegistrationPage from './pages/RegistrationPage';
import AdminPreviewPage from './pages/AdminPreviewPage';

function App() {
  const [activeView, setActiveView] = useState('register');

  return (
    <div className="ms-shell">
      <Header activeView={activeView} onSwitchView={setActiveView} />
      {activeView === 'admin' ? <AdminPreviewPage /> : <RegistrationPage />}
      <Footer />
    </div>
  );
}

export default App;
