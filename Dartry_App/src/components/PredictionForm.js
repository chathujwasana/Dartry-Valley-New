import React, { useState } from 'react';
import './PredictionForm.css';

const PredictionForm = ({ onSubmit }) => {
  const [formData, setFormData] = useState({
    fixed_acidity: '',
    volatile_acidity: '',
    citric_acid: '',
    residual_sugar: '',
    chlorides: '',
    free_sulfur_dioxide: '',
    total_sulfur_dioxide: '',
    density: '',
    pH: '',
    sulphates: '',
    alcohol: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Convert string values to numbers
    const numericData = Object.fromEntries(
      Object.entries(formData).map(([key, value]) => [key, parseFloat(value) || 0])
    );
    
    onSubmit(numericData);
  };

  const inputFields = [
    { name: 'fixed_acidity', label: 'Fixed Acidity', min: 4, max: 16, step: 0.1 },
    { name: 'volatile_acidity', label: 'Volatile Acidity', min: 0.1, max: 1.6, step: 0.01 },
    { name: 'citric_acid', label: 'Citric Acid', min: 0, max: 1, step: 0.01 },
    { name: 'residual_sugar', label: 'Residual Sugar', min: 0.5, max: 15, step: 0.1 },
    { name: 'chlorides', label: 'Chlorides', min: 0.01, max: 0.2, step: 0.001 },
    { name: 'free_sulfur_dioxide', label: 'Free SO₂', min: 1, max: 72, step: 1 },
    { name: 'total_sulfur_dioxide', label: 'Total SO₂', min: 6, max: 289, step: 1 },
    { name: 'density', label: 'Density', min: 0.99, max: 1.04, step: 0.001 },
    { name: 'pH', label: 'pH', min: 2.7, max: 4, step: 0.01 },
    { name: 'sulphates', label: 'Sulphates', min: 0.3, max: 2, step: 0.01 },
    { name: 'alcohol', label: 'Alcohol (%)', min: 8, max: 15, step: 0.1 }
  ];

  return (
    <div className="prediction-form-container">
      <h2>Tea Quality Parameters</h2>
      <form onSubmit={handleSubmit} className="prediction-form">
        <div className="form-grid">
          {inputFields.map((field) => (
            <div key={field.name} className="form-group">
              <label htmlFor={field.name}>{field.label}</label>
              <input
                type="number"
                id={field.name}
                name={field.name}
                value={formData[field.name]}
                onChange={handleChange}
                min={field.min}
                max={field.max}
                step={field.step}
                required
                placeholder={`Enter ${field.label.toLowerCase()}`}
              />
              <div className="input-range">
                <span>{field.min}</span>
                <span>{field.max}</span>
              </div>
            </div>
          ))}
        </div>
        
        <button type="submit" className="predict-btn">
          Predict Quality
        </button>
      </form>
    </div>
  );
};

export default PredictionForm;