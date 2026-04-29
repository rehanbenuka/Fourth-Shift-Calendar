# Fourth Shift → Calendar

A Chrome extension that exports your [Fourth](https://www.fourth.com) work shifts to any calendar app as an ICS file.

Works with Google Calendar, Apple Calendar, Outlook, and any app that supports the `.ics` format.

---

## Features

- Export shifts to **ICS** (calendar import) or **JSON** (raw data)
- Handles British Summer Time (BST) correctly — no hour-offset issues
- Works entirely in your browser — no server, no account, no data leaves your machine

---

## Installation

### From the Chrome Web Store *(recommended)*

> Link coming soon.

### Manual install (Developer Mode)

1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** and select the repository folder

---

## Usage

1. Log in to your Fourth account in Chrome
2. Click the extension icon in the toolbar
3. Select a **From** and **To** date range
4. Click **Download ICS** to get a calendar file, or **Download JSON** for raw shift data
5. Import the `.ics` file into your calendar app

> The extension must be used while a Fourth website tab is open and you are logged in.

---

## Permissions

| Permission | Why |
|---|---|
| `downloads` | To save the ICS/JSON file to your device |
| `tabs` | To check you are on a Fourth website before exporting |
| `https://api.fourth.com/*` | To fetch your shift schedule from the Fourth API |

No data is sent anywhere other than Fourth's own API.

---

## Contributing

Bug reports and pull requests are welcome. Please open an issue first to discuss any significant changes.

---

## License

[MIT](LICENSE)
