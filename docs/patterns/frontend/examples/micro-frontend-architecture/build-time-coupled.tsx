// ── Before: Build-time coupled ──────────────────────────
// The shell imports the remote directly. A bug in
// RecommendationPanel breaks the entire page, and the
// shell cannot deploy without the remote's exact version
// being present at build time.

function RecommendationPanel({ productId }: { productId: string }) {
  // Simulates a remote that throws on a bad response shape
  const items = null as unknown as string[];
  return (
    <ul style={panelStyle}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function ProductDetails({ productId }: { productId: string }) {
  return <h3 style={titleStyle}>Product #{productId}</h3>;
}

export default function App() {
  return (
    <div style={appStyle}>
      <ProductDetails productId="sku-42" />
      {/* No isolation: RecommendationPanel's crash unmounts everything */}
      <RecommendationPanel productId="sku-42" />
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
