let alarmName = 'teamsKeepActive';

const triggerTeamsActivity = async () => {
  const tabs = await chrome.tabs.query({ 
    url: ['*://teams.microsoft.com/*', '*://*.teams.microsoft.com/*'] 
  });
  
  if (tabs.length > 0) {
    try {
      await chrome.tabs.sendMessage(tabs[0].id, { action: 'keepActive' });
      console.log('Teams activity triggered');
    } catch (error) {
      console.error('Failed to send message to Teams tab:', error);
    }
  }
};

const setupAlarm = async (enabled) => {
  await chrome.alarms.clear(alarmName);
  
  if (enabled) {
    chrome.alarms.create(alarmName, {
      periodInMinutes: 0.5
    });
    console.log('Auto-trigger alarm created (every 30 seconds)');
  } else {
    console.log('Auto-trigger alarm cleared');
  }
};

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.storage.local.set({ autoTrigger: false });
  console.log('Teams Active Keeper installed');
});

chrome.runtime.onStartup.addListener(async () => {
  const result = await chrome.storage.local.get(['autoTrigger']);
  if (result.autoTrigger) {
    await setupAlarm(true);
  }
});

chrome.runtime.onMessage.addListener(async (request, sender, sendResponse) => {
  if (request.action === 'toggleAutoTrigger') {
    await setupAlarm(request.enabled);
    sendResponse({ success: true });
  }
  return true;
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === alarmName) {
    const result = await chrome.storage.local.get(['autoTrigger']);
    if (result.autoTrigger) {
      await triggerTeamsActivity();
    }
  }
});

(async () => {
  const result = await chrome.storage.local.get(['autoTrigger']);
  if (result.autoTrigger) {
    await setupAlarm(true);
  }
})();