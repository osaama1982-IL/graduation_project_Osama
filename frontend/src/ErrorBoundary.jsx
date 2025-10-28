import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError() {
    // Update state so the next render will show the fallback UI
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // You can also log the error to an error reporting service
    console.error('Error caught by boundary:', error, errorInfo);
    this.setState({
      error: error,
      errorInfo: errorInfo
    });
  }

  render() {
    if (this.state.hasError) {
      // You can render any custom fallback UI
      return (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          background: 'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)'
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '40px',
            borderRadius: '16px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
            textAlign: 'center',
            maxWidth: '500px'
          }}>
            <h2 style={{ color: '#ef4444', marginBottom: '20px' }}>
              🚨 Something went wrong
            </h2>
            <p style={{ color: '#64748b', marginBottom: '20px' }}>
              The application encountered an error. Please try refreshing the page.
            </p>
            
            {import.meta.env.DEV && (
              <details style={{ textAlign: 'left', marginTop: '20px' }}>
                <summary style={{ cursor: 'pointer', color: '#6b7280' }}>
                  Error Details (Development Mode)
                </summary>
                <div style={{ 
                  background: '#f8fafc', 
                  padding: '10px', 
                  borderRadius: '4px', 
                  margin: '10px 0',
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  overflow: 'auto',
                  maxHeight: '200px'
                }}>
                  <strong>Error:</strong> {this.state.error && this.state.error.toString()}
                  <br />
                  <strong>Stack:</strong>
                  <pre style={{ whiteSpace: 'pre-wrap', fontSize: '11px' }}>
                    {this.state.errorInfo?.componentStack ?? 'No stack available.'}
                  </pre>
                </div>
              </details>
            )}
            
            <button
              onClick={() => window.location.reload()}
              style={{
                background: '#8ec5fc',
                color: 'white',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500'
              }}
            >
              🔄 Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;