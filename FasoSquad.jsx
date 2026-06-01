import { useState, useEffect, useRef } from "react";

// ─── PALETTE & TOKENS ────────────────────────────────────────────────────────
const C = {
  bg: "#080A0C",
  surface: "#0F1318",
  card: "#141920",
  border: "#1E2730",
  red: "#E8192C",
  redDim: "#9B1120",
  yellow: "#FFD700",
  yellowDim: "#A88B00",
  text: "#F0F2F5",
  muted: "#6B7A8D",
  subtle: "#3A4556",
  green: "#00E676",
  orange: "#FF6B35",
};

const RANKS = ["Bronze","Argent","Or","Platine","Diamant","Héroïque"];
const ROLES = ["Sniper","Rusher","Support","All-Round"];

// ─── GLOBAL STYLES ────────────────────────────────────────────────────────────
const globalCSS = `
  @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;600;700&family=Orbitron:wght@700;900&family=Inter:wght@400;500;600&display=swap');

  * { margin:0; padding:0; box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
  html,body,#root { height:100%; background:${C.bg}; }

  ::-webkit-scrollbar { width:3px; }
  ::-webkit-scrollbar-thumb { background:${C.redDim}; border-radius:2px; }

  @keyframes fadeIn { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
  @keyframes logoZoom { 0%{opacity:0;transform:scale(0.6)} 60%{opacity:1;transform:scale(1.08)} 100%{opacity:1;transform:scale(1)} }
  @keyframes textSlide { from{opacity:0;letter-spacing:0.4em} to{opacity:1;letter-spacing:0.12em} }
  @keyframes pulse { 0%,100%{box-shadow:0 0 0 0 ${C.red}44} 50%{box-shadow:0 0 0 10px ${C.red}00} }
  @keyframes shimmer { from{background-position:-200% center} to{background-position:200% center} }
  @keyframes scanline { 0%{top:-10%} 100%{top:110%} }
  @keyframes spark { 0%{opacity:1;transform:translateY(0) scale(1)} 100%{opacity:0;transform:translateY(-40px) scale(0)} }
  @keyframes borderGlow { 0%,100%{border-color:${C.red}88} 50%{border-color:${C.yellow}88} }
  @keyframes slideIn { from{transform:translateX(100%);opacity:0} to{transform:translateX(0);opacity:1} }
  @keyframes notifDrop { from{transform:translateY(-20px);opacity:0} to{transform:translateY(0);opacity:1} }

  .fade-in { animation: fadeIn 0.35s ease forwards; }
  .slide-in { animation: slideIn 0.3s ease forwards; }

  input, select, textarea {
    background: ${C.surface};
    border: 1px solid ${C.border};
    color: ${C.text};
    border-radius: 10px;
    padding: 12px 14px;
    font-family: 'Inter', sans-serif;
    font-size: 14px;
    width: 100%;
    outline: none;
    transition: border-color 0.2s;
    -webkit-appearance: none;
  }
  input:focus, select:focus, textarea:focus {
    border-color: ${C.red};
  }
  select option { background: ${C.surface}; }
  textarea { resize: vertical; min-height: 80px; }
`;

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const inject = (css) => {
  if (document.getElementById("faso-styles")) return;
  const s = document.createElement("style");
  s.id = "faso-styles";
  s.textContent = css;
  document.head.appendChild(s);
};

const scorePlayer = (p) => {
  const rankIdx = RANKS.indexOf(p.rank);
  const rankScore = rankIdx * 15;
  const kdScore = Math.min(parseFloat(p.kd || 0) * 20, 40);
  const lvlScore = Math.min(parseInt(p.level || 0) / 100 * 20, 20);
  return Math.round(rankScore + kdScore + lvlScore);
};

// ─── ATOMS ────────────────────────────────────────────────────────────────────
const Btn = ({ children, onClick, variant = "primary", style = {}, disabled }) => {
  const styles = {
    primary: { background: `linear-gradient(135deg, ${C.red}, ${C.redDim})`, color: "#fff", border: "none" },
    yellow: { background: `linear-gradient(135deg, ${C.yellow}, ${C.yellowDim})`, color: "#000", border: "none" },
    ghost: { background: "transparent", color: C.text, border: `1px solid ${C.border}` },
    danger: { background: "transparent", color: C.red, border: `1px solid ${C.red}` },
    success: { background: `linear-gradient(135deg, ${C.green}CC, #00B85A)`, color: "#000", border: "none" },
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        ...styles[variant],
        borderRadius: 10,
        padding: "13px 20px",
        fontSize: 14,
        fontFamily: "'Rajdhani', sans-serif",
        fontWeight: 700,
        letterSpacing: "0.05em",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        width: "100%",
        transition: "transform 0.1s, opacity 0.2s",
        ...style,
      }}
      onMouseDown={e => !disabled && (e.currentTarget.style.transform = "scale(0.97)")}
      onMouseUp={e => !disabled && (e.currentTarget.style.transform = "scale(1)")}
    >
      {children}
    </button>
  );
};

const Card = ({ children, style = {}, glow }) => (
  <div style={{
    background: C.card,
    border: `1px solid ${glow ? C.red + "66" : C.border}`,
    borderRadius: 14,
    padding: 16,
    boxShadow: glow ? `0 0 20px ${C.red}22` : "none",
    ...style,
  }}>
    {children}
  </div>
);

const Badge = ({ label, color = C.red }) => (
  <span style={{
    background: color + "22",
    color,
    border: `1px solid ${color}55`,
    borderRadius: 6,
    padding: "2px 8px",
    fontSize: 11,
    fontFamily: "'Rajdhani', sans-serif",
    fontWeight: 700,
    letterSpacing: "0.04em",
  }}>{label}</span>
);

