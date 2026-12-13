import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Qazaqsha ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-700">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="text-lg font-bold text-[#0F2447]">Something went wrong</h1>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              We hit an unexpected issue syncing your session. Refreshing usually resolves this right away.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F2447] text-white text-sm font-semibold hover:bg-[#1E4D8C] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload Qazaqsha</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
