const $ = id => document.getElementById(id);

const latencyButton = $("latency-button");
const bandwidthButton = $("bandwidth-button");
const tabs = document.querySelectorAll(".tab");
const latencyPanel = $("latency-panel");
const bandwidthPanel = $("bandwidth-panel");

let activeTab = "latency";

tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    tabs.forEach(item => item.classList.remove("active"));
    tab.classList.add("active");

    activeTab = tab.dataset.test;
    latencyPanel.classList.toggle("hidden", activeTab !== "latency");
    bandwidthPanel.classList.toggle("hidden", activeTab !== "bandwidth");
  });
});

function setProgress(id, percent) {
  $(id).style.width = `${Math.max(0, Math.min(100, percent))}%`;
}

function formatMbps(bytes, seconds) {
  return (bytes * 8 / seconds / 1_000_000).toFixed(1);
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function filterLatencyOutliers(values) {
  if (values.length < 4) return [...values];

  const sorted = [...values].sort((a, b) => a - b);
  const q1 = median(sorted.slice(0, Math.floor(sorted.length / 2)));
  const upperHalfStart = Math.ceil(sorted.length / 2);
  const q3 = median(sorted.slice(upperHalfStart));
  const iqr = q3 - q1;

  if (!Number.isFinite(iqr) || iqr === 0) {
    const center = median(sorted);
    const filtered = values.filter(value => value === center);
    return filtered.length >= 3 ? filtered : [...values];
  }

  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;
  const filtered = values.filter(value => value >= lowerBound && value <= upperBound);

  // Preserve sample order so jitter reflects consecutive test samples.
  return filtered.length >= 3 ? filtered : [...values];
}

function latencyRating(value) {
  if (value <= 50) return ["Excellent", "good"];
  if (value <= 100) return ["Good", "good"];
  if (value <= 180) return ["Fair", "fair"];
  return ["Poor", "poor"];
}

async function runLatency() {
  latencyButton.dataset.testing = "true";
  latencyButton.disabled = true;
  latencyButton.textContent = "Testing…";
  $("ping-results").innerHTML = "";
  $("latency-value").textContent = "—";
  $("latency-average").textContent = "—";
  ["latency-min", "latency-max", "latency-jitter"].forEach(id => $(id).textContent = "—");
  $("latency-loss").textContent = "0%";
  $("latency-status").textContent = "Testing connection…";
  $("latency-status").className = "status neutral";
  setProgress("latency-progress", 0);

  const results = [];
  const total = 40;

  for (let i = 0; i < total; i++) {
    const item = document.createElement("div");
    item.className = "ping";
    item.innerHTML = `Test ${i + 1}<b>…</b>`;
    $("ping-results").appendChild(item);

    const start = performance.now();
    try {
      const response = await fetch(`/api/ping?test=${i}&t=${Date.now()}`, {
        cache: "no-store",
        method: "GET",
      });
      if (!response.ok) throw new Error("Ping request failed");

      const ms = performance.now() - start;
      results.push(ms);
      item.innerHTML = `Test ${i + 1}<b>${Math.round(ms)} ms</b>`;
    } catch {
      item.classList.add("fail");
      item.innerHTML = `Test ${i + 1}<b>Failed</b>`;
    }

    const completed = i + 1;
    setProgress("latency-progress", completed / total * 100);
    $("latency-progress-text").textContent = `${completed} tests`;
    $("latency-percent").textContent = `${Math.round(completed / total * 100)}%`;
    $("latency-count").textContent = `${completed} / ${total}`;
  }

  const loss = ((total - results.length) / total) * 100;
  $("latency-loss").textContent = `${loss.toFixed(0)}%`;

  if (!results.length) {
    $("latency-status").textContent = "Test failed · no responses received";
    $("latency-status").className = "status poor";
  } else {
    // Discard the first successful response as a warm-up, then remove outliers.
    const filtered = filterLatencyOutliers(results.slice(1));

    if (filtered.length < 3) {
      $("latency-status").textContent = "Not enough valid samples · run the test again";
      $("latency-status").className = "status fair";
    } else {
      const avg = filtered.reduce((sum, value) => sum + value, 0) / filtered.length;
      const medianValue = median(filtered);
      const min = Math.min(...filtered);
      const max = Math.max(...filtered);
      const changes = filtered.slice(1).map((value, index) => Math.abs(value - filtered[index]));
      const jitter = changes.length ? median(changes) : 0;
      const [label, cls] = latencyRating(medianValue);

      $("latency-value").textContent = Math.round(medianValue);
      $("latency-average").textContent = `${Math.round(avg)} ms`;
      $("latency-min").textContent = `${Math.round(min)} ms`;
      $("latency-max").textContent = `${Math.round(max)} ms`;
      $("latency-jitter").textContent = `${Math.round(jitter)} ms`;
      $("latency-status").textContent = loss ? `${label} · ${loss.toFixed(0)}% loss` : label;
      $("latency-status").className = `status ${cls}`;
    }
  }

  delete latencyButton.dataset.testing;
  latencyButton.disabled = false;
  latencyButton.textContent = "Run latency test again";
}

function uploadWithProgress(data, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const start = performance.now();

    xhr.open("POST", `/api/upload?t=${Date.now()}`, true);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");

    xhr.upload.addEventListener("progress", event => {
      if (event.lengthComputable) {
        const progress = event.loaded >= event.total
          ? 99
          : 50 + (event.loaded / event.total * 49);
        onProgress(progress);
      }
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve((performance.now() - start) / 1000);
      } else {
        reject(new Error("Upload failed"));
      }
    });

    xhr.addEventListener("error", () => reject(new Error("Upload failed")));
    xhr.addEventListener("abort", () => reject(new Error("Upload aborted")));
    xhr.send(data);
  });
}

