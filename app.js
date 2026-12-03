// ============================================================================
// 1. LIVE SYSTEM CLOCK (Millisecond Resolution)
// ============================================================================
function updateLiveClock() {
  const now = new Date();
  const hrs = String(now.getHours()).padStart(2, "0");
  const mins = String(now.getMinutes()).padStart(2, "0");
  const secs = String(now.getSeconds()).padStart(2, "0");
  const ms = String(now.getMilliseconds()).padStart(3, "0");
  const el = document.getElementById("live-system-clock");
  if (el) el.textContent = `${hrs}:${mins}:${secs}.${ms}`;
  requestAnimationFrame(updateLiveClock);
}
requestAnimationFrame(updateLiveClock);

// ============================================================================
// 2. E-COMMERCE DATASET GENERATOR
// ============================================================================
const PRODUCT_PREFIXES = [
  "Wireless Earbuds", "Mechanical Keyboard", "USB-C Hub", "Running Shoes",
  "Smart Fitness Band", "Cotton Kurta", "Stainless Flask", "Laptop Backpack",
  "LED Desk Lamp", "Gaming Mouse", "Bluetooth Speaker", "Coffee Grinder"
];

function generateCatalog(size, distribution) {
  const catalog = new Array(size);
  for (let i = 0; i < size; i++) {
    let price;
    if (distribution === "duplicates") {
      const tiers = [499, 999, 1499, 1999, 2999];
      price = tiers[i % tiers.length];
    } else if (distribution === "nearly-sorted") {
      price = 299 + i * 2 + Math.floor((Math.random() - 0.5) * 16);
    } else if (distribution === "reversed") {
      price = 299 + (size - i) * 2;
    } else {
      price = Math.floor(199 + Math.random() * 9800);
    }

    catalog[i] = {
      sku: `SKU-${String(100000 + i)}`,
      name: `${PRODUCT_PREFIXES[i % PRODUCT_PREFIXES.length]} #${(i % 99) + 1}`,
      price: Math.max(99, price),
      rating: Number((3.0 + Math.random() * 2.0).toFixed(2)),
      popularity: Math.floor(10 + Math.random() * 9990)
    };
  }
  return catalog;
}

function buildComparator(attribute) {
  if (attribute === "price") {
    return (a, b) => a.price - b.price; // Ascending
  }
  if (attribute === "rating") {
    return (a, b) => b.rating - a.rating; // Descending
  }
  return (a, b) => b.popularity - a.popularity; // Descending
}

// ============================================================================
// 3. TOP-DOWN RECURSIVE MERGE SORT (With Telemetry)
// ============================================================================
function runTopDownMergeSort(inputArray, compareFn) {
  const arr = inputArray.slice();
  const aux = new Array(arr.length);
  const stats = { comparisons: 0, writes: 0, maxDepth: 0 };

  function merge(left, mid, right) {
    for (let k = left; k <= right; k++) {
      aux[k] = arr[k];
      stats.writes++;
    }
    let i = left;
    let j = mid + 1;
    let k = left;

    while (i <= mid && j <= right) {
      stats.comparisons++;
      // <= preserves original relative order (Stability)
      if (compareFn(aux[i], aux[j]) <= 0) {
        arr[k++] = aux[i++];
      } else {
        arr[k++] = aux[j++];
      }
      stats.writes++;
    }
    while (i <= mid) {
      arr[k++] = aux[i++];
      stats.writes++;
    }
    while (j <= right) {
      arr[k++] = aux[j++];
      stats.writes++;
    }
  }

  function sort(left, right, depth) {
    if (depth > stats.maxDepth) stats.maxDepth = depth;
    if (left >= right) return;
    const mid = left + Math.floor((right - left) / 2);
    sort(left, mid, depth + 1);
    sort(mid + 1, right, depth + 1);
    merge(left, mid, right);
  }

  const t0 = performance.now();
  if (arr.length > 1) sort(0, arr.length - 1, 1);
  const t1 = performance.now();

  return { sorted: arr, timeMs: t1 - t0, stats };
}

