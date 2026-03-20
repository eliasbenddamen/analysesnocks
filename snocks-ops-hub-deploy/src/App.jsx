import { useState, useRef, useEffect } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Legend, AreaChart, Area
} from "recharts";

// ─────────────────────────────────────────────────────────────────────────────
// BRAND CONFIG
// ─────────────────────────────────────────────────────────────────────────────
const BRANDS = {
  all:    { id: "all",    name: "Alle Marken",   short: "ALL", color: "#7C85A8", bg: "#1C2040" },
  snocks: { id: "snocks", name: "SNOCKS",         short: "SNO", color: "#FF4D6A", bg: "#2A1020" },
  oa:     { id: "oa",     name: "OCEANSAPART",    short: "OA",  color: "#4F8EFF", bg: "#0D1A35" },
  femtis: { id: "femtis", name: "femtis",          short: "fem", color: "#22D37C", bg: "#0D2A1A" },
  lunes:  { id: "lunes",  name: "Les Lunes",       short: "LL",  color: "#FF8906", bg: "#2A1A00" },
};

const MARKETPLACES = ["DE", "AT", "FR", "IT", "ES"];

// ─────────────────────────────────────────────────────────────────────────────
// DATA GENERATORS
// ─────────────────────────────────────────────────────────────────────────────
function generateDailyRevenue() {
  const days = 30;
  const result = [];
  const bases = { snocks: 42000, oa: 31000, femtis: 8200, lunes: 5700 };
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const label = date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
    const noise = (base) => base + (Math.random() - 0.5) * base * 0.3;
    result.push({
      date: label,
      SNOCKS:      Math.round(noise(bases.snocks)),
      OCEANSAPART: Math.round(noise(bases.oa)),
      femtis:      Math.round(noise(bases.femtis)),
      "Les Lunes": Math.round(noise(bases.lunes)),
    });
  }
  return result;
}

const DAILY_REVENUE = generateDailyRevenue();

const KPI_DATA = {
  snocks: { revenue: 42300, tacos: 11.2, cr: 8.4, trend: 12,  orders: 1840, sessions: 21900, roas: 4.1  },
  oa:     { revenue: 31100, tacos: 15.8, cr: 7.1, trend: -3,  orders: 620,  sessions: 8730,  roas: 2.8  },
  femtis: { revenue: 8200,  tacos: 9.4,  cr: 6.8, trend: 8,   orders: 274,  sessions: 4030,  roas: 5.2  },
  lunes:  { revenue: 5700,  tacos: 13.1, cr: 5.2, trend: 21,  orders: 191,  sessions: 3670,  roas: 3.4  },
};

const ALERTS = [
  { id: 1, level: "kritisch", brand: "oa",     metric: "TACOS",      value: "18,0%", avg: "9,8%",  delta: "+8,2pp",  date: "Heute, 06:14",  channel: "#oa-amazon-de"    },
  { id: 2, level: "auffällig", brand: "snocks", metric: "CR",        value: "5,1%",  avg: "8,4%",  delta: "−3,3pp",  date: "Heute, 06:14",  channel: "#snocks-amazon"   },
  { id: 3, level: "auffällig", brand: "lunes",  metric: "Revenue",   value: "€1.820",avg: "€5.700",delta: "−68%",    date: "Gestern, 06:14",channel: "#leslunes-amazon" },
  { id: 4, level: "kritisch",  brand: "oa",     metric: "ACOS",      value: "42%",   avg: "22%",   delta: "+20pp",    date: "Gestern, 06:14",channel: "#oa-amazon-de"    },
  { id: 5, level: "auffällig", brand: "femtis", metric: "Sessions",  value: "1.230", avg: "4.030", delta: "−70%",    date: "18.03, 06:14",  channel: "#femtis-amazon"   },
  { id: 6, level: "info",      brand: "snocks", metric: "Retouren",  value: "14,2%", avg: "11,0%", delta: "+3,2pp",  date: "18.03, 06:14",  channel: "#snocks-amazon"   },
];

