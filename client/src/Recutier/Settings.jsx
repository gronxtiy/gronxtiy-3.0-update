
import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

import {
  Building2,
  Mail,
  Phone,
  Lock,
  Save,
  ShieldCheck,
  LogOut,
  MapPin,
  Globe,
  UserRound,
  CalendarDays,
  Users,
  ImagePlus,
} from "lucide-react";

import "./Setting.css";

const API_BASE = import.meta.env.VITE_API_URL;

const initialForm = {
  company: "",
  companyImage: "",
  companyLocation: "",
  companyManager: "",
  establishedYear: "",
  employeeRange: "",
  companyWebsite: "",
  email: "",
  phone: "",
};

export default function Settings() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [message, setMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");

  useEffect(() => {
    fetchRecruiterSettings();
  }, []);

  // FETCH SETTINGS
  const fetchRecruiterSettings = async () => {
    try {
      setLoading(true);

      const res = await axios.get(
        `${API_BASE}/api/recruiter/settings`,
        { withCredentials: true }
      );

      const recruiter = res.data?.recruiter || {};

      setForm({
        ...initialForm,
        company: recruiter.company || "",
        companyImage: recruiter.companyImage || "",
        companyLocation: recruiter.companyLocation || "",
        companyManager: recruiter.companyManager || "",
        establishedYear: recruiter.establishedYear || "",
        employeeRange: recruiter.employeeRange || "",
        companyWebsite: recruiter.companyWebsite || "",
        email: recruiter.email || "",
        phone: recruiter.phone || "",
      });
    } catch (err) {
      console.error("Fetch settings error:", err);
      setMessage(
        err.response?.data?.message || "Failed to load settings"
      );
    } finally {
      setLoading(false);
    }
  };

  // LOGOUT
  const logout = async () => {
    try {
      await axios.post(
        `${API_BASE}/logout`,
        {},
        { withCredentials: true }
      );
    } catch (err) {
      console.error("Logout error:", err);
    }

    navigate("/login");
  };

  // PROFILE CHANGE
  const handleProfileChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // PASSWORD CHANGE
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;

    setPasswordForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // SAVE COMPANY PROFILE
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      setSavingProfile(true);

      const res = await axios.put(
        `${API_BASE}/api/recruiter/settings`,
        {
          company: form.company,
          companyImage: form.companyImage,
          companyLocation: form.companyLocation,
          companyManager: form.companyManager,
          establishedYear: form.establishedYear,
          employeeRange: form.employeeRange,
          companyWebsite: form.companyWebsite,
          email: form.email,
          phone: form.phone,
        },
        { withCredentials: true }
      );

      setMessage(
        res.data?.message || "Company profile updated successfully"
      );
    } catch (err) {
      console.error("Update profile error:", err);

      setMessage(
        err.response?.data?.message || "Failed to update profile"
      );
    } finally {
      setSavingProfile(false);
    }
  };

  // CHANGE PASSWORD
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMessage("");

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMessage("New passwords do not match");
      return;
    }

    try {
      setSavingPassword(true);

      const res = await axios.put(
        `${API_BASE}/api/recruiter/change-password`,
        passwordForm,
        { withCredentials: true }
      );

      setPasswordMessage(
        res.data?.message || "Password changed successfully"
      );

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      console.error("Password update error:", err);

      setPasswordMessage(
        err.response?.data?.message || "Failed to change password"
      );
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="recruiter-settings-loading">
        Loading settings...
      </div>
    );
  }

  return (
    <div className="recruiter-settings-page">
      <div className="recruiter-settings-container">

        {/* HEADER */}
        <div className="recruiter-settings-header">
          <div>
            <h1>Company Settings</h1>
           
                       <p className="gronxtiy-verification-warning">
  <strong>Important Notice:</strong> Please ensure that you provide accurate
  and complete information. Gronxity reserves the right to verify all
  submitted details. If any information is found to be false, fake, or
  misleading, Gronxity reserves the right to suspend or permanently delete
  your account without prior notice.
</p>



          </div>

          <button
            type="button"
            className="recruiter-settings-logout-btn"
            onClick={logout}
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>

        {/* TWO COLUMN LAYOUT */}
        <div className="recruiter-settings-grid">

          {/* LEFT SIDE - COMPANY PROFILE */}
          <div className="settings-card company-profile-card">

            <div className="card-title-row">
              <Building2 size={21} />
              <div>
                <h2>Company Profile</h2>
                <p>Tell candidates about your company.</p>
              </div>
            </div>

            <form
              onSubmit={handleSaveProfile}
              className="settings-form"
            >

              {/* COMPANY IMAGE */}
              <div className="company-image-section">

                <div className="company-image-preview">
                  {form.companyImage ? (
                    <img
                      src={form.companyImage}
                      alt="Company logo"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <Building2 size={35} />
                  )}
                </div>

                <div className="company-image-input">
                  <label>Company Logo / Image URL</label>

                  <div className="input-wrap">
                    <ImagePlus size={18} />
                    <input
                      type="url"
                      name="companyImage"
                      value={form.companyImage}
                      onChange={handleProfileChange}
                      placeholder="https://example.com/company-logo.png"
                    />
                  </div>

                  <small>
                    Add a public image URL for your company logo.
                  </small>
                </div>

              </div>

              {/* COMPANY NAME */}
              <div className="settings-field">
                <label>Company Name</label>

                <div className="input-wrap">
                  <Building2 size={18} />
                  <input
                    type="text"
                    name="company"
                    value={form.company}
                    onChange={handleProfileChange}
                    placeholder="Enter company name"
                    required
                  />
                </div>
              </div>

              {/* COMPANY LOCATION */}
              <div className="settings-field">
                <label>Company Location</label>

                <div className="input-wrap">
                  <MapPin size={18} />
                  <input
                    type="text"
                    name="companyLocation"
                    value={form.companyLocation}
                    onChange={handleProfileChange}
                    placeholder="City, State, Country"
                  />
                </div>
              </div>

              {/* CEO / MANAGER */}
              <div className="settings-field">
                <label>CEO / Company Manager Name</label>

                <div className="input-wrap">
                  <UserRound size={18} />
                  <input
                    type="text"
                    name="companyManager"
                    value={form.companyManager}
                    onChange={handleProfileChange}
                    placeholder="Enter CEO or manager name"
                  />
                </div>
              </div>

              {/* ESTABLISHED YEAR */}
              <div className="settings-field">
                <label>Year Established</label>

                <div className="input-wrap">
                  <CalendarDays size={18} />
                  <input
                    type="number"
                    name="establishedYear"
                    value={form.establishedYear}
                    onChange={handleProfileChange}
                    placeholder="e.g. 2015"
                    min="1800"
                    max={new Date().getFullYear()}
                  />
                </div>
              </div>

              {/* EMPLOYEE RANGE */}
              <div className="settings-field">
                <label>Current Number of Employees</label>

                <div className="input-wrap">
                  <Users size={18} />

                  <select
                    name="employeeRange"
                    value={form.employeeRange}
                    onChange={handleProfileChange}
                  >
                    <option value="">Select employee range</option>
                    <option value="0-10">0 - 10 Employees</option>
                    <option value="11-50">11 - 50 Employees</option>
                    <option value="51-100">51 - 100 Employees</option>
                    <option value="101-250">101 - 250 Employees</option>
                    <option value="251-500">251 - 500 Employees</option>
                    <option value="501-1000">501 - 1,000 Employees</option>
                    <option value="1001-5000">1,001 - 5,000 Employees</option>
                    <option value="5001-10000">5,001 - 10,000 Employees</option>
                    <option value="10000+">10,000+ Employees</option>
                  </select>
                </div>
              </div>

              {/* WEBSITE / DOMAIN */}
              <div className="settings-field">
                <label>Company Website / Domain</label>

                <div className="input-wrap">
                  <Globe size={18} />
                  <input
                    type="url"
                    name="companyWebsite"
                    value={form.companyWebsite}
                    onChange={handleProfileChange}
                    placeholder="https://www.yourcompany.com"
                  />
                </div>
              </div>

              {/* EMAIL */}
              <div className="settings-field">
                <label>Company Email ID</label>

                <div className="input-wrap">
                  <Mail size={18} />
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleProfileChange}
                    placeholder="Enter company email"
                  />
                </div>
              </div>

              {/* PHONE */}
              <div className="settings-field">
                <label>Company Phone Number</label>

                <div className="input-wrap">
                  <Phone size={18} />
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleProfileChange}
                    placeholder="Enter phone number"
                  />
                </div>
              </div>

              {message && (
                <p className="settings-message">{message}</p>
              )}

              <button
                type="submit"
                className="settings-save-btn"
                disabled={savingProfile}
              >
                <Save size={18} />
                {savingProfile ? "Updating..." : "Update Company Profile"}
              </button>

            </form>
          </div>

          {/* RIGHT SIDE - SECURITY */}
          <div className="settings-card password-card">

            <div className="card-title-row">
              <ShieldCheck size={21} />

              <div>
                <h2>Account Security</h2>
                <p>Keep your recruiter account secure.</p>
              </div>
            </div>

            <form
              onSubmit={handleChangePassword}
              className="settings-form"
            >

              <div className="settings-field">
                <label>Current Password</label>

                <div className="input-wrap">
                  <Lock size={18} />
                  <input
                    type="password"
                    name="currentPassword"
                    value={passwordForm.currentPassword}
                    onChange={handlePasswordChange}
                    placeholder="Enter current password"
                    required
                  />
                </div>
              </div>

              <div className="settings-field">
                <label>New Password</label>

                <div className="input-wrap">
                  <Lock size={18} />
                  <input
                    type="password"
                    name="newPassword"
                    value={passwordForm.newPassword}
                    onChange={handlePasswordChange}
                    placeholder="Enter new password"
minLength={8}
                    required
                  />
                </div>
              </div>

              <div className="settings-field">
                <label>Confirm New Password</label>

                <div className="input-wrap">
                  <Lock size={18} />
                  <input
                    type="password"
                    name="confirmPassword"
                    value={passwordForm.confirmPassword}
                    onChange={handlePasswordChange}
                    placeholder="Confirm new password"
                    minLength={8}
                    required
                  />
                </div>
              </div>

              {passwordMessage && (
                <p className="settings-message">
                  {passwordMessage}
                </p>
              )}

              <button
                type="submit"
                className="settings-save-btn"
                disabled={savingPassword}
              >
                <Save size={18} />
                {savingPassword ? "Updating..." : "Update Password"}
              </button>

            </form>
          </div>

        </div>
      </div>
    </div>
  );
}
