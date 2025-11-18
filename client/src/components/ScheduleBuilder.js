import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { startOfWeek, format, addDays } from 'date-fns';
import '../styles/Schedule.css';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const ScheduleBuilder = ({ staff, clients, onRefresh }) => {
  const [weekDate, setWeekDate] = useState(new Date());
  const [schedule, setSchedule] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [validationResults, setValidationResults] = useState(null);
  const [formData, setFormData] = useState({
    staff_id: '',
    client_id: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    start_time: '10:00',
    end_time: '14:00',
    role: '1v1',
    break_start_time: '',
    break_end_time: '',
    notes: ''
  });

  const weekStart = startOfWeek(weekDate);

  useEffect(() => {
    loadSchedule();
  }, [weekDate]);

  const loadSchedule = async () => {
    try {
      const res = await axios.get(`${API_BASE}/schedule/week/${format(weekStart, 'yyyy-MM-dd')}`);
      setSchedule(res.data);
      setError(null);
    } catch (err) {
      setError('Failed to load schedule: ' + err.message);
      console.error(err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await axios.put(`${API_BASE}/schedule/${editingId}`, formData);
        setSuccess('Schedule entry updated successfully');
      } else {
        await axios.post(`${API_BASE}/schedule`, formData);
        setSuccess('Schedule entry created successfully');
      }

      setFormData({
        staff_id: '',
        client_id: '',
        date: format(new Date(), 'yyyy-MM-dd'),
        start_time: '10:00',
        end_time: '14:00',
        role: '1v1',
        break_start_time: '',
        break_end_time: '',
        notes: ''
      });
      setEditingId(null);
      setShowForm(false);
      setError(null);
      loadSchedule();
      onRefresh();
    } catch (err) {
      const errMsg = err.response?.data?.details?.[0]?.message ||
                     err.response?.data?.error ||
                     'Failed to save schedule entry';
      setError(errMsg);
    }
  };

  const handleEdit = (entry) => {
    setFormData({
      staff_id: entry.staff_id,
      client_id: entry.client_id,
      date: entry.date,
      start_time: entry.start_time,
      end_time: entry.end_time,
      role: entry.role,
      break_start_time: entry.break_start_time || '',
      break_end_time: entry.break_end_time || '',
      notes: entry.notes || ''
    });
    setEditingId(entry.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this schedule entry?')) {
      try {
        await axios.delete(`${API_BASE}/schedule/${id}`);
        setSuccess('Schedule entry deleted successfully');
        loadSchedule();
        onRefresh();
      } catch (err) {
        setError('Failed to delete schedule entry');
      }
    }
  };

  const handleValidate = async () => {
    try {
      const res = await axios.post(`${API_BASE}/validation/week`, {
        weekDate: format(weekStart, 'yyyy-MM-dd')
      });
      setValidationResults(res.data);
    } catch (err) {
      setError('Failed to validate schedule');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({
      staff_id: '',
      client_id: '',
      date: format(new Date(), 'yyyy-MM-dd'),
      start_time: '10:00',
      end_time: '14:00',
      role: '1v1',
      break_start_time: '',
      break_end_time: '',
      notes: ''
    });
    setError(null);
  };

  const scheduleByDay = {};
  for (let i = 0; i < 7; i++) {
    const day = addDays(weekStart, i);
    const dayStr = format(day, 'yyyy-MM-dd');
    scheduleByDay[dayStr] = schedule.filter(entry => entry.date === dayStr);
  }

  const getStaffName = (id) => staff.find(s => s.id === id)?.name || 'Unknown';
  const getClientName = (id) => clients.find(c => c.id === id)?.name || 'Unknown';

  return (
    <div className="schedule-builder">
      <div className="card">
        <div className="card-header">
          <h2>Weekly Schedule Builder</h2>
          <div className="header-controls">
            <input
              type="date"
              value={format(weekDate, 'yyyy-MM-dd')}
              onChange={(e) => setWeekDate(new Date(e.target.value))}
              className="form-input"
              style={{ width: '200px' }}
            />
            <button className="btn btn-primary" onClick={() => setShowForm(true)}>
              + Add Entry
            </button>
            <button className="btn btn-secondary" onClick={handleValidate}>
              ✓ Validate
            </button>
          </div>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {validationResults && (
          <div className="validation-panel">
            <h3>Validation Results</h3>
            {validationResults.validation.isValid && (
              <div className="alert alert-success">✅ All constraints satisfied</div>
            )}
            {validationResults.validation.errors.length > 0 && (
              <div className="validation-errors">
                <h4>Errors:</h4>
                {validationResults.validation.errors.map((error, idx) => (
                  <div key={idx} className="error-item">{error.message}</div>
                ))}
              </div>
            )}
            {validationResults.validation.warnings.length > 0 && (
              <div className="validation-warnings">
                <h4>Warnings:</h4>
                {validationResults.validation.warnings.map((warning, idx) => (
                  <div key={idx} className="warning-item">{warning.message}</div>
                ))}
              </div>
            )}
          </div>
        )}

        {showForm && (
          <div className="form-container">
            <h3>{editingId ? 'Edit Schedule Entry' : 'Add Schedule Entry'}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Staff Member *</label>
                  <select
                    name="staff_id"
                    className="form-select"
                    value={formData.staff_id}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">-- Select Staff --</option>
                    {staff.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Client *</label>
                  <select
                    name="client_id"
                    className="form-select"
                    value={formData.client_id}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">-- Select Client --</option>
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input
                    type="date"
                    name="date"
                    className="form-input"
                    value={formData.date}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select
                    name="role"
                    className="form-select"
                    value={formData.role}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="1v1">1v1 Therapy</option>
                    <option value="O&D">O&D (Observation & Documentation)</option>
                    <option value="Break Coverage">Break Coverage</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Time *</label>
                  <input
                    type="time"
                    name="start_time"
                    className="form-input"
                    value={formData.start_time}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">End Time *</label>
                  <input
                    type="time"
                    name="end_time"
                    className="form-input"
                    value={formData.end_time}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Break Start (if applicable)</label>
                  <input
                    type="time"
                    name="break_start_time"
                    className="form-input"
                    value={formData.break_start_time}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Break End (if applicable)</label>
                  <input
                    type="time"
                    name="break_end_time"
                    className="form-input"
                    value={formData.break_end_time}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  name="notes"
                  className="form-textarea"
                  value={formData.notes}
                  onChange={handleInputChange}
                  rows="2"
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Update' : 'Create'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleCancel}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="schedule-grid">
          <h3>Week of {format(weekStart, 'MMMM d, yyyy')}</h3>
          {Object.entries(scheduleByDay).map(([dateStr, dayEntries]) => (
            <div key={dateStr} className="schedule-day">
              <h4>{format(new Date(dateStr), 'EEEE, MMM d')}</h4>
              {dayEntries.length === 0 ? (
                <p className="no-entries">No entries scheduled</p>
              ) : (
                <div className="entries-list">
                  {dayEntries.map(entry => (
                    <div key={entry.id} className={`schedule-entry role-${entry.role.replace(/\s+/g, '-').toLowerCase()}`}>
                      <div className="entry-header">
                        <strong>{entry.start_time} - {entry.end_time}</strong>
                        <span className="badge badge-primary">{entry.role}</span>
                      </div>
                      <div className="entry-content">
                        <p><strong>Staff:</strong> {entry.staff_name}</p>
                        <p><strong>Client:</strong> {entry.client_name}</p>
                        {entry.notes && <p><strong>Notes:</strong> {entry.notes}</p>}
                        {entry.scheduled_hours && (
                          <p><strong>Hours:</strong> {entry.scheduled_hours.toFixed(2)}</p>
                        )}
                        {entry.net_od_hours && (
                          <p><strong>Net O&D Hours:</strong> {entry.net_od_hours.toFixed(2)}</p>
                        )}
                      </div>
                      <div className="entry-actions">
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => handleEdit(entry)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(entry.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ScheduleBuilder;
