"use client";
import { Component, type ReactNode } from "react";
import { Button, EmptyState, Icon } from "@anish-thapa4/forma";

type Props = { children: ReactNode; label: string; recovery?: ReactNode };

/** Isolate rendering failures and let the user retry without reloading browser storage. */
export default class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  /** Replace a broken subtree with recovery controls on the next render. */
  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    if (this.state.failed) return <section role="alert" className="panel m-auto">
      <EmptyState title={this.props.label + " could not be displayed"}
        icon={<Icon name="lucide:triangle-exclamation-point" size={24} />}
        action={<Button variant="primary" onClick={() => this.setState({ failed: false })}>Try again</Button>}>
        Try again without reloading. Export any unsaved work before refreshing.
      </EmptyState>
      {this.props.recovery}
    </section>;
    return this.props.children;
  }
}
