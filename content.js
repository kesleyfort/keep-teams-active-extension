// Teams Active Keeper - Content Script
// Simulates activity in Teams to keep status active

// Activity simulation methods
const activityMethods = {
  // Shift key press (default - most reliable and harmless)
  shift: () => {
    const keyDown = new KeyboardEvent('keydown', {
      key: 'Shift',
      code: 'ShiftLeft',
      which: 16,
      keyCode: 16,
      shiftKey: true,
      bubbles: true,
      cancelable: true
    });

    const keyUp = new KeyboardEvent('keyup', {
      key: 'Shift',
      code: 'ShiftLeft',
      which: 16,
      keyCode: 16,
      shiftKey: false,
      bubbles: true,
      cancelable: true
    });

    document.dispatchEvent(keyDown);
    document.dispatchEvent(keyUp);
    return 'Shift key';
  },

  // Mouse movement simulation
  mouse: () => {
    const moveEvent = new MouseEvent('mousemove', {
      bubbles: true,
      cancelable: true,
      clientX: Math.random() * window.innerWidth,
      clientY: Math.random() * window.innerHeight
    });

    document.dispatchEvent(moveEvent);
    return 'Mouse move';
  },

  // Focus/blur simulation
  focus: () => {
    const focusEvent = new FocusEvent('focus', {
      bubbles: true,
      cancelable: true
    });

    const blurEvent = new FocusEvent('blur', {
      bubbles: true,
      cancelable: true
    });

    window.dispatchEvent(focusEvent);
    setTimeout(() => window.dispatchEvent(blurEvent), 50);
    return 'Focus/blur';
  },

  // Scroll simulation (tiny invisible scroll)
  scroll: () => {
    const scrollY = window.scrollY;
    window.scrollBy(0, 1);
    setTimeout(() => window.scrollTo(0, scrollY), 50);
    return 'Scroll';
  }
};

// Track user activity for pause-on-activity feature
let lastUserInteraction = 0;
const USER_ACTIVITY_EVENTS = ['click', 'keydown', 'scroll', 'mousemove'];

const trackUserActivity = () => {
  lastUserInteraction = Date.now();

  // Notify background script of user activity (debounced)
  // Check if extension context is still valid (prevents errors after extension updates)
  if (!trackUserActivity.debounceTimer && chrome.runtime?.id) {
    trackUserActivity.debounceTimer = setTimeout(() => {
      if (chrome.runtime?.id) {
        chrome.runtime.sendMessage({ action: 'userActivity' }).catch(() => {});
      }
      trackUserActivity.debounceTimer = null;
    }, 1000);
  }
};

// Setup user activity tracking
USER_ACTIVITY_EVENTS.forEach(event => {
  document.addEventListener(event, trackUserActivity, { passive: true });
});

// Keep Teams active with specified method
const keepTeamsActive = (method = 'shift') => {
  const activityFn = activityMethods[method] || activityMethods.shift;
  const methodName = activityFn();
  console.log(`Teams Active Keeper: Activity signal sent (${methodName})`);
  return { success: true, method: methodName };
};

// Validate message origin and structure
const isValidMessage = (request, sender) => {
  // Validate message structure
  if (!request || typeof request !== 'object') {
    console.warn('Teams Active Keeper: Invalid request object');
    return false;
  }

  if (!request.action || typeof request.action !== 'string') {
    console.warn('Teams Active Keeper: Missing or invalid action');
    return false;
  }

  // Accept messages from our extension (background script won't have sender.tab)
  // Also accept if sender.id matches our extension
  if (sender && sender.id && sender.id === chrome.runtime.id) {
    return true;
  }

  // For Manifest V3, messages from service worker may have different sender info
  // Accept if it looks like a valid internal message
  if (!sender.tab && request.action) {
    return true;
  }

  console.warn('Teams Active Keeper: Sender validation failed', sender);
  return false;
};

// Message handler
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Validate message
  if (!isValidMessage(request, sender)) {
    console.warn('Teams Active Keeper: Invalid message received');
    sendResponse({ success: false, error: 'Invalid message' });
    return true;
  }

  switch (request.action) {
    case 'keepActive': {
      const method = request.method || 'shift';

      // Validate method
      if (!activityMethods[method]) {
        sendResponse({ success: false, error: `Unknown method: ${method}` });
        return true;
      }

      const result = keepTeamsActive(method);
      sendResponse(result);
      break;
    }

    case 'getLastActivity': {
      sendResponse({
        success: true,
        lastActivity: lastUserInteraction
      });
      break;
    }

    case 'ping': {
      sendResponse({ success: true, message: 'Content script active' });
      break;
    }

    default:
      sendResponse({ success: false, error: 'Unknown action' });
  }

  return true;
});

// Initial load message
console.log('Teams Active Keeper: Content script loaded on', window.location.hostname);
