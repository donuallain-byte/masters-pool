import React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';

// 👇 Replace these with your Supabase credentials
const SUPABASE_URL = 'https://gahuzlqdykisexnyoqyo.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdhaHV6bHFkeWtpc2V4bnlvcXlvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0Njg0MjYsImV4cCI6MjA5MTA0NDQyNn0.lu0WmjerCIElFxE0CIkoJO7HqJoI-JBXmkFWyzuToV4';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// How often to refresh ESPN scores (ms). 60s during tournament, 5min otherwise.
const POLL_INTERVAL = 60_000;

// ─── Pool config ─────────────────────────────────────────────
const TIERS = {
  1: [
    'Scottie Scheffler',
    'Ludvig Åberg',
    'Rory McIlroy',
    'Jon Rahm',
    'Tommy Fleetwood',
  ],
  2: [
    'Bryson DeChambeau',
    'Xander Schauffele',
    'Matt Fitzpatrick',
    'Cameron Young',
    'Chris Gotterup',
  ],
  3: [
    'Collin Morikawa',
    'Viktor Hovland',
    'Justin Rose',
    'Shane Lowry',
    'Jordan Spieth',
    'Jacob Bridgeman',
    'Akshay Bhatia',
    'Min Woo Lee',
    'Patrick Cantlay',
    'Nicolai Højgaard',
  ],
  4: [
    'Tony Finau',
    'Hideki Matsuyama',
    'Brooks Koepka',
    'Sepp Straka',
    'Wyndham Clark',
    'Robert MacIntyre',
    'Joaquin Niemann',
    'Tom Kim',
    'Brian Harman',
    'Ben Griffin',
  ],
  lifeline: [
    'Justin Thomas',
    'Corey Conners',
    'Harris English',
    'Keegan Bradley',
    'Sungjae Im',
    'Si Woo Kim',
    'Patrick Reed',
    'Adam Scott',
    'Russell Henley',
    'Cameron Smith',
    'Jason Day',
    'Max Homa',
    'Tyrrell Hatton',
    'Will Zalatoris',
    'Dustin Johnson',
    'Casey Jarvis',
    'Taylor Pendrith',
    'Sam Burns',
    'Davis Thompson',
    'Ryan Fox',
    'Nick Taylor',
    'Aaron Rai',
    'Kurt Kitayama',
    'Alex Noren',
    'J.J. Spaun',
    'Gary Woodland',
    'Matt McCarty',
    'Daniel Berger',
    'Callum Shinkwin',
    'Sam Stevens',
    'Haotong Li',
    'Nicolas Echavarria',
    'Max Greyserman',
    'Michael Brennan',
    'Carlos Ortiz',
    'Marco Penge',
    'Fred Couples',
    'Sergio Garcia',
    'Jose Maria Olazabal',
    'Vijay Singh',
    'Angel Cabrera',
  ],
};
const TIER_FOR_SLOT = { 0: 1, 1: 2, 2: 3, 3: 4, 4: 'lifeline', 5: 'lifeline' };
const ALL_GOLFERS = [
  ...TIERS[1],
  ...TIERS[2],
  ...TIERS[3],
  ...TIERS[4],
  ...TIERS.lifeline,
];
const SLOT_CONFIG = [
  { id: 0, label: 'Pick 1', isLifeline: false, hint: 'Top 5 favourites' },
  { id: 1, label: 'Pick 2', isLifeline: false, hint: 'Next 5 contenders' },
  { id: 2, label: 'Pick 3', isLifeline: false, hint: 'Next 10 dark horses' },
  { id: 3, label: 'Pick 4', isLifeline: false, hint: 'Next 10 long shots' },
  { id: 4, label: 'Lifeline A', isLifeline: true, hint: 'Field players only' },
  { id: 5, label: 'Lifeline B', isLifeline: true, hint: 'Field players only' },
];
const ENTRY_FEE = 20;
const CURRENCY = '€';
const PRIZE_SPLIT = [0.5, 0.3, 0.2];
const LIFELINE_RESCUE = 8;
const SCORE_TABLE = {
  1: 100,
  2: 90,
  3: 82,
  4: 75,
  5: 70,
  6: 65,
  7: 60,
  8: 55,
  9: 51,
  10: 48,
  11: 45,
  12: 43,
  13: 41,
  14: 39,
  15: 37,
  16: 35,
  17: 33,
  18: 31,
  19: 29,
  20: 27,
  21: 25,
  22: 23,
  23: 21,
  24: 20,
  25: 19,
  26: 18,
  27: 17,
  28: 16,
  29: 15,
  30: 14,
};