const ASINS = {
  oa: [
    { asin: "B09XKT11QA", name: "Soho Pant",        score: 82, margin: 38, stock: 420, price: 49.90, histPerf: 88, trend: 5  },
    { asin: "B0BLMR42PT", name: "Drift Shorts",      score: 71, margin: 32, stock: 285, price: 34.90, histPerf: 74, trend: 8  },
    { asin: "B0CWX92LKP", name: "Flow Legging",      score: 65, margin: 29, stock: 610, price: 44.90, histPerf: 60, trend: -3 },
    { asin: "B0BLMR77CX", name: "Wave Tank",         score: 54, margin: 24, stock: 190, price: 29.90, histPerf: 55, trend: 2  },
    { asin: "B0DM2KTFNM", name: "Maya Pant",         score: 27, margin: 18, stock: 85,  price: 29.90, histPerf: 22, trend: -8 },
  ],
  snocks: [
    { asin: "B07TPBBMRQ", name: "Socken 6er-Pack",   score: 91, margin: 52, stock: 3200, price: 19.90, histPerf: 95, trend: 4 },
    { asin: "B09YRMQPJF", name: "Boxershorts 5er",   score: 84, margin: 46, stock: 1840, price: 34.90, histPerf: 88, trend: 3 },
    { asin: "B0BZWMPFN8", name: "Sport Socks 3er",   score: 72, margin: 40, stock: 920,  price: 24.90, histPerf: 70, trend: 7 },
    { asin: "B0C1PPXQKD", name: "Kompressionssocken",score: 61, margin: 38, stock: 640,  price: 22.90, histPerf: 58, trend: 2 },
  ],
  femtis: [
    { asin: "B09XR5MQST", name: "Period Brief Classic",score: 78, margin: 44, stock: 380, price: 22.90, histPerf: 80, trend: 6 },
    { asin: "B0BWQM9XP2", name: "Period Brief Sport", score: 64, margin: 38, stock: 290, price: 24.90, histPerf: 62, trend: 4 },
    { asin: "B0CKM5WXRV", name: "Period Brief String", score: 55, margin: 32, stock: 180, price: 19.90, histPerf: 50, trend: 1 },
  ],
  lunes: [
    { asin: "B0CLW8RMPQ", name: "Cozy Set Grau",     score: 74, margin: 42, stock: 210, price: 69.90, histPerf: 76, trend: 12 },
    { asin: "B0CPM4XKWN", name: "Lounge Pants",      score: 63, margin: 38, stock: 165, price: 44.90, histPerf: 60, trend: 8  },
    { asin: "B0DM9PXRLN", name: "Teddy Hoodie",      score: 48, margin: 28, stock: 92,  price: 54.90, histPerf: 45, trend: -2 },
  ],
};

const EVENTS = ["Prime Day", "Spring Deal Days", "Black Friday", "Last Minute Deals", "Cyber Monday"];

