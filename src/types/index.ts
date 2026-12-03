/**
 * Barrel export for all type definitions.
 *
 * This file re-exports everything from the type files, allowing
 * cleaner imports throughout the application:
 *
 *   import { CameraConfig, TelemetryFieldId } from '@/types';
 *
 * Instead of:
 *   import { CameraConfig } from '@/types/camera.types';
 *   import { TelemetryFieldId } from '@/types/telemetry.types';
 */

// Camera types
export type { CameraConfig, CameraState, CameraStateMap } from './camera.types';
export type { ThreatLevelType, PlatformData, IcebergCalculationData } from './platform.type';
export type { FloatFile } from './float.types';
export { ThreatLevel } from './platform.type';
// Telemetry types
export type {
  TelemetryFieldId,
  TelemetryCategory,
  TelemetryFieldMeta,
  TelemetrySelectionState,
} from './telemetry.types';
export type { DetectionResult } from './detection.types';
// CoPilot page types
export type { AppState, AppStateContextValue, AppStateAction, TelemetryPayload } from './AppState';

// eDNA Calculator types
export type { SpeciesEntry, EdnaCalculatorState } from './edna.types';

// Session config types
export type {
  SessionConfig,
  SessionEvent,
  SessionMission,
  SessionTaskAssignment,
} from './session.types';

// Photogrammetry types
export type {
  ReconstructionStatus,
  PhotogrammetryState,
  JobStatus,
  JobResponse,
  UploadResponse,
  RunResponse,
  ScaleResponse,
  ManualCADResponse,
} from './photogrammetry.types';
export type { ApiError } from './api.types';
export { createApiError } from './api.types';
export type { DetectionResponse, ModelResponse, CrabDetection } from './crab-detection.types';
export type { SettingsState } from './settings.types';

// Controller Input types
export type {
  Reading,
  InputSource,
  ControllerInputMessage,
  DisarmReason,
  ArmBlockedReason,
} from './controller.types';
