import { useState, useEffect } from "react";

const API = "http://localhost:5001";

const SENTIMENT_CONFIG = {
  positive: { color: "#00ff88", bg: "#001a0d", emoji: "↑", label: "POSITIVE" },
  negative: { color: "#ff3d5a", bg: "#1a000a", emoji: "↓", label: "NEGATIVE" },
  neutral:  { color: "#a0aec0", bg: "#0d0f14", emoji: "→", label: "NEUTRAL"  },
  mixed:    { color: "#f6c90e", bg: "#1a1500", emoji: "⟳", label: "MIXED"    },
  unknown:  { color: "#a0aec0", bg: "#0d0f14", emoji: "?", label: "UNKNOWN"  },
};

function ScoreBar({ score }) {
  const pct = ((score + 1) / 2) * 100;
  const color = score > 0.2 ? "#00ff88" : score < -0.2 ? "#ff3d5a" : "#a0aec0";
  return (
    <div style={{ margin: "1rem 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem", fontFamily: "monospace", fontSize: "0.7rem", color: "#64748b" }}>
        <span>-1.0 NEGATIVE</span>
        <span style={{ color, fontWeight: 700 }}>{score > 0 ? "+" : ""}{score.toFixed(3)}</span>
        <span>POSITIVE +1.0</span>
      </div>
      <div style={{ height: "6px", background: "#1e2330", borderRadius: "3px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: "1px", background: "#2d3748" }} />
        <div style={{
          position: "absolute",
          height: "100%",
          width: `${Math.abs(score) * 50}%`,
          left: score >= 0 ? "50%" : `${50 - Math.abs(score) * 50}%`,
          background: color,
          borderRadius: "3px",
          transition: "all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)"
        }} />
      </div>
    </div>
  );
}

function HistoryItem({ item, index }) {
  const cfg = SENTIMENT_CONFIG[item.sentiment] || SENTIMENT_CONFIG.unknown;
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: "0.75rem",
      padding: "0.6rem 0.8rem",
      background: "#11141a", border: "1px solid #1e2330", borderRadius: "8px",
      animation: `fadeIn 0.3s ease ${index * 0.05}s both`
    }}>
      <span style={{ color: cfg.color, fontFamily: "monospace", fontSize: "1rem", minWidth: "20px" }}>{cfg.emoji}</span>
      <span style={{ flex: 1, fontSize: "0.78rem", color: "#94a3b8", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.text}</span>
      <span style={{ color: cfg.color, fontFamily: "monospace", fontSize: "0.7rem", fontWeight: 700 }}>{item.score > 0 ? "+" : ""}{item.score?.toFixed(2)}</span>
    </div>
  );
}

