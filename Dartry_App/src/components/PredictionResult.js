import React from 'react';
import './PredictionResult.css';

const PredictionResult = ({ result, onClear }) => {
  const getQualityLabel = (quality) => {
    if (quality >= 7) return 'Premium Quality 🏆';
    if (quality >= 5) return 'Good Quality 👍';
    if (quality >= 3) return 'Average Quality ➖';
    return 'Needs Improvement ⚠️';
  };

  const getQualityColor = (quality) => {
    if (quality >= 7) return '#22c55e'; // Green
    if (quality >= 5) return '#3b82f6'; // Blue
    if (quality >= 3) return '#f59e0b'; // Orange
    return '#ef4444'; // Red
  };

  if (!result) return null;

  return (
    <div className="prediction-result">
      <div className="result-header">
        <h2>Prediction Results</h2>
        <button onClick={onClear} className="clear-btn">×</button>
      </div>

      <div className="quality-score" style={{ color: getQualityColor(result.quality) }}>
        <div className="score-circle">
          <span className="score-value">{result.quality.toFixed(1)}</span>
          <span className="score-label">/ 10</span>
        </div>
        <div className="quality-info">
          <h3 className="quality-label">{getQualityLabel(result.quality)}</h3>
          <p className="quality-description">
            {result.quality >= 7 
              ? 'Excellent tea quality with superior characteristics'
              : result.quality >= 5
              ? 'Good tea quality meeting standard requirements'
              : result.quality >= 3
              ? 'Average quality that may need some improvements'
              : 'Below standard quality requiring attention'
            }
          </p>
        </div>
      </div>

      {result.confidence && (
        <div className="confidence-meter">
          <label>Prediction Confidence: {(result.confidence * 100).toFixed(1)}%</label>
          <div className="confidence-bar">
            <div 
              className="confidence-fill"
              style={{ width: `${result.confidence * 100}%` }}
            ></div>
          </div>
        </div>
      )}

      {result.feature_importance && (
        <div className="feature-importance">
          <h4>Key Factors Influencing Quality:</h4>
          <ul>
            {Object.entries(result.feature_importance)
              .sort(([,a], [,b]) => b - a)
              .slice(0, 5)
              .map(([feature, importance]) => (
                <li key={feature}>
                  <span className="feature-name">
                    {feature.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                  <span className="feature-impact">
                    {((importance || 0) * 100).toFixed(1)}% impact
                  </span>
                </li>
              ))
            }
          </ul>
        </div>
      )}

      <div className="result-actions">
        <button onClick={onClear} className="new-prediction-btn">
          Start New Prediction
        </button>
      </div>
    </div>
  );
};

export default PredictionResult;