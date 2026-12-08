import React, { useMemo, useState } from 'react';
import { checkProfileCompleteness } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import TechPrepAPI from '../../services/api';

export default function AdminUsersTab({ students, setUsers }) {
  const { showToast } = useToast();
  const [userSearch, setUserSearch] = useState('');
  const [expandedUser, setExpandedUser] = useState(null);
  const [resetPwdMap, setResetPwdMap] = useState({});

  const filteredStudents = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return students.filter((s) => !q || s.name?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q));
  }, [students, userSearch]);

  const handleToggleSuspend = async (student) => {
    const targetId = student._id || student.email;
    const res = await TechPrepAPI.toggleSuspendUser(targetId);
    if (res.success) {
      setUsers((prev) => prev.map((u) => (u.email === student.email ? { ...u, suspended: !u.suspended } : u)));
      showToast(res.message || 'User status updated', 'success');
    } else {
      showToast(res.message || 'Failed to update status', 'error');
    }
  };

  const handleResetPassword = async (student) => {
    const pwd = resetPwdMap[student.email] || '';
    if (pwd.length < 6) {
      showToast('Password must be at least 6 characters', 'warning');
      return;
    }
    const res = await TechPrepAPI.resetUserPassword(student._id || student.email, pwd);
    if (res.success) {
      setResetPwdMap((prev) => ({ ...prev, [student.email]: '' }));
      showToast('Password reset successfully', 'success');
    } else {
      showToast(res.message || 'Password reset failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">User Management</h1>
        <p className="text-xs text-neutral-500 mt-1">Inspect student profiles, toggle suspensions, and reset passwords.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated">
        <input
          type="text"
          value={userSearch}
          onChange={(e) => setUserSearch(e.target.value)}
          placeholder="Search students by name or email..."
          className="w-full sm:w-80 p-2 text-xs rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-primary"
        />
        <span className="text-xs font-mono text-neutral-400">
          Showing {filteredStudents.length} of {students.length} students
        </span>
      </div>

      <div className="space-y-3">
        {filteredStudents.map((s) => {
          const comp = checkProfileCompleteness(s);
          const isExp = expandedUser === s.email;
          return (
            <div key={s._id || s.email} className="p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-surface-elevated space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-extrabold">{s.name}</h3>
                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                        s.suspended ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                      }`}
                    >
                      {s.suspended ? 'Suspended' : 'Active'}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500">{s.email}</p>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <span className="font-mono text-blue-600 dark:text-blue-400 font-bold">{comp.percentage}% complete</span>
                  <button
                    type="button"
                    onClick={() => handleToggleSuspend(s)}
                    className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 font-semibold"
                  >
                    {s.suspended ? 'Activate' : 'Suspend'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedUser(isExp ? null : s.email)}
                    className="px-3 py-1.5 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400 font-semibold"
                  >
                    {isExp ? 'Hide' : 'Details'}
                  </button>
                </div>
              </div>

              {isExp && (
                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="text-[10px] font-mono uppercase text-neutral-400 font-bold">Academics</div>
                    <div>College: <strong>{s.college || 'N/A'}</strong></div>
                    <div>Degree: <strong>{s.degree || 'N/A'} ({s.branch || 'N/A'})</strong></div>
                    <div>CGPA: <strong className="font-mono">{s.cgpa || 'N/A'}</strong></div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[10px] font-mono uppercase text-neutral-400 font-bold">Contact &amp; Skills</div>
                    <div>Contact: <strong>{s.contact || 'N/A'}</strong></div>
                    <div>Skills: <strong>{s.skills || 'N/A'}</strong></div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-[10px] font-mono uppercase text-neutral-400 font-bold">Reset Password</div>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        placeholder="New password (min 6)"
                        value={resetPwdMap[s.email] || ''}
                        onChange={(e) => setResetPwdMap((prev) => ({ ...prev, [s.email]: e.target.value }))}
                        className="flex-1 p-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
                      />
                      <button
                        type="button"
                        onClick={() => handleResetPassword(s)}
                        className="px-3 py-2 rounded-lg bg-blue-600 text-white font-semibold"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
