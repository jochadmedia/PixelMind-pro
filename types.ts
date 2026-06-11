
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

export interface LightSource {
  type: 'key' | 'fill' | 'rim' | 'ambient';
  angle: number; // angle in degrees around the subject (0-360)
  distance: number; // distance index (1-10)
  intensity: number; // percentage (0-100)
  colorTemp: number; // Kelvin (e.g. 3200 for warm, 5600 for daylight)
  equipment?: string; // Optional specific gear suggestion
}

export interface CameraSetup {
  angle: 'low' | 'eye-level' | 'high' | 'overhead' | 'dutch';
  focalLength: string; // e.g. "35mm", "85mm"
  lensType: 'anamorphic' | 'spherical' | 'prime' | 'zoom';
  shotSize: 'ecu' | 'cu' | 'mcu' | 'ms' | 'mws' | 'ws' | 'els';
}

export interface AIStudioParameters {
  midjourneyPrompt: string;
  styleReferenceUrl?: string;
  styleSeed?: string;
  runwayMotion: {
    pan: number; // -10 to 10
    tilt: number; // -10 to 10
    zoom: number; // -10 to 10
    roll: number; // -10 to 10
  };
}

export interface CinematicBlueprintData {
  lights: LightSource[];
  camera: CameraSetup;
  aiParameters: AIStudioParameters;
}

// Modify AnalysisResult to store parsed blueprint data
export interface AnalysisResult {
  text: string;
  timestamp: number;
  mediaUrl: string;
  prompt: string;
  type: 'image' | 'video';
  insights?: TimestampedInsight[];
  regions?: DetectedRegion[];
  blueprint?: CinematicBlueprintData;
}

