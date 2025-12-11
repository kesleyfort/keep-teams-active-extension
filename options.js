// Teams Active Keeper - Options Page Script
// Handles advanced settings configuration

// Default settings (must match background.js)
const DEFAULT_SETTINGS = {
  autoTrigger: false,
  triggerInterval: 30,
  activityMethod: 'shift',
  scheduleEnabled: false,
  scheduleStart: '09:00',
  scheduleEnd: '17:00',
  weekdaysOnly: false,
  darkMode: 'auto',
  showBadge: true,
  debugMode: false,
  pauseOnActivity: false
};

// DOM Elements
const elements = {
  activityMethod: document.getElementById('activityMethod'),
  pauseOnActivity: document.getElementById('pauseOnActivity'),
  scheduleEnabled: document.getElementById('scheduleEnabled'),
  scheduleStart: document.getElementById('scheduleStart'),
  scheduleEnd: document.getElementById('scheduleEnd'),
  weekdaysOnly: document.getElementById('weekdaysOnly'),
  scheduleTimesRow: document.getElementById('scheduleTimesRow'),
  weekdaysRow: document.getElementById('weekdaysRow'),
  darkMode: document.getElementById('darkMode'),
  showBadge: document.getElementById('showBadge'),
  debugMode: document.getElementById('debugMode'),
  exportSettings: document.getElementById('exportSettings'),
  importSettingsBtn: document.getElementById('importSettingsBtn'),
  importSettings: document.getElementById('importSettings'),
  resetDefaults: document.getElementById('resetDefaults'),
  toast: document.getElementById('toast')
};

// Toast notification
const showToast = (message, isError = false) => {
  elements.toast.textContent = message;
  elements.toast.classList.toggle('error', isError);
  elements.toast.classList.add('show');

  setTimeout(() => {
    elements.toast.classList.remove('show');
  }, 3000);
};

// Apply theme
const applyTheme = (theme) => {
  if (theme === 'auto') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }
};

// Toggle schedule fields visibility
const toggleScheduleFields = (enabled) => {
  elements.scheduleTimesRow.style.display = enabled ? 'flex' : 'none';
  elements.weekdaysRow.style.display = enabled ? 'flex' : 'none';
};

// Load settings
const loadSettings = async () => {
  try {
    const result = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
    const settings = { ...DEFAULT_SETTINGS, ...result };

    // Apply values to form
    elements.activityMethod.value = settings.activityMethod;
    elements.pauseOnActivity.checked = settings.pauseOnActivity;
    elements.scheduleEnabled.checked = settings.scheduleEnabled;
    elements.scheduleStart.value = settings.scheduleStart;
    elements.scheduleEnd.value = settings.scheduleEnd;
    elements.weekdaysOnly.checked = settings.weekdaysOnly;
    elements.darkMode.value = settings.darkMode;
    elements.showBadge.checked = settings.showBadge;
    elements.debugMode.checked = settings.debugMode;

    // Toggle schedule fields
    toggleScheduleFields(settings.scheduleEnabled);

    // Apply theme
    applyTheme(settings.darkMode);
  } catch (error) {
    console.error('Error loading settings:', error);
    showToast('Error loading settings', true);
  }
};

// Save a single setting
const saveSetting = async (key, value) => {
  try {
    await chrome.storage.local.set({ [key]: value });

    // Special handling for theme
    if (key === 'darkMode') {
      applyTheme(value);
    }

    // Special handling for badge
    if (key === 'showBadge') {
      // Notify background to update badge
      const result = await chrome.storage.local.get(['autoTrigger']);
      if (result.autoTrigger) {
        await chrome.runtime.sendMessage({
          action: 'toggleAutoTrigger',
          enabled: true
        });
      }
    }

    showToast('Setting saved');
  } catch (error) {
    console.error('Error saving setting:', error);
    showToast('Error saving setting', true);
  }
};

// Export settings
const exportSettings = async () => {
  try {
    const result = await chrome.storage.local.get(null);

    // Remove internal data
    const exportData = { ...result };
    delete exportData.activityLog;
    delete exportData.stats;
    delete exportData.lastUserActivity;

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json'
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `teams-active-keeper-settings-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast('Settings exported');
  } catch (error) {
    console.error('Error exporting settings:', error);
    showToast('Error exporting settings', true);
  }
};

// Import settings
const importSettings = async (file) => {
  try {
    const text = await file.text();
    const importedSettings = JSON.parse(text);

    // Validate imported settings
    const validKeys = Object.keys(DEFAULT_SETTINGS);
    const filteredSettings = {};

    for (const key of validKeys) {
      if (key in importedSettings) {
        filteredSettings[key] = importedSettings[key];
      }
    }

    if (Object.keys(filteredSettings).length === 0) {
      throw new Error('No valid settings found in file');
    }

    await chrome.storage.local.set(filteredSettings);
    await loadSettings();

    showToast('Settings imported');
  } catch (error) {
    console.error('Error importing settings:', error);
    showToast('Error importing settings: ' + error.message, true);
  }
};

// Reset to defaults
const resetDefaults = async () => {
  if (!confirm('Are you sure you want to reset all settings to defaults?')) {
    return;
  }

  try {
    // Preserve stats and log
    const result = await chrome.storage.local.get(['stats', 'activityLog']);

    await chrome.storage.local.clear();
    await chrome.storage.local.set({
      ...DEFAULT_SETTINGS,
      stats: result.stats || {},
      activityLog: result.activityLog || []
    });

    await loadSettings();
    showToast('Settings reset to defaults');
  } catch (error) {
    console.error('Error resetting settings:', error);
    showToast('Error resetting settings', true);
  }
};

// Event listeners
elements.activityMethod.addEventListener('change', (e) => {
  saveSetting('activityMethod', e.target.value);
});

elements.pauseOnActivity.addEventListener('change', (e) => {
  saveSetting('pauseOnActivity', e.target.checked);
});

elements.scheduleEnabled.addEventListener('change', (e) => {
  saveSetting('scheduleEnabled', e.target.checked);
  toggleScheduleFields(e.target.checked);
});

elements.scheduleStart.addEventListener('change', (e) => {
  saveSetting('scheduleStart', e.target.value);
});

elements.scheduleEnd.addEventListener('change', (e) => {
  saveSetting('scheduleEnd', e.target.value);
});

elements.weekdaysOnly.addEventListener('change', (e) => {
  saveSetting('weekdaysOnly', e.target.checked);
});

elements.darkMode.addEventListener('change', (e) => {
  saveSetting('darkMode', e.target.value);
});

elements.showBadge.addEventListener('change', (e) => {
  saveSetting('showBadge', e.target.checked);
});

elements.debugMode.addEventListener('change', (e) => {
  saveSetting('debugMode', e.target.checked);
});

elements.exportSettings.addEventListener('click', exportSettings);

elements.importSettingsBtn.addEventListener('click', () => {
  elements.importSettings.click();
});

elements.importSettings.addEventListener('change', (e) => {
  if (e.target.files.length > 0) {
    importSettings(e.target.files[0]);
    e.target.value = ''; // Reset for future imports
  }
});

elements.resetDefaults.addEventListener('click', resetDefaults);

// Listen for theme changes
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', async () => {
  const result = await chrome.storage.local.get(['darkMode']);
  if (result.darkMode === 'auto') {
    applyTheme('auto');
  }
});

// Initialize
document.addEventListener('DOMContentLoaded', loadSettings);
