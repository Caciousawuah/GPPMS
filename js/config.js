// GPPMS Configuration & Environment Settings
// Version 2.0 - Pure Browser HTML/CSS/JS + Firebase Firestore Architecture

(function (GPPMS) {
  const APP_CONFIG = {
    appName: 'GPPMS',
    appFullName: 'Group Project Participation and Monitoring System',
    version: '2.0',
    codeExpiryMinutes: 15,
    attendanceThresholdLow: 50
  };

  // Default Firebase Web Configuration
  // Paste your Firebase Project credentials here, OR configure them directly in the browser UI.
  const FIREBASE_CONFIG = {
    apiKey: "YOUR_API_KEY",
    authDomain: "gppms-project.firebaseapp.com",
    projectId: "gppms-project",
    storageBucket: "gppms-project.appspot.com",
    messagingSenderId: "1234567890",
    appId: "1:1234567890:web:abcdef123456"
  };

  const CUSTOM_FIREBASE_KEY = 'GPPMS_CUSTOM_FIREBASE_CONFIG';

  function getActiveFirebaseConfig() {
    try {
      const saved = localStorage.getItem(CUSTOM_FIREBASE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.apiKey && parsed.projectId) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Invalid custom Firebase config in localStorage:', e);
    }
    return FIREBASE_CONFIG;
  }

  function saveCustomFirebaseConfig(configObj) {
    localStorage.setItem(CUSTOM_FIREBASE_KEY, JSON.stringify(configObj));
  }

  function clearCustomFirebaseConfig() {
    localStorage.removeItem(CUSTOM_FIREBASE_KEY);
  }

  function isFirebaseConfigured() {
    const cfg = getActiveFirebaseConfig();
    return Boolean(
      cfg &&
      cfg.apiKey &&
      cfg.apiKey !== "YOUR_API_KEY" &&
      cfg.projectId &&
      cfg.projectId !== "gppms-project"
    );
  }

  GPPMS.APP_CONFIG = APP_CONFIG;
  GPPMS.FIREBASE_CONFIG = FIREBASE_CONFIG;
  GPPMS.getActiveFirebaseConfig = getActiveFirebaseConfig;
  GPPMS.saveCustomFirebaseConfig = saveCustomFirebaseConfig;
  GPPMS.clearCustomFirebaseConfig = clearCustomFirebaseConfig;
  GPPMS.isFirebaseConfigured = isFirebaseConfigured;
})(window.GPPMS = window.GPPMS || {});
