import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[ui] uncaught error', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="static-page error-boundary" role="alert">
        <h1>Something went wrong.</h1>
        <p>
          This page hit an unexpected error. Reloading usually fixes it, or head back home and try
          again.
        </p>
        <div className="static-actions">
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
            Reload
          </button>
          <a className="btn-ghost" href="/">
            Back home
          </a>
        </div>
      </div>
    );
  }
}
