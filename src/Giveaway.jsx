import { useState, useEffect, useRef } from "react";

const ADMIN_PASSWORD = "giveaway2024"; 
const API_URL = "/.netlify/functions/participants";

export default function Giveaway() {
  const [view, setView] = useState("join");
  const [name, setName] = useState("");
  const [submittedName, setSubmittedName] = useState("");
  const [participants, setParticipants] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [adminInput, setAdminInput] = useState("");
  const [adminErr, setAdminErr] = useState("");
  const [winner, setWinner] = useState(null);
  const [picking, setPicking] = useState(false);
  const [flashName, setFlashName] = useState("");
  const intervalRef = useRef(null);

  // Lädt die Daten sicher aus dem permanenten Browser-Speicher
  const loadParticipants = () => {
    const localData = localStorage.getItem("giveaway_participants_v1");
    setParticipants(localData ? JSON.parse(localData) : []);
  };

  useEffect(() => {
    if (view === "admin" || view === "join") loadParticipants();
  }, [view]);

  // Anmeldung verarbeiten & Telegram anpingen
  const handleJoin = async () => {
    const trimmed = name.trim();
    if (!trimmed) { setErr("Bitte gib deinen Namen ein."); return; }
    setBusy(true); setErr("");
    
    try {
      let list = JSON.parse(localStorage.getItem("giveaway_participants_v1") || "[]");
      
      if (list.some(p => p.n.toLowerCase() === trimmed.toLowerCase())) {
        setErr("Dieser Name ist schon dabei! 😊");
        setBusy(false); return;
      }
      
      list.push({ n: trimmed, t: Date.now() });
      localStorage.setItem("giveaway_participants_v1", JSON.stringify(list));

      // Bot über Netlify-Funktion benachrichtigen
      await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "register", name: trimmed })
      });

      setSubmittedName(trimmed); 
      setName(""); 
      setView("done");
    } catch {
      setErr("Speicherfehler – bitte nochmal versuchen.");
    }
    setBusy(false);
  };

  const handleAdminLogin = () => {
    if (adminInput === ADMIN_PASSWORD) { setView("admin"); setAdminErr(""); }
    else setAdminErr("Falsches Passwort.");
  };

  const downloadTxt = () => {
    const header = [
      "GIVEAWAY – TEILNEHMERLISTE",
      "===========================",
      `Exportiert: ${new Date().toLocaleString("de-DE")}`,
      `Gesamt: ${participants.length} Teilnehmer`,
      "",
    ];
    const rows = participants.map((p, i) =>
      `${String(i + 1).padStart(3, " ")}. ${p.n}  [${new Date(p.t).toLocaleString("de-DE")}]`
    );
    const blob = new Blob([[...header, ...rows].join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `teilnehmer_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // /random Gewinner ziehen & Telegram benachrichtigen
  const pickWinner = () => {
    if (!participants.length || picking) return;
    setPicking(true); setWinner(null); setFlashName("");
    let count = 0;
    const total = 22;
    
    intervalRef.current = setInterval(async () => {
      const r = participants[Math.floor(Math.random() * participants.length)];
      setFlashName(r.n);
      count++;
      
      if (count >= total) {
        clearInterval(intervalRef.current);
        const final = participants[Math.floor(Math.random() * participants.length)];
        setWinner(final); 
        setFlashName("");
        setPicking(false);

        // Sendet den Gewinner an deinen Telegram Bot
        try {
          await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "winner_picked", winnerName: final.n })
          });
        } catch (e) {
          console.error(e);
        }
      }
    }, count < 12 ? 80 : 140);
  };

  const clearAll = () => {
    if (!confirm("Wirklich alle Teilnehmer löschen?")) return;
    localStorage.setItem("giveaway_participants_v1", JSON.stringify([]));
    setParticipants([]); 
    setWinner(null);
  };

  const base = {
    minHeight: "100vh", fontFamily: "'Segoe UI', system-ui, sans-serif",
    boxSizing: "border-box", WebkitFontSmoothing: "antialiased",
  };

  if (view === "join") return (
    <div style={{ ...base, background: "#07071a", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px", position: "relative", overflow: "hidden" }}>
      <style>{`
        @keyframes glow { 0%,100%{box-shadow:0 6px 32px rgba(124,58,237,.55)} 50%{box-shadow:0 6px 52px rgba(219,39,119,.7)} }
        @keyframes rise { from{opacity:0;transform:translateY(28px)} to{opacity:1;transform:translateY(0)} }
        @keyframes bgPulse { 0%,100%{opacity:.25} 50%{opacity:.45} }
        .glow-btn{animation:glow 3s ease-in-out infinite}
        .rise{animation:rise .5s cubic-bezier(.22,1,.36,1) both}
        .ji:focus{border-color:#7c3aed!important;outline:none}
      `}</style>
      <div style={{ position: "absolute", top: "15%", left: "50%", transform: "translateX(-50%)", width: "520px", height: "320px", background: "radial-gradient(ellipse, rgba(124,58,237,.28) 0%, transparent 70%)", animation: "bgPulse 4s ease-in-out infinite", pointerEvents: "none" }} />
      <div className="rise" style={{ background: "rgba(255,255,255,.04)", backdropFilter: "blur(24px)", border: "1px solid rgba(255,255,255,.1)", borderRadius: "28px", padding: "52px 40px", width: "100%", maxWidth: "420px", textAlign: "center", position: "relative", zIndex: 1, boxShadow: "0 32px 80px rgba(0,0,0,.6)" }}>
        <div style={{ fontSize: "52px", marginBottom: "14px" }}>🎁</div>
        <h1 style={{ color: "#f8fafc", fontSize: "36px", fontWeight: 900, margin: "0 0 10px", letterSpacing: "-1.5px" }}>Giveaway</h1>
        <p style={{ color: "rgba(248,250,252,.42)", fontSize: "15px", lineHeight: 1.65, margin: "0 0 36px" }}>Trage deinen Namen ein und nimm kostenlos teil. Ein Gewinner wird zufällig ausgelost!</p>
        <input className="ji" type="text" placeholder="Dein Name" value={name} onChange={e => { setName(e.target.value); setErr(""); }} onKeyDown={e => e.key === "Enter" && handleJoin()} style={{ width: "100%", padding: "16px 20px", fontSize: "17px", background: "rgba(255,255,255,.06)", border: `1.5px solid ${err ? "rgba(252,129,129,.6)" : "rgba(255,255,255,.1)"}`, borderRadius: "14px", color: "#f8fafc", marginBottom: "12px" }} />
        {err && <p style={{ color: "#fca5a5", fontSize: "14px", background: "rgba(239,68,68,.1)", borderRadius: "10px", padding: "10px 14px", margin: "0 0 16px" }}>{err}</p>}
        <button className="glow-btn" onClick={handleJoin} disabled={busy} style={{ width: "100%", padding: "18px", fontSize: "18px", fontWeight: 800, background: "linear-gradient(135deg,#7c3aed 0%,#db2777 100%)", color: "white", border: "none", borderRadius: "14px", cursor: "pointer" }}>
          {busy ? "Wird eingetragen…" : "✅  Ja! Ich nehme teil!"}
        </button>
      </div>
      <button onClick={() => setView("adminLogin")} style={{ marginTop: "28px", background: "transparent", border: "none", color: "rgba(255,255,255,.11)", fontSize: "12px", cursor: "pointer" }}>Admin</button>
    </div>
  );

  if (view === "done") return (
    <div style={{ ...base, background: "#07071a", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}>
      <div style={{ background: "rgba(255,255,255,.04)", backdropFilter: "blur(24px)", border: "1px solid rgba(255,255,255,.1)", borderRadius: "28px", padding: "56px 40px", width: "100%", maxWidth: "400px", textAlign: "center" }}>
        <div style={{ fontSize: "60px", marginBottom: "20px" }}>🎉</div>
        <h2 style={{ color: "#f8fafc", fontSize: "30px", fontWeight: 900, margin: "0 0 12px" }}>Du bist dabei!</h2>
        <p style={{ color: "rgba(248,250,252,.5)", fontSize: "16px" }}>Hey <strong style={{ color: "#c4b5fd" }}>{submittedName}</strong>,</p>
        <p style={{ color: "rgba(248,250,252,.42)", fontSize: "15px", margin: "0 0 36px" }}>du wurdest erfolgreich eingetragen. 🍀<br />Viel Glück beim Giveaway!</p>
        <button onClick={() => setView("join")} style={{ padding: "14px 28px", background: "rgba(255,255,255,.07)", color: "white", border: "1px solid rgba(255,255,255,.1)", borderRadius: "12px", cursor: "pointer" }}>← Zurück</button>
      </div>
    </div>
  );

  if (view === "adminLogin") return (
    <div style={{ ...base, background: "#0d0d0d", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}>
      <div style={{ background: "#141414", border: "1px solid #222", borderRadius: "20px", padding: "40px 32px", width: "100%", maxWidth: "360px", textAlign: "center" }}>
        <h2 style={{ color: "#f8fafc", margin: "0 0 24px", fontWeight: 800 }}>Admin-Bereich</h2>
        <input type="password" placeholder="Passwort" value={adminInput} onChange={e => { setAdminInput(e.target.value); setAdminErr(""); }} onKeyDown={e => e.key === "Enter" && handleAdminLogin()} style={{ width: "100%", padding: "14px 16px", background: "#0d0d0d", border: `1px solid ${adminErr ? "red" : "#2a2a2a"}`, borderRadius: "12px", color: "white", marginBottom: "12px" }} />
        {adminErr && <p style={{ color: "#fca5a5", fontSize: "13px" }}>{adminErr}</p>}
        <button onClick={handleAdminLogin} style={{ width: "100%", padding: "14px", background: "#7c3aed", color: "white", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: 700 }}>Einloggen</button>
      </div>
    </div>
  );

  return (
    <div style={{ ...base, background: "#0d0d0d", padding: "24px 20px 48px" }}>
      <div style={{ maxWidth: "640px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
          <h1 style={{ color: "#f8fafc", margin: 0, fontSize: "22px" }}>🎁 Admin Panel</h1>
          <button onClick={() => { setView("join"); setWinner(null); }} style={{ background: "#1a1a1a", color: "#888", border: "1px solid #2a2a2a", borderRadius: "10px", padding: "8px 16px", cursor: "pointer" }}>← Zurück</button>
        </div>
        <div style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)", borderRadius: "20px", padding: "28px 32px", marginBottom: "16px" }}>
          <p style={{ color: "white", opacity: 0.6, margin: 0 }}>Teilnehmer gesamt</p>
          <p style={{ color: "white", fontSize: "56px", fontWeight: 900, margin: 0 }}>{participants.length}</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
          <button onClick={downloadTxt} disabled={!participants.length} style={{ padding: "18px 12px", background: "#1a1a1a", color: "white", borderRadius: "14px" }}>📥 TXT herunterladen</button>
          <button onClick={pickWinner} disabled={!participants.length || picking} style={{ padding: "18px 12px", background: "linear-gradient(135deg,#f59e0b,#f97316)", color: "white", border: "none", borderRadius: "14px" }}>{picking ? "🎲 Ziehe…" : "🎲 Gewinner ziehen"}</button>
        </div>
        {picking && flashName && <div style={{ background: "#1a1a1a", padding: "24px", textAlign: "center", color: "white" }}>{flashName}</div>}
        {!picking && winner && <div style={{ background: "linear-gradient(135deg,#f59e0b,#f97316)", borderRadius: "20px", padding: "28px", textAlign: "center", color: "black", fontWeight: 700 }}>🏆 Gewinner: {winner.n}</div>}
        
        <div style={{ background: "#141414", border: "1px solid #222", borderRadius: "20px", overflow: "hidden", marginBottom: "12px" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #1f1f1f", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ color: "#f8fafc", margin: 0, fontWeight: 700, fontSize: "15px" }}>Teilnehmerliste</h3>
          </div>
          {participants.length === 0 ? (
            <p style={{ color: "#444", padding: "36px", textAlign: "center", margin: 0 }}>Noch keine Teilnehmer.</p>
          ) : (
            <div style={{ maxHeight: "380px", overflowY: "auto" }}>
              {participants.map((p, i) => (
                <div key={i} style={{ padding: "14px 20px", borderBottom: "1px solid #1a1a1a", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ color: "#f8fafc" }}>{p.n}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <button onClick={clearAll} style={{ width: "100%", padding: "14px", background: "transparent", color: "#ef4444", border: "1px solid rgba(239,68,68,.2)", borderRadius: "12px", marginTop: "12px" }}>🗑️ Alle löschen</button>
      </div>
    </div>
  );
}
