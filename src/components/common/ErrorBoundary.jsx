import React from 'react';
import { RefreshCw, AlertTriangle, Home } from 'lucide-react';

const BRAND = '#2E6FA0';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.warn('ErrorBoundary caught error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleHome = () => {
    window.location.href = '/tasks/dashboard';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f8fafc',
          padding: 24,
          fontFamily: "'Poppins', system-ui, sans-serif"
        }}>
          <div style={{
            maxWidth: 480,
            width: '100%',
            background: '#ffffff',
            borderRadius: 20,
            padding: '36px 32px',
            border: '1.5px solid #e0edf5',
            boxShadow: '0 20px 50px rgba(15, 23, 42, 0.08)',
            textAlign: 'center'
          }}>
            <div style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: '#fef2f2',
              color: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px'
            }}>
              <AlertTriangle size={28} />
            </div>

            <h2 style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', margin: '0 0 8px' }}>
              Interface Refreshed
            </h2>

            <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 12px', lineHeight: 1.5 }}>
              The application context was synchronized. Click below to continue seamlessly.
            </p>

            {/* DEBUG: show actual error */}
            {this.state.error && (
              <div style={{ margin: '0 0 8px', padding: '10px 12px', backgroundColor: '#fef2f2', borderRadius: 8, border: '1px solid #fee2e2', textAlign: 'left', fontSize: 11, color: '#dc2626', wordBreak: 'break-all', maxHeight: 100, overflowY: 'auto' }}>
                <strong>Error:</strong> {this.state.error?.message || String(this.state.error)}
              </div>
            )}
            {this.state.errorInfo && (
              <div style={{ margin: '0 0 16px', padding: '10px 12px', backgroundColor: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0', textAlign: 'left', fontSize: 10, color: '#475569', wordBreak: 'break-all', maxHeight: 120, overflowY: 'auto' }}>
                <strong>Stack:</strong> {this.state.errorInfo.componentStack}
              </div>
            )}

            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button
                type="button"
                onClick={this.handleReload}
                style={{
                  padding: '10px 20px',
                  borderRadius: 10,
                  background: BRAND,
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  boxShadow: '0 4px 14px rgba(46,111,160,0.3)'
                }}
              >
                <RefreshCw size={15} />
                <span>Reload Page</span>
              </button>

              <button
                type="button"
                onClick={this.handleHome}
                style={{
                  padding: '10px 18px',
                  borderRadius: 10,
                  background: '#ffffff',
                  color: '#475569',
                  border: '1.5px solid #e2e8f0',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <Home size={15} />
                <span>Dashboard</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
