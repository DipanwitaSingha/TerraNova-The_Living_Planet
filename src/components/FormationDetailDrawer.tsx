import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  Compass,
  Clock,
  ShieldAlert,
  Hospital,
  Flame,
  CloudRain,
  Thermometer,
  Wind,
  ArrowUpRight,
  MapPin,
  BookOpen,
} from 'lucide-react';
import type {
  GeologicalFormation,
  LiveEarthquake,
  LiveWeatherReport,
} from '../types/geology';
import { FormationCardVisual } from './FormationCardVisual';
import { getRiskBarClass, getRiskBorderClass, getRiskTextClass, MONTHS_SHORT } from '../utils/riskStyles';

interface FormationDetailDrawerProps {
  formation: GeologicalFormation;
  liveWeather: LiveWeatherReport | null;
  weatherLoading: boolean;
  weatherError: string | null;
  nearbyQuakes: LiveEarthquake[];
  onClose: () => void;
  onOpenSection: (section: 'climate' | 'risk' | 'map' | 'planner' | 'ai') => void;
}

export const FormationDetailDrawer: React.FC<FormationDetailDrawerProps> = ({
  formation,
  liveWeather,
  weatherLoading,
  weatherError,
  nearbyQuakes,
  onClose,
  onOpenSection,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'hazards' | 'geotime' | 'emergency'>('overview');

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-label={`${formation.name} Geological Profile`}
    >
      <div className="relative w-full max-w-2xl h-full overflow-y-auto bg-[#080D18] border-l border-slate-800 flex flex-col">
        {/* Top Close Bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 bg-[#080D18]/95 border-b border-slate-800">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
              <span>{formation.category.toUpperCase()}</span>
              <span aria-hidden="true">/</span>
              <span>{formation.country}</span>
              <span aria-hidden="true">/</span>
              <span className="tabular-nums">
                {formation.lat.toFixed(2)}°, {formation.lng.toFixed(2)}°
              </span>
            </div>
            <h2 className="text-xl font-semibold text-white truncate mt-0.5">{formation.name}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close destination profile"
            className="ml-4 inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Visual Hero */}
        <FormationCardVisual formation={formation} className="h-52 shrink-0" />

        {/* Quick Deep-Dive Workspace Actions */}
        <div className="px-6 py-3 bg-[#0B1220] border-b border-slate-800 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 mr-1">Analyze in:</span>
          <button
            type="button"
            onClick={() => {
              onOpenSection('climate');
              onClose();
            }}
            className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300 transition-colors whitespace-nowrap"
          >
            Climate Lab
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenSection('risk');
              onClose();
            }}
            className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300 transition-colors whitespace-nowrap"
          >
            ML Risk Engine
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenSection('map');
              onClose();
            }}
            className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300 transition-colors whitespace-nowrap"
          >
            2D Hazard Map
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenSection('planner');
              onClose();
            }}
            className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:border-cyan-500/60 hover:text-cyan-300 transition-colors whitespace-nowrap"
          >
            Safety Planner
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenSection('ai');
              onClose();
            }}
            className="px-2.5 py-1 text-xs font-medium rounded-md bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25 transition-colors whitespace-nowrap"
          >
            Ask Terra AI
          </button>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="px-6 pt-4 border-b border-slate-800 flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'overview', label: 'Profile & Climate' },
              { id: 'hazards', label: 'Hazards & Volcano' },
              { id: 'geotime', label: 'Geological Time' },
              { id: 'emergency', label: 'Safety & Rescue' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === t.id
                  ? 'border-cyan-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-6 flex-1">
          {activeTab === 'overview' && (
            <>
              {/* Live Telemetry Strip */}
              <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-slate-300">
                    Real-Time Atmospheric Telemetry (Open-Meteo)
                  </span>
                  {liveWeather && (
                    <span className="font-mono text-[11px] text-slate-400">
                      Updated {new Date(liveWeather.fetchedAt).toUTCString().slice(17, 25)} UTC
                    </span>
                  )}
                </div>

                {weatherLoading && (
                  <p className="text-xs text-slate-400">Fetching live atmospheric observations...</p>
                )}
                {weatherError && !weatherLoading && (
                  <p className="text-xs text-amber-400">{weatherError}</p>
                )}
                {liveWeather && !weatherLoading && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Thermometer className="w-3 h-3 text-cyan-400" /> Current
                      </div>
                      <div className="font-mono text-lg font-semibold text-white tabular-nums">
                        {liveWeather.current.temperatureC}°C
                      </div>
                      <div className="text-[11px] text-slate-400">{liveWeather.current.weatherLabel}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Wind className="w-3 h-3 text-cyan-400" /> Wind
                      </div>
                      <div className="font-mono text-lg font-semibold text-white tabular-nums">
                        {liveWeather.current.windSpeedKmh} <span className="text-xs text-slate-400">km/h</span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        Dir {liveWeather.current.windDirectionDeg}°
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1">
                        <CloudRain className="w-3 h-3 text-cyan-400" /> Humidity
                      </div>
                      <div className="font-mono text-lg font-semibold text-white tabular-nums">
                        {liveWeather.current.humidityPct}%
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {liveWeather.current.pressureHpa} hPa
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">UV / Visibility</div>
                      <div className="font-mono text-lg font-semibold text-white tabular-nums">
                        UV {liveWeather.current.uvIndex}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {liveWeather.current.visibilityKm} km vis
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Core Geographical & Geological Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-b border-slate-800 pb-5">
                <div>
                  <div className="text-xs text-slate-400">Classification</div>
                  <div className="text-sm font-medium text-slate-100 mt-0.5">{formation.classification}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Continent</div>
                  <div className="text-sm font-medium text-slate-100 mt-0.5">{formation.continent}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Elevation</div>
                  <div className="text-sm font-mono font-medium text-slate-100 mt-0.5 tabular-nums">
                    {formation.elevationM.toLocaleString()} m ASL
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Relief / Scale</div>
                  <div className="text-sm text-slate-200 mt-0.5">{formation.prominenceOrDepth}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Extent</div>
                  <div className="text-sm font-mono text-slate-200 mt-0.5">{formation.areaOrLength}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Geological Age</div>
                  <div className="text-sm text-slate-200 mt-0.5">{formation.age}</div>
                </div>
              </div>

              {/* Formation History & Terrain */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                    Geological Formation & History
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed mt-1.5">{formation.formationHistory}</p>
                  <p className="text-xs font-mono text-slate-400 mt-2">
                    Lithology: {formation.rockComposition}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                    Terrain Characteristics
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed mt-1.5">
                    {formation.terrainCharacteristics}
                  </p>
                </div>
              </div>

              {/* Climate & Ecology Grid */}
              <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-4 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Climate Normals & Biodiversity
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block">Mean Temp</span>
                    <span className="font-mono text-sm text-white">{formation.avgTempC}°C</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Thermal Range</span>
                    <span className="text-slate-200">{formation.tempRangeC}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Annual Rainfall</span>
                    <span className="font-mono text-sm text-white">{formation.annualRainfallMm} mm</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Mean Humidity</span>
                    <span className="font-mono text-sm text-white">{formation.humidityPct}%</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-800/80 space-y-2 text-xs text-slate-300">
                  <p>
                    <strong className="text-slate-200">Seasonal Climate:</strong> {formation.seasonalClimate}
                  </p>
                  <p>
                    <strong className="text-slate-200">Biodiversity & Wildlife:</strong> {formation.biodiversity}
                  </p>
                  <p>
                    <strong className="text-slate-200">Environmental Importance:</strong>{' '}
                    {formation.environmentalImportance}
                  </p>
                  <p>
                    <strong className="text-slate-200">Conservation Status:</strong>{' '}
                    {formation.conservationStatus}
                  </p>
                </div>
              </div>

              {/* Settlements, Access, Best Window */}
              <div className="space-y-2.5 text-sm text-slate-300">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-medium text-white">Nearby Settlements: </span>
                    {formation.nearbySettlements.join(' · ')}
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Compass className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-medium text-white">Best Visiting Window: </span>
                    {formation.bestVisitingSeason}
                  </div>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed pl-6">
                  <strong className="text-slate-300">Accessibility:</strong> {formation.accessibility}
                </p>
              </div>

              {/* Geological Knowledge Card */}
              <div className="rounded-lg border border-slate-800 bg-[#0B1324] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                  <BookOpen className="w-4 h-4" />
                  Geological Field Note
                </div>
                <p className="text-sm text-slate-200 mt-1.5 leading-relaxed">{formation.knowledgeFact}</p>
              </div>
            </>
          )}

          {activeTab === 'hazards' && (
            <>
              {/* Historical Risk Baseline Banner */}
              <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-400">
                      Historical & Terrain Hazard Baseline (Non-Live)
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="font-mono text-2xl font-semibold text-white tabular-nums">
                        {formation.baselineScores.overall} / 100
                      </span>
                      <span
                        className={`px-2 py-0.5 text-xs font-mono font-medium rounded border ${getRiskBorderClass(
                          formation.overallTier
                        )}`}
                      >
                        {formation.overallTier} EXPOSURE
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mt-4 pt-3 border-t border-slate-800 text-xs">
                  <div>
                    <div className="text-slate-400">Geological Index</div>
                    <div className="font-mono text-sm font-medium text-white mt-0.5">
                      {formation.baselineScores.geological}/100
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Climatic Index</div>
                    <div className="font-mono text-sm font-medium text-white mt-0.5">
                      {formation.baselineScores.climatic}/100
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Weather Volatility</div>
                    <div className="font-mono text-sm font-medium text-white mt-0.5">
                      {formation.baselineScores.weather}/100
                    </div>
                  </div>
                </div>
              </div>

              {/* Volcano Specific Intelligence */}
              {formation.volcanoDetails && (
                <div className="rounded-lg border border-red-500/30 bg-red-950/15 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold text-red-300 uppercase tracking-wider">
                      <Flame className="w-4 h-4" />
                      Volcanic Intelligence (GVP #{formation.volcanoDetails.gvpId})
                    </div>
                    <span className="font-mono text-xs text-red-300">
                      {formation.volcanoDetails.activityStatus.toUpperCase()}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
                    <div>
                      <span className="text-slate-400 block">Edifice Type</span>
                      <span>{formation.volcanoDetails.volcanoType}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Latest Known Eruption</span>
                      <span>{formation.volcanoDetails.lastKnownEruption}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Monitoring Status</span>
                      <span>{formation.volcanoDetails.alertLevel}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Exposed Population</span>
                      <span>{formation.volcanoDetails.nearbyPopulation}</span>
                    </div>
                  </div>
                  <div className="text-xs text-slate-300 pt-1">
                    <span className="text-slate-400">Mapped Hazard Zones: </span>
                    {formation.volcanoDetails.hazardZones.join(' · ')}
                  </div>
                </div>
              )}

              {/* Live Nearby USGS Seismicity */}
              <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Recent USGS Earthquakes (Within 600 km · Past 7 Days)
                  </h3>
                  <span className="font-mono text-xs text-slate-400">{nearbyQuakes.length} events</span>
                </div>
                {nearbyQuakes.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No M3.0+ seismic events recorded by USGS within 600 km in the past 7 days.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {nearbyQuakes.slice(0, 8).map((eq) => (
                      <div
                        key={eq.id}
                        className="flex items-center justify-between text-xs py-1.5 border-b border-slate-800/70 last:border-0"
                      >
                        <div className="min-w-0 pr-3">
                          <span className="font-mono font-semibold text-amber-300 mr-2">
                            M{eq.magnitude.toFixed(1)}
                          </span>
                          <span className="text-slate-200 truncate">{eq.place}</span>
                        </div>
                        <div className="font-mono text-[11px] text-slate-400 whitespace-nowrap">
                          {eq.distanceKm} km · {eq.depthKm} km deep
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Geological Risks with Explanations */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  Geological Risk Explanations
                </h3>
                {formation.geologicalRisks.map((r) => (
                  <div key={r.name} className="rounded-lg border border-slate-800 bg-[#0B1220] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-white">{r.name}</span>
                      <span className={`font-mono text-xs font-semibold ${getRiskTextClass(r.severity)}`}>
                        {r.severity}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{r.explanation}</p>
                  </div>
                ))}
              </div>

              {/* Climatic Risks */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                  Climatic & Weather Hazards
                </h3>
                {formation.climaticRisks.map((r) => (
                  <div key={r.name} className="rounded-lg border border-slate-800 bg-[#0B1220] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-white">{r.name}</span>
                      <span className={`font-mono text-xs font-semibold ${getRiskTextClass(r.severity)}`}>
                        {r.severity}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{r.explanation}</p>
                  </div>
                ))}
              </div>

              {/* Historical Disaster Records */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Historical Disaster Records
                </h3>
                {formation.historicalDisasters.map((d) => (
                  <div key={d.year + d.event} className="rounded-lg border border-slate-800 bg-[#0D1424] p-3 text-xs">
                    <div className="font-mono text-amber-300">{d.year} · {d.event}</div>
                    <p className="text-slate-300 mt-1">{d.impact}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {activeTab === 'geotime' && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  <Clock className="w-4 h-4" />
                  Geological Time Explorer
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Evolution of {formation.name} across deep geological time.
                </p>
              </div>

              <div className="space-y-4">
                {formation.geologicalEpochs.map((ep, idx) => (
                  <div key={ep.era + idx} className="rounded-lg border border-slate-800 bg-[#0D1424] p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-cyan-300">{ep.era}</span>
                      <span className="font-mono text-slate-400">{ep.mya}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-white mt-1">{ep.title}</h4>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{ep.description}</p>
                  </div>
                ))}
              </div>

              {/* Monthly Safe Travel Window Matrix */}
              <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">
                  Monthly Climatic Suitability Index (0–100)
                </h4>
                <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                  {formation.monthlySafetyIndex.map((score, i) => {
                    const tier =
                      score >= 80 ? 'LOW' : score >= 55 ? 'MODERATE' : score >= 35 ? 'HIGH' : 'EXTREME';
                    return (
                      <div key={MONTHS_SHORT[i]} className="text-center">
                        <div className="h-14 w-full bg-slate-900 rounded flex items-end overflow-hidden p-0.5">
                          <div
                            className={`w-full rounded-sm ${getRiskBarClass(tier)}`}
                            style={{ height: `${score}%` }}
                          />
                        </div>
                        <div className="font-mono text-[10px] text-slate-400 mt-1">{MONTHS_SHORT[i]}</div>
                        <div className="font-mono text-[10px] text-slate-200">{score}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'emergency' && (
            <div className="space-y-5">
              <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  <ShieldAlert className="w-4 h-4" />
                  Safety Precautions
                </div>
                <ul className="mt-2.5 space-y-2 text-sm text-slate-300 list-disc pl-5">
                  {formation.safetyPrecautions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  Recommended Field Equipment
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-sm text-slate-300 list-disc pl-5">
                  {formation.recommendedEquipment.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0D1424] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
                    <Hospital className="w-4 h-4" />
                    Nearby Emergency & Rescue Infrastructure
                  </div>
                  <span className="font-mono text-xs text-white">Emergency: {formation.emergencyNumber}</span>
                </div>
                {formation.emergencyFacilities.map((fac) => (
                  <div
                    key={fac.name}
                    className="flex items-start justify-between gap-4 border-t border-slate-800 pt-2.5 text-xs"
                  >
                    <div>
                      <div className="font-medium text-white">{fac.name}</div>
                      <div className="text-slate-400 mt-0.5">
                        {fac.type} · {fac.notes}
                      </div>
                    </div>
                    <span className="font-mono text-cyan-300 whitespace-nowrap">~{fac.distanceKm} km</span>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0B1220] p-3 text-xs text-slate-400 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Always consult official national civil-defense bulletins before entering remote or volcanic terrain.
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0 ml-auto" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
