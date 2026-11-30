import React, { useState } from 'react';
import { Calendar, ShieldCheck, AlertTriangle, Download, ArrowLeftRight, Hospital } from 'lucide-react';
import type {
  GeologicalFormation,
  LiveEarthquake,
  LiveWeatherReport,
} from '../types/geology';
import { FORMATIONS, FORMATIONS_BY_ID } from '../data/formations';
import { getRiskBorderClass, getRiskTextClass, MONTHS_SHORT } from '../utils/riskStyles';

interface TravelPlannerViewProps {
  selectedFormation: GeologicalFormation;
  onSelectFormation: (f: GeologicalFormation) => void;
  liveWeather: LiveWeatherReport | null;
  nearbyQuakes: LiveEarthquake[];
}

export const TravelPlannerView: React.FC<TravelPlannerViewProps> = ({
  selectedFormation,
  onSelectFormation,
  liveWeather,
  nearbyQuakes,
}) => {
  const [monthIdx, setMonthIdx] = useState<number>(new Date().getMonth());
  const [compareIds, setCompareIds] = useState<string[]>(['sahara', 'iceland', 'himalayas']);

  const monthlySuitability = selectedFormation.monthlySafetyIndex[monthIdx] ?? 70;
  const seasonLabel =
    monthlySuitability >= 80
      ? 'Optimal Travel Window'
      : monthlySuitability >= 55
      ? 'Moderate Caution Window'
      : 'Elevated Hazard Window (Off-Peak)';

  const comparedFormations = compareIds
    .map((id) => FORMATIONS_BY_ID[id])
    .filter((f): f is GeologicalFormation => Boolean(f));

  const exportSafetyBrief = () => {
    const lines = [
      `TERRA NOVA DESTINATION SAFETY REPORT`,
      `Generated: ${new Date().toISOString()}`,
      `Destination: ${selectedFormation.name} (${selectedFormation.country}, ${selectedFormation.continent})`,
      `Coordinates: ${selectedFormation.lat.toFixed(4)}, ${selectedFormation.lng.toFixed(4)} | Elevation: ${selectedFormation.elevationM} m`,
      `Intended Month: ${MONTHS_SHORT[monthIdx]} (Climatic Suitability Index: ${monthlySuitability}/100 — ${seasonLabel})`,
      `Recommended Window: ${selectedFormation.bestVisitingSeason}`,
      `Historical Risk Tier: ${selectedFormation.overallTier} (${selectedFormation.baselineScores.overall}/100)`,
      ``,
      `LIVE SNAPSHOT:`,
      liveWeather
        ? `Open-Meteo (${liveWeather.fetchedAt}): ${liveWeather.current.temperatureC}°C, ${liveWeather.current.weatherLabel}, Wind ${liveWeather.current.windSpeedKmh} km/h, Humidity ${liveWeather.current.humidityPct}%`
        : `Live weather snapshot not loaded; consult local meteorological agencies prior to departure.`,
      `USGS Earthquakes within 600 km (past 7d): ${nearbyQuakes.length}`,
      ``,
      `KEY GEOLOGICAL HAZARDS:`,
      ...selectedFormation.geologicalRisks.map((r) => `- [${r.severity}] ${r.name}: ${r.explanation}`),
      ``,
      `KEY CLIMATIC HAZARDS:`,
      ...selectedFormation.climaticRisks.map((r) => `- [${r.severity}] ${r.name}: ${r.explanation}`),
      ``,
      `SAFETY PRECAUTIONS:`,
      ...selectedFormation.safetyPrecautions.map((p) => `- ${p}`),
      ``,
      `RECOMMENDED EQUIPMENT:`,
      ...selectedFormation.recommendedEquipment.map((eq) => `- ${eq}`),
      ``,
      `EMERGENCY SERVICES (${selectedFormation.emergencyNumber}):`,
      ...selectedFormation.emergencyFacilities.map(
        (fac) => `- ${fac.name} (${fac.type}, ~${fac.distanceKm} km): ${fac.notes}`
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `terra-nova-safety-${selectedFormation.id}-${MONTHS_SHORT[monthIdx].toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Travel Planner & Destination Safety Checker</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Evaluate intended travel dates against seasonal climate matrices, geological hazards, rescue infrastructure, and side-by-side comparisons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select destination for safety planner"
            value={selectedFormation.id}
            onChange={(e) => {
              const found = FORMATIONS.find((f) => f.id === e.target.value);
              if (found) onSelectFormation(found);
            }}
            className="rounded-lg border border-slate-700 bg-[#0D1424] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
          >
            {FORMATIONS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Select intended travel month"
            value={monthIdx}
            onChange={(e) => setMonthIdx(Number(e.target.value))}
            className="rounded-lg border border-slate-700 bg-[#0D1424] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
          >
            {MONTHS_SHORT.map((m, idx) => (
              <option key={m} value={idx}>
                Travel Month: {m}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={exportSafetyBrief}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Download Safety Report
          </button>
        </div>
      </div>

      {/* Safety Report Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0D1424] p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs font-mono text-cyan-400">
                EXPEDITION BRIEF · {MONTHS_SHORT[monthIdx].toUpperCase()} DEPARTURE
              </div>
              <h3 className="text-lg font-semibold text-white mt-1">{selectedFormation.name}</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {selectedFormation.country} · Optimal Window: {selectedFormation.bestVisitingSeason}
              </p>
            </div>
            <div className="text-right">
              <div className="font-mono text-2xl font-semibold text-white tabular-nums">
                {monthlySuitability}/100
              </div>
              <div
                className={`text-xs font-medium ${
                  monthlySuitability >= 80
                    ? 'text-emerald-400'
                    : monthlySuitability >= 55
                    ? 'text-cyan-300'
                    : 'text-amber-400'
                }`}
              >
                {seasonLabel}
              </div>
            </div>
          </div>

          {/* 12-month bar selector */}
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" />
              Click any month to inspect seasonal suitability:
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
              {selectedFormation.monthlySafetyIndex.map((val, idx) => {
                const active = idx === monthIdx;
                return (
                  <button
                    key={MONTHS_SHORT[idx]}
                    type="button"
                    onClick={() => setMonthIdx(idx)}
                    className={`rounded-md p-1.5 text-center border transition-colors ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/15'
                        : 'border-slate-800 bg-[#080D18] hover:border-slate-600'
                    }`}
                  >
                    <div className="font-mono text-[10px] text-slate-400">{MONTHS_SHORT[idx]}</div>
                    <div
                      className={`font-mono text-xs font-semibold mt-0.5 ${
                        val >= 80 ? 'text-emerald-400' : val >= 55 ? 'text-cyan-300' : 'text-amber-400'
                      }`}
                    >
                      {val}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Expected Conditions & Accessibility */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-lg border border-slate-800 bg-[#080D18] p-3.5">
              <div className="font-semibold text-slate-200 mb-1">Seasonal Climate & Live Note</div>
              <p className="text-slate-400 leading-relaxed">{selectedFormation.seasonalClimate}</p>
              {liveWeather && (
                <p className="text-cyan-300 font-mono mt-2">
                  Live now: {liveWeather.current.temperatureC}°C · {liveWeather.current.weatherLabel} · Wind{' '}
                  {liveWeather.current.windSpeedKmh} km/h
                </p>
              )}
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#080D18] p-3.5">
              <div className="font-semibold text-slate-200 mb-1">Accessibility & Logistics</div>
              <p className="text-slate-400 leading-relaxed">{selectedFormation.accessibility}</p>
              <p className="text-slate-300 mt-2">
                Nearby hubs: {selectedFormation.nearbySettlements.join(', ')}
              </p>
            </div>
          </div>

          {/* Emergency Facilities */}
          <div className="rounded-lg border border-slate-800 bg-[#080D18] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                <Hospital className="w-3.5 h-3.5" />
                Emergency & Rescue Contacts
              </span>
              <span className="font-mono text-white">Dial: {selectedFormation.emergencyNumber}</span>
            </div>
            {selectedFormation.emergencyFacilities.map((f) => (
              <div key={f.name} className="flex justify-between text-xs text-slate-300">
                <span>
                  {f.name} <span className="text-slate-500">({f.type})</span>
                </span>
                <span className="font-mono text-slate-400">~{f.distanceKm} km</span>
              </div>
            ))}
          </div>
        </div>

        {/* Checklist Column */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              Mandatory Travel Precautions
            </div>
            <ul className="space-y-2 text-xs text-slate-300 list-disc pl-4 leading-relaxed">
              {selectedFormation.safetyPrecautions.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-5 space-y-3">
            <div className="text-sm font-semibold text-cyan-300">Recommended Expedition Equipment</div>
            <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
              {selectedFormation.recommendedEquipment.map((eq) => (
                <li key={eq}>{eq}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-400">
              <AlertTriangle className="w-4 h-4" />
              Active Nearby Seismicity Check
            </div>
            <p className="text-xs text-slate-300">
              {nearbyQuakes.length > 0
                ? `${nearbyQuakes.length} USGS earthquake(s) M3.0+ detected within 600 km in the past 7 days (largest M${Math.max(
                    ...nearbyQuakes.map((q) => q.magnitude)
                  ).toFixed(1)}).`
                : 'Zero M3.0+ USGS earthquakes recorded within 600 km in the past 7 days.'}
            </p>
          </div>
        </div>
      </div>

      {/* Side-by-Side Destination Comparison */}
      <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-cyan-400" />
            <h3 className="text-base font-semibold text-white">Multi-Destination Comparison Matrix</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {[0, 1, 2].map((slot) => (
              <select
                key={slot}
                aria-label={`Compare destination slot ${slot + 1}`}
                value={compareIds[slot]}
                onChange={(e) => {
                  const next = [...compareIds];
                  next[slot] = e.target.value;
                  setCompareIds(next);
                }}
                className="rounded-md border border-slate-700 bg-[#080D18] px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
              >
                {FORMATIONS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name.split('(')[0].trim()}
                  </option>
                ))}
              </select>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono">
                <th className="py-2.5 pr-4">Parameter</th>
                {comparedFormations.map((f) => (
                  <th key={f.id} className="py-2.5 pr-4 text-white font-sans text-sm">
                    {f.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              <tr>
                <td className="py-2.5 pr-4 text-slate-400">Category / Region</td>
                {comparedFormations.map((f) => (
                  <td key={f.id} className="py-2.5 pr-4 text-slate-200">
                    {f.category} · {f.country}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-400">Elevation</td>
                {comparedFormations.map((f) => (
                  <td key={f.id} className="py-2.5 pr-4 font-mono text-white">
                    {f.elevationM.toLocaleString()} m
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-400">Mean Temp / Rainfall</td>
                {comparedFormations.map((f) => (
                  <td key={f.id} className="py-2.5 pr-4 font-mono text-slate-200">
                    {f.avgTempC}°C · {f.annualRainfallMm} mm/yr
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-400">Overall Risk Tier</td>
                {comparedFormations.map((f) => (
                  <td key={f.id} className="py-2.5 pr-4">
                    <span className={`px-2 py-0.5 rounded border font-mono ${getRiskBorderClass(f.overallTier)}`}>
                      {f.overallTier} ({f.baselineScores.overall})
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-400">Geo vs Climate Risk</td>
                {comparedFormations.map((f) => (
                  <td key={f.id} className="py-2.5 pr-4 font-mono text-slate-300">
                    Geo {f.baselineScores.geological} / Clim {f.baselineScores.climatic}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-400">Primary Hazard</td>
                {comparedFormations.map((f) => (
                  <td key={f.id} className={`py-2.5 pr-4 ${getRiskTextClass(f.overallTier)}`}>
                    {f.geologicalRisks[0]?.name || f.climaticRisks[0]?.name}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-400">Best Visiting Window</td>
                {comparedFormations.map((f) => (
                  <td key={f.id} className="py-2.5 pr-4 text-emerald-300">
                    {f.bestVisitingSeason}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-400">Suitability in {MONTHS_SHORT[monthIdx]}</td>
                {comparedFormations.map((f) => (
                  <td key={f.id} className="py-2.5 pr-4 font-mono text-white">
                    {f.monthlySafetyIndex[monthIdx]}/100
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
