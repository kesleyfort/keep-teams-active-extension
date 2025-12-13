// Teams Active Keeper - Popup Script
// Handles UI interactions, settings, and displays status

// DOM Elements
const elements = {
  status: document.getElementById('status'),
  statusText: document.getElementById('statusText'),
  lastTrigger: document.getElementById('lastTrigger'),
  nextTrigger: document.getElementById('nextTrigger'),
  autoTrigger: document.getElementById('autoTrigger'),
  intervalSelect: document.getElementById('intervalSelect'),
  triggerNow: document.getElementById('triggerNow'),
  triggerButtonText: document.getElementById('triggerButtonText'),
  scheduleIndicator: document.getElementById('scheduleIndicator'),
  scheduleText: document.getElementById('scheduleText'),
  logHeader: document.getElementById('logHeader'),
  logContent: document.getElementById('logContent'),
  logToggleIcon: document.getElementById('logToggleIcon'),
  logEntries: document.getElementById('logEntries'),
  todayCount: document.getElementById('todayCount'),
  totalCount: document.getElementById('totalCount'),
  errorCount: document.getElementById('errorCount'),
  themeToggle: document.getElementById('themeToggle'),
  themeIcon: document.getElementById('themeIcon'),
  openOptions: document.getElementById('openOptions'),
  clearStats: document.getElementById('clearStats')
};

// State
let countdownInterval = null;
let nextTriggerTime = null;

// Utility functions
const formatTime = (timestamp) => {
  if (!timestamp) return 'Never';
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

const formatRelativeTime = (timestamp) => {
  if (!timestamp) return 'Never';
  const diff = Date.now() - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (seconds < 60) return `${seconds}s ago`;
  if (minutes < 60) return `${minutes}m ago`;
  return `${hours}h ago`;
};

const formatCountdown = (targetTime) => {
  if (!targetTime) return '--';
  const diff = targetTime - Date.now();
  if (diff <= 0) return 'Now';
  const seconds = Math.ceil(diff / 1000);
  return `${seconds}s`;
};

// Theme management
const applyTheme = (theme) => {
  if (theme === 'auto') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    elements.themeIcon.textContent = prefersDark ? 'light_mode' : 'dark_mode';
  } else {
    document.documentElement.setAttribute('data-theme', theme);
    elements.themeIcon.textContent = theme === 'dark' ? 'light_mode' : 'dark_mode';
  }
};

const toggleTheme = async () => {
  const result = await chrome.storage.local.get(['darkMode']);
  let currentTheme = result.darkMode || 'auto';

  // Cycle: auto -> light -> dark -> auto
  const themes = ['auto', 'light', 'dark'];
  const currentIndex = themes.indexOf(currentTheme);
  const nextTheme = themes[(currentIndex + 1) % themes.length];

  await chrome.storage.local.set({ darkMode: nextTheme });
  applyTheme(nextTheme);
};

// Update status display
const updateStatus = (isActive, withinSchedule = true) => {
  if (isActive) {
    if (withinSchedule) {
      elements.status.className = 'status active';
      elements.statusText.textContent = 'Active';
    } else {
      elements.status.className = 'status warning';
      elements.statusText.textContent = 'Scheduled';
    }
  } else {
    elements.status.className = 'status inactive';
    elements.statusText.textContent = 'Inactive';
  }
};

// Update countdown display
const updateCountdown = () => {
  if (nextTriggerTime) {
    elements.nextTrigger.textContent = `Next: ${formatCountdown(nextTriggerTime)}`;
  } else {
    elements.nextTrigger.textContent = 'Next: --';
  }
};

// Start countdown timer
const startCountdown = (triggerTime) => {
  if (countdownInterval) {
    clearInterval(countdownInterval);
  }

  nextTriggerTime = triggerTime;
  updateCountdown();

  countdownInterval = setInterval(() => {
    updateCountdown();

    // Refresh status when countdown expires
    if (nextTriggerTime && Date.now() >= nextTriggerTime) {
      setTimeout(loadStatus, 500);
    }
  }, 1000);
};

// Stop countdown timer
const stopCountdown = () => {
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }
  nextTriggerTime = null;
  elements.nextTrigger.textContent = 'Next: --';
};

// Load and display settings
const loadSettings = async () => {
  try {
    const result = await chrome.storage.local.get([
      'autoTrigger',
      'triggerInterval',
      'darkMode',
      'scheduleEnabled',
      'scheduleStart',
      'scheduleEnd'
    ]);

    elements.autoTrigger.checked = result.autoTrigger || false;
    elements.intervalSelect.value = result.triggerInterval || '30';

    // Apply theme
    applyTheme(result.darkMode || 'auto');

    // Show schedule indicator if enabled
    if (result.scheduleEnabled) {
      elements.scheduleIndicator.style.display = 'flex';
      elements.scheduleText.textContent = `${result.scheduleStart} - ${result.scheduleEnd}`;
    }
  } catch (error) {
    console.error('Error loading settings:', error);
  }
};

// Load and display status
const loadStatus = async () => {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getStatus' });

    if (response) {
      updateStatus(response.autoTrigger, response.withinSchedule);

      if (response.autoTrigger && response.nextTrigger) {
        startCountdown(response.nextTrigger);
      } else {
        stopCountdown();
      }
    }
  } catch (error) {
    console.error('Error loading status:', error);
    updateStatus(false);
  }
};

