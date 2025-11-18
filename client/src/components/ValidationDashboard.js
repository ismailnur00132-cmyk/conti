import React, { useState } from 'react';
import axios from 'axios';
import { startOfWeek, format } from 'date-fns';
import '../styles/Dashboard.css';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const ValidationDashboard = ({ onRefresh }) => {
  const [weekDate, setWeekDate] = useState(new Date());
  const [validationData, setValidationData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleValidateWeek = async () => {
    try {
      setLoading(true);
      const weekStart = startOfWeek(weekDate);
      const res = await axios.post(`${API_BASE}/validation/week`, {
        weekDate: format(weekStart, 'yyyy-MM-dd')
      });
      setValidationData(res.data);
      setError(null);
    } catch (err) {
      setError('Failed to validate week: ' + err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="validation-dashboard">
      <div className="card">
        <div className="card-header">
          <h2>Validation & Compliance Dashboard</h2>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="validation-controls">
          <div className="form-group">
            <label className="form-label">Select Week:</label>
            <input
              type="date"
              value={format(weekDate, 'yyyy-MM-dd')}
              onChange={(e) => setWeekDate(new Date(e.target.value))}
              className="form-input"
            />
          </div>
          <button className="btn btn-primary" onClick={handleValidateWeek} disabled={loading}>
            {loading ? 'Validating...' : 'Validate Week'}
          </button>
        </div>

        {validationData && (
          <div className="validation-results">
            <div className="results-summary">
              <h3>Summary</h3>
              <div className="summary-stats">
                <div className="stat-box">
                  <span className="label">Schedule Entries</span>
                  <span className="value">{validationData.scheduleCount}</span>
                </div>
                <div className="stat-box">
                  <span className="label">Staff Utilized</span>
                  <span className="value">{validationData.metrics.staffUtilized}</span>
                </div>
                <div className="stat-box">
                  <span className="label">Clients Covered</span>
                  <span className="value">{validationData.metrics.clientsCovered}</span>
                </div>
                <div className="stat-box">
                  <span className="label">Total O&D Hours</span>
                  <span className="value">{validationData.metrics.totalODHours.toFixed(1)}</span>
                </div>
              </div>
            </div>

            {validationData.validation.isValid && (
              <div className="alert alert-success">
                ✅ <strong>PASS:</strong> All constraints satisfied
              </div>
            )}

            {validationData.validation.errors.length > 0 && (
              <div className="validation-section">
                <h3 className="section-error">🔴 Errors ({validationData.validation.errors.length})</h3>
                <div className="error-list">
                  {validationData.validation.errors.map((error, idx) => (
                    <div key={idx} className="validation-item error">
                      <strong>{error.type}</strong>
                      <p>{error.message}</p>
                      {error.recommendation && (
                        <div className="recommendation">💡 {error.recommendation}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {validationData.validation.warnings.length > 0 && (
              <div className="validation-section">
                <h3 className="section-warning">⚠️ Warnings ({validationData.validation.warnings.length})</h3>
                <div className="warning-list">
                  {validationData.validation.warnings.map((warning, idx) => (
                    <div key={idx} className="validation-item warning">
                      <strong>{warning.type}</strong>
                      <p>{warning.message}</p>
                      {warning.recommendation && (
                        <div className="recommendation">💡 {warning.recommendation}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {validationData.validation.errors.length === 0 && validationData.validation.warnings.length === 0 && (
              <div className="alert alert-success">
                ✅ <strong>PERFECT:</strong> No errors or warnings detected
              </div>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Business Rules Reference</h2>
        </div>

        <div className="rules-reference">
          <div className="rule-item">
            <h4>📋 Rule 1: Maximum 4 Hours Per Client</h4>
            <p>No staff member can work more than 4 hours with the same client in one day.</p>
            <code>Status: <span className="badge badge-primary">ENFORCED</span></code>
          </div>

          <div className="rule-item">
            <h4>🕐 Rule 2: Everyone Ends at 6:00 PM</h4>
            <p>Every staff member must leave at 6:00 PM, regardless of shift length.</p>
            <code>Status: <span className="badge badge-primary">ENFORCED</span></code>
          </div>

          <div className="rule-item">
            <h4>📊 Rule 3: O&D Priority Order</h4>
            <p>When assigning O&D, follow the priority order: Level 1 CMs → Assistant Manager → Level 2 O&D → Telehealth CM → 1v1 Therapists → Nora (Emergency).</p>
            <code>Status: <span className="badge badge-primary">MONITORED</span></code>
          </div>

          <div className="rule-item">
            <h4>⏸️ Rule 4: 2:00 PM Break & Client Switch</h4>
            <p>2:00 PM is the universal break/switch time for staff rotation and break coverage.</p>
            <code>Status: <span className="badge badge-warning">SUGGESTED</span></code>
          </div>

          <div className="rule-item">
            <h4>⏱️ Rule 5: O&D Delivers Full 6 Hours</h4>
            <p>Schedule O&D for 7-7.5 hours to net exactly 6 hours after breaks.</p>
            <code>Status: <span className="badge badge-primary">MONITORED</span></code>
          </div>

          <div className="rule-item">
            <h4>☕ Rule 6: Break Requirements</h4>
            <p>4 hrs: no break | 5-6 hrs: 30 min break | 7-8 hrs: 40 min break.</p>
            <code>Status: <span className="badge badge-primary">ENFORCED</span></code>
          </div>

          <div className="rule-item">
            <h4>🚨 Rule 7: Nora Should Almost Never Appear</h4>
            <p>Nora Ahmed CM is for emergencies only. Should not appear in regular schedules.</p>
            <code>Status: <span className="badge badge-danger">ALERT</span></code>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ValidationDashboard;
