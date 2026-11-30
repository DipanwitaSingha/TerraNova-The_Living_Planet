import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Globe2,
  Compass,
  CloudSun,
  ShieldAlert,
  Map as MapIcon,
  CalendarCheck,
  MessageSquare,
  Info,
  ArrowUpRight,
  Menu,
  X,
  Activity,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  CATEGORY_COLORS,
  FORMATIONS,
  FORMATIONS_BY_ID,
} from './data/formations';
import type {
  GeologicalCategory,
  GeologicalFormation,
  LiveEarthquake,
  LiveNaturalEvent,
  LiveWeatherReport,
  RiskTier,
} from './types/geology';
import { GeologicalGlobe } from './components/GeologicalGlobe';
import { FormationCardVisual } from './components/FormationCardVisual';
import { FormationDetailDrawer } from './components/FormationDetailDrawer';
import { ClimateIntelligenceView } from './components/ClimateIntelligenceView';
import { RiskAndMLView } from './components/RiskAndMLView';
import { GeospatialMapView } from './components/GeospatialMapView';
import { TravelPlannerView } from './components/TravelPlannerView';
import { TerraAIChat } from './components/TerraAIChat';
import { getRiskTextClass } from './utils/riskStyles';

type WorkspaceTab = 'climate' | 'risk' | 'map' | 'planner' | 'ai';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function App() {
  const [selectedFormation, setSelectedFormation] = useState<GeologicalFormation>(
    FORMATIONS_BY_ID['mount-etna'] || FORMATIONS[0]
  );
  const [drawerFormation, setDrawerFormation] = useState<GeologicalFormation | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<GeologicalCategory | 'All'>('All');
  const [riskFilter, setRiskFilter] = useState<RiskTier | 'All'>('All');
  const [continentFilter, setContinentFilter] = useState<string>('All');

  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceTab>('climate');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Live Telemetry State
  const [liveWeather, setLiveWeather] = useState<LiveWeatherReport | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const [earthquakes, setEarthquakes] = useState<LiveEarthquake[]>([]);
  const [eqUpdatedAt, setEqUpdatedAt] = useState<string | null>(null);
  const [eqError, setEqError] = useState<string | null>(null);

  const [naturalEvents, setNaturalEvents] = useState<LiveNaturalEvent[]>([]);
  const [eonetUpdatedAt, setEonetUpdatedAt] = useState<string | null>(null);
  const [eonetError, setEonetError] = useState<string | null>(null);

  // Fetch Global USGS Earthquakes + NASA EONET Events once on mount
  useEffect(() => {
    let active = true;
    const loadGlobalHazards = async () => {
      try {
        const res = await fetch('/api/live/earthquakes');
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'USGS error');
        if (active) {
          setEarthquakes(data.earthquakes || []);
          setEqUpdatedAt(data.fetchedAt || new Date().toISOString());
          setEqError(null);
        }
      } catch (e) {
        if (active) setEqError(e instanceof Error ? e.message : 'USGS feed unavailable');
      }

      try {
        const res = await fetch('/api/live/events');
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'NASA EONET error');
        if (active) {
          setNaturalEvents(data.events || []);
          setEonetUpdatedAt(data.fetchedAt || new Date().toISOString());
          setEonetError(null);
        }
      } catch (e) {
        if (active) setEonetError(e instanceof Error ? e.message : 'NASA EONET unavailable');
      }
    };

    void loadGlobalHazards();
    return () => {
      active = false;
    };
  }, []);

  // Fetch Live Weather for the currently selected formation
  const fetchWeatherForFormation = useCallback(async (f: GeologicalFormation) => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const res = await fetch(`/api/live/weather?lat=${f.lat}&lng=${f.lng}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Open-Meteo unavailable');
      setLiveWeather(data as LiveWeatherReport);
    } catch (e) {
      setLiveWeather(null);
      setWeatherError(e instanceof Error ? e.message : 'Live weather fetch failed');
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchWeatherForFormation(selectedFormation);
  }, [selectedFormation, fetchWeatherForFormation]);

  // Earthquakes within 600 km of the selected formation
  const nearbyQuakes = useMemo(() => {
    return earthquakes
      .map((eq) => ({
        ...eq,
        distanceKm: Math.round(
          haversineKm(selectedFormation.lat, selectedFormation.lng, eq.lat, eq.lng)
        ),
      }))
      .filter((eq) => (eq.distanceKm ?? 9999) <= 600)
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  }, [earthquakes, selectedFormation.lat, selectedFormation.lng]);

  // Filtered Formations for Explore Grid & Search
  const filteredFormations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FORMATIONS.filter((f) => {
      if (activeCategory !== 'All' && f.category !== activeCategory) return false;
      if (riskFilter !== 'All' && f.overallTier !== riskFilter) return false;
      if (continentFilter !== 'All' && f.continent !== continentFilter) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.country.toLowerCase().includes(q) ||
        f.continent.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.classification.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, activeCategory, riskFilter, continentFilter]);

  const continents = useMemo(() => {
    return ['All', ...Array.from(new Set(FORMATIONS.map((f) => f.continent)))];
  }, []);

  const jumpToWorkspace = (tab: WorkspaceTab) => {
    setActiveWorkspace(tab);
    document.getElementById('intelligence-workspace')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToSection = (id: string, tab?: WorkspaceTab) => {
    if (tab) setActiveWorkspace(tab);
    setMobileMenuOpen(false);
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }, 30);
  };

  return (
    <div className="min-h-screen bg-[#060A12] text-slate-100 flex flex-col">
      {/* Top Navigation Bar (Clean 3-Zone Single-Row Contract) */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060A12]/92">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Terra Nova
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-300">
            <button
              type="button"
              onClick={() => scrollToSection('top')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Globe
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('explore-earth')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Explore Earth
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('intelligence-workspace', 'climate')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Climate
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('intelligence-workspace', 'risk')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Risk & ML
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('intelligence-workspace', 'map')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              2D Map
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('intelligence-workspace', 'planner')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Planner
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about-terra-nova')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              About
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('intelligence-workspace', 'ai')}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 rounded-lg hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0"
            >
              Ask Terra AI
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-lg border border-slate-800 text-slate-300 hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-800 bg-[#080D18] px-4 py-3 grid grid-cols-2 gap-2 text-sm">
            <button
              type="button"
              onClick={() => scrollToSection('top')}
              className="text-left py-2 px-3 rounded hover:bg-slate-800/60 text-slate-200"
            >
              Geological Globe
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('explore-earth')}
              className="text-left py-2 px-3 rounded hover:bg-slate-800/60 text-slate-200"
            >
              Explore Earth
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('intelligence-workspace', 'climate')}
              className="text-left py-2 px-3 rounded hover:bg-slate-800/60 text-slate-200"
            >
              Climate Intelligence
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('intelligence-workspace', 'risk')}
              className="text-left py-2 px-3 rounded hover:bg-slate-800/60 text-slate-200"
            >
              Risk & ML Engine
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('intelligence-workspace', 'map')}
              className="text-left py-2 px-3 rounded hover:bg-slate-800/60 text-slate-200"
            >
              2D Hazard Map
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('intelligence-workspace', 'planner')}
              className="text-left py-2 px-3 rounded hover:bg-slate-800/60 text-slate-200"
            >
              Travel Planner
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('intelligence-workspace', 'ai')}
              className="text-left py-2 px-3 rounded hover:bg-slate-800/60 text-cyan-300"
            >
              Terra AI
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('about-terra-nova')}
              className="text-left py-2 px-3 rounded hover:bg-slate-800/60 text-slate-200"
            >
              About
            </button>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* HERO + INTERACTIVE 3D GEOLOGICAL GLOBE */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-6 pb-10 space-y-6">
          {/* Hero Header & Global Search */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-7 space-y-2">
              <div className="text-xs font-mono uppercase tracking-[0.16em] text-cyan-400">
                Planetary Geospatial & Climate Risk Intelligence
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-white leading-[1.15] text-balance">
                Explore the Earth. Understand Its Risks. Discover Its Wonders.
              </h1>
            </div>

            <div className="lg:col-span-5 space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Sahara, Mount Etna, Himalayas, Great Barrier Reef..."
                  aria-label="Search geological formations worldwide"
                  className="w-full rounded-xl border border-slate-700 bg-[#0D1424] pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
                {searchQuery.trim().length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-30 max-h-64 overflow-y-auto rounded-xl border border-slate-700 bg-[#0B1220] divide-y divide-slate-800">
                    {filteredFormations.length === 0 ? (
                      <div className="p-3 text-xs text-slate-400">No formations match "{searchQuery}".</div>
                    ) : (
                      filteredFormations.slice(0, 8).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            setSelectedFormation(f);
                            setDrawerFormation(f);
                            setSearchQuery('');
                          }}
                          className="w-full px-4 py-2.5 text-left hover:bg-slate-800/70 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-sm font-medium text-white">{f.name}</div>
                            <div className="text-xs text-slate-400">
                              {f.category} · {f.country} · {f.elevationM} m
                            </div>
                          </div>
                          <span className={`font-mono text-xs ${getRiskTextClass(f.overallTier)}`}>
                            {f.overallTier}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 px-1">
                <span>
                  {eqError
                    ? 'USGS seismic feed offline'
                    : `USGS Seismic: ${earthquakes.length} M3.0+ events (7d)`}
                </span>
                <span>
                  {eonetError
                    ? 'NASA EONET offline'
                    : `NASA EONET: ${naturalEvents.length} active open events`}
                </span>
              </div>
            </div>
          </div>

          {/* Category Filter Bar for 3D Globe & Discovery */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveCategory('All')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                activeCategory === 'All'
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-[#0D1424] text-slate-300 hover:text-white'
              }`}
            >
              All Formations ({FORMATIONS.length})
            </button>
            {ALL_CATEGORIES.map((cat) => {
              const count = FORMATIONS.filter((f) => f.category === cat).length;
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/15 text-white'
                      : 'border-slate-800 bg-[#0D1424] text-slate-300 hover:text-white'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-sm shrink-0"
                    style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                    aria-hidden="true"
                  />
                  {cat} ({count})
                </button>
              );
            })}
          </div>

          {/* 3D Globe Stage + Focused Site Telemetry Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 h-[560px] lg:h-[620px] rounded-2xl overflow-hidden border border-slate-800">
              <GeologicalGlobe
                formations={FORMATIONS}
                selectedFormation={selectedFormation}
                activeCategory={activeCategory}
                earthquakes={earthquakes}
                naturalEvents={naturalEvents}
                onSelectFormation={(f) => {
                  setSelectedFormation(f);
                  setDrawerFormation(f);
                }}
              />
            </div>

            {/* Active Site Brief Card */}
            <aside className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#0D1424] flex flex-col justify-between overflow-hidden">
              <div>
                <FormationCardVisual formation={selectedFormation} className="h-44" />
                <div className="p-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                      <span>{selectedFormation.category.toUpperCase()} · {selectedFormation.continent.toUpperCase()}</span>
                      <span className={getRiskTextClass(selectedFormation.overallTier)}>
                        {selectedFormation.overallTier} RISK
                      </span>
                    </div>
                    <h2 className="text-xl font-semibold text-white mt-1">{selectedFormation.name}</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {selectedFormation.country} · {selectedFormation.lat.toFixed(2)}°, {selectedFormation.lng.toFixed(2)}°
                    </p>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                    {selectedFormation.formationHistory}
                  </p>

                  {/* Live Weather + Elevation Metrics */}
                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800 text-xs">
                    <div>
                      <span className="text-slate-400 block">Elevation</span>
                      <span className="font-mono text-sm font-semibold text-white">
                        {selectedFormation.elevationM.toLocaleString()} m
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Live Temp</span>
                      <span className="font-mono text-sm font-semibold text-cyan-300">
                        {weatherLoading
                          ? '...'
                          : liveWeather
                          ? `${liveWeather.current.temperatureC}°C`
                          : `${selectedFormation.avgTempC}°C*`}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">7d Quakes</span>
                      <span className="font-mono text-sm font-semibold text-amber-300">
                        {nearbyQuakes.length} <span className="text-[10px] text-slate-400">(&lt;600km)</span>
                      </span>
                    </div>
                  </div>

                  {/* Top Hazards */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs">
                    <div className="text-slate-400 font-medium">Primary Hazard Drivers</div>
                    <div className="flex items-center justify-between text-slate-200">
                      <span className="truncate pr-2">{selectedFormation.geologicalRisks[0]?.name}</span>
                      <span className={`font-mono ${getRiskTextClass(selectedFormation.geologicalRisks[0]?.severity || 'MODERATE')}`}>
                        {selectedFormation.geologicalRisks[0]?.severity}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-200">
                      <span className="truncate pr-2">{selectedFormation.climaticRisks[0]?.name}</span>
                      <span className={`font-mono ${getRiskTextClass(selectedFormation.climaticRisks[0]?.severity || 'MODERATE')}`}>
                        {selectedFormation.climaticRisks[0]?.severity}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 pt-0 space-y-2">
                <button
                  type="button"
                  onClick={() => setDrawerFormation(selectedFormation)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
                >
                  Open Full Geological & Risk Profile
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => jumpToWorkspace('risk')}
                    className="rounded-lg border border-slate-700 bg-[#080D18] px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500 transition-colors"
                  >
                    ML Susceptibility
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToWorkspace('planner')}
                    className="rounded-lg border border-slate-700 bg-[#080D18] px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500 transition-colors"
                  >
                    Safety Planner
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* EXPLORE THE EARTH — GEOGRAPHICAL DISCOVERY ENGINE */}
        <section id="explore-earth" className="border-t border-slate-800/80 bg-[#070B14] py-12">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <div className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                  Geographical Discovery Engine
                </div>
                <h2 className="text-2xl font-semibold text-white mt-1">
                  Explore Earth’s Formations & Natural Hazards
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Filter by continent"
                  value={continentFilter}
                  onChange={(e) => setContinentFilter(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-[#0D1424] px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
                >
                  {continents.map((c) => (
                    <option key={c} value={c}>
                      Continent: {c}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by risk tier"
                  value={riskFilter}
                  onChange={(e) => setRiskFilter(e.target.value as RiskTier | 'All')}
                  className="rounded-lg border border-slate-700 bg-[#0D1424] px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
                >
                  <option value="All">Risk Tier: All</option>
                  <option value="LOW">LOW</option>
                  <option value="MODERATE">MODERATE</option>
                  <option value="HIGH">HIGH</option>
                  <option value="EXTREME">EXTREME</option>
                </select>
              </div>
            </div>

            {filteredFormations.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-8 text-center text-sm text-slate-400">
                No geological formations match the current category, continent, or risk filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredFormations.map((f) => (
                  <article
                    key={f.id}
                    className={`group rounded-xl border bg-[#0D1424] overflow-hidden flex flex-col justify-between transition-colors ${
                      selectedFormation.id === f.id
                        ? 'border-cyan-500/70'
                        : 'border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <FormationCardVisual formation={f} className="h-44" />
                      <div className="p-5 space-y-2.5">
                        <div className="flex items-center justify-between text-xs text-slate-400">
                          <span>
                            {f.category} · {f.continent} · {f.elevationM.toLocaleString()} m
                          </span>
                          <span className={`font-mono font-semibold ${getRiskTextClass(f.overallTier)}`}>
                            {f.overallTier}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-white">{f.name}</h3>
                        <p className="text-xs text-slate-400">
                          {f.country} · Best season: {f.bestVisitingSeason}
                        </p>
                        <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                          {f.terrainCharacteristics}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-4 pt-2 flex items-center justify-between border-t border-slate-800/70">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFormation(f);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-xs font-medium text-cyan-300 hover:text-cyan-200 transition-colors"
                      >
                        Focus on 3D Globe
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFormation(f);
                          setDrawerFormation(f);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-white hover:text-cyan-300 transition-colors"
                      >
                        Inspect Profile
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* INTEGRATED SCIENTIFIC & AI INTELLIGENCE WORKSPACE */}
        <section id="intelligence-workspace" className="border-t border-slate-800/80 py-12">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-6">
            {/* Workspace Module Switcher */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-4">
              {(
                [
                  { id: 'climate', label: 'Climate Intelligence', icon: CloudSun },
                  { id: 'risk', label: 'AI/ML Risk Analysis', icon: ShieldAlert },
                  { id: 'map', label: '2D Geospatial & Hazard Map', icon: MapIcon },
                  { id: 'planner', label: 'Travel Safety Planner', icon: CalendarCheck },
                  { id: 'ai', label: 'Terra AI Assistant', icon: MessageSquare },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeWorkspace === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveWorkspace(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                      active
                        ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                        : 'border-slate-800 bg-[#0D1424] text-slate-300 hover:text-white hover:border-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {activeWorkspace === 'climate' && (
              <ClimateIntelligenceView
                selectedFormation={selectedFormation}
                onSelectFormation={setSelectedFormation}
                liveWeather={liveWeather}
                weatherLoading={weatherLoading}
                weatherError={weatherError}
                onRefreshWeather={() => void fetchWeatherForFormation(selectedFormation)}
              />
            )}

            {activeWorkspace === 'risk' && (
              <RiskAndMLView
                selectedFormation={selectedFormation}
                onSelectFormation={setSelectedFormation}
                liveWeather={liveWeather}
              />
            )}

            {activeWorkspace === 'map' && (
              <GeospatialMapView
                selectedFormation={selectedFormation}
                onSelectFormation={setSelectedFormation}
                earthquakes={earthquakes}
                naturalEvents={naturalEvents}
              />
            )}

            {activeWorkspace === 'planner' && (
              <TravelPlannerView
                selectedFormation={selectedFormation}
                onSelectFormation={setSelectedFormation}
                liveWeather={liveWeather}
                nearbyQuakes={nearbyQuakes}
              />
            )}

            {activeWorkspace === 'ai' && (
              <TerraAIChat selectedFormation={selectedFormation} liveWeather={liveWeather} />
            )}
          </div>
        </section>

        {/* ABOUT TERRA NOVA & AUTHORITATIVE DATA SOURCES */}
        <section id="about-terra-nova" className="border-t border-slate-800/80 bg-[#070B14] py-12">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
                  <Info className="w-4 h-4" />
                  About Terra Nova
                </div>
                <h2 className="text-2xl font-semibold text-white">
                  Terra Nova: The Living World — Explore Beyond Boundaries. Understand Beyond Maps.
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Terra Nova bridges planetary Earth science and expedition safety. Every destination combines verified lithology, tectonic history, decadal climate records, live atmospheric & seismic feeds, and transparent machine learning susceptibility modeling.
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Scientific Integrity Policy: Live weather (Open-Meteo), seismicity (USGS), and natural hazard events (NASA EONET) display real upstream timestamps and never fabricate alerts. Algorithmic ML susceptibility scores are explicitly separated from official national geological or meteorological advisories.
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-white">
                    <Globe2 className="w-4 h-4 text-cyan-400" />
                    Earth Observation & Climate Feeds
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Open-Meteo NWP Forecast, NASA EONET v3 Natural Events, NASA GIBS / Earthdata benchmarks, Copernicus ERA5 reanalysis, and NOAA ocean/climate indices.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-white">
                    <Activity className="w-4 h-4 text-amber-400" />
                    Geological & Seismic Authorities
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    USGS Earthquake Hazards GeoJSON feed, Smithsonian Global Volcanism Program (GVP), GDACS alert frameworks, Natural Earth boundaries, and SRTM/Copernicus DEM terrain parameters.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-white">
                    <Compass className="w-4 h-4 text-emerald-400" />
                    Geospatial Mapping & Telemetry
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Three.js procedural PBR 3D Earth globe paired with Leaflet 2D ESRI Satellite, OpenTopoMap topographic contours, and OpenStreetMap infrastructure layers.
                  </p>
                  {eqUpdatedAt && (
                    <div className="font-mono text-[11px] text-slate-500 pt-1">
                      Last USGS sync: {new Date(eqUpdatedAt).toUTCString().slice(17, 25)} UTC
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-4 space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-white">
                    <MessageSquare className="w-4 h-4 text-cyan-400" />
                    Terra AI Research Assistant
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Powered server-side by Gemini (@google/genai) grounded in Terra Nova’s geological database and live atmospheric telemetry.
                  </p>
                  {eonetUpdatedAt && (
                    <div className="font-mono text-[11px] text-slate-500 pt-1">
                      Last EONET sync: {new Date(eonetUpdatedAt).toUTCString().slice(17, 25)} UTC
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 bg-[#060A12] py-6">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Terra Nova: The Living World — Geospatial & Climate Risk Intelligence</span>
          <span>Explore Beyond Boundaries. Understand Beyond Maps.</span>
        </div>
      </footer>

      {/* Destination Profile Inspection Drawer */}
      {drawerFormation && (
        <FormationDetailDrawer
          formation={drawerFormation}
          liveWeather={drawerFormation.id === selectedFormation.id ? liveWeather : null}
          weatherLoading={weatherLoading}
          weatherError={weatherError}
          nearbyQuakes={
            drawerFormation.id === selectedFormation.id
              ? nearbyQuakes
              : earthquakes
                  .map((eq) => ({
                    ...eq,
                    distanceKm: Math.round(
                      haversineKm(drawerFormation.lat, drawerFormation.lng, eq.lat, eq.lng)
                    ),
                  }))
                  .filter((eq) => (eq.distanceKm ?? 9999) <= 600)
          }
          onClose={() => setDrawerFormation(null)}
          onOpenSection={(sec) => jumpToWorkspace(sec)}
        />
      )}
    </div>
  );
}
