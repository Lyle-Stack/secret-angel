import { Component } from "react";
import type { ReactNode } from "react";

import { codeOf, messageOf } from "../lib/errors";
import { CenteredCard } from "./layout";
import { Button } from "./ui/button";

interface Props {
  children: ReactNode;
  /** Forgets the token. What is around this then shows the login. */
  onSignedOut?: () => void;
}

/**
 * A refused query throws while rendering, and lands here. The one place that
 * turns "signed out" into the login page.
 */
export class SessionBoundary extends Component<Props, { error: unknown }> {
  constructor(props: Props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  override componentDidCatch(error: unknown) {
    if (codeOf(error) === "signed-out") {
      this.props.onSignedOut?.();
    }
  }

  override render() {
    const { error } = this.state;
    return error === null ? (
      this.props.children
    ) : (
      <CenteredCard title={messageOf(error)}>
        <Button onClick={() => window.location.reload()}>重新載入</Button>
      </CenteredCard>
    );
  }
}
