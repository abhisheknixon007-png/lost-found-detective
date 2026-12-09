import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen bg-[#0B0710] text-[#F7F4FB] flex items-center justify-center p-6"
        >
          <div className="detective-card max-w-md w-full p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/30 text-rose-300 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="font-display-italic text-2xl">Something went wrong</h1>
            <p className="text-sm text-[#B8ADC7] leading-relaxed">
              An unexpected display error occurred. Your saved cases remain intact in local storage.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="gradient-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reload Interface</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
