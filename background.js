async function fetchShifts(from, to) {
    const url =
      `https://api.fourth.com/api/myschedules/schedule` +
      `?fromDate=${from.replaceAll("-", "/")}` +
      `&toDate=${to.replaceAll("-", "/")}` +
      `&$orderby=StartDateTime asc&$top=100`;
    const RESULT_LIMIT = 100;
  
    const res = await fetch(url, {
      credentials: "include"
    });

    if (res.status === 401 || res.status === 403) {
      throw new Error("Not logged in to Fourth. Please open the Fourth website and sign in, then try again.");
    }
    if (!res.ok) {
      throw new Error(`Fourth API error (${res.status}). Please try again later.`);
    }

    const data = await res.json();
    const shifts = data.entities.map(e => e.properties).filter(p => p.scheduleItemType === "Shift");
    return { shifts, truncated: shifts.length >= RESULT_LIMIT };
  }

function parseDate(value) {
    if (value == null) return null;
    if (typeof value === "number") return new Date(value);
    const s = String(value).trim();
    const m = s.match(/^\/Date\((\d+)\)\/$/);
    if (m) return new Date(parseInt(m[1], 10));
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }

  function toUTC(date) {
    const d = date instanceof Date ? date : parseDate(date);
    if (!d || isNaN(d.getTime())) return null;
    return d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  }

  function toLocalTime(value) {
    // The API returns ISO strings with a trailing Z but the times represent
    // London local time, not UTC. Extract components directly to avoid a
    // false UTC→BST conversion that would shift every event by 1 hour.
    const s = (value == null ? "" : String(value)).trim().replace(/Z$/i, "");
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/);
    if (m) return `${m[1]}${m[2]}${m[3]}T${m[4]}${m[5]}${m[6]}`;
    // Fallback for numeric timestamps or Date objects
    const d = value instanceof Date ? value : parseDate(value);
    if (!d || isNaN(d.getTime())) return null;
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
      hour12: false
    });
    const parts = fmt.formatToParts(d);
    const get = type => parts.find(p => p.type === type).value;
    return `${get("year")}${get("month")}${get("day")}T${get("hour")}${get("minute")}${get("second")}`;
  }

  function icalEscape(text) {
    if (text == null) return "";
    return String(text).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  }

  function toICS(shifts) {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Fourth Shift Exporter//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VTIMEZONE",
      "TZID:Europe/London",
      "BEGIN:STANDARD",
      "DTSTART:19701025T020000",
      "RRULE:FREQ=YEARLY;BYDAY=-1SU;BYMONTH=10",
      "TZNAME:GMT",
      "TZOFFSETFROM:+0100",
      "TZOFFSETTO:+0000",
      "END:STANDARD",
      "BEGIN:DAYLIGHT",
      "DTSTART:19700329T010000",
      "RRULE:FREQ=YEARLY;BYDAY=-1SU;BYMONTH=3",
      "TZNAME:BST",
      "TZOFFSETFROM:+0000",
      "TZOFFSETTO:+0100",
      "END:DAYLIGHT",
      "END:VTIMEZONE"
    ];

    const now = toUTC(new Date());
    shifts.forEach(s => {
      const start = toLocalTime(s.startDateTime);
      const end = toLocalTime(s.endDateTime);
      if (!start || !end) return;
      lines.push(
        "BEGIN:VEVENT",
        `UID:${crypto.randomUUID()}@fourth`,
        `DTSTAMP:${now}`,
        `DTSTART;TZID=Europe/London:${start}`,
        `DTEND;TZID=Europe/London:${end}`,
        `SUMMARY:${icalEscape("Shift – " + (s.roleName || ""))}`,
        `LOCATION:${icalEscape(s.locationName || "")}`,
        `DESCRIPTION:${icalEscape("Break " + (s.breakMinutes || 0) + " minutes")}`,
        "END:VEVENT"
      );
    });

    lines.push("END:VCALENDAR");
    return lines.join("\r\n");
  }

  
  function toBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  async function downloadFile(content, filename, mimeType) {
    const dataUrl = `data:${mimeType};base64,${toBase64(content)}`;
    await chrome.downloads.download({ url: dataUrl, filename, saveAs: true });
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "DOWNLOAD_ICS") {
      downloadFile(msg.ics, "fourth-shifts.ics", "text/calendar")
        .then(() => sendResponse({ ok: true }))
        .catch((e) => sendResponse({ ok: false, error: e.message }));
      return true;
    }
    if (msg.type === "EXPORT_SHIFTS") {
      const { from, to, format } = msg;
      if (!from || !to) {
        sendResponse({ ok: false, error: "Please select From and To dates." });
        return true;
      }
      (async () => {
        try {
          const { shifts, truncated } = await fetchShifts(from, to);
          if (format === "json") {
            const json = JSON.stringify(shifts, null, 2);
            await downloadFile(json, "fourth-shifts.json", "application/json");
          } else {
            const ics = toICS(shifts);
            await downloadFile(ics, "fourth-shifts.ics", "text/calendar");
          }
          sendResponse({ ok: true, truncated });
        } catch (err) {
          console.error("Export failed:", err);
          sendResponse({ ok: false, error: err.message || "Export failed." });
        }
      })();
      return true;
    }
  });