const RankBadge = ({ rank }) => {
  const colors = { Bronze:"#CD7F32", Argent:"#C0C0C0", Or:C.yellow, Platine:"#48CAE4", Diamant:"#A78BFA", Héroïque:C.red };
  return <Badge label={rank} color={colors[rank] || C.muted} />;
};

const ScoreBar = ({ score }) => (
  <div style={{ marginTop: 8 }}>
    <div style={{ display:"flex", justifyContent:"space-between", marginBottom: 4 }}>
      <span style={{ fontSize: 11, color: C.muted, fontFamily:"'Inter',sans-serif" }}>Score joueur</span>
      <span style={{ fontSize: 13, color: C.yellow, fontFamily:"'Orbitron',sans-serif", fontWeight: 700 }}>{score}/100</span>
    </div>
    <div style={{ height: 6, background: C.border, borderRadius: 3, overflow:"hidden" }}>
      <div style={{
        height: "100%",
        width: `${Math.min(score, 100)}%`,
        background: `linear-gradient(90deg, ${C.red}, ${C.yellow})`,
        borderRadius: 3,
        transition: "width 0.8s ease",
      }} />
    </div>
  </div>
);

const Avatar = ({ name, size = 44, style = {} }) => {
  const letter = (name || "?")[0].toUpperCase();
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: `linear-gradient(135deg, ${C.red}, ${C.redDim})`,
      display:"flex", alignItems:"center", justifyContent:"center",
      fontFamily:"'Orbitron',sans-serif", fontWeight: 700,
      fontSize: size * 0.38, color:"#fff", flexShrink: 0,
      border: `2px solid ${C.red}55`,
      ...style,
    }}>{letter}</div>
  );
};

const Notif = ({ msg, onClose }) => (
  <div style={{
    position:"fixed", top: 16, left:"50%", transform:"translateX(-50%)",
    background: C.card, border:`1px solid ${C.green}66`,
    borderRadius: 12, padding:"12px 20px", zIndex: 9999,
    color: C.green, fontFamily:"'Rajdhani',sans-serif", fontWeight: 600,
    fontSize: 14, whiteSpace:"nowrap", animation:"notifDrop 0.3s ease",
    boxShadow:`0 4px 24px ${C.green}22`, display:"flex", alignItems:"center", gap: 8,
  }}>
    <span>✓</span> {msg}
    <span onClick={onClose} style={{marginLeft:8, cursor:"pointer", color:C.muted}}>×</span>
  </div>
);

