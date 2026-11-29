import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminProfileTab() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    contact: user?.contact || '',
    dob: user?.dob || '',
    address: user?.address || '',
    college: user?.college || '',
    degree: user?.degree || '',
    branch: user?.branch || '',
    specialization: user?.specialization || '',
  });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const res = await updateProfile(profileForm);
    if (res.success) {
      showToast('Admin profile updated', 'success');
    } else {
      showToast(res.message || 'Update failed', 'error');
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-surface-elevated border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-5">
      <div>
        <h2 className="text-base font-extrabold">Admin Profile Settings</h2>
        <p className="text-xs text-neutral-500">Update your administrator account details.</p>
      </div>
      <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold mb-1">Display Name</label>
            <input
              type="text"
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Email (Read-only)</label>
            <input
              type="email"
              readOnly
              value={user?.email || ''}
              className="w-full p-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-neutral-500"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Contact</label>
            <input
              type="text"
              value={profileForm.contact}
              onChange={(e) => setProfileForm({ ...profileForm, contact: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">College / Institute</label>
            <input
              type="text"
              value={profileForm.college}
              onChange={(e) => setProfileForm({ ...profileForm, college: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-surface-secondary"
            />
          </div>
        </div>
        <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold">
          Save Admin Profile
        </button>
      </form>
    </div>
  );
}
