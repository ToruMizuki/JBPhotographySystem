import { Component } from "react";

// Shows a plain message instead of a blank page. Error details stay out of the UI.
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto max-w-[680px] px-7 py-16">
        <h1 className="mb-3 text-[42px] leading-none font-bold">Something broke</h1>
        <p className="mb-5 text-lg">The page hit an unexpected problem. Reloading usually fixes it.</p>
        <button
          type="button"
          onClick={() => window.location.assign("/")}
          className="cursor-pointer rounded-full bg-ink px-6 py-3 font-bold text-cream"
        >
          Back to the home page
        </button>
      </main>
    );
  }
}