// Default scores (pre-tournament / fallback)
const defaultScores = Object.fromEntries(
  ALL_GOLFERS.map((name, i) => [
    name,
    { position: Math.min(40, i + 1), made_cut: true, toPar: 0 },
  ])
);

function getScore(position, isLifeline) {
  if (position === 'cut') return isLifeline ? LIFELINE_RESCUE : 0;
  return SCORE_TABLE[position] || Math.max(0, 12 - (position - 30));
}

function computeEntry(entry, golferScores) {
  let total = 0;
  const breakdown = entry.picks.map((golfer, i) => {
    const isLifeline = i >= 4;
    const gs = golferScores[golfer];
    const position = gs ? (gs.made_cut ? gs.position : 'cut') : 'cut';
    const toPar = gs?.toPar ?? 0;
    const pts = getScore(position, isLifeline);
    total += pts;
    return { golfer, position, pts, isLifeline, toPar };
  });
  return { total, breakdown };
}

// ─── Styles ──────────────────────────────────────────────────
const inputStyle = {
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid #2a5a3a',
  borderRadius: '6px',
  color: '#f0e8d0',
  padding: '10px 14px',
  fontSize: '15px',
  outline: 'none',
  width: '100%',
  boxSizing: 'border-box',
};

function SectionTitle({ children }) {
  return (
    <div style={{ marginBottom: '20px' }}>
      <h2
        style={{
          fontFamily: "'Playfair Display',serif",
          fontSize: '22px',
          fontWeight: 700,
          color: '#f0e8d0',
          margin: '0 0 6px',
        }}
      >
        {children}
      </h2>
      <div
        style={{
          width: '40px',
          height: '2px',
          background: 'linear-gradient(90deg,#d4af37,transparent)',
        }}
      />
    </div>
  );
}

function ToPar({ val }) {
  const color = val < 0 ? '#6be07a' : val > 0 ? '#e07070' : '#f0e8d0';
  const label = val === 0 ? 'E' : val > 0 ? `+${val}` : `${val}`;
  return (
    <span style={{ color, fontWeight: 700, fontSize: '12px' }}>{label}</span>
  );
}

