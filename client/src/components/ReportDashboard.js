import React, { useState } from 'react';
import axios from 'axios';
import { startOfWeek, format } from 'date-fns';
import '../styles/Dashboard.css';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const ReportDashboard = ({ onRefresh }) => {
  const [weekDate, setWeekDate] = useState(new Date());
  const [reportData, setReportData] = useState(null);
  const [staffHoursData, setStaffHoursData] = useState(null);
  const [clientCoverageData, setClientCoverageData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('summary');

  const handleLoadReport = async () => {
    try {
      setLoading(true);
      const weekStart = startOfWeek(weekDate);
      const [reportRes, staffRes, clientRes] = await Promise.all([
        axios.get(`${API_BASE}/reports/weekly/${format(weekStart, 'yyyy-MM-dd')}`),
        axios.get(`${API_BASE}/reports/staff-hours/${format(weekStart, 'yyyy-MM-dd')}`),
        axios.get(`${API_BASE}/reports/client-coverage/${format(weekStart, 'yyyy-MM-dd')}`)
      ]);
      setReportData(reportRes.data);
      setStaffHoursData(staffRes.data);
      setClientCoverageData(clientRes.data);
      setError(null);
    } catch (err) {
      setError('Failed to load reports: ' + err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePDF = async () => {
    try {
      const weekStart = startOfWeek(weekDate);
      const response = await axios.post(
        `${API_BASE}/reports/pdf/weekly`,
        { weekDate: format(weekStart, 'yyyy-MM-dd') },
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Schedule_${format(weekStart, 'yyyy-MM-dd')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      setError('Failed to generate PDF: ' + err.message);
    }
  };

  return (
    <div className="report-dashboard">
      <div className="card">
        <div className="card-header">
          <h2>Reports & Analytics</h2>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="report-controls">
          <div className="form-group">
            <label className="form-label">Select Week:</label>
            <input
              type="date"
              value={format(weekDate, 'yyyy-MM-dd')}
              onChange={(e) => setWeekDate(new Date(e.target.value))}
              className="form-input"
            />
          </div>
          <button className="btn btn-primary" onClick={handleLoadReport} disabled={loading}>
            {loading ? 'Loading...' : 'Load Reports'}
          </button>
          <button className="btn btn-success" onClick={handleGeneratePDF} disabled={!reportData}>
            📄 Download PDF
          </button>
        </div>
      </div>

      {reportData && (
        <>
          <div className="tabs">
            <button
              className={`tab-btn ${activeTab === 'summary' ? 'active' : ''}`}
              onClick={() => setActiveTab('summary')}
            >
              Summary
            </button>
            <button
              className={`tab-btn ${activeTab === 'staff' ? 'active' : ''}`}
              onClick={() => setActiveTab('staff')}
            >
              Staff Hours
            </button>
            <button
              className={`tab-btn ${activeTab === 'clients' ? 'active' : ''}`}
              onClick={() => setActiveTab('clients')}
            >
              Client Coverage
            </button>
          </div>

          {activeTab === 'summary' && (
            <div className="card">
              <div className="card-header">
                <h2>Weekly Summary</h2>
              </div>

              <div className="summary-section">
                <h3>Key Metrics</h3>
                <div className="metrics-grid">
                  <div className="metric-card">
                    <div className="metric-label">Total Schedule Entries</div>
                    <div className="metric-value">{reportData.metrics.totalStaffHours.toFixed(0)}</div>
                  </div>
                  <div className="metric-card">
                    <div className="metric-label">Staff Utilized</div>
                    <div className="metric-value">{reportData.metrics.staffCount}</div>
                  </div>
                  <div className="metric-card">
                    <div className="metric-label">Clients Covered</div>
                    <div className="metric-value">{reportData.metrics.clientCount}</div>
                  </div>
                  <div className="metric-card">
                    <div className="metric-label">Total O&D Hours</div>
                    <div className="metric-value">{reportData.metrics.totalODHours.toFixed(1)}</div>
                  </div>
                </div>
              </div>

              <div className="summary-section">
                <h3>Daily Breakdown</h3>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Day</th>
                      <th>Entries</th>
                      <th>O&D Hours</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(reportData.scheduleByDate).map(([date, entries]) => {
                      const odHours = entries
                        .filter(e => e.role === 'O&D')
                        .reduce((sum, e) => sum + (e.net_od_hours || 0), 0);
                      return (
                        <tr key={date}>
                          <td>{date}</td>
                          <td>{format(new Date(date), 'EEEE')}</td>
                          <td>{entries.length}</td>
                          <td>{odHours.toFixed(1)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'staff' && staffHoursData && (
            <div className="card">
              <div className="card-header">
                <h2>Staff Hours Summary</h2>
              </div>

              <table className="table">
                <thead>
                  <tr>
                    <th>Staff Member</th>
                    <th>Target Hours</th>
                    <th>Actual Hours</th>
                    <th>Variance</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {staffHoursData.staffHours.map(staff => (
                    <tr key={staff.staff_id}>
                      <td><strong>{staff.name}</strong></td>
                      <td>{staff.target_weekly_hours}</td>
                      <td>{staff.total_hours.toFixed(1)}</td>
                      <td className={staff.variance > 0 ? 'text-warning' : 'text-success'}>
                        {staff.variance > 0 ? '+' : ''}{staff.variance.toFixed(1)}
                      </td>
                      <td>
                        {staff.total_hours >= staff.target_weekly_hours ? (
                          <span className="badge badge-success">✓ Met</span>
                        ) : (
                          <span className="badge badge-warning">⊘ Short</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'clients' && clientCoverageData && (
            <div className="card">
              <div className="card-header">
                <h2>Client Coverage Summary</h2>
              </div>

              <table className="table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Therapy Hours</th>
                    <th>Target</th>
                    <th>O&D Hours</th>
                    <th>O&D Target</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {clientCoverageData.clientCoverage.map(client => (
                    <tr key={client.client_id}>
                      <td><strong>{client.name}</strong></td>
                      <td>{client.therapy_hours.toFixed(1)}</td>
                      <td>{client.weekly_hour_target}</td>
                      <td>{client.od_hours.toFixed(1)}</td>
                      <td>{client.od_hours_needed}</td>
                      <td>
                        <span className={client.therapy_target_met && client.od_target_met ? 'badge badge-success' : 'badge badge-warning'}>
                          {client.therapy_target_met && client.od_target_met ? '✓ Complete' : '⊘ Incomplete'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ReportDashboard;
