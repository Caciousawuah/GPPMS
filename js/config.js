// GPPMS Configuration & Environment Settings
// Version 2.0 - Firebase & Modular Architecture

export const APP_CONFIG = {
  appName: 'GPPMS',
  appFullName: 'Group Project Participation and Monitoring System',
  version: '2.0',
  codeExpiryMinutes: 15, // Meeting code expiry limit (FR-ATT-03)
  attendanceThresholdLow: 50, // Flag student as low participation if attendance < 50%
  useDemoModeByDefault: true, // Seamless interactive demo mode without requiring Firebase billing/credentials
};

// Official Firebase Web Configuration
// Replace with your real Firebase Project credentials from Firebase Console
export const FIREBASE_CONFIG = {
  apiKey: "YOUR_API_KEY",
  authDomain: "gppms-project.firebaseapp.com",
  projectId: "gppms-project",
  storageBucket: "gppms-project.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};

// Check if valid Firebase credentials are provided
export function isFirebaseConfigured() {
  return (
    FIREBASE_CONFIG.apiKey &&
    FIREBASE_CONFIG.apiKey !== "YOUR_API_KEY" &&
    FIREBASE_CONFIG.projectId &&
    FIREBASE_CONFIG.projectId !== "gppms-project"
  );
}

