// ── After: Runtime composed ─────────────────────────────
// The shell resolves the remote from a runtime registry
// (standing in for Module Federation's remoteEntry.js) and
// wraps it in an error boundary. The remote can crash,
// change, or redeploy without touching the shell.

import { Component, Suspense, useEffect, useState } from "react";

class ErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

// Broken remote — throws just like the coupled example,
// but isolated behind the boundary below.
function RecommendationPanel({ productId }: { productId: string }) {
  const items = null as unknown as string[];
  return (
    <ul style={panelStyle}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

// Runtime registry — a stand-in for resolving remoteEntry.js
// from a manifest URL rather than a build-time import.
const remoteRegistry: Record<string, React.ComponentType<any>> = {
  recommendations: RecommendationPanel,
};

function useRemote(name: string) {
  const [Remote, setRemote] = useState<React.ComponentType<any> | null>(null);
  useEffect(() => {
    // In production this resolves remoteEntry.js over the network;
    // here it resolves synchronously from the in-memory registry.
    setRemote(() => remoteRegistry[name]);
  }, [name]);
  return Remote;
}

function ProductDetails({ productId }: { productId: string }) {
  return <h3 style={titleStyle}>Product #{productId}</h3>;
}

function RemoteSlot({ name, productId }: { name: string; productId: string }) {
  const Remote = useRemote(name);
  if (!Remote) return <p style={skeletonStyle}>Loading remote…</p>;
  return (
    <ErrorBoundary fallback={<p style={fallbackStyle}>Recommendations unavailable</p>}>
      <Suspense fallback={<p style={skeletonStyle}>Loading remote…</p>}>
        <Remote productId={productId} />
      </Suspense>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <div style={appStyle}>
      <ProductDetails productId="sku-42" />
      {/* Isolated: a crash here degrades gracefully, page stays up */}
      <RemoteSlot name="recommendations" productId="sku-42" />
    </div>
  );
}

const appStyle: React.CSSProperties = {
  background: "#0a0e1a",
  color: "#e8dcb8",
  padding: "20px",
  minHeight: "100vh",
  fontFamily: "system-ui, sans-serif",
};

const titleStyle: React.CSSProperties = {
  fontSize: "16px",
  fontWeight: 600,
  marginBottom: "12px",
};

const panelStyle: React.CSSProperties = {
  border: "0.5px solid rgba(212,177,94,0.35)",
  padding: "12px",
  listStyle: "none",
};

const fallbackStyle: React.CSSProperties = {
  border: "0.5px solid rgba(212,177,94,0.35)",
  padding: "12px",
  color: "#a39570",
  fontStyle: "italic",
};

const skeletonStyle: React.CSSProperties = {
  color: "#5a4f33",
  fontStyle: "italic",
};