// ─── SPLASH SCREEN ────────────────────────────────────────────────────────────
const Splash = ({ onDone }) => {
  useEffect(() => {
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, []);

  return (
    <div style={{
      position:"fixed", inset:0, background:"#000",
      display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
      zIndex: 10000, overflow:"hidden",
    }}>
      {/* scanline */}
      <div style={{
        position:"absolute", left:0, right:0, height:"2px",
        background:`linear-gradient(90deg, transparent, ${C.red}44, transparent)`,
        animation:"scanline 2.5s linear infinite", pointerEvents:"none",
      }} />

      {/* Grid bg */}
      <div style={{
        position:"absolute", inset:0, opacity:0.04,
        backgroundImage:`linear-gradient(${C.red} 1px, transparent 1px), linear-gradient(90deg, ${C.red} 1px, transparent 1px)`,
        backgroundSize:"40px 40px",
      }} />

      {/* Logo */}
      <div style={{
        animation:"logoZoom 1s cubic-bezier(0.34,1.56,0.64,1) 0.3s both",
        textAlign:"center",
      }}>
        {/* FF-style emblem */}
        <div style={{
          width: 110, height: 110, margin:"0 auto",
          background:`linear-gradient(135deg, ${C.red}, #600010)`,
          clipPath:"polygon(50% 0%,100% 25%,100% 75%,50% 100%,0% 75%,0% 25%)",
          display:"flex", alignItems:"center", justifyContent:"center",
          position:"relative", boxShadow:`0 0 60px ${C.red}88`,
        }}>
          <span style={{ fontSize: 52, lineHeight:1 }}>🔥</span>
        </div>
      </div>

      {/* Title */}
      <div style={{ animation:"textSlide 0.8s ease 1.1s both", marginTop: 28, textAlign:"center" }}>
        <div style={{
          fontFamily:"'Orbitron',sans-serif", fontSize: 34, fontWeight: 900,
          color:"#fff", letterSpacing:"0.12em", lineHeight:1,
        }}>
          FASO
          <span style={{ color: C.red }}> SQUAD</span>
        </div>
        <div style={{
          fontFamily:"'Rajdhani',sans-serif", fontSize: 13, color: C.muted,
          letterSpacing:"0.3em", marginTop: 6, animation:"fadeIn 0.6s ease 1.8s both", opacity:0,
        }}>FREE FIRE • GUILDE ÉLITE</div>
      </div>

      {/* Loading bar */}
      <div style={{
        position:"absolute", bottom: 60, left:"20%", right:"20%",
        animation:"fadeIn 0.4s ease 1.8s both", opacity:0,
      }}>
        <div style={{ height: 2, background: C.border, borderRadius: 1, overflow:"hidden" }}>
          <div style={{
            height:"100%",
            background:`linear-gradient(90deg, ${C.red}, ${C.yellow})`,
            animation:"shimmer 1.5s ease 1.8s forwards",
            backgroundSize:"200% 100%",
            width:"100%",
          }} />
        </div>
        <div style={{
          textAlign:"center", marginTop: 10,
          fontFamily:"'Rajdhani',sans-serif", fontSize:11,
          color:C.muted, letterSpacing:"0.2em",
        }}>INITIALISATION...</div>
      </div>
    </div>
  );
};

// ─── BOTTOM NAV ───────────────────────────────────────────────────────────────
const BottomNav = ({ tab, setTab, isAdmin }) => {
  const items = [
    { id:"home", icon:"🏠", label:"Accueil" },
    { id:"apply", icon:"📝", label:"Postuler" },
    { id:"chat", icon:"💬", label:"Chat" },
    { id:"profile", icon:"👤", label:"Profil" },
    ...(isAdmin ? [{ id:"admin", icon:"⚙️", label:"Admin" }] : []),
  ];
  return (
    <nav style={{
      position:"fixed", bottom:0, left:0, right:0,
      background: C.surface,
      borderTop:`1px solid ${C.border}`,
      display:"flex", alignItems:"center",
      padding:"8px 0 env(safe-area-inset-bottom)",
      zIndex: 100,
    }}>
      {items.map(it => (
        <button key={it.id} onClick={() => setTab(it.id)} style={{
          flex:1, background:"none", border:"none", cursor:"pointer",
          display:"flex", flexDirection:"column", alignItems:"center", gap:2,
          padding:"6px 0",
          transition:"transform 0.15s",
        }}
          onMouseDown={e => e.currentTarget.style.transform="scale(0.9)"}
          onMouseUp={e => e.currentTarget.style.transform="scale(1)"}
        >
          <div style={{ fontSize: it.id===tab ? 22 : 18, transition:"font-size 0.2s" }}>{it.icon}</div>
          <div style={{
            fontFamily:"'Rajdhani',sans-serif", fontSize:10, fontWeight:600,
            color: it.id===tab ? C.red : C.muted, letterSpacing:"0.05em",
            transition:"color 0.2s",
          }}>{it.label}</div>
          {it.id===tab && (
            <div style={{
              position:"absolute", bottom: 0,
              width: 20, height: 2, background:C.red, borderRadius:1,
            }} />
          )}
        </button>
      ))}
    </nav>
  );
};

// ─── HOME SCREEN ──────────────────────────────────────────────────────────────
const HomeScreen = ({ user, setTab, announcements }) => (
  <div style={{ padding:"16px 16px 100px" }} className="fade-in">
    {/* Hero banner */}
    <div style={{
      background:`linear-gradient(135deg, ${C.red}22, ${C.card})`,
      border:`1px solid ${C.red}44`,
      borderRadius:16, padding:"20px 16px",
      marginBottom:16, position:"relative", overflow:"hidden",
    }}>
      <div style={{
        position:"absolute", top:-20, right:-20, fontSize:80, opacity:0.06,
      }}>🔥</div>
      <div style={{
        fontFamily:"'Orbitron',sans-serif", fontSize:11,
        color:C.red, letterSpacing:"0.2em", marginBottom:6,
      }}>BIENVENUE DANS</div>
      <div style={{
        fontFamily:"'Orbitron',sans-serif", fontSize:26, fontWeight:900,
        color:C.text, lineHeight:1.1,
      }}>FASO SQUAD 🔥</div>
      <div style={{ fontFamily:"'Inter',sans-serif", fontSize:13, color:C.muted, marginTop:8 }}>
        Guilde d'élite • Free Fire Burkina Faso
      </div>
      <div style={{ marginTop:14 }}>
        <Btn onClick={() => setTab("apply")} style={{ maxWidth:180 }}>
          🎯 Rejoindre la Guilde
        </Btn>
      </div>
    </div>

    {/* Stats row */}
    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10, marginBottom:16 }}>
      {[
        { label:"Membres", value:"47", icon:"👥" },
        { label:"Saison", value:"S28", icon:"🏆" },
        { label:"Win Rate", value:"72%", icon:"🎯" },
      ].map(s => (
        <Card key={s.label} style={{ textAlign:"center", padding:"14px 8px" }}>
          <div style={{ fontSize:22 }}>{s.icon}</div>
          <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:16, color:C.yellow, fontWeight:700 }}>{s.value}</div>
          <div style={{ fontFamily:"'Inter',sans-serif", fontSize:10, color:C.muted }}>{s.label}</div>
        </Card>
      ))}
    </div>

    {/* Announcements */}
    <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:14, color:C.muted, letterSpacing:"0.1em", marginBottom:10 }}>
      📢 ANNONCES
    </div>
    {announcements.map(a => (
      <Card key={a.id} style={{ marginBottom:10 }}>
        <div style={{ display:"flex", alignItems:"flex-start", gap:10 }}>
          <div style={{ fontSize:24 }}>{a.icon}</div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontFamily:"'Rajdhani',sans-serif", fontWeight:700, color:C.text, fontSize:15 }}>{a.title}</div>
            <div style={{ fontFamily:"'Inter',sans-serif", fontSize:12, color:C.muted, marginTop:3, lineHeight:1.5 }}>{a.body}</div>
            <div style={{ fontFamily:"'Inter',sans-serif", fontSize:11, color:C.subtle, marginTop:6 }}>{a.date}</div>
          </div>
        </div>
      </Card>
    ))}

    {/* Recrutement ouvert banner */}
    <Card glow style={{ marginTop:6, textAlign:"center" }}>
      <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:13, color:C.red, letterSpacing:"0.1em" }}>
        🔴 RECRUTEMENT OUVERT
      </div>
      <div style={{ fontFamily:"'Inter',sans-serif", fontSize:12, color:C.muted, marginTop:4 }}>
        Candidatures acceptées jusqu'au 15 juin
      </div>
      <div style={{ marginTop:12 }}>
        <Btn onClick={() => setTab("apply")} variant="yellow">Postuler maintenant</Btn>
      </div>
    </Card>
  </div>
);