// ─── App ─────────────────────────────────────────────────────
export default function MastersPool() {
  const [tab, setTab] = useState('rules');
  const [entries, setEntries] = useState([]);
  const [golferScores, setGolferScores] = useState(defaultScores);
  const [liveData, setLiveData] = useState(null); // raw ESPN data
  const [lastUpdated, setLastUpdated] = useState(null);
  const [newEntry, setNewEntry] = useState({
    name: '',
    picks: Array(6).fill(''),
  });
  const [adminMode, setAdminMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [toast, setToast] = useState('');
  const [liveStatus, setLiveStatus] = useState('pre'); // pre | live | post

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  // ── Fetch live ESPN scores via Vercel proxy ────────────────
  const fetchLive = useCallback(async () => {
    try {
      // In development you can hit ESPN directly; in prod use /api/leaderboard
      const res = await fetch('/api/leaderboard');
      if (!res.ok) return;
      const { golfers, lastUpdated: lu } = await res.json();
      if (!golfers?.length) return;

      // Build score map by display name (try both name formats)
      const scoreMap = {};
      for (const g of golfers) {
        scoreMap[g.displayName] = g;
        scoreMap[g.name] = g;
      }

      // Map our pool golfers to ESPN data
      const updated = { ...golferScores };
      for (const name of ALL_GOLFERS) {
        const match = scoreMap[name];
        if (match) {
          updated[name] = {
            position: match.madeCut ? match.position : 99,
            made_cut: match.madeCut,
            toPar: match.toPar,
          };
        }
      }

      setGolferScores(updated);
      setLiveData(golfers);
      setLastUpdated(lu);

      // Detect tournament state
      const statuses = golfers.map((g) => g.status);
      if (statuses.some((s) => s === 'active')) setLiveStatus('live');
      else if (statuses.some((s) => s === 'complete')) setLiveStatus('post');
      else setLiveStatus('pre');
    } catch (e) {
      console.warn('ESPN fetch failed:', e);
    }
  }, []);

  // ── Load Supabase data + start polling ────────────────────
  useEffect(() => {
    async function init() {
      setLoading(true);
      const [{ data: entriesData }] = await Promise.all([
        supabase.from('entries').select('*').order('created_at'),
      ]);
      if (entriesData) setEntries(entriesData);
      setLoading(false);

      // Initial ESPN fetch
      await fetchLive();
    }
    init();

    // Poll ESPN every 60s
    const interval = setInterval(fetchLive, POLL_INTERVAL);

    // Supabase realtime for entries
    const sub = supabase
      .channel('entries')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'entries' },
        () => {
          supabase
            .from('entries')
            .select('*')
            .order('created_at')
            .then(({ data }) => {
              if (data) setEntries(data);
            });
        }
      )
      .subscribe();

    return () => {
      clearInterval(interval);
      supabase.removeChannel(sub);
    };
  }, []);

  const rankedEntries = [...entries]
    .map((e) => ({ ...e, ...computeEntry(e, golferScores) }))
    .sort((a, b) => b.total - a.total);

  const pool = entries.length * ENTRY_FEE;
  const prizes = PRIZE_SPLIT.map((p) => Math.floor(pool * p));
  const allPicked = newEntry.picks.every((p) => p !== '');
  const nameFilled = newEntry.name.trim() !== '';
  const availableFor = (slotIdx) => {
    const tier = TIER_FOR_SLOT[slotIdx];
    return (TIERS[tier] || []).filter(
      (g) => !newEntry.picks.includes(g) || newEntry.picks[slotIdx] === g
    );
  };

  async function submitEntry() {
    if (!allPicked || !nameFilled) return;
    setSaving(true);
    const { error } = await supabase
      .from('entries')
      .insert({ name: newEntry.name.trim(), picks: newEntry.picks });
    if (error) showToast('⚠️ Failed to save. Try again.');
    else {
      setNewEntry({ name: '', picks: Array(6).fill('') });
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setTab('leaderboard');
      }, 1800);
    }
    setSaving(false);
  }

  async function deleteEntry(id, name) {
    if (!window.confirm(`Delete entry for "${name}"? This cannot be undone.`))
      return;
    const { error } = await supabase.from('entries').delete().eq('id', id);
    if (error) showToast('⚠️ Failed to delete.');
    else showToast(`🗑 Entry for "${name}" deleted.`);
  }

  const tabStyle = (t) => ({
    padding: '10px 20px',
    border: 'none',
    background: tab === t ? '#1a6b3c' : 'transparent',
    color: tab === t ? '#f0e8d0' : '#8a7a5a',
    cursor: 'pointer',
    fontFamily: "'Playfair Display',serif",
    fontSize: '14px',
    fontWeight: tab === t ? '700' : '400',
    borderBottom: tab === t ? '3px solid #d4af37' : '3px solid transparent',
    transition: 'all 0.2s',
    letterSpacing: '0.5px',
  });

  const liveLabel = {
    pre: '⏳ Tournament starts Apr 9',
    live: '🔴 LIVE',
    post: '✅ Final',
  };
  const liveColor = { pre: '#8aad8a', live: '#e05a5a', post: '#d4af37' };

  return (
    <div
      style={{
        minHeight: '100vh',
        background:
          'linear-gradient(160deg,#0d2b1a 0%,#1a4a2e 40%,#0d2b1a 100%)',
        fontFamily: "'Lato',sans-serif",
        color: '#f0e8d0',
      }}
    >
      <link
        href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;900&family=Lato:wght@300;400;700&display=swap"
        rel="stylesheet"
      />

      {/* Header */}
      <div
        style={{
          textAlign: 'center',
          padding: '40px 20px 20px',
          borderBottom: '1px solid #2a5a3a',
          background: 'rgba(0,0,0,0.3)',
          position: 'relative',
        }}
      >
        <div
          style={{
            fontSize: '11px',
            letterSpacing: '6px',
            color: '#d4af37',
            marginBottom: '8px',
          }}
        >
          AUGUSTA NATIONAL · 2026
        </div>
        <h1
          style={{
            fontFamily: "'Playfair Display',serif",
            fontSize: 'clamp(28px,6vw,52px)',
            margin: '0 0 4px',
            fontWeight: 900,
            background: 'linear-gradient(135deg,#d4af37,#f5e07a,#d4af37)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          The Masters Pool
        </h1>
        <div
          style={{
            color: '#8aad8a',
            fontSize: '14px',
            letterSpacing: '2px',
            marginBottom: '4px',
          }}
        >
          {loading
            ? 'Loading…'
            : `${entries.length} ${
                entries.length === 1 ? 'entry' : 'entries'
              } · ${CURRENCY}${pool} pot`}
        </div>
        <span
          style={{
            fontSize: '12px',
            color: liveColor[liveStatus],
            fontWeight: 700,
            letterSpacing: '1px',
          }}
        >
          {liveLabel[liveStatus]}
          {lastUpdated && liveStatus === 'live' && (
            <span style={{ color: '#6a9a6a', fontWeight: 400 }}>
              {' '}
              · updated {new Date(lastUpdated).toLocaleTimeString()}
            </span>
          )}
        </span>
        <button
          onClick={() => setAdminMode(!adminMode)}
          style={{
            position: 'absolute',
            right: '16px',
            top: '16px',
            background: adminMode ? '#d4af37' : 'rgba(212,175,55,0.15)',
            border: '1px solid #d4af37',
            color: adminMode ? '#0d2b1a' : '#d4af37',
            padding: '6px 14px',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '11px',
            fontWeight: 700,
          }}
        >
          {adminMode ? '⚙️ ADMIN ON' : '⚙️ ADMIN'}
        </button>
      </div>

      {toast && (
        <div
          style={{
            textAlign: 'center',
            background: '#1a4a2e',
            padding: '10px',
            fontSize: '13px',
            color: '#d4af37',
            borderBottom: '1px solid #2a5a3a',
          }}
        >
          {toast}
        </div>
      )}

      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          background: 'rgba(0,0,0,0.2)',
          borderBottom: '1px solid #2a5a3a',
        }}
      >
        {[
          ['rules', 'Rules'],
          ['enter', 'Enter Pool'],
          ['leaderboard', 'Leaderboard'],
          ['prizes', 'Prizes'],
        ].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} style={tabStyle(key)}>
            {label}
          </button>
        ))}
      </div>

      <div
        style={{ maxWidth: '900px', margin: '0 auto', padding: '30px 16px' }}
      >
        {loading && (
          <div
            style={{
              textAlign: 'center',
              padding: '60px',
              color: '#8aad8a',
              fontFamily: "'Playfair Display',serif",
              fontSize: '20px',
            }}
          >
            ⛳ Loading pool data…
          </div>
        )}

        {/* RULES */}
        {!loading && tab === 'rules' && (
          <div>
            <SectionTitle>How It Works</SectionTitle>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))',
                gap: '16px',
                marginBottom: '28px',
              }}
            >
              {[
                {
                  icon: '🏌️',
                  title: 'Pick 6 Golfers',
                  body: '4 main picks from tier brackets + 2 lifeline picks from the wider field.',
                },
                {
                  icon: '📊',
                  title: 'Score by Position',
                  body: 'Points awarded based on live leaderboard position. 1st = 100 pts, 2nd = 90 pts, etc.',
                },
                {
                  icon: '🛟',
                  title: 'The Lifeline Rule',
                  body: `Lifeline picks earn +${LIFELINE_RESCUE} bonus pts if they miss the cut. Risk = reward!`,
                },
                {
                  icon: '💰',
                  title: 'Prize Split',
                  body: `Top 3 share the pot: 50% / 30% / 20%. Entry: ${CURRENCY}${ENTRY_FEE}.`,
                },
              ].map((card) => (
                <div
                  key={card.title}
                  style={{
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid #2a5a3a',
                    borderRadius: '10px',
                    padding: '20px',
                  }}
                >
                  <div style={{ fontSize: '28px', marginBottom: '8px' }}>
                    {card.icon}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Playfair Display',serif",
                      fontSize: '16px',
                      fontWeight: 700,
                      marginBottom: '6px',
                      color: '#d4af37',
                    }}
                  >
                    {card.title}
                  </div>
                  <div
                    style={{
                      fontSize: '13px',
                      color: '#a0b89a',
                      lineHeight: 1.6,
                    }}
                  >
                    {card.body}
                  </div>
                </div>
              ))}
            </div>
            <SectionTitle>Pick Tiers</SectionTitle>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))',
                gap: '12px',
                marginBottom: '28px',
              }}
            >
              {[
                {
                  tier: 1,
                  slot: 'Pick 1',
                  color: '#d4af37',
                  bg: 'rgba(212,175,55,0.08)',
                },
                {
                  tier: 2,
                  slot: 'Pick 2',
                  color: '#a0c878',
                  bg: 'rgba(160,200,120,0.07)',
                },
                {
                  tier: 3,
                  slot: 'Pick 3',
                  color: '#7ab4d4',
                  bg: 'rgba(122,180,212,0.07)',
                },
                {
                  tier: 4,
                  slot: 'Pick 4',
                  color: '#c490d4',
                  bg: 'rgba(196,144,212,0.07)',
                },
              ].map(({ tier, slot, color, bg }) => (
                <div
                  key={tier}
                  style={{
                    background: bg,
                    border: `1px solid ${color}40`,
                    borderRadius: '10px',
                    padding: '14px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '10px',
                      letterSpacing: '2px',
                      color,
                      marginBottom: '6px',
                    }}
                  >
                    {slot.toUpperCase()}
                  </div>
                  {TIERS[tier].map((name) => (
                    <div
                      key={name}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '3px 0',
                        borderBottom: '1px solid rgba(255,255,255,0.04)',
                      }}
                    >
                      <span style={{ fontSize: '12px', color: '#d0e0d0' }}>
                        {name}
                      </span>
                      {liveStatus !== 'pre' && golferScores[name] && (
                        <ToPar val={golferScores[name].toPar} />
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div
              style={{
                background: 'rgba(212,175,55,0.05)',
                border: '1px solid rgba(212,175,55,0.2)',
                borderRadius: '10px',
                padding: '14px',
              }}
            >
              <div
                style={{
                  fontSize: '10px',
                  letterSpacing: '2px',
                  color: '#d4af37',
                  marginBottom: '8px',
                }}
              >
                🛟 LIFELINE PICKS
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {TIERS.lifeline.map((name) => (
                  <span
                    key={name}
                    style={{
                      fontSize: '11px',
                      background: 'rgba(255,255,255,0.05)',
                      padding: '3px 8px',
                      borderRadius: '10px',
                      color: '#a0b090',
                    }}
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ENTER */}
        {!loading && tab === 'enter' && (
          <div>
            <SectionTitle>Submit Your Entry</SectionTitle>
            {submitted && (
              <div
                style={{
                  background: '#1a4a2e',
                  border: '1px solid #d4af37',
                  borderRadius: '8px',
                  padding: '16px',
                  textAlign: 'center',
                  marginBottom: '20px',
                  color: '#d4af37',
                  fontFamily: "'Playfair Display',serif",
                  fontSize: '18px',
                }}
              >
                ⛳ Entry submitted!
              </div>
            )}
            <div style={{ marginBottom: '20px' }}>
              <label
                style={{
                  fontSize: '11px',
                  letterSpacing: '2px',
                  color: '#8aad8a',
                  display: 'block',
                  marginBottom: '6px',
                }}
              >
                YOUR NAME
              </label>
              <input
                value={newEntry.name}
                onChange={(e) =>
                  setNewEntry((p) => ({ ...p, name: e.target.value }))
                }
                placeholder="e.g. Jamie"
                style={inputStyle}
              />
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))',
                gap: '14px',
                marginBottom: '24px',
              }}
            >
              {SLOT_CONFIG.map((slot) => (
                <div
                  key={slot.id}
                  style={{
                    background: slot.isLifeline
                      ? 'rgba(212,175,55,0.06)'
                      : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${
                      slot.isLifeline ? 'rgba(212,175,55,0.4)' : '#2a5a3a'
                    }`,
                    borderRadius: '10px',
                    padding: '16px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '4px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        letterSpacing: '2px',
                        color: slot.isLifeline ? '#d4af37' : '#8aad8a',
                      }}
                    >
                      {slot.isLifeline ? '🛟 ' : ''}
                      {slot.label.toUpperCase()}
                    </span>
                    {slot.isLifeline && (
                      <span
                        style={{
                          fontSize: '10px',
                          color: '#a08830',
                          background: 'rgba(212,175,55,0.15)',
                          padding: '2px 6px',
                          borderRadius: '10px',
                        }}
                      >
                        miss cut = +{LIFELINE_RESCUE}pts
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: '10px',
                      color: '#5a7a6a',
                      marginBottom: '8px',
                    }}
                  >
                    {slot.hint}
                  </div>
                  <select
                    value={newEntry.picks[slot.id]}
                    onChange={(e) => {
                      const picks = [...newEntry.picks];
                      picks[slot.id] = e.target.value;
                      setNewEntry((p) => ({ ...p, picks }));
                    }}
                    style={{ ...inputStyle, fontSize: '13px' }}
                  >
                    <option value="">Select golfer…</option>
                    {availableFor(slot.id).map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <button
              onClick={submitEntry}
              disabled={!allPicked || !nameFilled || saving}
              style={{
                width: '100%',
                padding: '16px',
                background:
                  allPicked && nameFilled
                    ? 'linear-gradient(135deg,#1a6b3c,#2a8a50)'
                    : '#1a3a2a',
                border: '1px solid #d4af37',
                borderRadius: '8px',
                color: allPicked && nameFilled ? '#f0e8d0' : '#4a6a5a',
                fontFamily: "'Playfair Display',serif",
                fontSize: '18px',
                fontWeight: 700,
                cursor: allPicked && nameFilled ? 'pointer' : 'not-allowed',
              }}
            >
              {saving ? 'Saving…' : `Submit Entry — ${CURRENCY}${ENTRY_FEE}`}
            </button>
          </div>
        )}

        {/* LEADERBOARD */}
        {!loading && tab === 'leaderboard' && (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
              }}
            >
              <div>
                <h2
                  style={{
                    fontFamily: "'Playfair Display',serif",
                    fontSize: '22px',
                    fontWeight: 700,
                    color: '#f0e8d0',
                    margin: '0 0 6px',
                  }}
                >
                  Leaderboard
                </h2>
                <div
                  style={{
                    width: '40px',
                    height: '2px',
                    background: 'linear-gradient(90deg,#d4af37,transparent)',
                  }}
                />
              </div>
              <button
                onClick={fetchLive}
                style={{
                  background: 'rgba(212,175,55,0.1)',
                  border: '1px solid rgba(212,175,55,0.3)',
                  color: '#d4af37',
                  padding: '6px 14px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '12px',
                }}
              >
                🔄 Refresh
              </button>
            </div>

            {rankedEntries.length === 0 && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '40px',
                  color: '#6a9a6a',
                  fontFamily: "'Playfair Display',serif",
                  fontSize: '18px',
                }}
              >
                No entries yet — be the first! ⛳
              </div>
            )}

            {rankedEntries.map((entry, rank) => (
              <div
                key={entry.id}
                style={{
                  background:
                    rank < 3
                      ? 'rgba(212,175,55,0.07)'
                      : 'rgba(255,255,255,0.03)',
                  border: `1px solid ${
                    rank === 0 ? '#d4af37' : rank < 3 ? '#4a6a4a' : '#2a4a3a'
                  }`,
                  borderRadius: '10px',
                  marginBottom: '12px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    padding: '14px 18px',
                    gap: '12px',
                  }}
                >
                  <span
                    style={{
                      fontSize: '22px',
                      minWidth: '32px',
                      paddingTop: '2px',
                    }}
                  >
                    {['🥇', '🥈', '🥉'][rank] || `#${rank + 1}`}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontFamily: "'Playfair Display',serif",
                        fontSize: '18px',
                        fontWeight: 700,
                        marginBottom: '6px',
                      }}
                    >
                      {entry.name}
                    </div>
                    {/* Pick breakdown */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns:
                          'repeat(auto-fit,minmax(130px,1fr))',
                        gap: '4px',
                      }}
                    >
                      {entry.breakdown.map((b, i) => (
                        <div
                          key={i}
                          style={{
                            background: b.isLifeline
                              ? 'rgba(212,175,55,0.08)'
                              : 'rgba(255,255,255,0.04)',
                            border: `1px solid ${
                              b.isLifeline
                                ? 'rgba(212,175,55,0.2)'
                                : 'rgba(138,173,138,0.15)'
                            }`,
                            borderRadius: '6px',
                            padding: '5px 8px',
                          }}
                        >
                          <div
                            style={{
                              fontSize: '10px',
                              color: b.isLifeline ? '#d4af37' : '#6a9a6a',
                              marginBottom: '2px',
                            }}
                          >
                            {b.isLifeline ? '🛟 Lifeline' : `Pick ${i + 1}`}
                          </div>
                          <div
                            style={{
                              fontSize: '12px',
                              color: '#d0e0d0',
                              fontWeight: 600,
                            }}
                          >
                            {b.golfer.split(' ').slice(-1)}
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginTop: '2px',
                            }}
                          >
                            <span
                              style={{
                                fontSize: '10px',
                                color:
                                  b.position === 'cut' ? '#e07070' : '#8aad8a',
                              }}
                            >
                              {b.position === 'cut'
                                ? '✂️ CUT'
                                : `T${b.position}`}
                            </span>
                            {liveStatus !== 'pre' && <ToPar val={b.toPar} />}
                            <span
                              style={{
                                fontSize: '10px',
                                color: '#d4af37',
                                fontWeight: 700,
                              }}
                            >
                              {b.pts}pt
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div
                    style={{
                      textAlign: 'right',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-end',
                      gap: '6px',
                      minWidth: '60px',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontFamily: "'Playfair Display',serif",
                          fontSize: '32px',
                          fontWeight: 900,
                          color: rank === 0 ? '#d4af37' : '#f0e8d0',
                          lineHeight: 1,
                        }}
                      >
                        {entry.total}
                      </div>
                      <div
                        style={{
                          fontSize: '10px',
                          color: '#6a9a6a',
                          letterSpacing: '1px',
                        }}
                      >
                        PTS
                      </div>
                    </div>
                    {adminMode && (
                      <button
                        onClick={() => deleteEntry(entry.id, entry.name)}
                        style={{
                          background: 'rgba(220,50,50,0.15)',
                          border: '1px solid rgba(220,50,50,0.4)',
                          color: '#e07070',
                          borderRadius: '4px',
                          padding: '3px 8px',
                          cursor: 'pointer',
                          fontSize: '11px',
                        }}
                      >
                        🗑 Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Live Masters mini-board */}
            {liveData && liveStatus !== 'pre' && (
              <div style={{ marginTop: '30px' }}>
                <SectionTitle>🏌️ Live Masters Leaderboard</SectionTitle>
                <div
                  style={{
                    background: 'rgba(0,0,0,0.3)',
                    borderRadius: '10px',
                    border: '1px solid #2a5a3a',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '40px 1fr 60px 60px',
                      background: '#1a4a2e',
                      padding: '10px 16px',
                      gap: '8px',
                    }}
                  >
                    {['POS', 'PLAYER', 'TO PAR', 'STATUS'].map((h) => (
                      <span
                        key={h}
                        style={{
                          fontSize: '10px',
                          letterSpacing: '2px',
                          color: '#d4af37',
                        }}
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                  {liveData.slice(0, 30).map((g, i) => (
                    <div
                      key={g.displayName}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '40px 1fr 60px 60px',
                        padding: '8px 16px',
                        gap: '8px',
                        borderTop: '1px solid #1a3a2a',
                        background:
                          ALL_GOLFERS.includes(g.displayName) ||
                          ALL_GOLFERS.includes(g.name)
                            ? 'rgba(212,175,55,0.06)'
                            : 'transparent',
                      }}
                    >
                      <span style={{ color: '#8aad8a', fontSize: '13px' }}>
                        {g.position === 'cut' ? 'CUT' : g.position}
                      </span>
                      <span
                        style={{
                          fontSize: '13px',
                          color:
                            ALL_GOLFERS.includes(g.displayName) ||
                            ALL_GOLFERS.includes(g.name)
                              ? '#d4af37'
                              : '#d0e0d0',
                          fontWeight:
                            ALL_GOLFERS.includes(g.displayName) ||
                            ALL_GOLFERS.includes(g.name)
                              ? 700
                              : 400,
                        }}
                      >
                        {g.displayName}
                      </span>
                      <ToPar val={g.toPar} />
                      <span
                        style={{
                          fontSize: '11px',
                          color:
                            g.status === 'active'
                              ? '#6be07a'
                              : g.status === 'cut'
                              ? '#e07070'
                              : '#6a9a6a',
                        }}
                      >
                        {g.status}
                      </span>
                    </div>
                  ))}
                </div>
                <div
                  style={{
                    fontSize: '11px',
                    color: '#4a7a5a',
                    marginTop: '8px',
                    textAlign: 'right',
                  }}
                >
                  Highlighted = pool picks · Source: ESPN · Auto-refreshes every
                  60s
                </div>
              </div>
            )}
          </div>
        )}

        {/* PRIZES */}
        {!loading && tab === 'prizes' && (
          <div>
            <SectionTitle>Prize Breakdown</SectionTitle>
            <div style={{ textAlign: 'center', marginBottom: '28px' }}>
              <div
                style={{
                  fontSize: '11px',
                  letterSpacing: '4px',
                  color: '#8aad8a',
                  marginBottom: '6px',
                }}
              >
                TOTAL POT
              </div>
              <div
                style={{
                  fontFamily: "'Playfair Display',serif",
                  fontSize: '56px',
                  fontWeight: 900,
                  background: 'linear-gradient(135deg,#d4af37,#f5e07a)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {CURRENCY}
                {pool}
              </div>
              <div style={{ color: '#6a8a6a', fontSize: '13px' }}>
                {entries.length} entries × {CURRENCY}
                {ENTRY_FEE}
              </div>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3,1fr)',
                gap: '14px',
                marginBottom: '28px',
              }}
            >
              {[
                ['🥇', '1st', '50%'],
                ['🥈', '2nd', '30%'],
                ['🥉', '3rd', '20%'],
              ].map(([medal, place, pct], i) => (
                <div
                  key={place}
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: `1px solid ${i === 0 ? '#d4af37' : '#2a5a3a'}`,
                    borderRadius: '10px',
                    padding: '20px',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: '32px' }}>{medal}</div>
                  <div
                    style={{
                      fontFamily: "'Playfair Display',serif",
                      fontSize: '16px',
                      color: '#d4af37',
                      margin: '6px 0 2px',
                    }}
                  >
                    {place} Place
                  </div>
                  <div
                    style={{
                      fontSize: '12px',
                      color: '#6a9a6a',
                      marginBottom: '8px',
                    }}
                  >
                    {pct} of pot
                  </div>
                  <div
                    style={{
                      fontFamily: "'Playfair Display',serif",
                      fontSize: '28px',
                      fontWeight: 900,
                      color: '#f0e8d0',
                    }}
                  >
                    {CURRENCY}
                    {prizes[i]}
                  </div>
                </div>
              ))}
            </div>
            <SectionTitle>Current Standings</SectionTitle>
            {rankedEntries.length === 0 ? (
              <div style={{ color: '#6a9a6a', fontSize: '14px' }}>
                No entries yet.
              </div>
            ) : (
              rankedEntries.slice(0, 3).map((e, i) => (
                <div
                  key={e.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '12px 18px',
                    background: 'rgba(255,255,255,0.04)',
                    borderRadius: '8px',
                    marginBottom: '8px',
                    border: '1px solid #2a5a3a',
                  }}
                >
                  <span style={{ marginRight: '12px', fontSize: '20px' }}>
                    {'🥇🥈🥉'[i]}
                  </span>
                  <span
                    style={{
                      flex: 1,
                      fontFamily: "'Playfair Display',serif",
                      fontSize: '16px',
                    }}
                  >
                    {e.name}
                  </span>
                  <span
                    style={{
                      color: '#8aad8a',
                      fontSize: '13px',
                      marginRight: '16px',
                    }}
                  >
                    {e.total} pts
                  </span>
                  <span
                    style={{
                      fontFamily: "'Playfair Display',serif",
                      fontSize: '20px',
                      fontWeight: 700,
                      color: '#d4af37',
                    }}
                  >
                    {CURRENCY}
                    {prizes[i] ?? 0}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