// Load and display statistics
const loadStats = async () => {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getStats' });

    if (response) {
      const { stats, activityLog } = response;
      const today = new Date().toISOString().split('T')[0];

      // Update stat cards
      const todayStats = stats.triggers?.[today] || { success: 0, error: 0 };
      elements.todayCount.textContent = todayStats.success || 0;
      elements.totalCount.textContent = stats.totalTriggers || 0;
      elements.errorCount.textContent = stats.totalErrors || 0;

      // Update last trigger time
      if (stats.lastTrigger) {
        elements.lastTrigger.textContent = `Last: ${formatRelativeTime(stats.lastTrigger)}`;
      }

      // Update activity log
      renderActivityLog(activityLog || []);
    }
  } catch (error) {
    console.error('Error loading stats:', error);
  }
};

// Render activity log
const renderActivityLog = (log) => {
  if (!log || log.length === 0) {
    elements.logEntries.innerHTML = '<div class="log-empty">No activity yet</div>';
    return;
  }

  const entries = log.slice(0, 10).map(entry => {
    const time = formatTime(entry.timestamp);
    const statusClass = entry.success ? 'success' : 'error';
    const statusIcon = entry.success ? 'check_circle' : 'error';

    return `
      <div class="log-entry">
        <span class="log-time">${time}</span>
        <span class="log-status ${statusClass} material-symbols-outlined">${statusIcon}</span>
        <span class="log-message">${entry.message}</span>
      </div>
    `;
  }).join('');

  elements.logEntries.innerHTML = entries;
};

// Toggle activity log visibility
const toggleLog = () => {
  elements.logContent.classList.toggle('expanded');
  elements.logToggleIcon.classList.toggle('expanded');
};

// Handle auto-trigger toggle
const handleAutoTriggerChange = async (e) => {
  const isEnabled = e.target.checked;

  try {
    await chrome.storage.local.set({ autoTrigger: isEnabled });
    await chrome.runtime.sendMessage({
      action: 'toggleAutoTrigger',
      enabled: isEnabled
    });

    updateStatus(isEnabled);

    if (isEnabled) {
      // Reload status to get next trigger time
      setTimeout(loadStatus, 100);
    } else {
      stopCountdown();
    }
  } catch (error) {
    console.error('Error toggling auto-trigger:', error);
    e.target.checked = !isEnabled; // Revert on error
  }
};

// Handle interval change
const handleIntervalChange = async (e) => {
  const interval = parseInt(e.target.value, 10);

  try {
    await chrome.storage.local.set({ triggerInterval: interval });
    await chrome.runtime.sendMessage({
      action: 'updateInterval',
      interval
    });

    // Reload status to get updated next trigger time
    if (elements.autoTrigger.checked) {
      setTimeout(loadStatus, 100);
    }
  } catch (error) {
    console.error('Error updating interval:', error);
  }
};

// Handle trigger now button
const handleTriggerNow = async () => {
  const button = elements.triggerNow;
  const buttonText = elements.triggerButtonText;

  button.disabled = true;
  buttonText.textContent = 'Triggering...';
  button.classList.remove('btn-primary', 'btn-success', 'btn-danger');
  button.classList.add('btn-primary');

  try {
    const response = await chrome.runtime.sendMessage({ action: 'triggerNow' });

    if (response.success) {
      buttonText.textContent = 'Triggered!';
      button.classList.remove('btn-primary');
      button.classList.add('btn-success');

      // Refresh stats
      setTimeout(loadStats, 200);
    } else {
      let errorMessage = 'Failed';
      if (response.reason === 'no_tab') {
        errorMessage = 'No Teams tab';
      } else if (response.error && response.error.includes('Receiving end does not exist')) {
        errorMessage = 'Refresh Teams tab';
      } else if (response.reason === 'send_failed') {
        errorMessage = 'Refresh Teams tab';
      }
      buttonText.textContent = errorMessage;
      button.classList.remove('btn-primary');
      button.classList.add('btn-danger');
    }
  } catch (error) {
    console.error('Error triggering:', error);
    buttonText.textContent = 'Error';
    button.classList.remove('btn-primary');
    button.classList.add('btn-danger');
  }

  // Reset button after delay
  setTimeout(() => {
    button.disabled = false;
    buttonText.textContent = 'Trigger Now';
    button.classList.remove('btn-success', 'btn-danger');
    button.classList.add('btn-primary');
  }, 1500);
};

// Handle clear stats
const handleClearStats = async () => {
  if (confirm('Clear all statistics and activity log?')) {
    try {
      await chrome.runtime.sendMessage({ action: 'clearStats' });
      await loadStats();
    } catch (error) {
      console.error('Error clearing stats:', error);
    }
  }
};

// Handle open options
const handleOpenOptions = () => {
  chrome.runtime.openOptionsPage();
};

// Event listeners
elements.autoTrigger.addEventListener('change', handleAutoTriggerChange);
elements.intervalSelect.addEventListener('change', handleIntervalChange);
elements.triggerNow.addEventListener('click', handleTriggerNow);
elements.logHeader.addEventListener('click', toggleLog);
elements.themeToggle.addEventListener('click', toggleTheme);
elements.openOptions.addEventListener('click', handleOpenOptions);
elements.clearStats.addEventListener('click', handleClearStats);

// Listen for storage changes to update UI in real-time
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local') {
    if (changes.autoTrigger) {
      elements.autoTrigger.checked = changes.autoTrigger.newValue;
      updateStatus(changes.autoTrigger.newValue);
    }
    if (changes.stats || changes.activityLog) {
      loadStats();
    }
  }
});

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  await loadStatus();
  await loadStats();
});

// Cleanup on popup close
window.addEventListener('unload', () => {
  if (countdownInterval) {
    clearInterval(countdownInterval);
  }
});