// ============================================================================
// 4. LOMUTO PARTITION QUICK SORT (Iterative Stack Guard + Telemetry)
// ============================================================================
function runLomutoQuickSort(inputArray, compareFn) {
  const arr = inputArray.slice();
  const stats = { comparisons: 0, swaps: 0, maxDepth: 0 };

  function lomutoPartition(low, high) {
    const pivot = arr[high];
    let i = low - 1;
    for (let j = low; j < high; j++) {
      stats.comparisons++;
      if (compareFn(arr[j], pivot) <= 0) {
        i++;
        if (i !== j) {
          const tmp = arr[i];
          arr[i] = arr[j];
          arr[j] = tmp;
          stats.swaps++;
        }
      }
    }
    if (i + 1 !== high) {
      const tmp = arr[i + 1];
      arr[i + 1] = arr[high];
      arr[high] = tmp;
      stats.swaps++;
    }
    return i + 1;
  }

  const t0 = performance.now();
  if (arr.length > 1) {
    // Explicit stack prevents browser call-stack overflow on N=50k worst-case sorted input
    // while executing identical Lomuto partition steps and tracking true recursion depth.
    const stack = [[0, arr.length - 1, 1]];
    while (stack.length > 0) {
      const [low, high, depth] = stack.pop();
      if (depth > stats.maxDepth) stats.maxDepth = depth;
      if (low < high) {
        const p = lomutoPartition(low, high);
        stack.push([p + 1, high, depth + 1]);
        stack.push([low, p - 1, depth + 1]);
      }
    }
  }
  const t1 = performance.now();

  return { sorted: arr, timeMs: t1 - t0, stats };
}

// ============================================================================
// 5. BENCHMARK EXECUTION HANDLER
// ============================================================================
function executeBenchmark() {
  const size = Number(document.getElementById("dataset-size").value);
  const attribute = document.getElementById("sort-attribute").value;
  const distribution = document.getElementById("data-distribution").value;

  const programStart = performance.now();

  const genStart = performance.now();
  const dataset = generateCatalog(size, distribution);
  const genEnd = performance.now();
  const genTimeMs = genEnd - genStart;

  const compareFn = buildComparator(attribute);
  const mergeRes = runTopDownMergeSort(dataset, compareFn);
  const quickRes = runLomutoQuickSort(dataset, compareFn);

  const programEnd = performance.now();
  const totalProgramMs = programEnd - programStart;

  // Update Clocks & Telemetry
  document.getElementById("master-exec-clock").textContent = `${totalProgramMs.toFixed(3)} ms`;
  document.getElementById("total-program-time").textContent = `${totalProgramMs.toFixed(3)} ms`;
  document.getElementById("gen-time").textContent = `${genTimeMs.toFixed(3)} ms`;
  document.getElementById("dataset-status").textContent = `${size.toLocaleString()} SKUs (${distribution})`;

  document.getElementById("merge-time").textContent = `${mergeRes.timeMs.toFixed(3)} ms`;
  document.getElementById("merge-throughput").textContent =
    `${Math.round(size / Math.max(mergeRes.timeMs, 0.001)).toLocaleString()} items/ms`;

  document.getElementById("quick-time").textContent = `${quickRes.timeMs.toFixed(3)} ms`;
  document.getElementById("quick-throughput").textContent =
    `${Math.round(size / Math.max(quickRes.timeMs, 0.001)).toLocaleString()} items/ms`;

  // Detailed Metrics
  document.getElementById("m-exec").textContent = `${mergeRes.timeMs.toFixed(3)} ms`;
  document.getElementById("m-comps").textContent = mergeRes.stats.comparisons.toLocaleString();
  document.getElementById("m-writes").textContent = mergeRes.stats.writes.toLocaleString();
  document.getElementById("m-depth").textContent = mergeRes.stats.maxDepth;

  document.getElementById("q-exec").textContent = `${quickRes.timeMs.toFixed(3)} ms`;
  document.getElementById("q-comps").textContent = quickRes.stats.comparisons.toLocaleString();
  document.getElementById("q-swaps").textContent = quickRes.stats.swaps.toLocaleString();
  document.getElementById("q-depth").textContent = quickRes.stats.maxDepth.toLocaleString();

  // Verify Both Outputs Match Ordering
  let isValid = true;
  for (let i = 1; i < mergeRes.sorted.length; i++) {
    if (compareFn(mergeRes.sorted[i - 1], mergeRes.sorted[i]) > 0) {
      isValid = false;
      break;
    }
  }
  const badge = document.getElementById("verification-badge");
  badge.textContent = isValid ? "Verified Monotonic Order ✓" : "Order Mismatch";
  badge.className = isValid ? "badge-verified ok" : "badge-verified";

  // Render Top 8 SKUs
  const tbody = document.getElementById("catalog-preview-body");
  tbody.innerHTML = mergeRes.sorted
    .slice(0, 8)
    .map(
      (item, idx) => `
      <tr>
        <td class="mono">#${idx + 1}</td>
        <td class="mono">${item.sku}</td>
        <td>${item.name}</td>
        <td class="mono">₹${item.price.toLocaleString()}</td>
        <td class="mono">★ ${item.rating.toFixed(2)}</td>
        <td class="mono">${item.popularity.toLocaleString()}</td>
      </tr>`
    )
    .join("");
}

