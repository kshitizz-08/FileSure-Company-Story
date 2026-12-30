import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './Button.jsx';

/**
 * Top-level React ErrorBoundary preventing unhandled UI/browser runtime exceptions
 * from producing a blank screen.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : 'Unexpected application error.',
    };
  }

  handleRecover = () => {
    this.setState({ hasError: false, errorMessage: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] p-6">
          <div className="fs-card max-w-lg border-red-200 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <span className="rounded-lg bg-red-50 p-2 text-red-700 shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h1 className="font-display text-base font-bold text-[#0B1F3A]">
                  Unable to Render View Safely
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {this.state.errorMessage}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              <Button variant="primary" size="sm" onClick={this.handleRecover}>
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Try Recovering View</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => window.location.reload()}
              >
                Reload Application
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
