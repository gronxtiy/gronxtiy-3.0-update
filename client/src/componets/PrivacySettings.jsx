
import { useState } from "react";
import {
  Eye,
  Mail,
  Phone,
  Search,
  FileText,
  MessageCircle,
} from "lucide-react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import "./PrivacySettings.css";

export default function PrivacySettings() {
  const [settings, setSettings] = useState({
    profileVisibility: true,
    emailVisibility: false,
    phoneVisibility: false,
    searchVisibility: true,
    resumeAccess: true,
    messagePermissions: "everyone",
  });

  // International phone number
  const [mobileNumber, setMobileNumber] = useState("");

  // Save button status
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  const toggleSetting = (key) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleDropdownChange = (e) => {
    setSettings((prev) => ({
      ...prev,
      messagePermissions: e.target.value,
    }));
  };

  // Save only the phone number to the backend
  const handleSaveChanges = async () => {
    setSaving(true);
    setSaveMessage("");
    setSaveError("");

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in again.");
      }

      if (!mobileNumber) {
        throw new Error("Please enter your mobile number.");
      }

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/student/phone-number`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            phoneNumber: mobileNumber,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to save phone number."
        );
      }

      setMobileNumber(data.phoneNumber || mobileNumber);
      setSaveMessage(
        data.message || "Phone number saved successfully."
      );
    } catch (error) {
      setSaveError(
        error.message || "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="privacy-page">
      <div className="privacy-card">
        <div className="privacy-header">
          <h1>Privacy Settings</h1>
          <p>
            Control who can see your information and interact with you.
          </p>
        </div>

        <div className="privacy-list">
          {/* Profile Visibility */}
          <div className="privacy-row">
            <div className="privacy-left">
              <div className="privacy-icon">
                <Eye size={20} />
              </div>
              <div>
                <h3>Profile Visibility</h3>
                <p>Show profile to recruiters and users.</p>
              </div>
            </div>

            <button
              type="button"
              className={`toggle-switch ${
                settings.profileVisibility ? "active" : ""
              }`}
              aria-label="Toggle profile visibility"
              aria-pressed={settings.profileVisibility}
              onClick={() => toggleSetting("profileVisibility")}
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          {/* Email Visibility */}
          <div className="privacy-row">
            <div className="privacy-left">
              <div className="privacy-icon">
                <Mail size={20} />
              </div>
              <div>
                <h3>Email Visibility</h3>
                <p>Show your email to recruiters.</p>
              </div>
            </div>

            <button
              type="button"
              className={`toggle-switch ${
                settings.emailVisibility ? "active" : ""
              }`}
              aria-label="Toggle email visibility"
              aria-pressed={settings.emailVisibility}
              onClick={() => toggleSetting("emailVisibility")}
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          {/* Phone Number Visibility */}
          <div className="privacy-row">
            <div className="privacy-left">
              <div className="privacy-icon">
                <Phone size={20} />
              </div>
              <div>
                <h3>Phone Number Visibility</h3>
                <p>Show your phone number to recruiters.</p>
              </div>
            </div>

            <button
              type="button"
              className={`toggle-switch ${
                settings.phoneVisibility ? "active" : ""
              }`}
              aria-label="Toggle phone visibility"
              aria-pressed={settings.phoneVisibility}
              onClick={() => toggleSetting("phoneVisibility")}
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          {/* Mobile Number with Worldwide Country Selector */}
          <div className="privacy-row privacy-phone-row">
            <div className="privacy-left">
              <div className="privacy-icon">
                <Phone size={20} />
              </div>
              <div>
                <h3>Mobile Number</h3>
                <p>Select your country code and enter your number.</p>
              </div>
            </div>

            <div className="phone-input-group">
              <PhoneInput
                international
                defaultCountry="IN"
                value={mobileNumber}
                onChange={(value) => {
                  setMobileNumber(value || "");
                  setSaveMessage("");
                  setSaveError("");
                }}
                placeholder="Enter mobile number"
                countryCallingCodeEditable={false}
                aria-label="Mobile number"
              />
            </div>
          </div>

          {/* Search Visibility */}
          <div className="privacy-row">
            <div className="privacy-left">
              <div className="privacy-icon">
                <Search size={20} />
              </div>
              <div>
                <h3>Search Visibility</h3>
                <p>Show your profile in search results.</p>
              </div>
            </div>

            <button
              type="button"
              className={`toggle-switch ${
                settings.searchVisibility ? "active" : ""
              }`}
              aria-label="Toggle search visibility"
              aria-pressed={settings.searchVisibility}
              onClick={() => toggleSetting("searchVisibility")}
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          {/* Resume Access */}
          <div className="privacy-row">
            <div className="privacy-left">
              <div className="privacy-icon">
                <FileText size={20} />
              </div>
              <div>
                <h3>Resume Access</h3>
                <p>Allow recruiters to view or download your resume.</p>
              </div>
            </div>

            <button
              type="button"
              className={`toggle-switch ${
                settings.resumeAccess ? "active" : ""
              }`}
              aria-label="Toggle resume access"
              aria-pressed={settings.resumeAccess}
              onClick={() => toggleSetting("resumeAccess")}
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          {/* Message Permissions */}
          <div className="privacy-row">
            <div className="privacy-left">
              <div className="privacy-icon">
                <MessageCircle size={20} />
              </div>
              <div>
                <h3>Message Permissions</h3>
                <p>Choose who can send you messages.</p>
              </div>
            </div>

            <select
              className="privacy-dropdown"
              value={settings.messagePermissions}
              onChange={handleDropdownChange}
              aria-label="Message permissions"
            >
              <option value="everyone">Everyone</option>
              <option value="recruiters">Recruiters Only</option>
              <option value="nobody">Nobody</option>
            </select>
          </div>

          {/* Save Button */}
          <div className="privacy-save-container">
            <div className="privacy-save-message">
              {saveMessage && (
                <p className="privacy-save-success" role="status">
                  {saveMessage}
                </p>
              )}

              {saveError && (
                <p className="privacy-save-error" role="alert">
                  {saveError}
                </p>
              )}
            </div>

            <button
              type="button"
              className="privacy-save-button"
              onClick={handleSaveChanges}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