// ─── APPLY SCREEN ─────────────────────────────────────────────────────────────
const ApplyScreen = ({ user, applications, setApplications, showNotif }) => {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    pseudo: user?.pseudo || "", level:"", rank:"Bronze", kd:"",
    role:"Rusher", playtime:"", motivation:"", discord:"", screenshot:null,
  });
  const [submitted, setSubmitted] = useState(false);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const hasApp = applications.find(a => a.userId === user?.id);

  const handleSubmit = () => {
    if (!form.pseudo || !form.level || !form.kd || !form.motivation) return;
    const app = {
      id: Date.now(),
      userId: user?.id,
      ...form,
      score: scorePlayer(form),
      status:"pending",
      date: new Date().toLocaleDateString("fr-FR"),
      adminNote:"",
    };
    setApplications(p => [app, ...p]);
    setSubmitted(true);
    showNotif("Candidature envoyée avec succès ! 🎉");
  };

  if (submitted || hasApp) {
    const app = hasApp || applications[0];
    return (
      <div style={{ padding:"16px 16px 100px" }} className="fade-in">
        <Card glow style={{ textAlign:"center", padding: 28 }}>
          <div style={{ fontSize:56, marginBottom:12 }}>
            {app?.status==="accepted" ? "✅" : app?.status==="rejected" ? "❌" : "⏳"}
          </div>
          <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:16, color:C.text, fontWeight:700 }}>
            {app?.status==="accepted" ? "ACCEPTÉ !" : app?.status==="rejected" ? "REFUSÉ" : "EN ATTENTE"}
          </div>
          <div style={{ fontFamily:"'Inter',sans-serif", fontSize:13, color:C.muted, marginTop:8 }}>
            {app?.status==="accepted"
              ? "Félicitations ! Tu rejoins Faso Squad 🔥"
              : app?.status==="rejected"
              ? "Ta candidature n'a pas été retenue cette fois."
              : "Ta candidature est en cours d'examen. Patience !"}
          </div>
          {app?.adminNote ? (
            <div style={{ marginTop:16, padding:12, background:C.surface, borderRadius:10 }}>
              <div style={{ fontSize:11, color:C.muted, fontFamily:"'Inter',sans-serif" }}>Note admin :</div>
              <div style={{ fontSize:13, color:C.text, marginTop:4, fontFamily:"'Inter',sans-serif" }}>{app.adminNote}</div>
            </div>
          ) : null}
          <ScoreBar score={app?.score || 0} />
        </Card>
      </div>
    );
  }

  return (
    <div style={{ padding:"16px 16px 100px" }} className="fade-in">
      {/* Header */}
      <div style={{ marginBottom:16 }}>
        <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:18, color:C.text, fontWeight:700 }}>
          📝 Postuler
        </div>
        <div style={{ fontFamily:"'Inter',sans-serif", fontSize:12, color:C.muted, marginTop:4 }}>
          Rejoins l'élite de Free Fire Burkina
        </div>
      </div>

      {/* Step indicators */}
      <div style={{ display:"flex", gap:6, marginBottom:20 }}>
        {[1,2,3].map(s => (
          <div key={s} style={{ flex:1, height:4, borderRadius:2, background: s<=step ? C.red : C.border, transition:"background 0.3s" }} />
        ))}
      </div>

      {step === 1 && (
        <div className="fade-in">
          <div style={{ fontFamily:"'Rajdhani',sans-serif", color:C.red, fontSize:13, letterSpacing:"0.1em", marginBottom:12 }}>
            ÉTAPE 1 — PROFIL JOUEUR
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <div>
              <label style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted, display:"block", marginBottom:4 }}>Pseudo Free Fire *</label>
              <input value={form.pseudo} onChange={e=>set("pseudo",e.target.value)} placeholder="Ton pseudo exact" />
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
              <div>
                <label style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted, display:"block", marginBottom:4 }}>Niveau *</label>
                <input type="number" value={form.level} onChange={e=>set("level",e.target.value)} placeholder="ex: 65" />
              </div>
              <div>
                <label style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted, display:"block", marginBottom:4 }}>K/D Ratio *</label>
                <input type="number" step="0.01" value={form.kd} onChange={e=>set("kd",e.target.value)} placeholder="ex: 2.4" />
              </div>
            </div>
            <div>
              <label style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted, display:"block", marginBottom:4 }}>Rang</label>
              <select value={form.rank} onChange={e=>set("rank",e.target.value)}>
                {RANKS.map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted, display:"block", marginBottom:4 }}>Rôle préféré</label>
              <select value={form.role} onChange={e=>set("role",e.target.value)}>
                {ROLES.map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <Btn onClick={() => form.pseudo && form.level && form.kd ? setStep(2) : null}
              disabled={!form.pseudo || !form.level || !form.kd}>
              Suivant →
            </Btn>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="fade-in">
          <div style={{ fontFamily:"'Rajdhani',sans-serif", color:C.red, fontSize:13, letterSpacing:"0.1em", marginBottom:12 }}>
            ÉTAPE 2 — INFORMATIONS
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <div>
              <label style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted, display:"block", marginBottom:4 }}>Heures de jeu / semaine</label>
              <select value={form.playtime} onChange={e=>set("playtime",e.target.value)}>
                <option value="">Sélectionner</option>
                <option>Moins de 5h</option>
                <option>5 à 10h</option>
                <option>10 à 20h</option>
                <option>Plus de 20h</option>
              </select>
            </div>
            <div>
              <label style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted, display:"block", marginBottom:4 }}>Discord (optionnel)</label>
              <input value={form.discord} onChange={e=>set("discord",e.target.value)} placeholder="pseudo#0000" />
            </div>
            <div>
              <label style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted, display:"block", marginBottom:4 }}>Pourquoi rejoindre Faso Squad ? *</label>
              <textarea value={form.motivation} onChange={e=>set("motivation",e.target.value)} placeholder="Parle-nous de toi et de ta motivation..." rows={4} />
            </div>

            {/* Score preview */}
            {form.rank && form.kd && form.level && (
              <Card style={{ padding:12 }}>
                <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted }}>Aperçu de ton score :</div>
                <ScoreBar score={scorePlayer(form)} />
              </Card>
            )}

            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
              <Btn onClick={() => setStep(1)} variant="ghost">← Retour</Btn>
              <Btn onClick={() => form.motivation ? setStep(3) : null} disabled={!form.motivation}>Suivant →</Btn>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="fade-in">
          <div style={{ fontFamily:"'Rajdhani',sans-serif", color:C.red, fontSize:13, letterSpacing:"0.1em", marginBottom:12 }}>
            ÉTAPE 3 — CONFIRMATION
          </div>

          <Card style={{ marginBottom:16 }}>
            <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:12 }}>
              <Avatar name={form.pseudo} size={52} />
              <div>
                <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:15, color:C.text }}>{form.pseudo}</div>
                <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:4 }}>
                  <RankBadge rank={form.rank} />
                  <Badge label={form.role} color={C.yellow} />
                </div>
              </div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
              {[
                { l:"Niveau", v:`Lvl ${form.level}` },
                { l:"K/D", v:form.kd },
              ].map(r => (
                <div key={r.l} style={{ background:C.surface, borderRadius:8, padding:"8px 10px" }}>
                  <div style={{ fontFamily:"'Inter',sans-serif", fontSize:10, color:C.muted }}>{r.l}</div>
                  <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:15, color:C.text, fontWeight:700 }}>{r.v}</div>
                </div>
              ))}
            </div>
            <ScoreBar score={scorePlayer(form)} />
          </Card>

          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            <Btn onClick={() => setStep(2)} variant="ghost">← Modifier</Btn>
            <Btn onClick={handleSubmit} variant="yellow">🔥 Envoyer ma candidature</Btn>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── PROFILE SCREEN ───────────────────────────────────────────────────────────
