import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

interface ViewErrorBoundaryProps {
  resetKey: string;
  onReturnHome: () => void;
  children: ReactNode;
}

interface ViewErrorBoundaryState {
  hasError: boolean;
  needsFullReload: boolean;
}

export class ViewErrorBoundary extends Component<ViewErrorBoundaryProps, ViewErrorBoundaryState> {
  state: ViewErrorBoundaryState = { hasError: false, needsFullReload: false };

  static getDerivedStateFromError(error: Error): ViewErrorBoundaryState {
    const msg = String(error?.message || '');
    const needsFullReload =
      msg.includes("reading 'useState'") ||
      msg.includes("reading 'useEffect'") ||
      msg.includes("reading 'useContext'") ||
      msg.includes("reading 'useRef'") ||
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Loading chunk');
    return { hasError: true, needsFullReload };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('View render error:', error, info);
  }

  componentDidUpdate(prevProps: ViewErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, needsFullReload: false });
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <section
        role="alert"
        className="max-w-xl mx-auto my-12 rounded-2xl bg-[#F5F5F0] border border-[#9B7845]/45 p-8 text-center space-y-5"
      >
        <div className="w-12 h-12 rounded-xl bg-[#173F35] text-[#E7D8BE] flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-[#102922] font-display">
            {this.state.needsFullReload
              ? 'App updated — please refresh'
              : 'Something interrupted this view'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {this.state.needsFullReload
              ? 'A newer version of this page was loaded. Refresh once to sync everything cleanly — your learning progress is safe.'
              : 'Your saved learning progress is safe. Reload this view to try again or return to the Qazaqsha home page.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (this.state.needsFullReload) {
                window.location.reload();
              } else {
                this.setState({ hasError: false, needsFullReload: false });
              }
            }}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#173F35] hover:bg-[#102922] text-[#F5F5F0] text-xs font-semibold cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{this.state.needsFullReload ? 'Refresh App' : 'Reload View'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, needsFullReload: false });
              this.props.onReturnHome();
            }}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-white border border-[#9B7845]/40 hover:bg-[#E7D8BE]/25 text-[#173F35] text-xs font-semibold cursor-pointer transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Return Home</span>
          </button>
        </div>
      </section>
    );
  }
}

export function ViewLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading view"
      className="py-6 space-y-6 animate-pulse"
    >
      <div className="space-y-3 max-w-2xl">
        <div className="h-3.5 w-32 rounded bg-[#173F35]/10" />
        <div className="h-9 w-3/4 rounded-lg bg-[#173F35]/12" />
        <div className="h-4 w-full rounded bg-slate-200/80" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-40 rounded-2xl bg-[#F5F5F0] border border-[#E2DDD0]" />
        <div className="h-40 rounded-2xl bg-[#F5F5F0] border border-[#E2DDD0]" />
        <div className="h-40 rounded-2xl bg-[#F5F5F0] border border-[#E2DDD0]" />
      </div>
      <span className="sr-only">Loading Qazaqsha content...</span>
    </div>
  );
}