async function runBandwidth() {
  bandwidthButton.dataset.testing = "true";
  bandwidthButton.disabled = true;
  bandwidthButton.textContent = "Testing…";
  $("download-value").textContent = "—";
  $("upload-value").textContent = "—";
  $("bandwidth-status").textContent = "Testing download…";
  setProgress("bandwidth-progress", 0);

  const size = 2 * 1024 * 1024;

  try {
    const start = performance.now();
    const response = await fetch(`/api/download?size=${size}&t=${Date.now()}`, {
      cache: "no-store",
    });
    if (!response.ok || !response.body) throw new Error("Download failed");

    const reader = response.body.getReader();
    let received = 0;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      received += value.byteLength;
      setProgress("bandwidth-progress", received / size * 50);
    }

    const seconds = (performance.now() - start) / 1000;
    $("download-value").textContent = Number(formatMbps(received, seconds)).toFixed(1);

    $("bandwidth-status").textContent = "Testing upload…";
    const uploadData = new Uint8Array(size);
    const uploadSeconds = await uploadWithProgress(uploadData, progress => {
      setProgress("bandwidth-progress", progress);
    });

    $("upload-value").textContent = Number(formatMbps(size, uploadSeconds)).toFixed(1);
    setProgress("bandwidth-progress", 100);
    $("bandwidth-status").textContent = "Test complete · results are not saved";
  } catch (error) {
    console.error(error);
    $("bandwidth-status").textContent = "Bandwidth test failed";
    setProgress("bandwidth-progress", 0);
  }

  delete bandwidthButton.dataset.testing;
  bandwidthButton.disabled = false;
  bandwidthButton.textContent = "Run bandwidth test again";
}

async function loadServerLocation() {
  try {
    const response = await fetch("/api/server-info", { cache: "no-store" });
    if (!response.ok) throw new Error("Server info unavailable");

    const data = await response.json();
    const location = data.location;
    if (!location?.ready) throw new Error("Location unavailable");

    const parts = [location.city, location.region, location.country].filter(Boolean);
    const locationValue = $("server-location-value");
    locationValue.replaceChildren();

    if (location.flag) {
      const flag = document.createElement("span");
      flag.className = "country-flag";
      flag.setAttribute("aria-hidden", "true");
      flag.textContent = location.flag;
      locationValue.appendChild(flag);
    }

    const text = document.createElement("span");
    text.textContent = parts.length ? parts.join(", ") : "Location unavailable";
    locationValue.appendChild(text);
  } catch {
    $("server-location-value").textContent = "Location unavailable";
  }
}

loadServerLocation();
latencyButton.addEventListener("click", runLatency);
bandwidthButton.addEventListener("click", runBandwidth);