const ProfileScreen = ({ user, setUser, applications }) => {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ ...user });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const myApp = applications.find(a => a.userId === user?.id);

  const save = () => { setUser(form); setEditing(false); };

  return (
    <div style={{ padding:"16px 16px 100px" }} className="fade-in">
      {/* Profile header */}
      <div style={{
        background:`linear-gradient(160deg, ${C.card}, ${C.surface})`,
        border:`1px solid ${C.border}`,
        borderRadius:16, padding:"24px 16px", marginBottom:16, textAlign:"center",
        position:"relative", overflow:"hidden",
      }}>
        <div style={{ position:"absolute", inset:0, backgroundImage:`radial-gradient(circle at 50% 0%, ${C.red}11, transparent 70%)` }} />
        <Avatar name={user?.pseudo} size={72} style={{ margin:"0 auto 12px" }} />
        <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:20, color:C.text, fontWeight:700 }}>
          {user?.pseudo}
        </div>
        {user?.rank && <div style={{ marginTop:8, display:"flex", justifyContent:"center", gap:8, flexWrap:"wrap" }}>
          <RankBadge rank={user?.rank} />
          {user?.role && <Badge label={user?.role} color={C.yellow} />}
          {user?.isAdmin && <Badge label="ADMIN" color={C.red} />}
        </div>}
        {myApp && <ScoreBar score={myApp.score} />}
        <div style={{ marginTop:14 }}>
          <Btn onClick={() => setEditing(!editing)} variant="ghost" style={{ maxWidth:160, margin:"0 auto" }}>
            {editing ? "Annuler" : "✏️ Modifier"}
          </Btn>
        </div>
      </div>

      {editing ? (
        <Card style={{ marginBottom:16 }}>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <div>
              <label style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted, display:"block", marginBottom:4 }}>Pseudo</label>
              <input value={form.pseudo} onChange={e=>set("pseudo",e.target.value)} />
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
              <div>
                <label style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted, display:"block", marginBottom:4 }}>Rang</label>
                <select value={form.rank||"Bronze"} onChange={e=>set("rank",e.target.value)}>
                  {RANKS.map(r=><option key={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted, display:"block", marginBottom:4 }}>Rôle</label>
                <select value={form.role||"Rusher"} onChange={e=>set("role",e.target.value)}>
                  {ROLES.map(r=><option key={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <Btn onClick={save} variant="yellow">Sauvegarder</Btn>
          </div>
        </Card>
      ) : (
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 }}>
          {[
            { icon:"📧", label:"Email", val:user?.email },
            { icon:"🆔", label:"ID joueur", val:`#${user?.id?.toString().slice(-4)}` },
            { icon:"🏅", label:"Rang", val:user?.rank || "Non défini" },
            { icon:"🎯", label:"Rôle", val:user?.role || "Non défini" },
          ].map(s => (
            <Card key={s.label} style={{ padding:"12px" }}>
              <div style={{ fontSize:18 }}>{s.icon}</div>
              <div style={{ fontFamily:"'Inter',sans-serif", fontSize:10, color:C.muted, marginTop:4 }}>{s.label}</div>
              <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:13, color:C.text, fontWeight:600, marginTop:2, wordBreak:"break-all" }}>{s.val}</div>
            </Card>
          ))}
        </div>
      )}

      {/* Ma candidature */}
      {myApp && (
        <div>
          <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:14, color:C.muted, letterSpacing:"0.1em", marginBottom:10 }}>
            MA CANDIDATURE
          </div>
          <Card glow={myApp.status==="accepted"}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div style={{ fontFamily:"'Rajdhani',sans-serif", fontWeight:700, color:C.text }}>Candidature #{myApp.id.toString().slice(-4)}</div>
              <Badge
                label={myApp.status==="accepted"?"ACCEPTÉ":myApp.status==="rejected"?"REFUSÉ":"EN ATTENTE"}
                color={myApp.status==="accepted"?C.green:myApp.status==="rejected"?C.red:C.yellow}
              />
            </div>
            <div style={{ fontFamily:"'Inter',sans-serif", fontSize:12, color:C.muted, marginTop:4 }}>Soumis le {myApp.date}</div>
            <ScoreBar score={myApp.score} />
          </Card>
        </div>
      )}
    </div>
  );
};

