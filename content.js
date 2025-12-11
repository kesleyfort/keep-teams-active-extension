const keepTeamsActive = () => {
  const event = new KeyboardEvent('keydown', {
    key: 'Shift',
    code: 'ShiftLeft',
    which: 16,
    keyCode: 16,
    shiftKey: true,
    bubbles: true,
    cancelable: true
  });
  
  document.dispatchEvent(event);
  
  const eventUp = new KeyboardEvent('keyup', {
    key: 'Shift',
    code: 'ShiftLeft', 
    which: 16,
    keyCode: 16,
    shiftKey: false,
    bubbles: true,
    cancelable: true
  });
  
  document.dispatchEvent(eventUp);
  
  console.log('Teams Active Keeper: Sent activity signal');
};

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'keepActive') {
    keepTeamsActive();
    sendResponse({ success: true });
  }
  return true;
});

console.log('Teams Active Keeper: Content script loaded');