
export interface DetectedRegion {
  id: string;
  label: string;
  description: string;
  x: number; // percentage 0-100
  y: number;
  width: number;
  height: number;
  color?: string;
}

export interface AnalysisPreset {
  id: string;
  label: string;
  icon: string;
  prompt: string;
  description: string;
}

export interface TimestampedInsight {
  timestamp: number;
  label: string;
  type: 'motion' | 'object' | 'narrative' | 'technical' | 'scene';
  description: string;
  selected?: boolean;
}

export interface VoiceCommandEntry {
  command: string;
  timestamp: number;
  triggeredAction?: string;
}

export interface WatermarkConfig {
  text: string;
  logoUrl?: string;
  opacity: number;
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  enabled: boolean;
}

export interface CommanderConfig {
  wakeWords: string[];
  sensitivity: number; // Threshold for command length or confidence
}

export interface AnalysisResult {
  text: string;
  timestamp: number;
  mediaUrl: string;
  prompt: string;
  type: 'image' | 'video';
  insights?: TimestampedInsight[];
  regions?: DetectedRegion[];
}

export interface QuickAction {
  id: string;
  label: string;
  prompt: string;
  icon: string;
  color: string;
}

export enum AnalysisState {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export type AppTab = 'image' | 'video' | 'live';
export type HistoryTab = 'archive' | 'voice';
