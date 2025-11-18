import React, { useState } from 'react';
import axios from 'axios';
import '../styles/Management.css';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const ClientManagement = ({ clients, staff, onRefresh }) => {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    primary_therapist_id: '',
    weekly_hour_target: 6,
    od_hours_needed: 6,
    school_affiliation: '',
    notes: ''
  });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: (name === 'weekly_hour_target' || name === 'od_hours_needed')
        ? parseFloat(value)
        : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await axios.put(`${API_BASE}/clients/${editingId}`, formData);
        setSuccess('Client updated successfully');
      } else {
        await axios.post(`${API_BASE}/clients`, formData);
        setSuccess('Client created successfully');
      }

      setFormData({
        name: '',
        primary_therapist_id: '',
        weekly_hour_target: 6,
        od_hours_needed: 6,
        school_affiliation: '',
        notes: ''
      });
      setEditingId(null);
      setShowForm(false);
      setError(null);
      onRefresh();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save client');
    }
  };

  const handleEdit = (c) => {
    setFormData(c);
    setEditingId(c.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this client?')) {
      try {
        await axios.delete(`${API_BASE}/clients/${id}`);
        setSuccess('Client deleted successfully');
        onRefresh();
      } catch (err) {
        setError('Failed to delete client');
      }
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({
      name: '',
      primary_therapist_id: '',
      weekly_hour_target: 6,
      od_hours_needed: 6,
      school_affiliation: '',
      notes: ''
    });
    setError(null);
  };

  const getPrimaryTherapistName = (id) => {
    const therapist = staff.find(s => s.id === id);
    return therapist ? therapist.name : 'Unassigned';
  };

  return (
    <div className="management-container">
      <div className="card">
        <div className="card-header">
          <h2>Client Management ({clients.length} clients)</h2>
          <button
            className="btn btn-primary"
            onClick={() => setShowForm(true)}
          >
            + Add Client
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {showForm && (
          <div className="form-container">
            <h3>{editingId ? 'Edit Client' : 'Add New Client'}</h3>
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
                  <label className="form-label">Primary Therapist</label>
                  <select
                    name="primary_therapist_id"
                    className="form-select"
                    value={formData.primary_therapist_id}
                    onChange={handleInputChange}
                  >
                    <option value="">-- Select Therapist --</option>
                    {staff.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">School Affiliation</label>
                  <input
                    type="text"
                    name="school_affiliation"
                    className="form-input"
                    value={formData.school_affiliation}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Weekly Hour Target</label>
                  <input
                    type="number"
                    name="weekly_hour_target"
                    className="form-input"
                    value={formData.weekly_hour_target}
                    onChange={handleInputChange}
                    min="0"
                    step="0.5"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">O&D Hours Needed</label>
                  <input
                    type="number"
                    name="od_hours_needed"
                    className="form-input"
                    value={formData.od_hours_needed}
                    onChange={handleInputChange}
                    min="0"
                    step="0.5"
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
              <th>Primary Therapist</th>
              <th>Weekly Target</th>
              <th>O&D Needed</th>
              <th>School</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {clients.map(c => (
              <tr key={c.id}>
                <td><strong>{c.name}</strong></td>
                <td>{getPrimaryTherapistName(c.primary_therapist_id)}</td>
                <td>{c.weekly_hour_target} hrs/week</td>
                <td>{c.od_hours_needed} hrs/week</td>
                <td>{c.school_affiliation || '-'}</td>
                <td>
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={() => handleEdit(c)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={() => handleDelete(c.id)}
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

export default ClientManagement;
