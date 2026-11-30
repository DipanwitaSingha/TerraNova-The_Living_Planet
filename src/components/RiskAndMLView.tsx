import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Brain, Sliders, AlertCircle, RefreshCw } from 'lucide-react';
import type {
  GeologicalFormation,
  LiveWeatherReport,
  MLAssessmentResult,
} from '../types/geology';
import { FORMATIONS } from '../data/formations';
import { getRiskBorderClass, getRiskTextClass, getRiskBarClass } from '../utils/riskStyles';

interface RiskAndMLViewProps {
  selectedFormation: GeologicalFormation;
  onSelectFormation: (f: GeologicalFormation) => void;
  liveWeather: LiveWeatherReport | null;
}

export const RiskAndMLView: React.FC<RiskAndMLViewProps> = ({
  selectedFormation,
  onSelectFormation,
  liveWeather,
}) => {
  const [tempC, setTempC] = useState(selectedFormation.avgTempC);
  const [humidityPct, setHumidityPct] = useState(selectedFormation.humidityPct);
  const [windKmh, setWindKmh] = useState(18);
  const [precip7dMm, setPrecip7dMm] = useState(Math.round(selectedFormation.annualRainfallMm / 52));
  const [pressureHpa, setPressureHpa] = useState(1012);
  const [usingLive, setUsingLive] = useState(false);

  const [assessment, setAssessment] = useState<MLAssessmentResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync inputs when formation or liveWeather updates
  useEffect(() => {
    if (liveWeather) {
      const precip7d = liveWeather.daily.reduce((acc, d) => acc + d.precipSumMm, 0);
      setTempC(liveWeather.current.temperatureC);
      setHumidityPct(liveWeather.current.humidityPct);
      setWindKmh(liveWeather.current.windSpeedKmh);
      setPrecip7dMm(Number(precip7d.toFixed(1)));
      setPressureHpa(liveWeather.current.pressureHpa);
      setUsingLive(true);
    } else {
      setTempC(selectedFormation.avgTempC);
      setHumidityPct(selectedFormation.humidityPct);
      setWindKmh(18);
      setPrecip7dMm(Math.round(selectedFormation.annualRainfallMm / 52));
      setPressureHpa(1012);
      setUsingLive(false);
    }
  }, [selectedFormation.id, liveWeather]);

  const runAssessment = async (liveFlag: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ml/assess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formationId: selectedFormation.id,
          tempC,
          humidityPct,
          windKmh,
          precip7dMm,
          pressureHpa,
          hasLiveWeather: liveFlag,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ML assessment failed');
      setAssessment(json as MLAssessmentResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to execute ML assessment');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runAssessment(usingLive);
  }, [selectedFormation.id, usingLive]);

  const applyLiveConditions = () => {
    if (!liveWeather) return;
    const precip7d = liveWeather.daily.reduce((acc, d) => acc + d.precipSumMm, 0);
    setTempC(liveWeather.current.temperatureC);
    setHumidityPct(liveWeather.current.humidityPct);
    setWindKmh(liveWeather.current.windSpeedKmh);
    setPrecip7dMm(Number(precip7d.toFixed(1)));
    setPressureHpa(liveWeather.current.pressureHpa);
    setUsingLive(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-white">
            AI/ML Environmental Risk & Susceptibility Engine
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Distinguishes historical hazard exposure baselines from live meteorological telemetry and explainable ML susceptibility scores.
          </p>
        </div>
        <select
          aria-label="Select formation for ML risk modeling"
          value={selectedFormation.id}
          onChange={(e) => {
            const found = FORMATIONS.find((f) => f.id === e.target.value);
            if (found) onSelectFormation(found);
          }}
          className="rounded-lg border border-slate-700 bg-[#0D1424] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
        >
          {FORMATIONS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name} ({f.category})
            </option>
          ))}
        </select>
      </div>

      {/* Historical vs ML Model Separation Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-4">
          <div className="text-xs text-slate-400">Historical Hazard Baseline</div>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="font-mono text-2xl font-semibold text-white tabular-nums">
              {selectedFormation.baselineScores.overall}/100
            </span>
            <span className={`font-mono text-xs font-semibold ${getRiskTextClass(selectedFormation.overallTier)}`}>
              {selectedFormation.overallTier}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            Geo {selectedFormation.baselineScores.geological} · Climate {selectedFormation.baselineScores.climatic} · Weather {selectedFormation.baselineScores.weather}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-4">
          <div className="text-xs text-slate-400">ML Susceptibility Output</div>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="font-mono text-2xl font-semibold text-white tabular-nums">
              {assessment ? `${assessment.overallSusceptibilityScore}/100` : '--'}
            </span>
            {assessment && (
              <span className={`font-mono text-xs font-semibold ${getRiskTextClass(assessment.overallTier)}`}>
                {assessment.overallTier}
              </span>
            )}
          </div>
          <div className="text-[11px] text-cyan-300 mt-2 truncate">
            {assessment?.dataBasis ?? 'Computing model...'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-4">
          <div className="text-xs text-slate-400">Terrain Slope & Seismic Zone</div>
          <div className="font-mono text-2xl font-semibold text-white mt-1.5 tabular-nums">
            {selectedFormation.mlTerrainFeatures.slopeDeg}°
          </div>
          <div className="text-[11px] text-slate-400 mt-2 font-mono">
            Seismic PGA Index {(selectedFormation.mlTerrainFeatures.seismicZoneIndex * 100).toFixed(0)}/100
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-4">
          <div className="text-xs text-slate-400">Safe Visiting Window</div>
          <div className="text-base font-semibold text-emerald-300 mt-1.5">
            {selectedFormation.bestVisitingSeason}
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            {selectedFormation.geologicalRisks[0]?.name}
          </div>
        </div>
      </div>

      {/* Interactive Meteorological Scenario Simulator + Sub-Model Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls Column */}
        <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#0D1424] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Sliders className="w-4 h-4 text-cyan-400" />
              ML Parameter Inputs
            </div>
            {liveWeather && (
              <button
                type="button"
                onClick={applyLiveConditions}
                className="text-xs text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
              >
                Reset to Live Weather
              </button>
            )}
          </div>

          <p className="text-xs text-slate-400">
            Adjust atmospheric variables to test sensitivity across flood, landslide, heatwave, wildfire, and weather models.
          </p>

          <div className="space-y-3 text-xs">
            <label className="block">
              <div className="flex justify-between text-slate-300 mb-1">
                <span>Surface Temperature</span>
                <span className="font-mono text-white">{tempC.toFixed(1)} °C</span>
              </div>
              <input
                type="range"
                min={-40}
                max={52}
                step={0.5}
                value={tempC}
                onChange={(e) => {
                  setTempC(Number(e.target.value));
                  setUsingLive(false);
                }}
                className="w-full accent-cyan-400"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-slate-300 mb-1">
                <span>Relative Humidity</span>
                <span className="font-mono text-white">{humidityPct}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                step={1}
                value={humidityPct}
                onChange={(e) => {
                  setHumidityPct(Number(e.target.value));
                  setUsingLive(false);
                }}
                className="w-full accent-cyan-400"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-slate-300 mb-1">
                <span>Wind Speed (10m)</span>
                <span className="font-mono text-white">{windKmh.toFixed(1)} km/h</span>
              </div>
              <input
                type="range"
                min={0}
                max={160}
                step={1}
                value={windKmh}
                onChange={(e) => {
                  setWindKmh(Number(e.target.value));
                  setUsingLive(false);
                }}
                className="w-full accent-cyan-400"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-slate-300 mb-1">
                <span>7-Day Accumulated Rainfall</span>
                <span className="font-mono text-white">{precip7dMm.toFixed(1)} mm</span>
              </div>
              <input
                type="range"
                min={0}
                max={450}
                step={2}
                value={precip7dMm}
                onChange={(e) => {
                  setPrecip7dMm(Number(e.target.value));
                  setUsingLive(false);
                }}
                className="w-full accent-cyan-400"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-slate-300 mb-1">
                <span>Surface Pressure</span>
                <span className="font-mono text-white">{pressureHpa} hPa</span>
              </div>
              <input
                type="range"
                min={940}
                max={1045}
                step={1}
                value={pressureHpa}
                onChange={(e) => {
                  setPressureHpa(Number(e.target.value));
                  setUsingLive(false);
                }}
                className="w-full accent-cyan-400"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => runAssessment(usingLive)}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Running Susceptibility Models...' : 'Run ML Risk Assessment'}
          </button>

          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>

        {/* Sub-models + Chart */}
        <div className="lg:col-span-8 space-y-5">
          {assessment && (
            <>
              <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Brain className="w-4 h-4 text-cyan-400" />
                    Susceptibility Comparison Across 5 ML Models
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    Computed {new Date(assessment.generatedAt).toUTCString().slice(17, 25)} UTC
                  </span>
                </div>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={assessment.subModels.map((m) => ({
                        name: m.modelName.replace(' Analysis', '').replace(' Prediction', '').replace(' Classification', '').replace(' Susceptibility', ''),
                        score: m.score,
                      }))}
                      layout="vertical"
                      margin={{ left: 10, right: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                      <XAxis type="number" domain={[0, 100]} stroke="#64748B" fontSize={11} />
                      <YAxis type="category" dataKey="name" width={120} stroke="#CBD5E1" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#080D18',
                          borderColor: '#334155',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="score" name="Susceptibility (0-100)" fill="#06B6D4" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-slate-300 mt-3 pt-3 border-t border-slate-800">
                  {assessment.recommendedWindowAdvice}
                </p>
              </div>

              {/* Explainable AI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assessment.subModels.map((model) => (
                  <div key={model.modelName} className="rounded-xl border border-slate-800 bg-[#0D1424] p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-semibold text-white">{model.modelName}</h4>
                        <div className="text-[11px] font-mono text-slate-400">{model.algorithm}</div>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-xs font-mono rounded border ${getRiskBorderClass(
                          model.tier
                        )}`}
                      >
                        {model.score} · {model.tier}
                      </span>
                    </div>

                    <div className="h-1.5 w-full rounded bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full ${getRiskBarClass(model.tier)}`}
                        style={{ width: `${model.score}%` }}
                      />
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{model.summary}</p>

                    <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                      <div className="text-[11px] font-medium text-slate-400">
                        Explainable Feature Attribution
                      </div>
                      {model.topDrivers.map((drv) => (
                        <div key={drv.factor} className="flex items-center justify-between text-xs">
                          <span className="text-slate-300 truncate pr-2">
                            {drv.factor} <span className="font-mono text-slate-500">({drv.rawValue})</span>
                          </span>
                          <span
                            className={`font-mono whitespace-nowrap ${
                              drv.direction === 'increases' ? 'text-amber-300' : 'text-emerald-400'
                            }`}
                          >
                            {drv.direction === 'increases' ? `+${drv.contributionPct}` : `-${drv.contributionPct}`} pts
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Documented Evaluation Metrics Table */}
      {assessment && (
        <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Model Architecture & Benchmark Evaluation Metrics
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Offline cross-validation performance on historical benchmark datasets (distinct from live single-site predictions).
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-mono">
                  <th className="py-2 pr-4">Task</th>
                  <th className="py-2 pr-4">Algorithm</th>
                  <th className="py-2 pr-4">Reference Dataset</th>
                  <th className="py-2 pr-4 text-right">Accuracy</th>
                  <th className="py-2 pr-4 text-right">Precision</th>
                  <th className="py-2 pr-4 text-right">Recall</th>
                  <th className="py-2 pr-4 text-right">F1</th>
                  <th className="py-2 text-right">ROC-AUC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {assessment.modelBenchmarks.map((b) => (
                  <tr key={b.task} className="text-slate-200">
                    <td className="py-2.5 pr-4 font-medium text-white">{b.task}</td>
                    <td className="py-2.5 pr-4 text-cyan-300">{b.algorithm}</td>
                    <td className="py-2.5 pr-4 text-slate-400">{b.dataset}</td>
                    <td className="py-2.5 pr-4 text-right font-mono">{b.accuracy.toFixed(2)}</td>
                    <td className="py-2.5 pr-4 text-right font-mono">{b.precision.toFixed(2)}</td>
                    <td className="py-2.5 pr-4 text-right font-mono">{b.recall.toFixed(2)}</td>
                    <td className="py-2.5 pr-4 text-right font-mono">{b.f1Score.toFixed(2)}</td>
                    <td className="py-2.5 text-right font-mono text-emerald-400">{b.rocAuc.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg border border-slate-800 bg-[#080D18] p-3 text-xs text-slate-400">
            <AlertCircle className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <span>{assessment.scientificDisclaimer}</span>
          </div>
        </div>
      )}
    </div>
  );
};
