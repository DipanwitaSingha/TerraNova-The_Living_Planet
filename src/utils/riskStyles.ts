import type { RiskTier } from '../types/geology';

export function getRiskTextClass(tier: RiskTier): string {
  switch (tier) {
    case 'EXTREME':
      return 'text-red-400';
    case 'HIGH':
      return 'text-amber-400';
    case 'MODERATE':
      return 'text-cyan-300';
    case 'LOW':
      return 'text-emerald-400';
  }
}

export function getRiskBarClass(tier: RiskTier): string {
  switch (tier) {
    case 'EXTREME':
      return 'bg-red-500';
    case 'HIGH':
      return 'bg-amber-500';
    case 'MODERATE':
      return 'bg-cyan-400';
    case 'LOW':
      return 'bg-emerald-500';
  }
}

export function getRiskBorderClass(tier: RiskTier): string {
  switch (tier) {
    case 'EXTREME':
      return 'border-red-500/40 bg-red-500/10 text-red-300';
    case 'HIGH':
      return 'border-amber-500/40 bg-amber-500/10 text-amber-300';
    case 'MODERATE':
      return 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300';
    case 'LOW':
      return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300';
  }
}

export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
