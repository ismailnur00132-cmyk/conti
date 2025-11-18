import React, { useState } from 'react';
import axios from 'axios';
import '../styles/Management.css';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const TIER_NAMES = {
  1: 'Level 1 Case Manager',
  2: 'Level 1 Case Manager',
  3: 'Assistant Manager',
  4: 'Level 2 O&D',
  5: 'Level 2 O&D',
  6: '1v1 Therapist',
  7: '1v1 Therapist',
  8: '1v1 Therapist',
  9: 'Telehealth CM',
  10: 'Center Manager'
};

const StaffManagement = ({ staff, onRefresh }) => {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    tier: 6,
    work_days: 'Mon,Tue,Wed,Thu,Fri,Sat,Sun',
    target_weekly_hours: 40,
    qualifications: '',
    notes: ''
  });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'tier' || name === 'target_weekly_hours'
        ? parseFloat(value)
        : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await axios.put(`${API_BASE}/staff/${editingId}`, formData);
        setSuccess('Staff updated successfully');
      } else {
        await axios.post(`${API_BASE}/staff`, formData);
        setSuccess('Staff created successfully');
      }

      setFormData({
        name: '',
        tier: 6,
        work_days: 'Mon,Tue,Wed,Thu,Fri,Sat,Sun',
        target_weekly_hours: 40,
        qualifications: '',
        notes: ''
      });
      setEditingId(null);
      setShowForm(false);
      setError(null);
      onRefresh();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save staff');
    }
  };

  const handleEdit = (s) => {
    setFormData(s);
    setEditingId(s.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this staff member?')) {
      try {
        await axios.delete(`${API_BASE}/staff/${id}`);
        setSuccess('Staff deleted successfully');
        onRefresh();
      } catch (err) {
        setError('Failed to delete staff');
      }
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({
      name: '',
      tier: 6,
      work_days: 'Mon,Tue,Wed,Thu,Fri,Sat,Sun',
      target_weekly_hours: 40,
      qualifications: '',
      notes: ''
    });
    setError(null);
  };

  return (
    <div className="management-container">
      <div className="card">
        <div className="card-header">
          <h2>Staff Management ({staff.length} staff)</h2>
          <button
            className="btn btn-primary"
            onClick={() => setShowForm(true)}
          >
            + Add Staff Member
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {showForm && (
          <div className="form-container">
            <h3>{editingId ? 'Edit Staff Member' : 'Add New Staff Member'}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  name="name"
                  className="form-input"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Tier *</label>
                  <select
                    name="tier"
                    className="form-select"
                    value={formData.tier}
                    onChange={handleInputChange}
                    required
                  >
                    {Object.entries(TIER_NAMES).map(([tier, name]) => (
                      <option key={tier} value={tier}>{tier}: {name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Target Weekly Hours</label>
                  <input
                    type="number"
                    name="target_weekly_hours"
                    className="form-input"
                    value={formData.target_weekly_hours}
                    onChange={handleInputChange}
                    min="0"
                    step="0.5"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Work Days</label>
                <input
                  type="text"
                  name="work_days"
                  className="form-input"
                  value={formData.work_days}
                  onChange={handleInputChange}
                  placeholder="e.g., Mon,Tue,Wed,Thu,Fri,Sat,Sun"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Qualifications</label>
                <textarea
                  name="qualifications"
                  className="form-textarea"
                  value={formData.qualifications}
                  onChange={handleInputChange}
                  rows="3"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  name="notes"
                  className="form-textarea"
                  value={formData.notes}
                  onChange={handleInputChange}
                  rows="3"
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleCancel}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Tier</th>
              <th>Work Days</th>
              <th>Target Hours</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {staff.map(s => (
              <tr key={s.id}>
                <td><strong>{s.name}</strong></td>
                <td>
                  <span className="badge badge-primary">
                    {s.tier}: {TIER_NAMES[s.tier] || 'Unknown'}
                  </span>
                </td>
                <td>{s.work_days}</td>
                <td>{s.target_weekly_hours} hrs/week</td>
                <td>
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={() => handleEdit(s)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={() => handleDelete(s.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default StaffManagement;
