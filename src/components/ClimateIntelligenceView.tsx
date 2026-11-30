import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  AreaChart,
  Area,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { RefreshCw, Thermometer, Wind, Droplets, Eye, Gauge, Sun, Cloud } from 'lucide-react';
import type { GeologicalFormation, LiveWeatherReport } from '../types/geology';
import { FORMATIONS } from '../data/formations';

interface ClimateIntelligenceViewProps {
  selectedFormation: GeologicalFormation;
  onSelectFormation: (f: GeologicalFormation) => void;
  liveWeather: LiveWeatherReport | null;
  weatherLoading: boolean;
  weatherError: string | null;
  onRefreshWeather: () => void;
}

export const ClimateIntelligenceView: React.FC<ClimateIntelligenceViewProps> = ({
  selectedFormation,
  onSelectFormation,
  liveWeather,
  weatherLoading,
  weatherError,
  onRefreshWeather,
}) => {
  return (
    <div className="space-y-6">
      {/* Top Location Selector & Timestamp */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Climate Intelligence & Environmental Change</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Live Open-Meteo atmospheric observations paired with multi-decade anomaly and satellite change records.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            aria-label="Select location for climate analysis"
            value={selectedFormation.id}
            onChange={(e) => {
              const found = FORMATIONS.find((f) => f.id === e.target.value);
              if (found) onSelectFormation(found);
            }}
            className="rounded-lg border border-slate-700 bg-[#0D1424] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
          >
            {FORMATIONS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.country})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onRefreshWeather}
            disabled={weatherLoading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0D1424] px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500 hover:text-cyan-300 disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
            Refresh Live
          </button>
        </div>
      </div>

      {/* Live Meteorological Grid */}
      <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Live Atmospheric Conditions · {selectedFormation.name}
          </div>
          {liveWeather ? (
            <div className="font-mono text-xs text-slate-400">
              {liveWeather.source} · {new Date(liveWeather.fetchedAt).toUTCString()}
            </div>
          ) : (
            <div className="font-mono text-xs text-slate-500">Awaiting live telemetry</div>
          )}
        </div>

        {weatherError && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 mb-4">
            {weatherError} — Showing historical climate normals below instead of fabricated live readings.
          </div>
        )}

        {liveWeather ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="rounded-lg border border-slate-800 bg-[#080D18] p-3.5">
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5 text-cyan-400" /> Temperature
              </div>
              <div className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">
                {liveWeather.current.temperatureC}°C
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Feels {liveWeather.current.apparentTempC}°C · {liveWeather.current.weatherLabel}
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#080D18] p-3.5">
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-cyan-400" /> Humidity & Rain
              </div>
              <div className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">
                {liveWeather.current.humidityPct}%
              </div>
              <div className="text-xs text-slate-400 mt-0.5 font-mono">
                Precip {liveWeather.current.precipitationMm} mm/h
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#080D18] p-3.5">
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5 text-cyan-400" /> Wind Speed
              </div>
              <div className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">
                {liveWeather.current.windSpeedKmh} <span className="text-xs text-slate-400">km/h</span>
              </div>
              <div className="text-xs text-slate-400 mt-0.5 font-mono">
                Bearing {liveWeather.current.windDirectionDeg}°
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#080D18] p-3.5">
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-cyan-400" /> Pressure & Cloud
              </div>
              <div className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">
                {liveWeather.current.pressureHpa} <span className="text-xs text-slate-400">hPa</span>
              </div>
              <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1 font-mono">
                <Cloud className="w-3 h-3" /> {liveWeather.current.cloudCoverPct}% cover
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#080D18] p-3.5">
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-400" /> UV & Visibility
              </div>
              <div className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">
                UV {liveWeather.current.uvIndex}
              </div>
              <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1 font-mono">
                <Eye className="w-3 h-3" /> {liveWeather.current.visibilityKm} km visibility
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-slate-300">
            <div className="rounded-lg border border-slate-800 bg-[#080D18] p-3.5">
              <span className="text-slate-400 block">Historical Mean Temp</span>
              <span className="font-mono text-xl text-white mt-1 block">{selectedFormation.avgTempC}°C</span>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#080D18] p-3.5">
              <span className="text-slate-400 block">Seasonal Range</span>
              <span className="text-sm text-white mt-1 block">{selectedFormation.tempRangeC}</span>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#080D18] p-3.5">
              <span className="text-slate-400 block">Annual Precipitation</span>
              <span className="font-mono text-xl text-white mt-1 block">
                {selectedFormation.annualRainfallMm} mm
              </span>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#080D18] p-3.5">
              <span className="text-slate-400 block">Mean Relative Humidity</span>
              <span className="font-mono text-xl text-white mt-1 block">
                {selectedFormation.humidityPct}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Charts Row: 7-Day Live Forecast + Decadal Historical Anomaly */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-white">7-Day NWP Temperature & Precipitation Forecast</h3>
            <p className="text-xs text-slate-400">
              Daily max/min (°C) and total rainfall (mm) from Open-Meteo
            </p>
          </div>
          <div className="h-64 w-full">
            {liveWeather && liveWeather.daily.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={liveWeather.daily}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v: string) => v.slice(5)}
                    stroke="#64748B"
                    fontSize={11}
                  />
                  <YAxis yAxisId="temp" stroke="#64748B" fontSize={11} unit="°" />
                  <YAxis yAxisId="rain" orientation="right" stroke="#64748B" fontSize={11} unit="mm" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#080D18',
                      borderColor: '#334155',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    yAxisId="rain"
                    dataKey="precipSumMm"
                    name="Precipitation (mm)"
                    fill="#0284C7"
                    opacity={0.45}
                    radius={[3, 3, 0, 0]}
                  />
                  <Line
                    yAxisId="temp"
                    type="monotone"
                    dataKey="tempMaxC"
                    name="Max Temp (°C)"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    yAxisId="temp"
                    type="monotone"
                    dataKey="tempMinC"
                    name="Min Temp (°C)"
                    stroke="#22D3EE"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-lg">
                {weatherLoading ? 'Loading 7-day forecast...' : 'Live 7-day forecast unavailable'}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-white">Historical Decadal Warming Trend (1980s–2020s)</h3>
            <p className="text-xs text-slate-400">
              Mean temperature anomaly (°C relative to pre-1980 baseline) & precipitation
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={selectedFormation.climateHistoryDecadal}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="decade" stroke="#64748B" fontSize={11} />
                <YAxis yAxisId="anom" stroke="#64748B" fontSize={11} unit="°C" />
                <YAxis yAxisId="t" orientation="right" stroke="#64748B" fontSize={11} unit="°" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#080D18',
                    borderColor: '#334155',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  yAxisId="anom"
                  dataKey="anomalyC"
                  name="Thermal Anomaly (°C)"
                  fill="#F59E0B"
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  yAxisId="t"
                  type="monotone"
                  dataKey="avgTempC"
                  name="Decadal Mean (°C)"
                  stroke="#34D399"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Environmental Change Tracker */}
      <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-5">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <div className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Environmental Change Tracker
            </div>
            <h3 className="text-lg font-semibold text-white">
              {selectedFormation.environmentalChange.indicator}
            </h3>
            <div className="font-mono text-sm text-cyan-300">
              Observed Rate: {selectedFormation.environmentalChange.rate}
            </div>
            <div className="text-xs font-mono text-slate-400">
              Baseline Period: {selectedFormation.environmentalChange.baselinePeriod}
            </div>
            <p className="text-sm text-slate-300 leading-relaxed pt-1">
              {selectedFormation.environmentalChange.significance}
            </p>
          </div>

          <div className="lg:col-span-2 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={selectedFormation.environmentalChange.series}>
                <defs>
                  <linearGradient id="envTrendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="year" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#080D18',
                    borderColor: '#334155',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  name={selectedFormation.environmentalChange.series[0]?.unit || 'Value'}
                  stroke="#06B6D4"
                  strokeWidth={2.2}
                  fill="url(#envTrendGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