const AI_RESPONSES = {
  tacos: `📊 **TACOS-Analyse (heute)**\n\nOCEANSAPART DE hat heute früh einen TACOS-Anstieg auf 18,0% gezeigt — fast doppelt so hoch wie der 7-Tage-Schnitt (9,8%). Das deutet auf entweder aggressive Mitbewerber-Aktivität oder eine schlecht konvertierende Kampagne hin.\n\n**Empfehlung:** Sofort die Sponsored Products Kampagnen für OA DE auf Placement-Ebene prüfen. Top-of-Search-Bids um 20% reduzieren bis CR wieder über 6% liegt.`,
  prime: `🚀 **Prime Day Vorbereitung**\n\nFür SNOCKS beim Prime Day 2026 empfehle ich:\n\n1. **ASIN-Fokus:** Socken 6er-Pack (Score 91) und Boxershorts 5er (Score 84) als Hauptträger\n2. **Budget:** Bei €10.000 PPC-Budget → €4.500 für Socken, €3.200 für Boxershorts, €2.300 Rest\n3. **BTP:** 7 Tage vor Event die BTP-Kampagnen pausieren\n4. **Lager:** Mindest 30 Tage Stock-Coverage sicherstellen\n\nSoll ich eine detaillierte Checkliste generieren?`,
  oa: `📈 **OCEANSAPART Status**\n\nAktuelle Situation OA:\n- Revenue heute: €31.100 (−3% vs. Vorwoche)\n- TACOS kritisch: 18,0% (Ziel: <12%)\n- CR: 7,1% (stabil)\n- Top-ASIN: Soho Pant (Score 82)\n\nDer Revenue-Rückgang korreliert mit dem TACOS-Anstieg — wahrscheinlich verschlechtert sich die Ad-Effizienz. Bid-Strategie überprüfen.`,
  retouren: `📦 **Retouren-Analyse SNOCKS**\n\nSNOCKS zeigt heute 14,2% Retourenquote (+3,2pp vs. Schnitt). Häufigste Gründe bei Socken-Produkten:\n\n1. Falsche Größe (→ Größentabelle in Listing verbessern)\n2. Qualitätserwartung nicht erfüllt (→ Hauptfotos überprüfen)\n3. Nicht wie beschrieben (→ Bullet Points anpassen)\n\nBei welchem ASIN genau ist der Anstieg?`,
  default: `Gute Frage! Ich analysiere gerade die Daten für alle 4 Marken... \n\nFür eine präzise Antwort benötige ich entweder Zugriff auf die aktuellen Sellerboard-Exports oder spezifischere Informationen. Was kann ich für dich analysieren?\n\n- TACOS-Probleme?\n- Event-Vorbereitung?\n- Retouren-Analyse?\n- ASIN-Performance?`,
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const fmt = (n) => new Intl.NumberFormat("de-DE").format(n);
const fmtEur = (n) => `€${new Intl.NumberFormat("de-DE").format(n)}`;

const ScoreBar = ({ score, color }) => (
  <div className="flex items-center gap-2">
    <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
      <div
        className="h-full rounded-full"
        style={{ width: `${score}%`, backgroundColor: color }}
      />
    </div>
    <span className="text-xs font-bold w-7 text-right" style={{ color }}>{score}</span>
  </div>
);

const AlertBadge = ({ level }) => {
  const styles = {
    kritisch: "bg-red-900 text-red-300 border border-red-700",
    auffällig: "bg-yellow-900 text-yellow-300 border border-yellow-700",
    info: "bg-blue-900 text-blue-300 border border-blue-700",
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded font-semibold ${styles[level]}`}>
      {level === "kritisch" ? "🔴 KRITISCH" : level === "auffällig" ? "🟡 AUFFÄLLIG" : "🔵 INFO"}
    </span>
  );
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg p-3 text-xs shadow-xl">
      <p className="text-slate-400 mb-2 font-semibold">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="flex justify-between gap-4">
          <span>{p.name}</span>
          <span className="font-bold">{fmtEur(p.value)}</span>
        </p>
      ))}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// OVERVIEW TAB
// ─────────────────────────────────────────────────────────────────────────────
function OverviewTab({ activeBrand }) {
  const brandKeys = activeBrand === "all"
    ? Object.keys(BRANDS).filter(k => k !== "all")
    : [activeBrand];

  const visibleRevenue = DAILY_REVENUE.map(d => {
    const row = { date: d.date };
    brandKeys.forEach(k => {
      const b = BRANDS[k];
      row[b.name] = d[b.name] ?? d[BRANDS[k].name];
    });
    return row;
  });

  const totalRevenue = brandKeys.reduce((s, k) => s + KPI_DATA[k].revenue, 0);
  const avgTacos = (brandKeys.reduce((s, k) => s + KPI_DATA[k].tacos, 0) / brandKeys.length).toFixed(1);
  const totalOrders = brandKeys.reduce((s, k) => s + KPI_DATA[k].orders, 0);
  const criticalAlerts = ALERTS.filter(a => (activeBrand === "all" || a.brand === activeBrand) && a.level === "kritisch").length;

  const CHART_COLORS = { "SNOCKS": "#FF4D6A", "OCEANSAPART": "#4F8EFF", "femtis": "#22D37C", "Les Lunes": "#FF8906" };

  return (
    <div className="p-6 space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Revenue heute", value: fmtEur(totalRevenue), sub: "Alle Marketplaces", icon: "💰", trend: null },
          { label: "Ø TACOS",       value: `${avgTacos}%`,       sub: "Amazon DE/AT/FR/IT/ES", icon: "📊", warn: parseFloat(avgTacos) > 14 },
          { label: "Orders heute",  value: fmt(totalOrders),     sub: "FBA + FBM", icon: "📦", trend: null },
          { label: "Kritische Alerts",value: String(criticalAlerts), sub: "Sofort handeln", icon: "🔴", warn: criticalAlerts > 0 },
        ].map((kpi) => (
          <div key={kpi.label} className={`bg-slate-800 rounded-xl p-4 border ${kpi.warn ? "border-red-700" : "border-slate-700"}`}>
            <div className="flex justify-between items-start mb-3">
              <span className="text-2xl">{kpi.icon}</span>
              {kpi.warn && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
            </div>
            <p className="text-2xl font-black text-white mb-1">{kpi.value}</p>
            <p className="text-xs text-slate-400 font-medium">{kpi.label}</p>
            <p className="text-xs text-slate-500 mt-0.5">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Per-brand cards */}
      <div className="grid grid-cols-4 gap-3">
        {brandKeys.map(k => {
          const b = BRANDS[k];
          const d = KPI_DATA[k];
          return (
            <div key={k} className="bg-slate-800 rounded-xl p-4 border border-slate-700" style={{ borderTopColor: b.color, borderTopWidth: 3 }}>
              <div className="flex justify-between items-center mb-3">
                <span className="font-black text-xs tracking-wider" style={{ color: b.color }}>{b.name}</span>
                <span className={`text-xs font-bold ${d.trend >= 0 ? "text-green-400" : "text-red-400"}`}>
                  {d.trend >= 0 ? "↑" : "↓"} {Math.abs(d.trend)}%
                </span>
              </div>
              <p className="text-xl font-black text-white">{fmtEur(d.revenue)}</p>
              <div className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1 text-xs">
                <span className="text-slate-400">TACOS</span>
                <span className={`text-right font-bold ${d.tacos > 14 ? "text-red-400" : d.tacos > 12 ? "text-yellow-400" : "text-green-400"}`}>{d.tacos}%</span>
                <span className="text-slate-400">CR</span>
                <span className="text-right font-bold text-white">{d.cr}%</span>
                <span className="text-slate-400">ROAS</span>
                <span className="text-right font-bold text-white">{d.roas}x</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Revenue Chart */}
      <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="font-bold text-white">Revenue — letzte 30 Tage</h3>
            <p className="text-xs text-slate-400">Tagesumsatz aller Marketplaces</p>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={visibleRevenue}>
            <defs>
              {Object.entries(CHART_COLORS).map(([name, color]) => (
                <linearGradient key={name} id={`grad-${name}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2a3a" />
            <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 10 }} tickLine={false} interval={4} />
            <YAxis tick={{ fill: "#64748b", fontSize: 10 }} tickLine={false} axisLine={false}
              tickFormatter={(v) => `€${(v / 1000).toFixed(0)}k`} />
            <Tooltip content={<CustomTooltip />} />
            {brandKeys.map(k => {
              const b = BRANDS[k];
              return (
                <Area key={k} type="monotone" dataKey={b.name}
                  stroke={b.color} strokeWidth={2}
                  fill={`url(#grad-${b.name})`} dot={false} />
              );
            })}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* AI Morning Insight */}
      <div className="bg-slate-800 rounded-xl p-5 border border-blue-900">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg">🤖</span>
          <span className="font-bold text-blue-300 text-sm">KI Morning Insight — Heute 06:30</span>
          <span className="ml-auto text-xs text-slate-500">Claude AI · automatisch generiert</span>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          {activeBrand === "oa" || activeBrand === "all" ? (
            <>
              <span className="text-red-400 font-semibold">🔴 Sofort handeln:</span> OCEANSAPART DE hat heute Nacht einen TACOS-Anstieg auf{" "}
              <span className="text-red-400 font-bold">18,0%</span> registriert — 2,3σ über dem 7-Tage-Durchschnitt.
              Empfehlung: Sponsored Products Bids für OA DE um 20% senken, insbesondere Top-of-Search Placements.{" "}
              <span className="text-yellow-400">⚠️ SNOCKS CR</span> ist heute auf 5,1% gefallen (Ø 8,4%).
              Mögliche Ursache: Keyword-Kannibalisierung mit neuer Kollektion.{" "}
              <span className="text-green-400">✅ Les Lunes</span> zeigt starkes Wachstum +21% — kein Handlungsbedarf.
            </>
          ) : (
            <>Heute keine kritischen Anomalien für <span className="font-bold" style={{ color: BRANDS[activeBrand].color }}>{BRANDS[activeBrand].name}</span>.
            Alle Metriken im grünen Bereich. Weiter beobachten.</>
          )}
        </p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EVENTS TAB
