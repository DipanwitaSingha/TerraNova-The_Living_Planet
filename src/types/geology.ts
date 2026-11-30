export type GeologicalCategory =
  | 'Desert'
  | 'Island'
  | 'Volcano'
  | 'Mountain'
  | 'Valley'
  | 'Canyon'
  | 'Glacier'
  | 'Plateau'
  | 'Forest'
  | 'Coastal';

export type RiskTier = 'LOW' | 'MODERATE' | 'HIGH' | 'EXTREME';

export interface GeoTimeEpoch {
  era: string;
  mya: string;
  title: string;
  description: string;
}

export interface VolcanoDetails {
  activityStatus: 'Active' | 'Dormant' | 'Extinct';
  volcanoType: string;
  lastKnownEruption: string;
  alertLevel: string;
  nearbyPopulation: string;
  hazardZones: string[];
  gvpId: string;
}

export interface EnvironmentalChangeMetric {
  indicator: string;
  rate: string;
  baselinePeriod: string;
  significance: string;
  series: { year: number; value: number; unit: string }[];
}

export interface EmergencyFacility {
  name: string;
  type: 'Hospital' | 'Rescue Base' | 'Park Ranger' | 'Coast Guard' | 'Volcano Observatory';
  distanceKm: number;
  notes: string;
}

export interface GeologicalFormation {
  id: string;
  name: string;
  country: string;
  continent: string;
  category: GeologicalCategory;
  classification: string;
  lat: number;
  lng: number;
  elevationM: number;
  prominenceOrDepth: string;
  areaOrLength: string;
  age: string;
  rockComposition: string;
  formationHistory: string;
  terrainCharacteristics: string;
  avgTempC: number;
  tempRangeC: string;
  annualRainfallMm: number;
  humidityPct: number;
  seasonalClimate: string;
  biodiversity: string;
  nearbySettlements: string[];
  bestVisitingSeason: string;
  monthlySafetyIndex: number[]; // 12 values (0-100 suitability Jan..Dec)
  accessibility: string;
  environmentalImportance: string;
  conservationStatus: string;
  imageUrl?: string;
  geologicalRisks: {
    name: string;
    severity: RiskTier;
    explanation: string;
  }[];
  climaticRisks: {
    name: string;
    severity: RiskTier;
    explanation: string;
  }[];
  baselineScores: {
    overall: number;
    geological: number;
    climatic: number;
    weather: number;
  };
  overallTier: RiskTier;
  historicalDisasters: {
    year: string;
    event: string;
    impact: string;
  }[];
  safetyPrecautions: string[];
  recommendedEquipment: string[];
  volcanoDetails?: VolcanoDetails;
  geologicalEpochs: GeoTimeEpoch[];
  environmentalChange: EnvironmentalChangeMetric;
  climateHistoryDecadal: {
    decade: string;
    avgTempC: number;
    anomalyC: number;
    precipMm: number;
  }[];
  emergencyFacilities: EmergencyFacility[];
  emergencyNumber: string;
  knowledgeFact: string;
  mlTerrainFeatures: {
    slopeDeg: number;
    seismicZoneIndex: number; // 0-1
    soilPermeability: number; // 0-1
    vegetationDensity: number; // 0-1
    coastalExposure: number; // 0-1
  };
}

export interface LiveWeatherReport {
  source: string;
  fetchedAt: string;
  lat: number;
  lng: number;
  current: {
    temperatureC: number;
    apparentTempC: number;
    humidityPct: number;
    precipitationMm: number;
    rainMm: number;
    cloudCoverPct: number;
    pressureHpa: number;
    windSpeedKmh: number;
    windDirectionDeg: number;
    uvIndex: number;
    visibilityKm: number;
    weatherCode: number;
    weatherLabel: string;
  };
  daily: {
    date: string;
    tempMaxC: number;
    tempMinC: number;
    precipSumMm: number;
    windMaxKmh: number;
    uvMax: number;
    weatherCode: number;
  }[];
}

export interface LiveEarthquake {
  id: string;
  title: string;
  place: string;
  magnitude: number;
  depthKm: number;
  lat: number;
  lng: number;
  timeIso: string;
  tsunami: boolean;
  url: string;
  distanceKm?: number;
}

export interface LiveNaturalEvent {
  id: string;
  title: string;
  category: string;
  lat: number;
  lng: number;
  dateIso: string;
  sourceUrl: string;
  closed: boolean;
}

export interface MLFeatureContribution {
  factor: string;
  rawValue: string;
  contributionPct: number;
  direction: 'increases' | 'mitigates';
}

export interface MLSubModelResult {
  modelName: string;
  algorithm: string;
  score: number;
  tier: RiskTier;
  summary: string;
  topDrivers: MLFeatureContribution[];
}

export interface MLAssessmentResult {
  generatedAt: string;
  dataBasis: 'Live Open-Meteo + Terrain Features' | 'Climate Normals + Terrain Features (Simulation/Fallback)';
  overallSusceptibilityScore: number;
  overallTier: RiskTier;
  subModels: MLSubModelResult[];
  recommendedWindowAdvice: string;
  modelBenchmarks: {
    task: string;
    algorithm: string;
    dataset: string;
    accuracy: number;
    precision: number;
    recall: number;
    f1Score: number;
    rocAuc: number;
  }[];
  scientificDisclaimer: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  referencedLocations?: string[];
}
