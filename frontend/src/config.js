/**
 * Frontend Configuration
 */

export const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export const SYSTEM_VERSION = '2.1.0';
export const DESIGN_LANGUAGE = 'Cyber-Diagnostic-Aesthetic';

export const DEFAULT_VOICE_SETTINGS = {
  enabled: true,
  rate: 1.0,
  pitch: 1.0,
  lang: 'en-US',
  name: ''
};