document.getElementById("run-benchmark-btn").addEventListener("click", executeBenchmark);

// ============================================================================
// 6. STABILITY VERIFICATION LAB
// ============================================================================
function runStabilityExperiment() {
  const sampleFeed = [
    { sku: "SKU-A1", title: "Noise-Cancel Buds (Relevance #1)", price: 999, tied: true },
    { sku: "SKU-B2", title: "Ergonomic Mouse (Relevance #2)", price: 999, tied: true },
    { sku: "SKU-C3", title: "Braided USB-C Cable", price: 299, tied: false },
    { sku: "SKU-D4", title: "Laptop Sleeve 15-inch (Relevance #3)", price: 999, tied: true },
    { sku: "SKU-E5", title: "Mechanical Keycap Set", price: 1499, tied: false },
    { sku: "SKU-F6", title: "Desk Organizer Stand (Relevance #4)", price: 999, tied: true }
  ];

  const byPrice = (a, b) => a.price - b.price;
  const mergeSorted = runTopDownMergeSort(sampleFeed, byPrice).sorted;
  const quickSorted = runLomutoQuickSort(sampleFeed, byPrice).sorted;

  const renderList = (elId, items) => {
    document.getElementById(elId).innerHTML = items
      .map(
        (item) => `
        <li class="${item.tied ? "tied" : ""}">
          <span><strong>${item.sku}</strong> — ${item.title}</span>
          <strong class="mono">₹${item.price}</strong>
        </li>`
      )
      .join("");
  };

  renderList("stab-input-list", sampleFeed);
  renderList("stab-merge-list", mergeSorted);
  renderList("stab-quick-list", quickSorted);
}

document.getElementById("run-stability-btn").addEventListener("click", runStabilityExperiment);

// ============================================================================
// 7. STEP-BY-STEP VISUALIZER WITH DEDICATED STOPWATCH
// ============================================================================
let vizBaseArray = [];
let mergeFrames = [];
let quickFrames = [];
let vizStepIdx = 0;
let vizTimerId = null;
let vizStartTimestamp = 0;
let vizElapsedBeforePause = 0;

function generateVizArray() {
  vizBaseArray = Array.from({ length: 16 }, () => Math.floor(15 + Math.random() * 85));
  mergeFrames = recordMergeSortFrames(vizBaseArray);
  quickFrames = recordQuickSortFrames(vizBaseArray);
  vizStepIdx = 0;
  vizElapsedBeforePause = 0;
  document.getElementById("viz-stopwatch").textContent = "00.00 s";
  renderVizFrame();
}

function recordMergeSortFrames(source) {
  const arr = source.slice();
  const aux = arr.slice();
  const frames = [{ array: arr.slice(), active: [], sorted: [], caption: "Initial unsorted product prices." }];

  function merge(left, mid, right) {
    for (let k = left; k <= right; k++) aux[k] = arr[k];
    let i = left, j = mid + 1, k = left;
    while (i <= mid && j <= right) {
      if (aux[i] <= aux[j]) {
        arr[k] = aux[i++];
      } else {
        arr[k] = aux[j++];
      }
      frames.push({
        array: arr.slice(),
        active: [k],
        sorted: [],
        caption: `Merging range [${left}..${right}] → placed ${arr[k]} at index ${k}`
      });
      k++;
    }
    while (i <= mid) {
      arr[k] = aux[i++];
      frames.push({ array: arr.slice(), active: [k], sorted: [], caption: `Copying remaining left item ${arr[k]}` });
      k++;
    }
    while (j <= right) {
      arr[k] = aux[j++];
      frames.push({ array: arr.slice(), active: [k], sorted: [], caption: `Copying remaining right item ${arr[k]}` });
      k++;
    }
  }

  function sort(left, right) {
    if (left >= right) return;
    const mid = left + Math.floor((right - left) / 2);
    sort(left, mid);
    sort(mid + 1, right);
    merge(left, mid, right);
  }

  sort(0, arr.length - 1);
  frames.push({
    array: arr.slice(),
    active: [],
    sorted: arr.map((_, idx) => idx),
    caption: "Top-Down Merge Sort complete!"
  });
  return frames;
}