// ─── CHAT SCREEN ──────────────────────────────────────────────────────────────
const ChatScreen = ({ user, messages, setMessages }) => {
  const [text, setText] = useState("");
  const endRef = useRef();

  useEffect(() => { endRef.current?.scrollIntoView({ behavior:"smooth" }); }, [messages]);

  const send = () => {
    if (!text.trim()) return;
    setMessages(p => [...p, {
      id: Date.now(), userId: user?.id, pseudo: user?.pseudo,
      text: text.trim(), time: new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}),
      isAdmin: user?.isAdmin,
    }]);
    setText("");
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100vh", paddingBottom:60 }}>
      {/* Header */}
      <div style={{
        padding:"14px 16px", background:C.surface,
        borderBottom:`1px solid ${C.border}`,
        display:"flex", alignItems:"center", gap:10,
      }}>
        <div style={{ fontSize:22 }}>💬</div>
        <div>
          <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:13, color:C.text }}>FASO SQUAD CHAT</div>
          <div style={{ fontFamily:"'Inter',sans-serif", fontSize:11, color:C.green }}>● En ligne</div>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex:1, overflowY:"auto", padding:"12px 16px", display:"flex", flexDirection:"column", gap:10 }}>
        {messages.map(m => {
          const isMe = m.userId === user?.id;
          return (
            <div key={m.id} style={{ display:"flex", flexDirection: isMe ? "row-reverse":"row", gap:8, alignItems:"flex-end" }}>
              {!isMe && <Avatar name={m.pseudo} size={30} />}
              <div style={{ maxWidth:"75%" }}>
                {!isMe && (
                  <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:11, color: m.isAdmin ? C.red : C.muted, marginBottom:2, display:"flex", gap:4, alignItems:"center" }}>
                    {m.pseudo} {m.isAdmin && <Badge label="ADMIN" color={C.red} />}
                  </div>
                )}
                <div style={{
                  background: isMe ? `linear-gradient(135deg, ${C.red}, ${C.redDim})` : C.card,
                  border: `1px solid ${isMe ? C.red+"44" : C.border}`,
                  borderRadius: isMe ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                  padding:"10px 14px",
                  fontFamily:"'Inter',sans-serif", fontSize:13, color:C.text, lineHeight:1.5,
                }}>
                  {m.text}
                </div>
                <div style={{ fontFamily:"'Inter',sans-serif", fontSize:10, color:C.subtle, marginTop:3, textAlign: isMe?"right":"left" }}>{m.time}</div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <div style={{
        padding:"10px 16px", background:C.surface,
        borderTop:`1px solid ${C.border}`,
        display:"flex", gap:8, alignItems:"center",
        position:"fixed", bottom:60, left:0, right:0,
      }}>
        <input
          value={text} onChange={e=>setText(e.target.value)}
          onKeyDown={e=>e.key==="Enter"&&send()}
          placeholder="Écrire un message..."
          style={{ flex:1, borderRadius:24, padding:"10px 16px" }}
        />
        <button onClick={send} style={{
          width:42, height:42, borderRadius:"50%",
          background:`linear-gradient(135deg, ${C.red}, ${C.redDim})`,
          border:"none", cursor:"pointer", fontSize:18,
          display:"flex", alignItems:"center", justifyContent:"center",
          flexShrink:0,
        }}>➤</button>
      </div>
    </div>
  );
};

