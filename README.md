# Teams Active Keeper

A Chrome extension that prevents Microsoft Teams from marking you as "away" due to inactivity by sending periodic activity signals.

## Features

- **Auto-trigger Mode** - Automatically sends activity signals every 30 seconds
- **Manual Trigger** - Send an activity signal on-demand with a single click
- **Persistent Settings** - Your preferences are saved across browser sessions
- **Lightweight** - No external dependencies, minimal resource usage
- **Privacy-focused** - All processing happens locally, no data sent externally

## Installation

1. Clone or download this repository
   ```bash
   git clone https://github.com/kesleyfort/keep-teams-active-extension.git
   ```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable **Developer mode** (toggle in the top-right corner)

4. Click **Load unpacked** and select the project directory

5. The extension icon will appear in your Chrome toolbar

## Usage

1. Open Microsoft Teams in a browser tab (`https://teams.microsoft.com`)

2. Click the **Teams Active Keeper** extension icon in your toolbar

3. Use the popup interface:
   - **Toggle Switch** - Enable/disable automatic activity signals (every 30 seconds)
   - **Trigger Now Button** - Manually send an activity signal immediately
   - **Status Indicator** - Shows whether auto-trigger is active or inactive

## How It Works

The extension uses a three-component architecture:

1. **Background Service Worker** (`background.js`)
   - Manages Chrome alarms for periodic triggers
   - Queries browser tabs to find Microsoft Teams
   - Coordinates communication between components

2. **Content Script** (`content.js`)
   - Injected into Teams web pages
   - Simulates harmless Shift key press/release events
   - These keyboard events signal activity to Teams without affecting functionality

3. **Popup UI** (`popup.html` + `popup.js`)
   - Provides user controls for the extension
   - Stores settings using Chrome's storage API

## Permissions

The extension requires the following permissions:

| Permission | Purpose |
|------------|---------|
| `storage` | Save your auto-trigger preference |
| `tabs` | Find and communicate with Teams tabs |
| `alarms` | Schedule periodic activity signals |
| `host_permissions` | Access Teams pages (`teams.microsoft.com`) |

## Project Structure

```
teams-active-keeper/
├── manifest.json    # Extension configuration (Manifest V3)
├── background.js    # Service worker for alarms and messaging
├── content.js       # Content script for keyboard event simulation
├── popup.html       # Extension popup UI
├── popup.js         # Popup interaction logic
└── README.md        # This file
```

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