export default function App() {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);
  const [charCount, setCharCount] = useState(0);

  useEffect(() => {
    fetch(`${API}/history`).then(r => r.json()).then(d => setHistory(d.history || [])).catch(() => {});
  }, []);

  const analyze = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch(`${API}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      const data = await res.json();
      if (data.error) { setError(data.error); return; }
      setResult(data);
      setHistory(prev => [{ text: data.text_preview, sentiment: data.sentiment, score: data.score, tx_hash: data.tx_hash }, ...prev.slice(0, 9)]);
    } catch {
      setError("Cannot reach backend. Is sentiment.py running on port 5001?");
    } finally {
      setLoading(false);
    }
  };

  const cfg = result ? (SENTIMENT_CONFIG[result.sentiment] || SENTIMENT_CONFIG.unknown) : null;

  return (
    <div style={{
      minHeight: "100vh", background: "#080a0f", color: "#e2e8f0",
      fontFamily: "'DM Sans', sans-serif",
      backgroundImage: "radial-gradient(ellipse at 20% 50%, rgba(0,255,136,0.03) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(255,61,90,0.03) 0%, transparent 60%)"
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Syne+Mono&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        textarea { resize: none; }
        textarea:focus { outline: none; }
        button:hover { opacity: 0.9; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes reveal { from { opacity:0; transform: translateY(20px); } to { opacity:1; transform: translateY(0); } }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-thumb { background: #1e2330; border-radius: 2px; }
      `}</style>

      {/* Header */}
      <header style={{ borderBottom: "1px solid #1e2330", padding: "1rem 2rem", display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(8,10,15,0.9)", backdropFilter: "blur(12px)", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ width: 36, height: 36, background: "linear-gradient(135deg, #00ff88, #00b4d8)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Syne Mono", fontSize: 13, fontWeight: 700, color: "#080a0f" }}>SA</div>
          <div>
            <div style={{ fontFamily: "Syne Mono", fontSize: "0.95rem", letterSpacing: "0.05em" }}>SentimentAI</div>
            <div style={{ fontSize: "0.6rem", color: "#64748b", letterSpacing: "0.15em", textTransform: "uppercase" }}>On-chain Analyzer · OpenGradient</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontFamily: "Syne Mono", fontSize: "0.65rem", color: "#00ff88", border: "1px solid #00ff88", borderRadius: 100, padding: "0.3rem 0.8rem" }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#00ff88", animation: "pulse 2s infinite" }} />
          BASE SEPOLIA
        </div>
      </header>

      <main style={{ maxWidth: 780, margin: "0 auto", padding: "2rem 1.5rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>

        {/* Input Card */}
        <div style={{ background: "#0d1117", border: "1px solid #1e2330", borderRadius: 16, padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontFamily: "Syne Mono", fontSize: "0.7rem", color: "#64748b", letterSpacing: "0.1em", textTransform: "uppercase" }}>Input Text</span>
            <span style={{ fontFamily: "Syne Mono", fontSize: "0.65rem", color: charCount > 1800 ? "#ff3d5a" : "#64748b" }}>{charCount}/2000</span>
          </div>
          <textarea
            value={text}
            onChange={e => { setText(e.target.value); setCharCount(e.target.value.length); }}
            onKeyDown={e => { if (e.key === "Enter" && e.metaKey) analyze(); }}
            placeholder="Paste a tweet, news headline, review, or any text to analyze its sentiment on-chain..."
            rows={5}
            style={{ background: "#080a0f", border: "1px solid #1e2330", borderRadius: 10, color: "#e2e8f0", fontFamily: "'DM Sans', sans-serif", fontSize: "0.9rem", lineHeight: 1.6, padding: "0.85rem 1rem", width: "100%", transition: "border-color 0.2s" }}
            onFocus={e => e.target.style.borderColor = "#00ff88"}
            onBlur={e => e.target.style.borderColor = "#1e2330"}
          />

          {/* Quick examples */}
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {["This product is amazing! 🚀", "Terrible experience, would not recommend.", "The market is showing mixed signals today."].map(ex => (
              <button key={ex} onClick={() => { setText(ex); setCharCount(ex.length); }} style={{ fontFamily: "Syne Mono", fontSize: "0.6rem", padding: "0.3rem 0.7rem", background: "transparent", border: "1px solid #1e2330", borderRadius: 6, color: "#64748b", cursor: "pointer", transition: "all 0.2s" }}
                onMouseOver={e => { e.target.style.borderColor = "#00ff88"; e.target.style.color = "#00ff88"; }}
                onMouseOut={e => { e.target.style.borderColor = "#1e2330"; e.target.style.color = "#64748b"; }}>
                {ex.slice(0, 28)}...
              </button>
            ))}
          </div>

          <button onClick={analyze} disabled={loading || !text.trim()} style={{ fontFamily: "Syne Mono", fontSize: "0.8rem", letterSpacing: "0.08em", padding: "0.85rem", background: loading ? "#1e2330" : "linear-gradient(135deg, #00ff88, #00b4d8)", color: loading ? "#64748b" : "#080a0f", border: "none", borderRadius: 10, cursor: loading ? "not-allowed" : "pointer", fontWeight: 700, transition: "all 0.2s", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
            {loading ? (
              <>
                <div style={{ width: 14, height: 14, border: "2px solid #64748b", borderTopColor: "#00ff88", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
                ANALYZING ON-CHAIN...
              </>
            ) : "ANALYZE SENTIMENT →"}
          </button>
        </div>

        {/* Error */}
        {error && (
          <div style={{ background: "rgba(255,61,90,0.08)", border: "1px solid rgba(255,61,90,0.3)", borderRadius: 10, padding: "0.85rem 1rem", color: "#ff3d5a", fontSize: "0.85rem" }}>
            ⚠️ {error}
          </div>
        )}

        {/* Result Card */}
        {result && cfg && (
          <div style={{ background: cfg.bg, border: `1px solid ${cfg.color}33`, borderRadius: 16, padding: "1.5rem", animation: "reveal 0.4s ease" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                <div style={{ fontSize: "2.5rem", lineHeight: 1 }}>{cfg.emoji}</div>
                <div>
                  <div style={{ fontFamily: "Syne Mono", fontSize: "1.5rem", color: cfg.color, letterSpacing: "0.05em" }}>{cfg.label}</div>
                  <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.2rem" }}>Confidence: {((result.confidence || 0) * 100).toFixed(0)}%</div>
                </div>
              </div>
              {result.tx_hash && result.tx_hash !== "external" && (
                <a href={result.explorer_url} target="_blank" rel="noreferrer" style={{ fontFamily: "Syne Mono", fontSize: "0.6rem", color: cfg.color, textDecoration: "none", border: `1px solid ${cfg.color}44`, borderRadius: 6, padding: "0.3rem 0.6rem", opacity: 0.8 }}>
                  🔗 ON-CHAIN
                </a>
              )}
            </div>

            <ScoreBar score={result.score} />

            {result.summary && (
              <div style={{ fontSize: "0.88rem", color: "#94a3b8", lineHeight: 1.6, padding: "0.75rem", background: "rgba(255,255,255,0.03)", borderRadius: 8, marginTop: "0.75rem" }}>
                {result.summary}
              </div>
            )}

            {result.emotions && result.emotions.length > 0 && (
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "1rem" }}>
                {result.emotions.map(em => (
                  <span key={em} style={{ fontFamily: "Syne Mono", fontSize: "0.65rem", padding: "0.3rem 0.7rem", background: `${cfg.color}15`, border: `1px solid ${cfg.color}33`, borderRadius: 100, color: cfg.color, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    {em}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* History */}
        {history.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <div style={{ fontFamily: "Syne Mono", fontSize: "0.65rem", color: "#64748b", letterSpacing: "0.12em", textTransform: "uppercase" }}>Recent Analyses</div>
            {history.map((item, i) => <HistoryItem key={i} item={item} index={i} />)}
          </div>
        )}
      </main>

      <footer style={{ textAlign: "center", padding: "1.5rem", fontSize: "0.65rem", color: "#475569", borderTop: "1px solid #1e2330", fontFamily: "Syne Mono", letterSpacing: "0.08em" }}>
        POWERED BY <a href="https://opengradient.ai" target="_blank" rel="noreferrer" style={{ color: "#00ff88", textDecoration: "none" }}>OPENGRADIENT</a> · VERIFIABLE TEE INFERENCE · BASE SEPOLIA
      </footer>
    </div>
  );
}
