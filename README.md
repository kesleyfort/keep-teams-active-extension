# Teams Active Keeper

A feature-rich Chrome extension that prevents Microsoft Teams from marking you as "away" due to inactivity by sending periodic activity signals.

## Features

### Core Features
- **Auto-trigger Mode** - Automatically sends activity signals at configurable intervals (15s to 5 minutes)
- **Manual Trigger** - Send an activity signal on-demand with a single click
- **Multiple Activity Methods** - Choose between Shift key, mouse movement, focus/blur, or scroll simulation
- **Persistent Settings** - Your preferences are saved across browser sessions

### Scheduling
- **Time Window Support** - Only trigger during specified hours (e.g., 9 AM - 5 PM)
- **Weekdays Only** - Option to disable on weekends
- **Pause on User Activity** - Skip auto-trigger when you're actively using Teams

### Statistics & Logging
- **Activity Log** - View history of recent triggers with timestamps
- **Statistics Dashboard** - Track daily, total, and error counts
- **Real-time Status** - See countdown to next trigger

### User Experience
- **Dark Mode** - Auto-detect system theme or choose light/dark manually
- **Badge Icon** - Visual status indicator on the extension icon
- **Keyboard Shortcuts** - `Ctrl+Shift+T` to toggle, `Ctrl+Shift+K` to trigger now

### Settings Management
- **Advanced Options Page** - Configure all settings in one place
- **Export/Import** - Backup and restore your configuration
- **Reset to Defaults** - One-click settings reset

## Installation

1. Clone or download this repository
   ```bash
   git clone https://github.com/kesleyfort/teams-active-keeper.git
   ```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable **Developer mode** (toggle in the top-right corner)

4. Click **Load unpacked** and select the project directory

5. The extension icon will appear in your Chrome toolbar

## Usage

### Basic Usage

1. Open Microsoft Teams in a browser tab (`https://teams.microsoft.com`)

2. Click the **Teams Active Keeper** extension icon in your toolbar

3. Use the popup interface:
   - **Toggle Switch** - Enable/disable automatic activity signals
   - **Interval Dropdown** - Choose trigger frequency (15s, 30s, 1m, 2m, 5m)
   - **Trigger Now Button** - Manually send an activity signal immediately
   - **Status Indicator** - Shows current state (Active, Inactive, Scheduled)
   - **Activity Log** - Click to expand and view recent activity

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Alt+Shift+T` | Toggle auto-trigger on/off |
| `Alt+Shift+K` | Trigger activity signal now |

> **Note:** On Mac, use `Ctrl` (not Cmd) instead of `Alt`

### Advanced Settings

Click the **Settings** link in the popup to access advanced options:

- **Activity Method** - Choose how activity is simulated:
  - Shift Key (default, most reliable)
  - Mouse Movement
  - Focus/Blur
  - Scroll

- **Schedule** - Configure active hours:
  - Enable/disable scheduling
  - Set start and end times
  - Weekdays only option

- **Appearance** - Customize the look:
  - Theme (Auto/Light/Dark)
  - Show/hide badge icon

- **Developer** - Debug options:
  - Enable verbose logging

- **Data Management**:
  - Export settings to JSON
  - Import settings from file
  - Reset to defaults

## How It Works

The extension uses a three-component architecture:

### 1. Background Service Worker (`background.js`)
- Manages Chrome alarms for periodic triggers
- Handles scheduling and time windows
- Updates badge icon status
- Tracks statistics and activity log
- Processes keyboard shortcuts

### 2. Content Script (`content.js`)
- Injected into Teams web pages
- Simulates activity using configurable methods
- Tracks user activity for pause-on-activity feature
- Validates messages for security

### 3. Popup & Options UI
- Modern, responsive interface
- Real-time status updates
- Dark mode support
- Settings management

## Permissions

| Permission | Purpose |
|------------|---------|
| `storage` | Save preferences and statistics |
| `tabs` | Find and communicate with Teams tabs |
| `alarms` | Schedule periodic activity signals |
| `host_permissions` | Access Teams pages (`teams.microsoft.com`) |

## Project Structure

```
teams-active-keeper/
├── manifest.json      # Extension configuration (Manifest V3)
├── background.js      # Service worker for alarms, messaging, stats
├── content.js         # Content script with multiple activity methods
├── popup.html         # Main popup interface
├── popup.js           # Popup interaction and state management
├── options.html       # Advanced settings page
├── options.js         # Options page logic
├── styles.css         # Shared styles with dark mode support
├── icons/             # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── generate-icons.js  # Icon generation script
└── README.md          # This file
```

## Settings Schema

```javascript
{
  // Core
  autoTrigger: boolean,      // Enable auto-trigger
  triggerInterval: number,   // Seconds (15, 30, 60, 120, 300)
  activityMethod: string,    // 'shift' | 'mouse' | 'focus' | 'scroll'

  // Schedule
  scheduleEnabled: boolean,
  scheduleStart: string,     // "09:00"
  scheduleEnd: string,       // "17:00"
  weekdaysOnly: boolean,

  // Appearance
  darkMode: string,          // 'auto' | 'light' | 'dark'
  showBadge: boolean,

  // Advanced
  debugMode: boolean,
  pauseOnActivity: boolean
}
```

## Changelog

### v2.1.0
- Increased popup size for better readability
- Replaced emojis with Material Icons
- Fixed toggle switch alignment on options page
- Improved toggle visual states (on/off)
- Enhanced UI consistency across pages

### v2.0.0
- Added configurable trigger intervals (15s - 5 minutes)
- Added multiple activity simulation methods
- Added schedule/time window support
- Added dark mode with auto-detection
- Added activity log and statistics
- Added keyboard shortcuts
- Added settings export/import
- Added pause-on-user-activity feature
- Added badge icon status
- Added options page for advanced settings
- Improved error handling throughout
- Fixed async message handling
- Added input validation for security

### v1.0.0
- Initial release with basic auto-trigger functionality

## Contributing

Contributions are welcome! Feel free to:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/improvement`)
3. Commit your changes (`git commit -am 'Add new feature'`)
4. Push to the branch (`git push origin feature/improvement`)
5. Open a Pull Request

## Disclaimer

This extension is intended for legitimate use cases where you need to remain available on Teams while temporarily away from your keyboard. Please use responsibly and in accordance with your organization's policies. The authors are not responsible for any misuse of this tool or any consequences arising from its use in violation of workplace policies.

## License

This project is licensed under the MIT License - see below for details:

```
MIT License

Copyright (c) 2025

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
