import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ELZORIA ErrorBoundary caught error:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#062B22] text-[#FAF6EC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#0B4A3A]/70 border border-[#D4AF37]/40 rounded-sm p-8 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-sm bg-[#A61E22]/20 border border-[#A61E22]/50 text-[#FAF6EC] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6 text-[#D4AF37]" />
            </div>
            <h1 className="font-serif-luxury text-2xl font-semibold text-[#FAF6EC]">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm text-[#FAF6EC]/80 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-6 inline-flex items-center gap-2 px-6 py-3 bg-gold-gradient text-[#062B22] text-xs font-bold uppercase tracking-[0.16em] rounded-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Return to Storefront</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
