
import React, { useState } from "react";
import { Upload, X, MapPin, Calendar, Clock, Building2, Briefcase, IndianRupee, Users } from "lucide-react";
import "./PostWalkIn.css";
import axios from "axios";











const Field = ({
  label,
  name,
  value,
  onChange,
  required = false,
  type = "text",
  placeholder,
  ...props
}) => (
  <div className="walkin-form-field">
    <label htmlFor={name}>
      {label} {required && <span>*</span>}
    </label>

    <input
      id={name}
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder || ""}
      required={required}
      {...props}
    />
  </div>
);
  


export default function PostWalkIn() {
  const [logo, setLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    companyName: "",
    jobTitle: "",
    description: "",
    skills: "",
    qualification: "",
    experience: "Fresher",
    minSalary: "",
    maxSalary: "",
    vacancies: "",
    interviewDate: "",
    startTime: "",
    endTime: "",
    city: "",
    area: "",
    state: "",
    address: "",
    contactPerson: "",
    contactEmail: "",
    contactPhone: "",
    instructions: "",
  });





  const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const getAuthHeaders = () => ({
  Authorization: `Bearer ${
    localStorage.getItem("token") ||
    localStorage.getItem("authToken")
  }`,
});

const updateField = (e) => {
  const { name, value } = e.target;

  setForm((prev) => ({
    ...prev,
    [name]: value,
  }));
};


  const handleLogo = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Company logo must be smaller than 5MB.");
      return;
    }

    if (logoPreview) URL.revokeObjectURL(logoPreview);

    setLogo(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const removeLogo = () => {
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogo(null);
    setLogoPreview("");
  };












const handleSubmit = async (status) => {
  if (loading) return;

  if (status === "published") {
    const required = [
      "companyName",
      "jobTitle",
      "description",
      "interviewDate",
      "startTime",
      "endTime",
      "city",
      "state",
      "address",
      "contactPhone",
    ];

    const missing = required.filter(
      (field) => !String(form[field] || "").trim()
    );

    if (missing.length) {
      alert("Please complete all required fields before publishing.");
      return;
    }

    if (!logo) {
      alert("Please upload your company logo.");
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const selectedDate = new Date(`${form.interviewDate}T00:00:00`);

    if (selectedDate < today) {
      alert("Walk-in date cannot be in the past.");
      return;
    }

    if (form.endTime <= form.startTime) {
      alert("End time must be later than start time.");
      return;
    }
  }

  try {
    setLoading(true);

    let companyLogoKey = "";

    // STEP 1: Upload company logo to R2
    if (logo) {
      const formData = new FormData();
      formData.append("logo", logo);

      const uploadResponse = await axios.post(
        `${API_BASE}/api/recruiter/walkin/upload-logo`,
        formData,
        {
          headers: getAuthHeaders(),
        }
      );

      companyLogoKey = uploadResponse.data.key;

      if (!companyLogoKey) {
        throw new Error("Company logo upload failed.");
      }
    }

    // STEP 2: Save walk-in drive in MongoDB
    const payload = {
      ...form,
      companyLogo: companyLogoKey,
      status,
    };

    const response = await axios.post(
      `${API_BASE}/api/recruiter/walkin`,
      payload,
      {
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
      }
    );

    alert(
      response.data.message ||
        "Walk-in drive saved successfully."
    );

    // STEP 3: Reset form after successful save
    setForm({
      companyName: "",
      jobTitle: "",
      description: "",
      skills: "",
      qualification: "",
      experience: "Fresher",
      minSalary: "",
      maxSalary: "",
      vacancies: "",
      interviewDate: "",
      startTime: "",
      endTime: "",
      city: "",
      area: "",
      state: "",
      address: "",
      contactPerson: "",
      contactEmail: "",
      contactPhone: "",
      instructions: "",
    });

    removeLogo();

  } catch (error) {
    console.error("Walk-in submission error:", error);

    alert(
      error.response?.data?.message ||
        error.message ||
        "Failed to save walk-in drive. Please try again."
    );
  } finally {
    setLoading(false);
  }
};












return (
  <div className="post-walkin-page">
    <div className="post-walkin-heading">
      <div>
        <h2>Create Walk-in Drive</h2>
        <p>Share your walk-in interview opportunity with students.</p>
      </div>
      <span className="walkin-required-note">* Required fields</span>
    </div>

    <div className="post-walkin-card">
      <form onSubmit={(e) => e.preventDefault()}>

        {/* Company details */}
        <div className="walkin-form-section">
          <div className="walkin-section-title">
            <Building2 />
            <div>
              <h3>Company Information</h3>
              <p>Add your company details and logo.</p>
            </div>
          </div>

          <div className="walkin-logo-upload">
            {logoPreview ? (
              <div className="walkin-logo-preview">
                <img src={logoPreview} alt="Company logo preview" />
                <button type="button" onClick={removeLogo}>
                  <X size={16} />
                </button>
              </div>
            ) : (
              <label className="walkin-upload-box">
                <Upload size={25} />
                <strong>Upload Company Logo</strong>
                <span>PNG, JPG or WEBP · Maximum 5MB</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogo}
                />
              </label>
            )}
          </div>

          <div className="walkin-form-grid">
            <Field
              label="Company Name"
              name="companyName"
              type="text"
              value={form.companyName}
              onChange={updateField}
              required
              placeholder="Enter company name"
            />

            <Field
              label="Job Title"
              name="jobTitle"
              type="text"
              value={form.jobTitle}
              onChange={updateField}
              required
              placeholder="e.g. Software Developer"
            />
          </div>
        </div>

        {/* Job details */}
        <div className="walkin-form-section">
          <div className="walkin-section-title">
            <Briefcase />
            <div>
              <h3>Job Details</h3>
              <p>Describe the role and candidate requirements.</p>
            </div>
          </div>

          <div className="walkin-form-field">
            <label>Job Description <span>*</span></label>
            <textarea
              name="description"
              value={form.description}
              onChange={updateField}
              placeholder="Describe the job responsibilities..."
              rows="5"
            />
          </div>

          <div className="walkin-form-grid">
            <Field
              label="Required Skills"
              name="skills"
              type="text"
              value={form.skills}
              onChange={updateField}
              placeholder="React, Node.js, Java..."
            />

            <Field
              label="Qualification"
              name="qualification"
              type="text"
              value={form.qualification}
              onChange={updateField}
              placeholder="B.Tech, Degree, MBA..."
            />

            <div className="walkin-form-field">
              <label>Experience</label>
              <select
                name="experience"
                value={form.experience}
                onChange={updateField}
              >
                <option>Fresher</option>
                <option>0-1 Years</option>
                <option>1-2 Years</option>
                <option>2-5 Years</option>
                <option>5+ Years</option>
                <option>Any Experience</option>
              </select>
            </div>

            <Field
              label="Number of Vacancies"
              name="vacancies"
              type="number"
              value={form.vacancies}
              onChange={updateField}
              placeholder="e.g. 20"
              min="1"
            />
          </div>

          <div className="walkin-form-grid">
            <Field
              label="Minimum Salary (₹ per year)"
              name="minSalary"
              type="number"
              value={form.minSalary}
              onChange={updateField}
              placeholder="300000"
              min="0"
            />

            <Field
              label="Maximum Salary (₹ per year)"
              name="maxSalary"
              type="number"
              value={form.maxSalary}
              onChange={updateField}
              placeholder="500000"
              min="0"
            />
          </div>
        </div>

        {/* Interview schedule */}
        <div className="walkin-form-section">
          <div className="walkin-section-title">
            <Calendar />
            <div>
              <h3>Walk-in Schedule</h3>
              <p>Set the exact interview date and timings.</p>
            </div>
          </div>

          <div className="walkin-form-grid">
            <Field
              label="Interview Date"
              name="interviewDate"
              type="date"
              value={form.interviewDate}
              onChange={updateField}
              required
              min={new Date().toLocaleDateString("en-CA")}
            />

            <Field
              label="Starting Time"
              name="startTime"
              type="time"
              value={form.startTime}
              onChange={updateField}
              required
            />

            <Field
              label="Ending Time"
              name="endTime"
              type="time"
              value={form.endTime}
              onChange={updateField}
              required
            />
          </div>
        </div>

        {/* Location */}
        <div className="walkin-form-section">
          <div className="walkin-section-title">
            <MapPin />
            <div>
              <h3>Interview Location</h3>
              <p>Students will search using these location details.</p>
            </div>
          </div>

          <div className="walkin-form-grid">
            <Field
              label="City"
              name="city"
              type="text"
              value={form.city}
              onChange={updateField}
              required
              placeholder="e.g. Hyderabad"
            />

            <Field
              label="Area / Locality"
              name="area"
              type="text"
              value={form.area}
              onChange={updateField}
              placeholder="e.g. Madhapur"
            />

            <Field
              label="State"
              name="state"
              type="text"
              value={form.state}
              onChange={updateField}
              required
              placeholder="e.g. Telangana"
            />
          </div>

          <div className="walkin-form-field">
            <label>Complete Interview Address <span>*</span></label>
            <textarea
              name="address"
              value={form.address}
              onChange={updateField}
              placeholder="Enter building name, street, landmark and PIN code..."
              rows="3"
            />
          </div>
        </div>

        {/* Contact */}
        <div className="walkin-form-section">
          <div className="walkin-section-title">
            <Users />
            <div>
              <h3>Contact Information</h3>
              <p>Provide contact details for interview queries.</p>
            </div>
          </div>

          <div className="walkin-form-grid">
            <Field
              label="Contact Person"
              name="contactPerson"
              type="text"
              value={form.contactPerson}
              onChange={updateField}
              placeholder="HR name"
            />

            <Field
              label="Contact Email"
              name="contactEmail"
              type="email"
              value={form.contactEmail}
              onChange={updateField}
              placeholder="hr@company.com"
            />

            <Field
              label="Contact Phone"
              name="contactPhone"
              type="tel"
              value={form.contactPhone}
              onChange={updateField}
              required
              placeholder="Enter phone number"
            />
          </div>

          <div className="walkin-form-field">
            <label>Additional Instructions</label>
            <textarea
              name="instructions"
              value={form.instructions}
              onChange={updateField}
              placeholder="Bring your resume, ID proof, certificates..."
              rows="3"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="walkin-form-actions">
          <button
            type="button"
            className="walkin-draft-btn"
            disabled={loading}
            onClick={() => handleSubmit("draft")}
          >
            {loading ? "Saving..." : "Save as Draft"}
          </button>

          <button
            type="button"
            className="walkin-publish-btn"
            disabled={loading}
            onClick={() => handleSubmit("published")}
          >
            {loading ? "Publishing..." : "Publish Walk-in"}
          </button>
        </div>

      </form>
    </div>
  </div>
);
}