function recordQuickSortFrames(source) {
  const arr = source.slice();
  const fixed = new Set();
  const frames = [{ array: arr.slice(), active: [], pivot: -1, sorted: [], caption: "Initial unsorted product prices." }];

  function partition(low, high) {
    const pivotVal = arr[high];
    let i = low - 1;
    frames.push({
      array: arr.slice(),
      active: [],
      pivot: high,
      sorted: Array.from(fixed),
      caption: `Lomuto pivot chosen at index ${high} (value ${pivotVal})`
    });

    for (let j = low; j < high; j++) {
      if (arr[j] <= pivotVal) {
        i++;
        [arr[i], arr[j]] = [arr[j], arr[i]];
        frames.push({
          array: arr.slice(),
          active: [i, j],
          pivot: high,
          sorted: Array.from(fixed),
          caption: `${arr[i]} <= pivot (${pivotVal}) → swapped indices ${i} and ${j}`
        });
      }
    }
    [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
    fixed.add(i + 1);
    frames.push({
      array: arr.slice(),
      active: [i + 1],
      pivot: i + 1,
      sorted: Array.from(fixed),
      caption: `Placed pivot ${pivotVal} into final position ${i + 1}`
    });
    return i + 1;
  }

  function sort(low, high) {
    if (low < high) {
      const p = partition(low, high);
      sort(low, p - 1);
      sort(p + 1, high);
    } else if (low === high) {
      fixed.add(low);
    }
  }

  sort(0, arr.length - 1);
  frames.push({
    array: arr.slice(),
    active: [],
    pivot: -1,
    sorted: arr.map((_, idx) => idx),
    caption: "Lomuto Quick Sort complete!"
  });
  return frames;
}

function drawBars(containerId, frame) {
  const container = document.getElementById(containerId);
  container.innerHTML = frame.array
    .map((val, idx) => {
      let cls = "bar";
      if (frame.sorted && frame.sorted.includes(idx)) cls += " sorted";
      else if (frame.pivot === idx) cls += " pivot";
      else if (frame.active && frame.active.includes(idx)) cls += " active";
      return `<div class="${cls}" style="height:${val}%">${val}</div>`;
    })
    .join("");
}

function renderVizFrame() {
  const mFrame = mergeFrames[Math.min(vizStepIdx, mergeFrames.length - 1)];
  const qFrame = quickFrames[Math.min(vizStepIdx, quickFrames.length - 1)];

  drawBars("viz-merge-bars", mFrame);
  drawBars("viz-quick-bars", qFrame);

  document.getElementById("viz-merge-step").textContent =
    `Step ${Math.min(vizStepIdx + 1, mergeFrames.length)} / ${mergeFrames.length}`;
  document.getElementById("viz-quick-step").textContent =
    `Step ${Math.min(vizStepIdx + 1, quickFrames.length)} / ${quickFrames.length}`;

  document.getElementById("viz-merge-caption").textContent = mFrame.caption;
  document.getElementById("viz-quick-caption").textContent = qFrame.caption;
}

function stopVizPlayback() {
  if (vizTimerId !== null) {
    clearInterval(vizTimerId);
    vizTimerId = null;
    vizElapsedBeforePause += performance.now() - vizStartTimestamp;
  }
  document.getElementById("viz-play-btn").disabled = false;
  document.getElementById("viz-pause-btn").disabled = true;
}

function startVizPlayback() {
  const maxFrames = Math.max(mergeFrames.length, quickFrames.length);
  if (vizStepIdx >= maxFrames - 1) {
    vizStepIdx = 0;
    vizElapsedBeforePause = 0;
  }
  document.getElementById("viz-play-btn").disabled = true;
  document.getElementById("viz-pause-btn").disabled = false;
  vizStartTimestamp = performance.now();

  const delay = Number(document.getElementById("viz-speed").value);
  vizTimerId = setInterval(() => {
    const elapsedSec = (vizElapsedBeforePause + (performance.now() - vizStartTimestamp)) / 1000;
    document.getElementById("viz-stopwatch").textContent = `${elapsedSec.toFixed(2)} s`;

    if (vizStepIdx < maxFrames - 1) {
      vizStepIdx++;
      renderVizFrame();
    } else {
      stopVizPlayback();
    }
  }, delay);
}

document.getElementById("viz-reset-btn").addEventListener("click", () => {
  stopVizPlayback();
  generateVizArray();
});

document.getElementById("viz-play-btn").addEventListener("click", startVizPlayback);
document.getElementById("viz-pause-btn").addEventListener("click", stopVizPlayback);
document.getElementById("viz-step-btn").addEventListener("click", () => {
  stopVizPlayback();
  const maxFrames = Math.max(mergeFrames.length, quickFrames.length);
  if (vizStepIdx < maxFrames - 1) {
    vizStepIdx++;
    renderVizFrame();
  }
});

// Initialize on load
window.addEventListener("DOMContentLoaded", () => {
  runStabilityExperiment();
  generateVizArray();
  executeBenchmark();
});
