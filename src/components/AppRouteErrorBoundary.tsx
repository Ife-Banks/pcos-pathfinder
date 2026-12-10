import React from "react";

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

export default class AppRouteErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Route render failed:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-[100dvh] bg-gray-50 flex items-center justify-center p-6">
          <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm">
            <h1 className="text-lg font-semibold text-gray-900">This screen couldn’t load</h1>
            <p className="mt-2 text-sm text-gray-600">
              Reload the screen to try again. If the problem continues, return to the previous screen.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 min-h-11 rounded-xl bg-teal-700 px-5 text-sm font-medium text-white hover:bg-teal-800"
            >
              Reload screen
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