// ─────────────────────────────────────────────────────────────────────────────
function EventsTab({ activeBrand }) {
  const brandId = activeBrand === "all" ? "oa" : activeBrand;
  const [selectedEvent, setSelectedEvent] = useState("Prime Day");
  const [budget, setBudget] = useState(10000);
  const [checkedTasks, setCheckedTasks] = useState({});

  const asins = ASINS[brandId] || ASINS.oa;
  const total = asins.reduce((s, a) => s + a.score, 0);
  const budgetDist = asins.map(a => ({
    ...a,
    budgetShare: Math.round((a.score / total) * budget),
  }));

  const expected = budgetDist.reduce((s, a) => s + a.budgetShare * a.histPerf / 100 * (a.price / 5), 0);

  const checklistItems = [
    "BTP-Kampagnen 7 Tage vorher pausieren",
    "Lagerbestand prüfen (≥ 30 Tage Coverage)",
    "Listing-Qualität sicherstellen (alle Bilder ok)",
    "Deal angemeldet und genehmigt",
    "Sponsored Products Bids angepasst",
    "Negative Keywords aktualisiert",
    "Pricing geprüft (Deal-Preis korrekt)",
    "Vouchers / Coupons aktiviert",
  ];

  const toggleTask = (i) => setCheckedTasks(prev => ({ ...prev, [i]: !prev[i] }));
  const completedTasks = Object.values(checkedTasks).filter(Boolean).length;

  return (
    <div className="p-6 space-y-5">
      {/* Controls */}
      <div className="flex gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Event</span>
          <select
            value={selectedEvent}
            onChange={e => setSelectedEvent(e.target.value)}
            className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500"
          >
            {EVENTS.map(ev => <option key={ev}>{ev}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">PPC Budget</span>
          <input
            type="range" min={2000} max={50000} step={500}
            value={budget}
            onChange={e => setBudget(Number(e.target.value))}
            className="w-32 accent-blue-500"
          />
          <span className="text-sm font-bold text-blue-400 w-20">{fmtEur(budget)}</span>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-4">
        {/* ASIN Scorer — left 3 cols */}
        <div className="col-span-3 bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-700 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-white text-sm">ASIN Scorer</h3>
              <p className="text-xs text-slate-400">{BRANDS[brandId].name} · {selectedEvent}</p>
            </div>
          </div>
          <div className="divide-y divide-slate-700">
            {budgetDist.map((a, i) => {
              const b = BRANDS[brandId];
              const rankColors = ["#FFD700", "#C0C0C0", "#CD7F32"];
              return (
                <div key={a.asin} className="px-5 py-3">
                  <div className="flex items-start gap-3">
                    <span className="text-sm font-black mt-0.5" style={{ color: rankColors[i] ?? "#64748b", minWidth: 16 }}>
                      #{i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="font-semibold text-white text-sm">{a.name}</span>
                        <div className="flex items-center gap-3 text-xs">
                          <span className="text-slate-400">Marge: <span className="text-white font-bold">{a.margin}%</span></span>
                          <span className="text-slate-400">Stock: <span className="text-white font-bold">{fmt(a.stock)}</span></span>
                          <span className={`font-bold ${a.trend >= 0 ? "text-green-400" : "text-red-400"}`}>
                            {a.trend >= 0 ? "↑" : "↓"}{Math.abs(a.trend)}%
                          </span>
                        </div>
                      </div>
                      <ScoreBar score={a.score} color={b.color} />
                      <div className="flex justify-between mt-1.5 text-xs">
                        <span className="text-slate-400 font-mono">{a.asin}</span>
                        <span className="font-bold text-blue-400">Budget: {fmtEur(a.budgetShare)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right panel: Simulation + Checklist */}
        <div className="col-span-2 space-y-4">
          {/* Performance Simulation */}
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
            <h3 className="font-bold text-white text-sm mb-3">Performance-Simulation</h3>
            {[
              { label: "Best Case",     mult: 1.4, color: "#22D37C" },
              { label: "Erwartet",      mult: 1.0, color: "#4F8EFF" },
              { label: "Worst Case",    mult: 0.6, color: "#FF4D6A" },
            ].map(sc => (
              <div key={sc.label} className="mb-3">
                <div className="flex justify-between text-xs mb-1">
                  <span style={{ color: sc.color }} className="font-semibold">{sc.label}</span>
                  <span className="font-black text-white">{fmtEur(Math.round(expected * sc.mult))}</span>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{
                    width: `${sc.mult * 70}%`,
                    backgroundColor: sc.color,
                  }} />
                </div>
              </div>
            ))}
            <div className="mt-3 pt-3 border-t border-slate-700 text-xs text-slate-400">
              Budget: {fmtEur(budget)} · ROAS Ziel: {(expected / budget * 1).toFixed(1)}x
            </div>
          </div>

          {/* Checklist */}
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold text-white text-sm">Checkliste</h3>
              <span className="text-xs text-slate-400">{completedTasks}/{checklistItems.length}</span>
            </div>
            <div className="w-full h-1.5 bg-slate-700 rounded-full mb-3 overflow-hidden">
              <div className="h-full bg-green-500 rounded-full transition-all"
                style={{ width: `${(completedTasks / checklistItems.length) * 100}%` }} />
            </div>
            <div className="space-y-2">
              {checklistItems.map((item, i) => (
                <label key={i} className="flex items-start gap-2 cursor-pointer group">
                  <div
                    onClick={() => toggleTask(i)}
                    className={`mt-0.5 w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors cursor-pointer
                      ${checkedTasks[i] ? "bg-green-500 border-green-500" : "border-slate-500 group-hover:border-green-400"}`}
                  >
                    {checkedTasks[i] && <span className="text-white text-xs font-bold">✓</span>}
                  </div>
                  <span className={`text-xs leading-tight transition-colors ${checkedTasks[i] ? "text-slate-500 line-through" : "text-slate-300"}`}>
                    {item}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ALERTS TAB
// ─────────────────────────────────────────────────────────────────────────────
function AlertsTab({ activeBrand }) {
  const [filter, setFilter] = useState("alle");
  const filtered = ALERTS.filter(a => {
    if (activeBrand !== "all" && a.brand !== activeBrand) return false;
    if (filter !== "alle" && a.level !== filter) return false;
    return true;
  });

  const kritisch = ALERTS[0];
  const slack = `🔴 *KRITISCH* — ${BRANDS[kritisch.brand].name} — DE — ${kritisch.metric}: ${kritisch.value} (Ø7T: ${kritisch.avg}, Δ: ${kritisch.delta})\n\nAutomatic Alert by Brand Nerve Center · ${kritisch.date}`;

  return (
    <div className="p-6 space-y-5">
      {/* Slack preview for top critical alert */}
      <div className="bg-slate-800 rounded-xl border border-red-900 p-5">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg">💬</span>
          <span className="font-bold text-slate-300 text-sm">Slack Alert Preview</span>
          <span className="ml-auto text-xs text-slate-500">{kritisch.channel}</span>
        </div>
        <div className="bg-slate-900 rounded-lg p-4 font-mono text-sm">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs font-black text-white">KI</span>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold text-white text-sm">Brand Nerve Center</span>
                <span className="text-xs text-slate-500">App · Heute um 06:14</span>
              </div>
              <pre className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">{slack}</pre>
            </div>
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-2">
        {["alle", "kritisch", "auffällig", "info"].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors border
              ${filter === f ? "border-blue-500 bg-blue-900 text-blue-300" : "border-slate-600 text-slate-400 hover:text-white"}`}
          >
            {f === "alle" ? `Alle (${ALERTS.length})` : f}
          </button>
        ))}
      </div>

      {/* Alerts list */}
      <div className="space-y-3">
        {filtered.map(alert => {
          const b = BRANDS[alert.brand];
          return (
            <div key={alert.id}
              className={`bg-slate-800 rounded-xl border p-4 ${
                alert.level === "kritisch" ? "border-red-900" :
                alert.level === "auffällig" ? "border-yellow-900" : "border-slate-700"}`
              }>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
                    style={{ backgroundColor: b.color }} />
                  <div>
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <AlertBadge level={alert.level} />
                      <span className="text-xs font-bold" style={{ color: b.color }}>{b.name}</span>
                      <span className="text-xs text-slate-400">→ {alert.metric}</span>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="font-black text-white">{alert.value}</span>
                      <span className="text-slate-400 text-xs">Ø7T: {alert.avg}</span>
                      <span className={`font-bold text-xs ${alert.level === "kritisch" ? "text-red-400" : "text-yellow-400"}`}>
                        Δ {alert.delta}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-slate-500">{alert.date}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{alert.channel}</p>
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-8 text-center">
            <span className="text-3xl block mb-2">✅</span>
            <p className="text-slate-400 text-sm">Keine Alerts für diese Auswahl</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// AI COPILOT TAB
// ─────────────────────────────────────────────────────────────────────────────
function AITab() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "👋 Guten Morgen! Ich habe heute Früh alle Daten analysiert.\n\n🔴 **Kritisch:** OCEANSAPART TACOS +8,2pp — sofortiger Handlungsbedarf.\n🟡 **SNOCKS CR** gesunken auf 5,1% — bitte prüfen.\n✅ **Les Lunes** wächst stark (+21%).\n\nWomit kann ich dir helfen?",
    }
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSend = () => {
    if (!input.trim()) return;
    const userMsg = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", text: userMsg }]);
    setIsTyping(true);

    setTimeout(() => {
      const lower = userMsg.toLowerCase();
      let response = AI_RESPONSES.default;
      if (lower.includes("tacos")) response = AI_RESPONSES.tacos;
      else if (lower.includes("prime") || lower.includes("event") || lower.includes("deal")) response = AI_RESPONSES.prime;
      else if (lower.includes("oa") || lower.includes("ocean")) response = AI_RESPONSES.oa;
      else if (lower.includes("retoure") || lower.includes("retour")) response = AI_RESPONSES.retouren;

      setIsTyping(false);
      setMessages(prev => [...prev, { role: "assistant", text: response }]);
    }, 1200);
  };

  const suggestions = ["TACOS OA analysieren", "Prime Day SNOCKS planen", "Retouren SNOCKS", "OA Status heute"];

  return (
    <div className="flex flex-col h-full" style={{ height: "calc(100vh - 112px)" }}>
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`flex items-start gap-3 max-w-xl ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
              {msg.role === "assistant" && (
                <div className="w-8 h-8 rounded-lg bg-blue-700 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-black text-white">KI</span>
                </div>
              )}
              <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap
                ${msg.role === "user"
                  ? "bg-blue-600 text-white rounded-tr-sm"
                  : "bg-slate-700 text-slate-100 rounded-tl-sm"
                }`}>
                {msg.text.split("**").map((part, j) =>
                  j % 2 === 1 ? <strong key={j}>{part}</strong> : part
                )}
              </div>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-700 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-black text-white">KI</span>
            </div>
            <div className="bg-slate-700 rounded-2xl rounded-tl-sm px-4 py-3">
              <div className="flex gap-1">
                {[0,1,2].map(i => (
                  <div key={i} className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      <div className="px-6 pb-2 flex gap-2 flex-wrap">
        {suggestions.map(s => (
          <button
            key={s}
            onClick={() => { setInput(s); }}
            className="text-xs px-3 py-1.5 rounded-full border border-slate-600 text-slate-400 hover:border-blue-500 hover:text-blue-400 transition-colors"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="p-4 border-t border-slate-700">
        <div className="flex gap-3">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleSend()}
            placeholder="Frag die KI... (z.B. 'TACOS analysieren', 'Prime Day planen')"
            className="flex-1 bg-slate-800 border border-slate-600 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isTyping}
            className="px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-white font-semibold text-sm"
          >
            Senden
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────────────────────────────────────────
export default function OpsHub() {
  const [activeTab, setActiveTab] = useState("overview");
  const [activeBrand, setActiveBrand] = useState("all");

  const tabs = [
    { id: "overview", label: "📊 Overview"  },
    { id: "events",   label: "🚀 Events"    },
    { id: "alerts",   label: "🔔 Alerts",  badge: ALERTS.filter(a => a.level === "kritisch").length },
    { id: "ai",       label: "🤖 KI Copilot" },
  ];

  return (
    <div className="flex h-screen bg-slate-950 text-white overflow-hidden">
      {/* SIDEBAR */}
      <div className="w-48 bg-slate-900 border-r border-slate-800 flex flex-col flex-shrink-0">
        {/* Logo */}
        <div className="px-4 py-4 border-b border-slate-800">
          <p className="text-xs font-black tracking-widest text-slate-400 uppercase">Brand</p>
          <p className="text-sm font-black text-white tracking-wide">Nerve Center</p>
        </div>

        {/* Brand selector */}
        <div className="p-3 space-y-1 flex-1">
          <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider px-2 mb-2">Marken</p>
          {Object.values(BRANDS).map(b => {
            const isActive = activeBrand === b.id;
            const kpi = b.id !== "all" ? KPI_DATA[b.id] : null;
            return (
              <button
                key={b.id}
                onClick={() => setActiveBrand(b.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-all text-sm ${
                  isActive ? "bg-slate-700" : "hover:bg-slate-800"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold" style={{ color: isActive ? b.color : "#94a3b8" }}>
                    {b.short}
                  </span>
                  {kpi && (
                    <span className={`text-xs font-bold ${kpi.trend >= 0 ? "text-green-400" : "text-red-400"}`}>
                      {kpi.trend >= 0 ? "↑" : "↓"}{Math.abs(kpi.trend)}%
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 truncate mt-0.5">{b.name}</p>
                {kpi && (
                  <p className="text-xs font-bold text-slate-300 mt-0.5">{fmtEur(kpi.revenue)}</p>
                )}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs text-slate-400">Live · Heute</span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {new Date().toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" })}
          </p>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top nav */}
        <div className="bg-slate-900 border-b border-slate-800 px-6 flex items-center gap-1 h-14 flex-shrink-0">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === tab.id
                  ? "bg-slate-700 text-white"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              {tab.label}
              {tab.badge > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-xs flex items-center justify-center font-bold text-white">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}

          <div className="ml-auto flex items-center gap-3">
            <span className="text-xs text-slate-500">
              {BRANDS[activeBrand].name !== "Alle Marken" ? (
                <span style={{ color: BRANDS[activeBrand].color }} className="font-bold">
                  {BRANDS[activeBrand].name}
                </span>
              ) : (
                "Alle Marken"
              )}
            </span>
          </div>
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === "overview" && <OverviewTab activeBrand={activeBrand} />}
          {activeTab === "events"   && <EventsTab   activeBrand={activeBrand} />}
          {activeTab === "alerts"   && <AlertsTab   activeBrand={activeBrand} />}
          {activeTab === "ai"       && <AITab />}
        </div>
      </div>
    </div>
  );
}
