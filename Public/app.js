// Main App Component
const App = () => {
  const [file, setFile] = React.useState(null);
  const [fileName, setFileName] = React.useState("");
  const [weeks, setWeeks] = React.useState(12);
  const [isDragging, setIsDragging] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [predictions, setPredictions] = React.useState(null);
  const fileInputRef = React.useRef(null);
  const [csvText, setCsvText] = React.useState("");

  const handleFileDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === "text/csv" || droppedFile.name.endsWith('.csv')) {
        setFile(droppedFile);
        setFileName(droppedFile.name);
        extractCsvText(droppedFile);
      } else {
        alert("Please upload a CSV file");
      }
    }
  };
  
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type === "text/csv" || selectedFile.name.endsWith('.csv')) {
        setFile(selectedFile);
        setFileName(selectedFile.name);
        extractCsvText(selectedFile);
      } else {
        alert("Please upload a CSV file");
      }
    }
  };
  
  const handleWeekChange = (e) => {
    const value = parseInt(e.target.value) || 0;
    setWeeks(value);
  };
  
  const extractCsvText = (csvFile) => {
    if (!csvFile) return;
    const reader = new FileReader();

    reader.onload = function(event) {
        setCsvText(event.target.result);
    }

    reader.readAsText(csvFile);
  };

  const handlePredict = async () => {
    if (!file || weeks <= 0) {
      return;
    }
    
    setLoading(true);
    setProgress(0);
    setPredictions(null);
    
    try {
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 95) {
            clearInterval(interval);
            return 95;
          }
          return prev + 5;
        });
      }, 200);
      
      // Prepare the payload with JSON data
      setProgress(40);
      const payload = {
        data: csvText,
        periods: weeks
      };
      
      // Send to backend API
      setProgress(60);
      console.log(csvText);
      const response = await fetch('http://127.0.0.1:8000/forecast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) {
        throw new Error(`API error: ${response.statusText}`);
      }
      
      setProgress(80);
      const result = await response.json();
      
      // Format the predictions for display
      const formattedPredictions = result.predictions.map((item, index) => ({
        week: index + 1,
        balance: item
      }));
      
      setProgress(100);
      setPredictions(formattedPredictions);
      
      // Wait a bit to show 100% progress
      await new Promise(resolve => setTimeout(resolve, 500));
      clearInterval(interval);
    } catch (error) {
      console.error("Error making prediction:", error);
      alert("There was an error processing your request. Please try again.");
      setProgress(0);
    } finally {
      setLoading(false);
    }
  };
  
  const handleDownloadCSV = () => {
    if (!predictions || predictions.length === 0) return;
    
    // Create CSV content
    const csvContent = [
      "Week,Predicted Balance",
      ...predictions.map(row => `${row.week},${row.balance.toFixed(2)}`)
    ].join("\n");
    
    // Create download link
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("href", url);
    a.setAttribute("download", "predicted_balances.csv");
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };
  
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  return (
    <div className="container app-container">
      <h1 className="app-title">Balance Predictor</h1>
      
      {/* File Upload Area */}
      <div 
        className={`drop-zone ${isDragging ? 'drop-zone-active' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={handleFileDrop}
        onClick={() => fileInputRef.current.click()}
      >
        <i className="fas fa-cloud-upload-alt drop-zone-icon"></i>
        <h3>Drop your CSV file here</h3>
        <p>or click to browse</p>
        <p>The larger the file, the better the prediction</p>
        {fileName && <div className="mt-3 text-success">File selected: {fileName}</div>}
        <input 
          type="file" 
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".csv"
          style={{ display: 'none' }}
        />
      </div>
      
      {/* Weeks Input */}
      <div className="form-group months-input">
        <label htmlFor="weeks" className="form-label">Weeks to Predict:</label>
        <input
          type="number"
          className="form-control"
          id="weeks"
          value={weeks}
          onChange={handleWeekChange}
          min="1"
          max="120"
        />
      </div>
      
      {/* Predict Button */}
      <div className="text-center">
        <button 
          className="btn predict-btn"
          disabled={!file || weeks <= 0}
          onClick={handlePredict}
        >
          <i className="fas fa-chart-line me-2"></i>
          Predict Balances
        </button>
      </div>
      
      {/* Results Table */}
      {predictions && predictions.length > 0 && (
        <React.Fragment>
          <div className="results-table">
            <table className="table table-striped table-hover">
              <thead>
                <tr>
                  <th>Week</th>
                  <th>Predicted Balance</th>
                </tr>
              </thead>
              <tbody>
                {predictions.map(row => (
                  <tr key={row.week}>
                    <td>Week {row.week}</td>
                    <td>{formatCurrency(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Download Button */}
          <div className="text-center">
            <button 
              className="btn download-btn"
              onClick={handleDownloadCSV}
            >
              <i className="fas fa-download me-2"></i>
              Download CSV
            </button>
          </div>
        </React.Fragment>
      )}
      
      {/* Loading Overlay */}
      {loading && (
        <div className="loading-overlay">
          <div className="spinner-container">
            <div className="spinner"></div>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }}></div>
          </div>
          <div className="progress-text">{progress}% Complete</div>
        </div>
      )}
    </div>
  );
};

// Render the App
ReactDOM.render(<App />, document.getElementById('root'));