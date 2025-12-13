// Teams Active Keeper - Background Service Worker
// Handles alarms, messaging, statistics, and badge updates

const ALARM_NAME = 'teamsKeepActive';
const MAX_LOG_ENTRIES = 50;

// Default settings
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

// Logging utility
const log = (message, level = 'info') => {
  const timestamp = new Date().toISOString();
  const prefix = `[TeamsActiveKeeper ${timestamp}]`;

  chrome.storage.local.get(['debugMode'], (result) => {
    if (result.debugMode || level === 'error') {
      if (level === 'error') {
        console.error(prefix, message);
      } else {
        console.log(prefix, message);
      }
    }
  });
};

// Get current settings with defaults
const getSettings = async () => {
  const result = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
  return { ...DEFAULT_SETTINGS, ...result };
};

// Check if current time is within schedule
const isWithinSchedule = (settings) => {
  if (!settings.scheduleEnabled) return true;

  const now = new Date();
  const day = now.getDay();

  // Check weekdays only
  if (settings.weekdaysOnly && (day === 0 || day === 6)) {
    return false;
  }

  const currentTime = now.getHours() * 60 + now.getMinutes();
  const [startHour, startMin] = settings.scheduleStart.split(':').map(Number);
  const [endHour, endMin] = settings.scheduleEnd.split(':').map(Number);
  const startTime = startHour * 60 + startMin;
  const endTime = endHour * 60 + endMin;

  return currentTime >= startTime && currentTime <= endTime;
};

// Update badge based on status
const updateBadge = async (status) => {
  const settings = await getSettings();

  if (!settings.showBadge) {
    await chrome.action.setBadgeText({ text: '' });
    return;
  }

  switch (status) {
    case 'active':
      await chrome.action.setBadgeBackgroundColor({ color: '#4CAF50' });
      await chrome.action.setBadgeText({ text: 'ON' });
      break;
    case 'inactive':
      await chrome.action.setBadgeBackgroundColor({ color: '#9e9e9e' });
      await chrome.action.setBadgeText({ text: '' });
      break;
    case 'error':
      await chrome.action.setBadgeBackgroundColor({ color: '#dc3545' });
      await chrome.action.setBadgeText({ text: '!' });
      break;
    case 'scheduled':
      await chrome.action.setBadgeBackgroundColor({ color: '#ffc107' });
      await chrome.action.setBadgeText({ text: 'SCH' });
      break;
    default:
      await chrome.action.setBadgeText({ text: '' });
  }
};

// Add entry to activity log
const addLogEntry = async (success, message, method = 'shift') => {
  const result = await chrome.storage.local.get(['activityLog']);
  let activityLog = result.activityLog || [];

  activityLog.unshift({
    timestamp: Date.now(),
    success,
    message,
    method
  });

  // Keep only last MAX_LOG_ENTRIES
  if (activityLog.length > MAX_LOG_ENTRIES) {
    activityLog = activityLog.slice(0, MAX_LOG_ENTRIES);
  }

  await chrome.storage.local.set({ activityLog });
};

// Update statistics
const updateStats = async (success) => {
  const result = await chrome.storage.local.get(['stats']);
  const today = new Date().toISOString().split('T')[0];

  let stats = result.stats || {
    triggers: {},
    totalTriggers: 0,
    totalErrors: 0,
    lastTrigger: null
  };

  if (!stats.triggers[today]) {
    stats.triggers[today] = { success: 0, error: 0 };
  }

  if (success) {
    stats.triggers[today].success++;
    stats.totalTriggers++;
    stats.lastTrigger = Date.now();
  } else {
    stats.triggers[today].error++;
    stats.totalErrors++;
  }

  // Clean up old entries (keep last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const cutoffDate = thirtyDaysAgo.toISOString().split('T')[0];

  Object.keys(stats.triggers).forEach(date => {
    if (date < cutoffDate) {
      delete stats.triggers[date];
    }
  });

  await chrome.storage.local.set({ stats });
};

// Trigger Teams activity
const triggerTeamsActivity = async (manual = false) => {
  const settings = await getSettings();

  // Check schedule (skip for manual triggers)
  if (!manual && !isWithinSchedule(settings)) {
    log('Outside scheduled hours, skipping trigger');
    await updateBadge('scheduled');
    return { success: false, reason: 'outside_schedule' };
  }

  try {
    const tabs = await chrome.tabs.query({
      url: ['*://teams.microsoft.com/*', '*://*.teams.microsoft.com/*']
    });

    if (tabs.length === 0) {
      log('No Teams tab found');
      await addLogEntry(false, 'No Teams tab found');
      await updateStats(false);
      await updateBadge('error');
      return { success: false, reason: 'no_tab' };
    }

    // Send to all Teams tabs
    let successCount = 0;
    let lastError = '';
    for (const tab of tabs) {
      try {
        const response = await chrome.tabs.sendMessage(tab.id, {
          action: 'keepActive',
          method: settings.activityMethod
        });
        if (response && response.success) {
          successCount++;
        } else {
          lastError = response?.error || 'No response';
          log(`Tab ${tab.id} returned error: ${lastError}`, 'error');
        }
      } catch (err) {
        // This usually means content script isn't loaded - tab needs refresh
        lastError = err.message;
        log(`Failed to send to tab ${tab.id}: ${err.message}. Try refreshing the Teams tab.`, 'error');
      }
    }

    if (successCount > 0) {
      log(`Activity triggered on ${successCount} tab(s)`);
      await addLogEntry(true, `Triggered on ${successCount} tab(s)`, settings.activityMethod);
      await updateStats(true);
      await updateBadge('active');
      return { success: true, tabCount: successCount };
    } else {
      const errorMsg = lastError.includes('Receiving end does not exist')
        ? 'Refresh Teams tab'
        : 'Failed to trigger';
      await addLogEntry(false, errorMsg);
      await updateStats(false);
      await updateBadge('error');
      return { success: false, reason: 'send_failed', error: lastError };
    }
  } catch (error) {
    log(`Error triggering activity: ${error.message}`, 'error');
    await addLogEntry(false, error.message);
    await updateStats(false);
    await updateBadge('error');
    return { success: false, reason: 'error', error: error.message };
  }
};

