async function exportShifts(format) {
    const from = document.getElementById("from").value;
    const to = document.getElementById("to").value;

    if (!from || !to) {
      alert("Please select both From and To dates.");
      return;
    }

    if (from > to) {
      alert("The From date must be before the To date.");
      return;
    }

    const icalBtn = document.getElementById("export-ical");
    const jsonBtn = document.getElementById("export-json");
    icalBtn.disabled = true;
    jsonBtn.disabled = true;
    const originalIcal = icalBtn.textContent;
    const originalJson = jsonBtn.textContent;
    if (format === "ics") icalBtn.textContent = "Exporting…";
    else jsonBtn.textContent = "Exporting…";

    try {
      const res = await chrome.runtime.sendMessage({
        type: "EXPORT_SHIFTS",
        from,
        to,
        format: format === "ics" ? "ics" : "json"
      });
      if (res && !res.ok) {
        alert(res.error || "Export failed.");
      } else if (res && res.truncated) {
        alert("Warning: only the first 100 shifts were exported. Try a shorter date range to get all results.");
      }
    } catch (e) {
      alert("Export failed: " + (e.message || "unknown error"));
    } finally {
      icalBtn.disabled = false;
      jsonBtn.disabled = false;
      icalBtn.textContent = originalIcal;
      jsonBtn.textContent = originalJson;
    }
  }

  async function checkActiveTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const onFourth = tab?.url && new URL(tab.url).hostname.endsWith("fourth.com");
    if (!onFourth) {
      const warning = document.getElementById("tab-warning");
      warning.style.display = "block";
      document.getElementById("export-ical").disabled = true;
      document.getElementById("export-json").disabled = true;
    }
  }

  checkActiveTab();

  document.getElementById("export-ical").onclick = () => exportShifts("ics");
  document.getElementById("export-json").onclick = () => exportShifts("json");


  