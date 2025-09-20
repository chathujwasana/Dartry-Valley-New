import React from 'react';
import './PredictionHistory.css';

const PredictionHistory = ({ history, onDelete, onRefresh, isLoading }) => {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getQualityColor = (quality) => {
    if (quality >= 7) return '#22c55e';
    if (quality >= 5) return '#3b82f6';
    if (quality >= 3) return '#f59e0b';
    return '#ef4444';
  };

  if (isLoading && history.length === 0) {
    return (
      <div className="prediction-history">
        <div className="history-header">
          <h2>Prediction History</h2>
          <button onClick={onRefresh} className="refresh-btn" disabled={isLoading}>
            🔄
          </button>
        </div>
        <div className="loading-history">Loading history...</div>
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="prediction-history">
        <div className="history-header">
          <h2>Prediction History</h2>
          <button onClick={onRefresh} className="refresh-btn">
            🔄
          </button>
        </div>
        <div className="empty-history">
          <p>No predictions yet</p>
          <p>Make your first prediction to see it here!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="prediction-history">
      <div className="history-header">
        <h2>Prediction History ({history.length})</h2>
        <button 
          onClick={onRefresh} 
          className="refresh-btn"
          disabled={isLoading}
        >
          {isLoading ? '⏳' : '🔄'}
        </button>
      </div>

      <div className="history-list">
        {history.map((prediction) => (
          <div key={prediction._id} className="history-item">
            <div className="item-main">
              <div className="quality-badge" style={{ backgroundColor: getQualityColor(prediction.quality) }}>
                {prediction.quality.toFixed(1)}
              </div>
              <div className="item-info">
                <h4>Prediction on {formatDate(prediction.createdAt)}</h4>
                <p className="quality-description">
                  {prediction.quality >= 7 ? 'Premium' : 
                   prediction.quality >= 5 ? 'Good' : 
                   prediction.quality >= 3 ? 'Average' : 'Poor'} Quality
                </p>
              </div>
            </div>
            
            <div className="item-actions">
              <button 
                onClick={() => onDelete(prediction._id)}
                className="delete-btn"
                title="Delete prediction"
              >
                🗑️
              </button>
            </div>

            {prediction.parameters && (
              <div className="item-details">
                <div className="parameters-grid">
                  {Object.entries(prediction.parameters)
                    .filter(([key]) => !key.startsWith('_'))
                    .slice(0, 4)
                    .map(([key, value]) => (
                      <div key={key} className="parameter">
                        <span className="param-name">
                          {key.replace(/_/g, ' ')}:
                        </span>
                        <span className="param-value">
                          {typeof value === 'number' ? value.toFixed(2) : value}
                        </span>
                      </div>
                    ))
                  }
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default PredictionHistory;