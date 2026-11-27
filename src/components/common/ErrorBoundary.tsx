import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected application error' };
  }

  componentDidCatch(error: Error) {
    console.error('NatureRoots ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F0] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#252A24]/10 rounded-2xl p-8 text-center shadow-sm">
            <AlertTriangle className="w-10 h-10 text-[#A4774E] mx-auto mb-4" />
            <h1 className="font-display text-2xl font-semibold text-[#252A24] mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#252A24]/70 mb-6 break-words">
              We hit an unexpected issue while rendering this view. Please reload to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#245C3A] text-white text-sm font-medium hover:bg-[#1B462C] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
