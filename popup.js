document.addEventListener('DOMContentLoaded', async () => {
  const autoTriggerToggle = document.getElementById('autoTrigger');
  const statusDiv = document.getElementById('status');
  const triggerNowButton = document.getElementById('triggerNow');

  const updateStatus = (isActive) => {
    if (isActive) {
      statusDiv.textContent = 'Active';
      statusDiv.className = 'status active';
    } else {
      statusDiv.textContent = 'Inactive';
      statusDiv.className = 'status inactive';
    }
  };

  const loadSettings = async () => {
    const result = await chrome.storage.local.get(['autoTrigger']);
    const isEnabled = result.autoTrigger || false;
    autoTriggerToggle.checked = isEnabled;
    updateStatus(isEnabled);
  };

  await loadSettings();

  autoTriggerToggle.addEventListener('change', async (e) => {
    const isEnabled = e.target.checked;
    await chrome.storage.local.set({ autoTrigger: isEnabled });
    
    chrome.runtime.sendMessage({ 
      action: 'toggleAutoTrigger', 
      enabled: isEnabled 
    });
    
    updateStatus(isEnabled);
  });

  triggerNowButton.addEventListener('click', async () => {
    const tabs = await chrome.tabs.query({ 
      url: ['*://teams.microsoft.com/*', '*://*.teams.microsoft.com/*'] 
    });
    
    if (tabs.length > 0) {
      chrome.tabs.sendMessage(tabs[0].id, { action: 'keepActive' });
      
      triggerNowButton.textContent = 'Triggered!';
      triggerNowButton.style.backgroundColor = '#28a745';
      
      setTimeout(() => {
        triggerNowButton.textContent = 'Trigger Now';
        triggerNowButton.style.backgroundColor = '#5B5FC7';
      }, 1000);
    } else {
      triggerNowButton.textContent = 'No Teams tab found';
      triggerNowButton.style.backgroundColor = '#dc3545';
      
      setTimeout(() => {
        triggerNowButton.textContent = 'Trigger Now';
        triggerNowButton.style.backgroundColor = '#5B5FC7';
      }, 2000);
    }
  });
});