// ─── ADMIN SCREEN ─────────────────────────────────────────────────────────────
const AdminScreen = ({ applications, setApplications, users, showNotif }) => {
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState("all");

  const filtered = applications.filter(a =>
    filter === "all" ? true : a.status === filter
  );

  const update = (id, status, adminNote) => {
    setApplications(p => p.map(a => a.id===id ? {...a, status, adminNote: adminNote||a.adminNote} : a));
    showNotif(status==="accepted" ? "Candidature acceptée ! ✅" : status==="rejected" ? "Candidature refusée." : "Note sauvegardée.");
    setSelected(null);
  };

  if (selected) {
    const app = applications.find(a => a.id===selected);
    return (
      <div style={{ padding:"16px 16px 100px" }} className="slide-in">
        <button onClick={() => setSelected(null)} style={{
          background:"none", border:"none", color:C.red, cursor:"pointer",
          fontFamily:"'Rajdhani',sans-serif", fontSize:14, marginBottom:12,
          display:"flex", alignItems:"center", gap:4,
        }}>← Retour</button>

        <Card style={{ marginBottom:12 }}>
          <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:12 }}>
            <Avatar name={app.pseudo} size={52} />
            <div>
              <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:16, color:C.text }}>{app.pseudo}</div>
              <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:4 }}>
                <RankBadge rank={app.rank} />
                <Badge label={app.role} color={C.yellow} />
              </div>
            </div>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:12 }}>
            {[
              { l:"Niveau", v:`Lvl ${app.level}` },
              { l:"K/D", v:app.kd },
              { l:"Jeu/semaine", v:app.playtime||"N/A" },
              { l:"Discord", v:app.discord||"N/A" },
            ].map(r=>(
              <div key={r.l} style={{ background:C.surface, borderRadius:8, padding:"8px 10px" }}>
                <div style={{ fontFamily:"'Inter',sans-serif", fontSize:10, color:C.muted }}>{r.l}</div>
                <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:14, color:C.text }}>{r.v}</div>
              </div>
            ))}
          </div>
          <div style={{ background:C.surface, borderRadius:8, padding:12, marginBottom:12 }}>
            <div style={{ fontFamily:"'Inter',sans-serif", fontSize:11, color:C.muted, marginBottom:4 }}>Motivation :</div>
            <div style={{ fontFamily:"'Inter',sans-serif", fontSize:13, color:C.text, lineHeight:1.5 }}>{app.motivation}</div>
          </div>
          <ScoreBar score={app.score} />
        </Card>

        <Card style={{ marginBottom:12 }}>
          <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:13, color:C.muted, marginBottom:8 }}>Note admin</div>
          <textarea
            value={note || app.adminNote}
            onChange={e=>setNote(e.target.value)}
            placeholder="Ajouter une note sur ce joueur..."
          />
          <div style={{ marginTop:8 }}>
            <Btn onClick={()=>update(app.id, app.status, note)} variant="ghost">💾 Sauvegarder note</Btn>
          </div>
        </Card>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
          <Btn onClick={()=>update(app.id,"rejected",note)} variant="danger">✗ Refuser</Btn>
          <Btn onClick={()=>update(app.id,"accepted",note)} variant="success">✓ Accepter</Btn>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding:"16px 16px 100px" }} className="fade-in">
      <div style={{ marginBottom:16 }}>
        <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:18, color:C.text, fontWeight:700 }}>⚙️ Admin Dashboard</div>
        <div style={{ fontFamily:"'Inter',sans-serif", fontSize:12, color:C.muted, marginTop:4 }}>
          {applications.length} candidature(s) reçue(s)
        </div>
      </div>

      {/* Stats */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:16 }}>
        {[
          { l:"En attente", v:applications.filter(a=>a.status==="pending").length, c:C.yellow },
          { l:"Acceptés", v:applications.filter(a=>a.status==="accepted").length, c:C.green },
          { l:"Refusés", v:applications.filter(a=>a.status==="rejected").length, c:C.red },
        ].map(s=>(
          <Card key={s.l} style={{ textAlign:"center", padding:"12px 8px" }}>
            <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:20, color:s.c, fontWeight:700 }}>{s.v}</div>
            <div style={{ fontFamily:"'Inter',sans-serif", fontSize:10, color:C.muted }}>{s.l}</div>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display:"flex", gap:8, marginBottom:14, overflowX:"auto", paddingBottom:4 }}>
        {[["all","Tous"],["pending","En attente"],["accepted","Acceptés"],["rejected","Refusés"]].map(([v,l])=>(
          <button key={v} onClick={()=>setFilter(v)} style={{
            background: filter===v ? C.red : C.surface,
            border:`1px solid ${filter===v ? C.red : C.border}`,
            color: filter===v ? "#fff" : C.muted,
            borderRadius:8, padding:"6px 14px", cursor:"pointer",
            fontFamily:"'Rajdhani',sans-serif", fontSize:12, fontWeight:600,
            whiteSpace:"nowrap", flexShrink:0,
          }}>{l}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign:"center", padding:"40px 0", color:C.muted, fontFamily:"'Inter',sans-serif", fontSize:13 }}>
          Aucune candidature
        </div>
      ) : (
        filtered.map(app => (
          <div key={app.id} onClick={()=>setSelected(app.id)} style={{ cursor:"pointer", marginBottom:10 }}>
            <Card style={{ transition:"border-color 0.2s" }}>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <Avatar name={app.pseudo} size={44} />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <div style={{ fontFamily:"'Rajdhani',sans-serif", fontWeight:700, color:C.text, fontSize:15 }}>{app.pseudo}</div>
                    <Badge
                      label={app.status==="accepted"?"✓":app.status==="rejected"?"✗":"⏳"}
                      color={app.status==="accepted"?C.green:app.status==="rejected"?C.red:C.yellow}
                    />
                  </div>
                  <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:4 }}>
                    <RankBadge rank={app.rank} />
                    <Badge label={`K/D ${app.kd}`} color={C.muted} />
                    <Badge label={`Score ${app.score}`} color={C.yellow} />
                  </div>
                  <div style={{ fontFamily:"'Inter',sans-serif", fontSize:11, color:C.subtle, marginTop:4 }}>{app.date}</div>
                </div>
                <div style={{ color:C.muted, fontSize:16 }}>›</div>
              </div>
            </Card>
          </div>
        ))
      )}
    </div>
  );
};

