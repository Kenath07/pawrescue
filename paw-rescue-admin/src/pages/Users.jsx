import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Search, Mail, Phone, Calendar, ShieldCheck, User } from 'lucide-react';

import { API_BASE_URL } from '../config';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchUsers = useCallback(async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const res = await axios.get(`${API_BASE_URL}/auth/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(res.data.data || []);
      setError('');
    } catch (err) {
      console.error('Error fetching users:', err);
      setError(err.response?.data?.message || 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const query = searchQuery.trim().toLowerCase();
  const filteredUsers = users.filter((user) => {
    if (!query) return true;
    return (
      user.name?.toLowerCase().includes(query) ||
      user.username?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query) ||
      user.phoneNumber?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="users-page fade-in">
      <div className="page-header">
        <div>
          <h1>Users</h1>
          <p>All registered PawRescue users and admins.</p>
        </div>
        <div className="total-badge">
          <User size={16} />
          <span>{users.length} users</span>
        </div>
      </div>

      <div className="search-box">
        <Search size={18} color="#6C727A" />
        <input
          type="text"
          placeholder="Search by name, username, email or phone..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="table-container">
        <table className="users-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" className="state-cell">Loading users...</td></tr>
            ) : error ? (
              <tr><td colSpan="5" className="state-cell error">{error}</td></tr>
            ) : filteredUsers.length === 0 ? (
              <tr><td colSpan="5" className="state-cell">No users found.</td></tr>
            ) : (
              filteredUsers.map((user) => (
                <tr key={user._id}>
                  <td>
                    <div className="user-cell">
                      <div className="avatar">{user.name?.charAt(0)?.toUpperCase() || 'U'}</div>
                      <div>
                        <div className="user-name">{user.name || 'Unnamed user'}</div>
                        <div className="username">@{user.username}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="meta-item">
                      <Mail size={14} />
                      <span>{user.email || '-'}</span>
                    </div>
                  </td>
                  <td>
                    <div className="meta-item">
                      <Phone size={14} />
                      <span>{user.phoneNumber || '-'}</span>
                    </div>
                  </td>
                  <td>
                    <span className={user.role === 'admin' ? 'role-badge admin' : 'role-badge'}>
                      {user.role === 'admin' && <ShieldCheck size={12} />}
                      {user.role || 'user'}
                    </span>
                  </td>
                  <td>
                    <div className="meta-item">
                      <Calendar size={14} />
                      <span>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'}</span>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <style jsx="true">{`
        .users-page {
          max-width: 1100px;
          margin: 0 auto;
        }

        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 1rem;
          margin-bottom: 2rem;
        }

        .page-header h1 {
          font-size: 1.85rem;
          font-weight: 800;
          color: #1A1C1E;
          margin-bottom: 0.5rem;
        }

        .page-header p {
          color: #6C727A;
        }

        .total-badge {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          background: #FFF4E8;
          color: #E8A358;
          padding: 0.6rem 1rem;
          border-radius: 12px;
          font-weight: 700;
          font-size: 0.9rem;
        }

        .search-box {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          background: #fff;
          padding: 0.75rem 1rem;
          border-radius: 14px;
          border: 1px solid #E1E3E6;
          margin-bottom: 1.5rem;
        }

        .search-box input {
          width: 100%;
          background: none;
          border: none;
          font-size: 0.95rem;
          color: #1A1C1E;
        }

        .table-container {
          background: #fff;
          border-radius: 20px;
          overflow-x: auto;
          border: 1px solid #E1E3E6;
        }

        .users-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
        }

        .users-table th {
          background: #F8F9FB;
          padding: 1rem 1.25rem;
          font-size: 0.8rem;
          font-weight: 700;
          color: #6C727A;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          border-bottom: 1px solid #E1E3E6;
        }

        .users-table td {
          padding: 1rem 1.25rem;
          border-bottom: 1px solid #F0F2F5;
          vertical-align: middle;
          font-size: 0.9rem;
        }

        .users-table tr:last-child td { border-bottom: none; }

        .user-cell {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .avatar {
          width: 36px;
          height: 36px;
          background: #FFF4E8;
          color: #E8A358;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          flex-shrink: 0;
        }

        .user-name {
          font-weight: 700;
          color: #1A1C1E;
        }

        .username {
          font-size: 0.8rem;
          color: #6C727A;
        }

        .meta-item {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          color: #4A4D51;
        }

        .role-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.35rem 0.75rem;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 700;
          text-transform: uppercase;
          background: #F8F9FB;
          color: #6C727A;
        }

        .role-badge.admin {
          background: #FFF4E8;
          color: #E8A358;
        }

        .state-cell {
          text-align: center;
          padding: 4rem 1rem !important;
          color: #6C727A;
          font-style: italic;
        }

        .state-cell.error {
          color: #EB5757;
          font-style: normal;
          font-weight: 600;
        }
      `}</style>
    </div>
  );
};

export default Users;
