import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import StaffManagement from './components/StaffManagement';
import ClientManagement from './components/ClientManagement';
import ScheduleBuilder from './components/ScheduleBuilder';
import ValidationDashboard from './components/ValidationDashboard';
import ReportDashboard from './components/ReportDashboard';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function App() {
  const [currentPage, setCurrentPage] = useState('schedule');
  const [staff, setStaff] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [staffRes, clientsRes] = await Promise.all([
        axios.get(`${API_BASE}/staff`),
        axios.get(`${API_BASE}/clients`)
      ]);
      setStaff(staffRes.data);
      setClients(clientsRes.data);
      setError(null);
    } catch (err) {
      setError('Failed to load data: ' + err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshData = async () => {
    await loadData();
  };

  return (
    <div className="App">
      <header className="app-header">
        <div className="header-content">
          <h1>BTC-R Scheduling System</h1>
          <p className="subtitle">Behavioral Therapy Center - Residential</p>
        </div>
        <nav className="main-nav">
          <button
            className={`nav-btn ${currentPage === 'schedule' ? 'active' : ''}`}
            onClick={() => setCurrentPage('schedule')}
          >
            📅 Schedule
          </button>
          <button
            className={`nav-btn ${currentPage === 'staff' ? 'active' : ''}`}
            onClick={() => setCurrentPage('staff')}
          >
            👥 Staff
          </button>
          <button
            className={`nav-btn ${currentPage === 'clients' ? 'active' : ''}`}
            onClick={() => setCurrentPage('clients')}
          >
            👤 Clients
          </button>
          <button
            className={`nav-btn ${currentPage === 'validation' ? 'active' : ''}`}
            onClick={() => setCurrentPage('validation')}
          >
            ✓ Validation
          </button>
          <button
            className={`nav-btn ${currentPage === 'reports' ? 'active' : ''}`}
            onClick={() => setCurrentPage('reports')}
          >
            📊 Reports
          </button>
        </nav>
      </header>

      <main className="app-main">
        {error && <div className="error-banner">{error}</div>}

        {loading && <div className="loading">Loading...</div>}

        {!loading && (
          <>
            {currentPage === 'schedule' && (
              <ScheduleBuilder
                staff={staff}
                clients={clients}
                onRefresh={handleRefreshData}
              />
            )}
            {currentPage === 'staff' && (
              <StaffManagement
                staff={staff}
                onRefresh={handleRefreshData}
              />
            )}
            {currentPage === 'clients' && (
              <ClientManagement
                clients={clients}
                staff={staff}
                onRefresh={handleRefreshData}
              />
            )}
            {currentPage === 'validation' && (
              <ValidationDashboard
                onRefresh={handleRefreshData}
              />
            )}
            {currentPage === 'reports' && (
              <ReportDashboard
                onRefresh={handleRefreshData}
              />
            )}
          </>
        )}
      </main>

      <footer className="app-footer">
        <p>BTC-R Scheduling System v1.0 | © 2025 Behavioral Therapy Center - Residential</p>
      </footer>
    </div>
  );
}

export default App;