// Setup or clear alarm
const setupAlarm = async (enabled, intervalSeconds = 30) => {
  await chrome.alarms.clear(ALARM_NAME);

  if (enabled) {
    // Convert seconds to minutes (minimum 0.5 minutes = 30 seconds)
    const periodInMinutes = Math.max(intervalSeconds / 60, 0.5);

    await chrome.alarms.create(ALARM_NAME, {
      periodInMinutes,
      delayInMinutes: periodInMinutes
    });

    log(`Alarm created with interval: ${intervalSeconds}s (${periodInMinutes} min)`);
    await updateBadge('active');
  } else {
    log('Alarm cleared');
    await updateBadge('inactive');
  }
};

// Initialize on install
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    // Set default settings
    await chrome.storage.local.set({
      ...DEFAULT_SETTINGS,
      activityLog: [],
      stats: {
        triggers: {},
        totalTriggers: 0,
        totalErrors: 0,
        lastTrigger: null
      }
    });
    log('Extension installed with default settings');
  } else if (details.reason === 'update') {
    // Merge new defaults with existing settings
    const existing = await chrome.storage.local.get(null);
    const merged = { ...DEFAULT_SETTINGS, ...existing };
    await chrome.storage.local.set(merged);
    log('Extension updated, settings merged');
  }
});

// Restore alarm on browser startup
chrome.runtime.onStartup.addListener(async () => {
  const settings = await getSettings();
  if (settings.autoTrigger) {
    await setupAlarm(true, settings.triggerInterval);
    log('Alarm restored on startup');
  }
});

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  const handleMessage = async () => {
    switch (request.action) {
      case 'toggleAutoTrigger': {
        const settings = await getSettings();
        await setupAlarm(request.enabled, settings.triggerInterval);
        return { success: true };
      }

      case 'updateInterval': {
        const settings = await getSettings();
        if (settings.autoTrigger) {
          await setupAlarm(true, request.interval);
        }
        return { success: true };
      }

      case 'triggerNow': {
        const result = await triggerTeamsActivity(true);
        return result;
      }

      case 'getStatus': {
        const settings = await getSettings();
        const alarm = await chrome.alarms.get(ALARM_NAME);
        return {
          autoTrigger: settings.autoTrigger,
          interval: settings.triggerInterval,
          alarmActive: !!alarm,
          nextTrigger: alarm ? alarm.scheduledTime : null,
          withinSchedule: isWithinSchedule(settings)
        };
      }

      case 'getStats': {
        const result = await chrome.storage.local.get(['stats', 'activityLog']);
        return {
          stats: result.stats || {},
          activityLog: result.activityLog || []
        };
      }

      case 'clearStats': {
        await chrome.storage.local.set({
          stats: {
            triggers: {},
            totalTriggers: 0,
            totalErrors: 0,
            lastTrigger: null
          },
          activityLog: []
        });
        return { success: true };
      }

      case 'userActivity': {
        // Content script reports user activity in Teams
        const settings = await getSettings();
        if (settings.pauseOnActivity) {
          await chrome.storage.local.set({ lastUserActivity: Date.now() });
        }
        return { success: true };
      }

      default:
        return { success: false, error: 'Unknown action' };
    }
  };

  handleMessage().then(sendResponse);
  return true; // Keep message channel open for async response
});

// Handle alarm triggers
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_NAME) {
    const settings = await getSettings();

    // Check if auto-trigger is still enabled
    if (!settings.autoTrigger) {
      await setupAlarm(false);
      return;
    }

    // Check pause on activity
    if (settings.pauseOnActivity) {
      const result = await chrome.storage.local.get(['lastUserActivity']);
      const lastActivity = result.lastUserActivity || 0;
      const timeSinceActivity = Date.now() - lastActivity;

      // Skip if user was active in the last interval period
      if (timeSinceActivity < settings.triggerInterval * 1000) {
        log('Skipping trigger - user recently active');
        return;
      }
    }

    await triggerTeamsActivity();
  }
});

// Handle keyboard shortcuts
chrome.commands.onCommand.addListener(async (command) => {
  switch (command) {
    case 'toggle-auto-trigger': {
      const settings = await getSettings();
      const newState = !settings.autoTrigger;
      await chrome.storage.local.set({ autoTrigger: newState });
      await setupAlarm(newState, settings.triggerInterval);
      log(`Auto-trigger toggled via shortcut: ${newState}`);
      break;
    }

    case 'trigger-now': {
      await triggerTeamsActivity(true);
      log('Manual trigger via shortcut');
      break;
    }
  }
});

// Restore settings on service worker restart
(async () => {
  const settings = await getSettings();
  if (settings.autoTrigger) {
    await setupAlarm(true, settings.triggerInterval);
    log('Alarm restored on service worker restart');
  }
})();