// ─── AUTH SCREEN ──────────────────────────────────────────────────────────────
const AuthScreen = ({ onAuth }) => {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ pseudo:"", email:"", password:"" });
  const set = (k,v) => setForm(p=>({...p,[k]:v}));

  const handle = () => {
    if (!form.pseudo || !form.password) return;
    onAuth({
      id: Date.now(),
      pseudo: form.pseudo,
      email: form.email,
      isAdmin: form.pseudo.toLowerCase() === "admin",
      rank:"Bronze", role:"Rusher",
    });
  };

  return (
    <div style={{
      minHeight:"100vh", background:C.bg,
      display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
      padding:"24px 20px",
    }}>
      {/* Logo mini */}
      <div style={{ marginBottom:32, textAlign:"center" }}>
        <div style={{
          width:70, height:70, margin:"0 auto 12px",
          background:`linear-gradient(135deg, ${C.red}, #600010)`,
          clipPath:"polygon(50% 0%,100% 25%,100% 75%,50% 100%,0% 75%,0% 25%)",
          display:"flex", alignItems:"center", justifyContent:"center", fontSize:32,
          boxShadow:`0 0 30px ${C.red}66`,
        }}>🔥</div>
        <div style={{ fontFamily:"'Orbitron',sans-serif", fontSize:22, fontWeight:900, color:C.text }}>
          FASO <span style={{color:C.red}}>SQUAD</span>
        </div>
        <div style={{ fontFamily:"'Inter',sans-serif", fontSize:12, color:C.muted, marginTop:4 }}>Free Fire • Guilde Élite</div>
      </div>

      <div style={{ width:"100%", maxWidth:380 }}>
        {/* Mode tabs */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", marginBottom:24, background:C.surface, borderRadius:10, padding:4 }}>
          {[["login","Connexion"],["register","Inscription"]].map(([m,l])=>(
            <button key={m} onClick={()=>setMode(m)} style={{
              background: mode===m ? C.red : "transparent",
              border:"none", borderRadius:8, padding:"10px",
              color: mode===m ? "#fff" : C.muted,
              fontFamily:"'Rajdhani',sans-serif", fontSize:14, fontWeight:700,
              cursor:"pointer", transition:"all 0.2s",
            }}>{l}</button>
          ))}
        </div>

        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          <div>
            <label style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted, display:"block", marginBottom:6 }}>Pseudo Free Fire *</label>
            <input value={form.pseudo} onChange={e=>set("pseudo",e.target.value)} placeholder="Ton pseudo exact" />
          </div>
          {mode==="register" && (
            <div>
              <label style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted, display:"block", marginBottom:6 }}>Email</label>
              <input type="email" value={form.email} onChange={e=>set("email",e.target.value)} placeholder="ton@email.com" />
            </div>
          )}
          <div>
            <label style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, color:C.muted, display:"block", marginBottom:6 }}>Mot de passe *</label>
            <input type="password" value={form.password} onChange={e=>set("password",e.target.value)} placeholder="••••••••" />
          </div>

          {mode==="login" && (
            <div style={{ fontFamily:"'Inter',sans-serif", fontSize:11, color:C.muted, textAlign:"center" }}>
              Pseudo "admin" → accès dashboard admin 🔑
            </div>
          )}

          <Btn onClick={handle} variant="yellow" disabled={!form.pseudo||!form.password}>
            {mode==="login" ? "🔥 Se connecter" : "🎮 Créer mon compte"}
          </Btn>
        </div>
      </div>
    </div>
  );
};

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function App() {
  inject(globalCSS);

  const [splash, setSplash] = useState(true);
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("home");
  const [notif, setNotif] = useState(null);

  const [applications, setApplications] = useState([
    { id:1001, userId:999, pseudo:"SnipeKing_BF", rank:"Or", role:"Sniper", level:"72", kd:"3.1", playtime:"10 à 20h", motivation:"Je suis l'un des meilleurs snipers de la région, je cherche une guilde sérieuse pour progresser en ranked.", discord:"SnipeKing#4521", score:73, status:"pending", date:"28/05/2026", adminNote:"" },
    { id:1002, userId:998, pseudo:"RushBoss44", rank:"Platine", role:"Rusher", level:"58", kd:"2.7", playtime:"Plus de 20h", motivation:"Rush every day ! Je veux dominer les classements avec une team organisée.", discord:"", score:61, status:"accepted", date:"27/05/2026", adminNote:"Très actif, bon rusheur." },
    { id:1003, userId:997, pseudo:"GhostSupport", rank:"Argent", role:"Support", level:"34", kd:"1.2", playtime:"5 à 10h", motivation:"Je suis nouveau mais j'apprends vite et je suis très teamplayer.", discord:"Ghost#0001", score:28, status:"rejected", date:"26/05/2026", adminNote:"Niveau trop faible pour le moment." },
  ]);

  const [messages, setMessages] = useState([
    { id:1, userId:0, pseudo:"FasoAdmin", text:"Bienvenue sur le chat officiel de Faso Squad ! 🔥", time:"10:00", isAdmin:true },
    { id:2, userId:999, pseudo:"SnipeKing_BF", text:"Merci ! J'attends ma réponse avec impatience 😊", time:"10:02", isAdmin:false },
    { id:3, userId:0, pseudo:"FasoAdmin", text:"Recrutement en cours. Résultats dans 48h. Bonne chance à tous !", time:"10:05", isAdmin:true },
  ]);

  const [announcements] = useState([
    { id:1, icon:"🏆", title:"Saison 28 lancée !", body:"La nouvelle saison est commencée. Objectif : top 50 national. Tous en ranked !", date:"31 mai 2026" },
    { id:2, icon:"🎯", title:"Recrutement ouvert", body:"On cherche 3 snipers et 2 rusheurs pour compléter l'équipe. Postule maintenant !", date:"29 mai 2026" },
    { id:3, icon:"⚡", title:"Tournoi interne vendredi", body:"Clash entre membres le 5 juin à 20h. Préparez-vous !", date:"28 mai 2026" },
  ]);

  const showNotif = (msg) => {
    setNotif(msg);
    setTimeout(() => setNotif(null), 3000);
  };

  if (splash) return <Splash onDone={() => setSplash(false)} />;
  if (!user) return <AuthScreen onAuth={(u) => { setUser(u); setTab("home"); }} />;

  const screens = {
    home: <HomeScreen user={user} setTab={setTab} announcements={announcements} />,
    apply: <ApplyScreen user={user} applications={applications} setApplications={setApplications} showNotif={showNotif} />,
    chat: <ChatScreen user={user} messages={messages} setMessages={setMessages} />,
    profile: <ProfileScreen user={user} setUser={setUser} applications={applications} />,
    admin: user.isAdmin ? <AdminScreen applications={applications} setApplications={setApplications} users={[]} showNotif={showNotif} /> : null,
  };

  return (
    <div style={{ maxWidth:430, margin:"0 auto", minHeight:"100vh", background:C.bg, position:"relative" }}>
      {notif && <Notif msg={notif} onClose={()=>setNotif(null)} />}
      <div style={{ paddingTop: tab==="chat" ? 0 : 0 }}>
        {screens[tab]}
      </div>
      <BottomNav tab={tab} setTab={setTab} isAdmin={user?.isAdmin} />
    </div>
  );
}
