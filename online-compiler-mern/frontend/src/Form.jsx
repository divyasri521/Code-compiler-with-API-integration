import React, { useState } from "react";
import "./Form.css";

function Form() {
  const [formData, setFormData] = useState({
    name: "",
    degree: "",
    specialization: "",
    university: "",
    gradeType: "",
    gradeValue: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    alert("Form submitted successfully!");
    console.log(formData);
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label>Full Name</label>
      <input
        type="text"
        name="name"
        value={formData.name}
        onChange={handleChange}
        required
      />

      <label>Degree</label>
      <select name="degree" value={formData.degree} onChange={handleChange} required>
        <option value="">-- Select --</option>
        <option value="B.Tech">B.Tech</option>
        <option value="M.Tech">M.Tech</option>
        <option value="M.Sc">M.Sc</option>
        <option value="B.Sc">B.Sc</option>
        <option value="Ph.D">Ph.D</option>
      </select>

      <label>Specialization</label>
      <select
        name="specialization"
        value={formData.specialization}
        onChange={handleChange}
        required
      >
        <option value="">-- Select --</option>
        <option value="CSE">CSE</option>
        <option value="ECE">ECE</option>
        <option value="MECH">MECH</option>
        <option value="EEE">EEE</option>
        <option value="CIVIL">CIVIL</option>
      </select>

      <label>University / Institute</label>
      <input
        type="text"
        name="university"
        value={formData.university}
        onChange={handleChange}
        required
      />

      <label>Grade Type</label>
      <select
        name="gradeType"
        value={formData.gradeType}
        onChange={handleChange}
        required
      >
        <option value="">-- Select --</option>
        <option value="Percentage">Percentage</option>
        <option value="CGPA">CGPA</option>
      </select>

      <label>Grade Value</label>
      <input
        type="number"
        name="gradeValue"
        value={formData.gradeValue}
        onChange={handleChange}
        required
      />

      <button type="submit" className="submit-btn">Submit</button>
    </form>
  );
}

export default Form;