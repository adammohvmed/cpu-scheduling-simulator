"use strict";

const PALETTE = [
  "#2563eb",
  "#059669",
  "#d97706",
  "#7c3aed",
  "#db2777",
  "#0891b2",
  "#ea580c",
  "#4f46e5",
  "#16a34a",
  "#9333ea"
];

const ALGO_DESCRIPTIONS = {
  FCFS: "Non-preemptive · Earliest arrival first; ties broken by smaller PID (ASCII).",
  SJF: "Non-preemptive · Shortest original burst first; ties: earlier arrival, then smaller PID.",
  SRTF: "Preemptive · Re-evaluates shortest remaining time at every time unit.",
  PRIO: "Non-preemptive · Lowest priority number = highest priority; ties: arrival, then PID.",
  PRIOP: "Preemptive · Re-evaluates priority at every time unit (lower number = higher priority).",
  RR: "Time-sliced · Arrivals at slice boundary enqueue before the running process re-enqueues."
};

const PRESETS = {
  run1: {
    algo: "FCFS",
    quantum: 2,
    processes: [
      { pid: "P1", arrival: 0, burst: 8, priority: 2 },
      { pid: "P2", arrival: 1, burst: 4, priority: 1 },
      { pid: "P3", arrival: 2, burst: 9, priority: 3 },
      { pid: "P4", arrival: 3, burst: 5, priority: 2 }
    ]
  },
  run2: {
    algo: "SJF",
    quantum: 2,
    processes: [
      { pid: "P5", arrival: 2, burst: 4, priority: 2 },
      { pid: "P10", arrival: 2, burst: 4, priority: 2 },
      { pid: "P2", arrival: 2, burst: 3, priority: 1 },
      { pid: "P1", arrival: 15, burst: 5, priority: 3 },
      { pid: "P3", arrival: 15, burst: 5, priority: 2 }
    ]
  },
  run3: {
    algo: "SRTF",
    quantum: 2,
    processes: [
      { pid: "P1", arrival: 0, burst: 8, priority: 2 },
      { pid: "P2", arrival: 1, burst: 4, priority: 1 },
      { pid: "P3", arrival: 2, burst: 9, priority: 3 },
      { pid: "P4", arrival: 3, burst: 5, priority: 2 }
    ]
  },
  run4: {
    algo: "PRIO",
    quantum: 2,
    processes: [
      { pid: "P5", arrival: 2, burst: 4, priority: 2 },
      { pid: "P10", arrival: 2, burst: 4, priority: 2 },
      { pid: "P2", arrival: 2, burst: 3, priority: 1 },
      { pid: "P1", arrival: 15, burst: 5, priority: 3 },
      { pid: "P3", arrival: 15, burst: 5, priority: 2 }
    ]
  },
  run5: {
    algo: "PRIOP",
    quantum: 2,
    processes: [
      { pid: "P1", arrival: 0, burst: 8, priority: 2 },
      { pid: "P2", arrival: 1, burst: 4, priority: 1 },
      { pid: "P3", arrival: 2, burst: 9, priority: 3 },
      { pid: "P4", arrival: 3, burst: 5, priority: 2 }
    ]
  },
  run6: {
    algo: "RR",
    quantum: 2,
    processes: [
      { pid: "P5", arrival: 2, burst: 4, priority: 2 },
      { pid: "P10", arrival: 2, burst: 4, priority: 2 },
      { pid: "P2", arrival: 2, burst: 3, priority: 1 },
      { pid: "P1", arrival: 15, burst: 5, priority: 3 },
      { pid: "P3", arrival: 15, burst: 5, priority: 2 }
    ]
  },
  run7: {
    algo: "RR",
    quantum: 3,
    processes: [
      { pid: "P2", arrival: 0, burst: 7, priority: 2 },
      { pid: "P10", arrival: 0, burst: 3, priority: 1 },
      { pid: "P1", arrival: 3, burst: 5, priority: 3 },
      { pid: "P3", arrival: 6, burst: 2, priority: 1 },
      { pid: "P4", arrival: 12, burst: 4, priority: 2 }
    ]
  }
};

function cmpPid(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function compareKey(a, b, algo) {
  let primaryA = 0;
  let primaryB = 0;
  switch (algo) {
    case "FCFS":
      primaryA = a.arrival;
      primaryB = b.arrival;
      break;
    case "SJF":
      primaryA = a.burst;
      primaryB = b.burst;
      break;
    case "SRTF":
      primaryA = a.remaining;
      primaryB = b.remaining;
      break;
    case "PRIO":
    case "PRIOP":
      primaryA = a.priority;
      primaryB = b.priority;
      break;
    default:
      break;
  }
  if (primaryA !== primaryB) return primaryA - primaryB;
  if (a.arrival !== b.arrival) return a.arrival - b.arrival;
  return cmpPid(a.pid, b.pid);
}

function addSegment(tl, label, s, e) {
  if (s >= e) return;
  if (tl.length > 0 && tl[tl.length - 1].label === label && tl[tl.length - 1].end === s) {
    tl[tl.length - 1].end = e;
  } else {
    tl.push({ label, start: s, end: e });
  }
}

function nextArrival(procs, time) {
  let best = -1;
  for (const p of procs) {
    if (!p.done && p.arrival > time && (best === -1 || p.arrival < best)) {
      best = p.arrival;
    }
  }
  return best;
}

function pickProcess(procs, time, algo) {
  let best = -1;
  for (let i = 0; i < procs.length; i++) {
    const p = procs[i];
    if (p.done || p.arrival > time) continue;
    if (best === -1 || compareKey(p, procs[best], algo) < 0) {
      best = i;
    }
  }
  return best;
}

function validateProcesses(rawProcs, algo, quantum) {
  if (!rawProcs || rawProcs.length === 0) {
    return "At least one process is required (n must be a positive integer).";
  }
  const seen = new Set();
  for (let i = 0; i < rawProcs.length; i++) {
    const p = rawProcs[i];
    if (!p.pid || /\s/.test(p.pid)) {
      return `Row ${i + 1}: PID must be a non-empty string without spaces.`;
    }
    if (seen.has(p.pid)) {
      return `Duplicate PID '${p.pid}'. PIDs must be unique (case-sensitive).`;
    }
    seen.add(p.pid);
    if (!Number.isInteger(p.arrival) || p.arrival < 0) {
      return `Process '${p.pid}': arrival must be an integer >= 0.`;
    }
    if (!Number.isInteger(p.burst) || p.burst <= 0) {
      return `Process '${p.pid}': burst must be a positive integer (> 0).`;
    }
    if (!Number.isInteger(p.priority)) {
      return `Process '${p.pid}': priority must be an integer.`;
    }
  }
  if (algo === "RR" && (!Number.isInteger(quantum) || quantum <= 0)) {
    return "RR requires a positive integer quantum (> 0).";
  }
  return null;
}

function simulate(rawProcs, algo, quantum = 2) {
  const err = validateProcesses(rawProcs, algo, quantum);
  if (err) throw new Error(err);

  const procs = rawProcs.map((p) => ({
    pid: p.pid,
    arrival: p.arrival,
    burst: p.burst,
    priority: p.priority,
    remaining: p.burst,
    start: -1,
    finish: 0,
    done: false
  }));

  const tl = [];
  const unitSnapshots = [];
  let remainingCount = procs.length;
  let time = 0;

  if (algo === "FCFS" || algo === "SJF" || algo === "PRIO") {
    while (remainingCount > 0) {
      const idx = pickProcess(procs, time, algo);
      if (idx === -1) {
        const next = nextArrival(procs, time);
        addSegment(tl, "idle", time, next);
        for (let t = time; t < next; t++) {
          unitSnapshots[t] = {
            time: t,
            cpu: "idle",
            readyQueue: [],
            remainingAfterTick: Object.fromEntries(procs.map((p) => [p.pid, p.remaining]))
          };
        }
        time = next;
        continue;
      }
      const p = procs[idx];
      if (p.start === -1) p.start = time;
      const slice = p.remaining;
      addSegment(tl, p.pid, time, time + slice);
      const startT = time;
      time += slice;
      p.remaining = 0;
      p.finish = time;
      p.done = true;
      remainingCount--;

      for (let dt = 0; dt < slice; dt++) {
        const t = startT + dt;
        const readyAtT = procs
          .filter((x) => x.pid !== p.pid && x.arrival <= t && x.finish === 0 && !x.done)
          .sort((a, b) => compareKey(a, b, algo))
          .map((x) => x.pid);
        const after = {};
        for (const proc of procs) {
          if (proc.pid === p.pid) after[proc.pid] = slice - dt - 1;
          else after[proc.pid] = proc.remaining;
        }
        unitSnapshots[t] = {
          time: t,
          cpu: p.pid,
          readyQueue: readyAtT,
          remainingAfterTick: after
        };
      }
    }
  } else if (algo === "SRTF" || algo === "PRIOP") {
    while (remainingCount > 0) {
      const idx = pickProcess(procs, time, algo);
      if (idx === -1) {
        const next = nextArrival(procs, time);
        addSegment(tl, "idle", time, next);
        for (let t = time; t < next; t++) {
          unitSnapshots[t] = {
            time: t,
            cpu: "idle",
            readyQueue: [],
            remainingAfterTick: Object.fromEntries(procs.map((p) => [p.pid, p.remaining]))
          };
        }
        time = next;
        continue;
      }
      const p = procs[idx];
      if (p.start === -1) p.start = time;
      const readyAtT = procs
        .filter((x) => !x.done && x.arrival <= time && x.pid !== p.pid)
        .sort((a, b) => compareKey(a, b, algo))
        .map((x) => x.pid);

      addSegment(tl, p.pid, time, time + 1);
      const curT = time;
      time++;
      p.remaining--;
      if (p.remaining === 0) {
        p.finish = time;
        p.done = true;
        remainingCount--;
      }
      unitSnapshots[curT] = {
        time: curT,
        cpu: p.pid,
        readyQueue: readyAtT,
        remainingAfterTick: Object.fromEntries(procs.map((x) => [x.pid, x.remaining]))
      };
    }
  } else if (algo === "RR") {
    const n = procs.length;
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => {
      if (procs[a].arrival !== procs[b].arrival) return procs[a].arrival - procs[b].arrival;
      return cmpPid(procs[a].pid, procs[b].pid);
    });

    const ready = [];
    let nextIdx = 0;
    const admitArrivals = (now) => {
      while (nextIdx < n && procs[order[nextIdx]].arrival <= now) {
        ready.push(order[nextIdx++]);
      }
    };

    admitArrivals(time);
    while (remainingCount > 0) {
      if (ready.length === 0) {
        const next = procs[order[nextIdx]].arrival;
        addSegment(tl, "idle", time, next);
        for (let t = time; t < next; t++) {
          unitSnapshots[t] = {
            time: t,
            cpu: "idle",
            readyQueue: [],
            remainingAfterTick: Object.fromEntries(procs.map((p) => [p.pid, p.remaining]))
          };
        }
        time = next;
        admitArrivals(time);
        continue;
      }

      const idx = ready.shift();
      const p = procs[idx];
      const slice = Math.min(quantum, p.remaining);
      if (p.start === -1) p.start = time;
      addSegment(tl, p.pid, time, time + slice);

      const startT = time;
      const beforeSliceRemaining = Object.fromEntries(procs.map((x) => [x.pid, x.remaining]));
      const visualQueue = ready.map((r) => procs[r].pid);
      let visualNext = nextIdx;
      for (let dt = 0; dt < slice; dt++) {
        const t = startT + dt;
        while (visualNext < n && procs[order[visualNext]].arrival <= t) {
          const arrPid = procs[order[visualNext]].pid;
          if (arrPid !== p.pid && !visualQueue.includes(arrPid)) {
            visualQueue.push(arrPid);
          }
          visualNext++;
        }
        const after = { ...beforeSliceRemaining };
        after[p.pid] = beforeSliceRemaining[p.pid] - (dt + 1);
        unitSnapshots[t] = {
          time: t,
          cpu: p.pid,
          readyQueue: [...visualQueue],
          remainingAfterTick: after
        };
      }

      time += slice;
      p.remaining -= slice;
      admitArrivals(time);

      if (p.remaining === 0) {
        p.finish = time;
        p.done = true;
        remainingCount--;
      } else {
        ready.push(idx);
      }
    }
  }

  const sortedProcs = [...procs].sort((a, b) => cmpPid(a.pid, b.pid));
  let totalTurnaround = 0;
  let totalWaiting = 0;
  let totalBurst = 0;
  for (const p of sortedProcs) {
    p.turnaround = p.finish - p.arrival;
    p.waiting = p.turnaround - p.burst;
    totalTurnaround += p.turnaround;
    totalWaiting += p.waiting;
    totalBurst += p.burst;
  }

  const makespan = tl.length > 0 ? tl[tl.length - 1].end : 0;
  const avgTurnaround = totalTurnaround / sortedProcs.length;
  const avgWaiting = totalWaiting / sortedProcs.length;
  const utilization = makespan > 0 ? (totalBurst / makespan) * 100 : 0;
  const throughput = makespan > 0 ? sortedProcs.length / makespan : 0;

  return {
    algo,
    quantum,
    timeline: tl,
    processes: sortedProcs,
    makespan,
    avgTurnaround,
    avgWaiting,
    utilization,
    throughput,
    unitSnapshots
  };
}

function formatCliOutput(sim) {
  const lines = [];
  lines.push(`=== ${sim.algo} ===`);
  const ganttStr = sim.timeline.map((s) => `${s.label}:${s.start}-${s.end}`).join(" -> ");
  lines.push(`Gantt: ${ganttStr}`);

  let pidWidth = 3;
  for (const p of sim.processes) pidWidth = Math.max(pidWidth, p.pid.length);

  const padL = (s, w) => String(s).padEnd(w, " ");
  const padR = (s, w) => String(s).padStart(w, " ");

  lines.push(
    padL("PID", pidWidth) +
      padR("Arrival", 9) +
      padR("Burst", 7) +
      padR("Start", 7) +
      padR("Finish", 8) +
      padR("Turnaround", 12) +
      padR("Waiting", 9)
  );

  for (const p of sim.processes) {
    lines.push(
      padL(p.pid, pidWidth) +
        padR(p.arrival, 9) +
        padR(p.burst, 7) +
        padR(p.start, 7) +
        padR(p.finish, 8) +
        padR(p.turnaround, 12) +
        padR(p.waiting, 9)
    );
  }

  lines.push(`Average Turnaround Time = ${sim.avgTurnaround.toFixed(2)}`);
  lines.push(`Average Waiting Time = ${sim.avgWaiting.toFixed(2)}`);
  return lines.join("\n");
}

function parseRawStdin(text) {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) throw new Error("Input is empty.");

  const n = Number(tokens[0]);
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error("First token 'n' must be a positive integer.");
  }

  let cursor = 1;
  const procs = [];
  for (let i = 0; i < n; i++) {
    if (cursor + 3 >= tokens.length) {
      throw new Error(`Incomplete process line at row ${i + 1}.`);
    }
    const pid = tokens[cursor++];
    const arrival = Number(tokens[cursor++]);
    const burst = Number(tokens[cursor++]);
    const priority = Number(tokens[cursor++]);
    procs.push({ pid, arrival, burst, priority });
  }

  if (cursor >= tokens.length) {
    throw new Error("Missing algorithm line at the end.");
  }
  const algo = tokens[cursor++].toUpperCase();
  const validAlgos = ["FCFS", "SJF", "SRTF", "PRIO", "PRIOP", "RR"];
  if (!validAlgos.includes(algo)) {
    throw new Error(`Unknown algorithm '${algo}'. Use FCFS, SJF, SRTF, PRIO, PRIOP or RR <quantum>.`);
  }

  let quantum = 2;
  if (algo === "RR") {
    if (cursor >= tokens.length) {
      throw new Error("RR requires a positive integer quantum.");
    }
    quantum = Number(tokens[cursor++]);
  }

  if (cursor < tokens.length) {
    throw new Error(`Unexpected trailing token '${tokens[cursor]}'.`);
  }

  const err = validateProcesses(procs, algo, quantum);
  if (err) throw new Error(err);

  return { processes: procs, algo, quantum };
}

const state = {
  processes: PRESETS.run1.processes.map((p) => ({ ...p })),
  algo: "FCFS",
  quantum: 2,
  inputMode: "table",
  lastSim: null,
  colorMap: {},
  currentStep: 0,
  timerId: null
};

const el = {
  presetSelect: document.getElementById("presetSelect"),
  algoSelect: document.getElementById("algoSelect"),
  quantumWrap: document.getElementById("quantumWrap"),
  quantumInput: document.getElementById("quantumInput"),
  algoHint: document.getElementById("algoHint"),
  procCountBadge: document.getElementById("procCountBadge"),
  validationAlert: document.getElementById("validationAlert"),
  tableModePane: document.getElementById("tableModePane"),
  rawModePane: document.getElementById("rawModePane"),
  procEditBody: document.getElementById("procEditBody"),
  rawInputArea: document.getElementById("rawInputArea"),
  addProcBtn: document.getElementById("addProcBtn"),
  randomBtn: document.getElementById("randomBtn"),
  clearBtn: document.getElementById("clearBtn"),
  applyRawBtn: document.getElementById("applyRawBtn"),
  downloadInputBtn: document.getElementById("downloadInputBtn"),
  runBtn: document.getElementById("runBtn"),
  kpiTurnaround: document.getElementById("kpiTurnaround"),
  kpiWaiting: document.getElementById("kpiWaiting"),
  kpiUtil: document.getElementById("kpiUtil"),
  kpiUtilSub: document.getElementById("kpiUtilSub"),
  kpiMakespan: document.getElementById("kpiMakespan"),
  kpiThroughputSub: document.getElementById("kpiThroughputSub"),
  algoBadge: document.getElementById("algoBadge"),
  stepResetBtn: document.getElementById("stepResetBtn"),
  stepBackBtn: document.getElementById("stepBackBtn"),
  playPauseBtn: document.getElementById("playPauseBtn"),
  stepFwdBtn: document.getElementById("stepFwdBtn"),
  stepEndBtn: document.getElementById("stepEndBtn"),
  speedSelect: document.getElementById("speedSelect"),
  stepTime: document.getElementById("stepTime"),
  stepCpu: document.getElementById("stepCpu"),
  readyQueueLabel: document.getElementById("readyQueueLabel"),
  stepReadyQueue: document.getElementById("stepReadyQueue"),
  timeScrubber: document.getElementById("timeScrubber"),
  ganttChart: document.getElementById("ganttChart"),
  ganttAxis: document.getElementById("ganttAxis"),
  ganttLegend: document.getElementById("ganttLegend"),
  metricsTableBody: document.getElementById("metricsTableBody"),
  cliOutput: document.getElementById("cliOutput"),
  copyOutputBtn: document.getElementById("copyOutputBtn"),
  compareQuantum: document.getElementById("compareQuantum"),
  refreshCompareBtn: document.getElementById("refreshCompareBtn"),
  compareError: document.getElementById("compareError"),
  compareTableBody: document.getElementById("compareTableBody"),
  ganttTooltip: document.getElementById("ganttTooltip"),
  themeToggle: document.getElementById("themeToggle"),
  themeIcon: document.getElementById("themeIcon")
};

function buildColorMap(procs) {
  const sorted = [...procs].sort((a, b) => cmpPid(a.pid, b.pid));
  const map = {};
  sorted.forEach((p, idx) => {
    map[p.pid] = PALETTE[idx % PALETTE.length];
  });
  return map;
}

function showError(msg) {
  if (!msg) {
    el.validationAlert.classList.add("hidden");
    el.validationAlert.textContent = "";
    return;
  }
  el.validationAlert.textContent = msg;
  el.validationAlert.classList.remove("hidden");
}

function toRawText() {
  const lines = [String(state.processes.length)];
  for (const p of state.processes) {
    lines.push(`${p.pid} ${p.arrival} ${p.burst} ${p.priority}`);
  }
  lines.push(state.algo === "RR" ? `RR ${state.quantum}` : state.algo);
  return lines.join("\n");
}

function syncAlgoUI() {
  el.algoSelect.value = state.algo;
  el.quantumInput.value = state.quantum;
  el.quantumWrap.classList.toggle("hidden", state.algo !== "RR");
  el.algoHint.textContent = ALGO_DESCRIPTIONS[state.algo] || "";
}

function renderProcessEditor() {
  el.procCountBadge.textContent = state.processes.length;
  el.procEditBody.innerHTML = "";

  state.processes.forEach((p, idx) => {
    const tr = document.createElement("tr");

    const tdPid = document.createElement("td");
    const inPid = document.createElement("input");
    inPid.type = "text";
    inPid.className = "cell-input mono";
    inPid.value = p.pid;
    inPid.addEventListener("input", (e) => {
      state.processes[idx].pid = e.target.value.trim();
      el.rawInputArea.value = toRawText();
    });
    tdPid.appendChild(inPid);

    const makeNumInput = (field, minVal) => {
      const td = document.createElement("td");
      const inp = document.createElement("input");
      inp.type = "number";
      inp.step = "1";
      if (minVal !== null) inp.min = String(minVal);
      inp.className = "cell-input mono";
      inp.value = p[field];
      inp.addEventListener("input", (e) => {
        const raw = e.target.value.trim();
        state.processes[idx][field] = raw === "" ? NaN : Number(raw);
        el.rawInputArea.value = toRawText();
      });
      td.appendChild(inp);
      return td;
    };

    const tdDel = document.createElement("td");
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn-del";
    delBtn.title = `Remove ${p.pid}`;
    delBtn.textContent = "×";
    delBtn.addEventListener("click", () => {
      state.processes.splice(idx, 1);
      renderProcessEditor();
      el.rawInputArea.value = toRawText();
    });
    tdDel.appendChild(delBtn);

    tr.append(tdPid, makeNumInput("arrival", 0), makeNumInput("burst", 1), makeNumInput("priority", null), tdDel);
    el.procEditBody.appendChild(tr);
  });

  el.rawInputArea.value = toRawText();
}

function stopPlayback() {
  if (state.timerId !== null) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
  el.playPauseBtn.textContent = "▶ Play";
}

function renderPlaybackState() {
  const sim = state.lastSim;
  if (!sim) return;

  const t = state.currentStep;
  el.timeScrubber.value = t;
  el.stepTime.textContent = `t = ${t} / ${sim.makespan}`;
  let cpuText = "Complete";
  let queuePids = [];
  let remMap = {};

  if (t < sim.makespan && sim.unitSnapshots[t]) {
    const snap = sim.unitSnapshots[t];
    cpuText = snap.cpu === "idle" ? "idle" : `${snap.cpu} (running [t=${t}..${t + 1}))`;
    queuePids = snap.readyQueue;
    if (t === 0) {
      for (const p of sim.processes) {
        remMap[p.pid] = p.burst;
      }
    } else {
      remMap = sim.unitSnapshots[t - 1].remainingAfterTick;
    }
  } else if (t >= sim.makespan) {
    for (const p of sim.processes) remMap[p.pid] = 0;
  }

  el.stepCpu.textContent = cpuText;
  el.readyQueueLabel.textContent = sim.algo === "RR" ? "FIFO Queue" : "Other Ready";
  el.stepReadyQueue.innerHTML = "";
  if (queuePids.length === 0) {
    const span = document.createElement("span");
    span.className = "queue-empty";
    span.textContent = t >= sim.makespan ? "all finished" : "empty";
    el.stepReadyQueue.appendChild(span);
  } else {
    for (const pid of queuePids) {
      const chip = document.createElement("span");
      chip.className = "queue-chip mono";
      chip.style.background = state.colorMap[pid] || "#475569";
      chip.textContent = pid;
      el.stepReadyQueue.appendChild(chip);
    }
  }
  const blocks = el.ganttChart.querySelectorAll(".gantt-block");
  blocks.forEach((blk) => {
    const segStart = Number(blk.dataset.start);
    blk.classList.toggle("is-future", t < sim.makespan && segStart > t);
  });

  const playhead = el.ganttChart.querySelector(".gantt-playhead");
  if (playhead && sim.makespan > 0) {
    const pct = (t / sim.makespan) * 100;
    playhead.style.left = `${pct}%`;
    playhead.classList.toggle("hidden", t >= sim.makespan);
  }
  const fills = el.metricsTableBody.querySelectorAll(".progress-fill");
  fills.forEach((bar) => {
    const pid = bar.dataset.pid;
    const burst = Number(bar.dataset.burst);
    const rem = remMap[pid] !== undefined ? remMap[pid] : 0;
    const doneRatio = Math.max(0, Math.min(100, ((burst - rem) / burst) * 100));
    bar.style.width = `${doneRatio}%`;
  });
}

function renderSimulation(sim) {
  state.lastSim = sim;
  state.colorMap = buildColorMap(sim.processes);
  stopPlayback();
  state.currentStep = sim.makespan;
  el.kpiTurnaround.textContent = sim.avgTurnaround.toFixed(2);
  el.kpiWaiting.textContent = sim.avgWaiting.toFixed(2);
  el.kpiUtil.textContent = `${sim.utilization.toFixed(1)}%`;
  const busy = sim.processes.reduce((acc, p) => acc + p.burst, 0);
  el.kpiUtilSub.textContent = `${busy} / ${sim.makespan} busy units`;
  el.kpiMakespan.textContent = sim.makespan;
  el.kpiThroughputSub.textContent = `${sim.throughput.toFixed(3)} proc/unit`;

  el.algoBadge.textContent = sim.algo === "RR" ? `RR (q = ${sim.quantum})` : sim.algo;
  el.timeScrubber.max = sim.makespan;
  el.timeScrubber.value = sim.makespan;
  el.ganttChart.innerHTML = "";
  const procByPid = Object.fromEntries(sim.processes.map((p) => [p.pid, p]));

  sim.timeline.forEach((seg) => {
    const block = document.createElement("div");
    const widthPct = ((seg.end - seg.start) / sim.makespan) * 100;
    block.className = "gantt-block" + (seg.label === "idle" ? " is-idle" : "");
    block.style.width = `${widthPct}%`;
    block.dataset.start = seg.start;
    block.dataset.end = seg.end;
    if (seg.label !== "idle") {
      block.style.background = state.colorMap[seg.label];
    }

    const duration = seg.end - seg.start;
    if (widthPct > 4) {
      block.textContent = seg.label === "idle" ? `idle (${duration})` : seg.label;
    }
    block.addEventListener("mousemove", (e) => {
      const p = procByPid[seg.label];
      el.ganttTooltip.innerHTML = p
        ? `<strong>${seg.label}</strong> · [${seg.start}, ${seg.end})<br/>Slice: ${duration} · Arrival: ${p.arrival} · Burst: ${p.burst} · Prio: ${p.priority}`
        : `<strong>CPU Idle</strong> · [${seg.start}, ${seg.end})<br/>Duration: ${duration} units`;
      const x = Math.min(e.clientX + 12, window.innerWidth - 275);
      const y = Math.min(e.clientY + 12, window.innerHeight - 90);
      el.ganttTooltip.style.left = `${Math.max(8, x)}px`;
      el.ganttTooltip.style.top = `${Math.max(8, y)}px`;
      el.ganttTooltip.classList.remove("hidden");
    });
    block.addEventListener("mouseleave", () => {
      el.ganttTooltip.classList.add("hidden");
    });
    block.addEventListener("click", () => {
      stopPlayback();
      state.currentStep = seg.start;
      renderPlaybackState();
    });

    el.ganttChart.appendChild(block);
  });

  const playhead = document.createElement("div");
  playhead.className = "gantt-playhead hidden";
  el.ganttChart.appendChild(playhead);
  el.ganttAxis.innerHTML = "";
  const boundaries = [0];
  sim.timeline.forEach((seg) => boundaries.push(seg.end));
  const uniqueTicks = [...new Set(boundaries)];
  let lastPct = -10;
  uniqueTicks.forEach((tick, i) => {
    const pct = sim.makespan > 0 ? (tick / sim.makespan) * 100 : 0;
    const isLast = i === uniqueTicks.length - 1;
    if (!isLast && (pct - lastPct < 4.5 || 100 - pct < 4.5)) return;
    lastPct = pct;
    const span = document.createElement("span");
    span.className = "gantt-tick";
    span.style.left = `${pct}%`;
    span.textContent = tick;
    el.ganttAxis.appendChild(span);
  });
  el.ganttLegend.innerHTML = "";
  sim.processes.forEach((p) => {
    const item = document.createElement("span");
    item.className = "legend-item";
    item.innerHTML = `<span class="legend-swatch" style="background:${state.colorMap[p.pid]}"></span><strong class="mono">${p.pid}</strong>`;
    el.ganttLegend.appendChild(item);
  });
  if (sim.timeline.some((s) => s.label === "idle")) {
    const item = document.createElement("span");
    item.className = "legend-item";
    item.innerHTML = `<span class="legend-swatch is-idle"></span><span>idle</span>`;
    el.ganttLegend.appendChild(item);
  }
  el.metricsTableBody.innerHTML = "";
  sim.processes.forEach((p) => {
    const tr = document.createElement("tr");
    const color = state.colorMap[p.pid];
    tr.innerHTML = `
      <td><span class="pid-pill mono"><span class="pid-dot" style="background:${color}"></span>${p.pid}</span></td>
      <td class="num">${p.arrival}</td>
      <td class="num">${p.burst}</td>
      <td class="num">${p.priority}</td>
      <td class="num">${p.start}</td>
      <td class="num">${p.finish}</td>
      <td class="num">${p.turnaround}</td>
      <td class="num">${p.waiting}</td>
      <td>
        <div class="progress-track">
          <div class="progress-fill" data-pid="${p.pid}" data-burst="${p.burst}" style="width:100%; background:${color};"></div>
        </div>
      </td>
    `;
    el.metricsTableBody.appendChild(tr);
  });
  el.cliOutput.textContent = formatCliOutput(sim);

  renderPlaybackState();
}

function runCurrentSimulation() {
  try {
    const q = Number(el.quantumInput.value);
    state.quantum = q;
    const sim = simulate(state.processes, state.algo, q);
    showError(null);
    renderSimulation(sim);
  } catch (err) {
    showError(err.message);
  }
}

function renderComparison() {
  const q = Number(el.compareQuantum.value);
  el.compareTableBody.innerHTML = "";
  try {
    const err = validateProcesses(state.processes, "RR", q);
    if (err) {
      el.compareError.textContent = err;
      el.compareError.classList.remove("hidden");
      return;
    }
    el.compareError.classList.add("hidden");

    const algos = [
      { id: "FCFS", label: "FCFS", type: "Non-preemptive" },
      { id: "SJF", label: "SJF", type: "Non-preemptive" },
      { id: "SRTF", label: "SRTF", type: "Preemptive" },
      { id: "PRIO", label: "PRIO", type: "Non-preemptive" },
      { id: "PRIOP", label: "PRIOP", type: "Preemptive" },
      { id: "RR", label: `RR (q = ${q})`, type: "Time quantum" }
    ];

    const sims = algos.map((a) => ({
      meta: a,
      sim: simulate(state.processes, a.id, q)
    }));

    const minTat = Math.min(...sims.map((x) => x.sim.avgTurnaround));
    const minWait = Math.min(...sims.map((x) => x.sim.avgWaiting));
    const colorMap = buildColorMap(state.processes);

    sims.forEach(({ meta, sim }) => {
      const tr = document.createElement("tr");
      const miniSegs = sim.timeline
        .map((seg) => {
          const w = ((seg.end - seg.start) / sim.makespan) * 100;
          const style = seg.label === "idle" ? "" : `background:${colorMap[seg.label]};`;
          const cls = seg.label === "idle" ? "mini-seg is-idle" : "mini-seg";
          return `<div class="${cls}" style="width:${w}%;${style}" title="${seg.label}:${seg.start}-${seg.end}"></div>`;
        })
        .join("");

      const tatCls = Math.abs(sim.avgTurnaround - minTat) < 1e-9 ? "num best-val" : "num";
      const waitCls = Math.abs(sim.avgWaiting - minWait) < 1e-9 ? "num best-val" : "num";

      tr.innerHTML = `
        <td><strong>${meta.label}</strong></td>
        <td>${meta.type}</td>
        <td class="${tatCls}">${sim.avgTurnaround.toFixed(2)}</td>
        <td class="${waitCls}">${sim.avgWaiting.toFixed(2)}</td>
        <td class="num">${sim.utilization.toFixed(1)}%</td>
        <td class="num">${sim.makespan}</td>
        <td class="num">${sim.timeline.length}</td>
        <td><div class="mini-gantt">${miniSegs}</div></td>
      `;
      el.compareTableBody.appendChild(tr);
    });
  } catch (err) {
    el.compareError.textContent = err.message;
    el.compareError.classList.remove("hidden");
  }
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const viewName = btn.dataset.view;
    document.querySelectorAll(".tab-btn").forEach((b) => {
      const active = b === btn;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("hidden", v.id !== `view-${viewName}`);
      v.classList.toggle("active", v.id === `view-${viewName}`);
    });
    if (viewName === "compare") {
      el.compareQuantum.value = state.quantum;
      renderComparison();
    }
  });
});
el.presetSelect.addEventListener("change", (e) => {
  const key = e.target.value;
  if (!key || !PRESETS[key]) return;
  const preset = PRESETS[key];
  state.processes = preset.processes.map((p) => ({ ...p }));
  state.algo = preset.algo;
  state.quantum = preset.quantum;
  syncAlgoUI();
  renderProcessEditor();
  runCurrentSimulation();
});
el.algoSelect.addEventListener("change", (e) => {
  state.algo = e.target.value;
  syncAlgoUI();
  el.rawInputArea.value = toRawText();
  runCurrentSimulation();
});

el.quantumInput.addEventListener("input", () => {
  const val = Number(el.quantumInput.value);
  if (Number.isInteger(val) && val > 0) {
    state.quantum = val;
    el.rawInputArea.value = toRawText();
    runCurrentSimulation();
  }
});
document.querySelectorAll(".pill-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.inputMode;
    state.inputMode = mode;
    document.querySelectorAll(".pill-btn").forEach((b) => b.classList.toggle("active", b === btn));
    el.tableModePane.classList.toggle("hidden", mode !== "table");
    el.rawModePane.classList.toggle("hidden", mode !== "raw");
    if (mode === "raw") el.rawInputArea.value = toRawText();
  });
});

el.addProcBtn.addEventListener("click", () => {
  const existing = new Set(state.processes.map((p) => p.pid));
  let num = state.processes.length + 1;
  while (existing.has(`P${num}`)) num++;
  const maxArr = state.processes.reduce((m, p) => Math.max(m, Number(p.arrival) || 0), 0);
  state.processes.push({ pid: `P${num}`, arrival: maxArr + 1, burst: 4, priority: 2 });
  renderProcessEditor();
});

el.randomBtn.addEventListener("click", () => {
  const count = 5;
  const list = [];
  for (let i = 1; i <= count; i++) {
    list.push({
      pid: `P${i}`,
      arrival: i === 1 ? 0 : Math.floor(Math.random() * 10),
      burst: 1 + Math.floor(Math.random() * 8),
      priority: 1 + Math.floor(Math.random() * 5)
    });
  }
  state.processes = list;
  renderProcessEditor();
  runCurrentSimulation();
});

el.clearBtn.addEventListener("click", () => {
  state.processes = [{ pid: "P1", arrival: 0, burst: 4, priority: 1 }];
  renderProcessEditor();
  runCurrentSimulation();
});

el.applyRawBtn.addEventListener("click", () => {
  try {
    const parsed = parseRawStdin(el.rawInputArea.value);
    state.processes = parsed.processes;
    state.algo = parsed.algo;
    state.quantum = parsed.quantum;
    syncAlgoUI();
    renderProcessEditor();
    showError(null);
    runCurrentSimulation();
  } catch (err) {
    showError(err.message);
  }
});

el.downloadInputBtn.addEventListener("click", () => {
  const blob = new Blob([el.rawInputArea.value.trim() + "\n"], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `dataset_${state.algo.toLowerCase()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
});

el.runBtn.addEventListener("click", () => {
  if (state.inputMode === "raw") {
    el.applyRawBtn.click();
  } else {
    runCurrentSimulation();
  }
});

el.stepResetBtn.addEventListener("click", () => {
  stopPlayback();
  state.currentStep = 0;
  renderPlaybackState();
});

el.stepBackBtn.addEventListener("click", () => {
  stopPlayback();
  state.currentStep = Math.max(0, state.currentStep - 1);
  renderPlaybackState();
});

el.stepFwdBtn.addEventListener("click", () => {
  stopPlayback();
  if (!state.lastSim) return;
  state.currentStep = Math.min(state.lastSim.makespan, state.currentStep + 1);
  renderPlaybackState();
});

el.stepEndBtn.addEventListener("click", () => {
  stopPlayback();
  if (!state.lastSim) return;
  state.currentStep = state.lastSim.makespan;
  renderPlaybackState();
});

el.playPauseBtn.addEventListener("click", () => {
  if (!state.lastSim) return;
  if (state.timerId !== null) {
    stopPlayback();
    return;
  }
  if (state.currentStep >= state.lastSim.makespan) {
    state.currentStep = 0;
    renderPlaybackState();
  }
  el.playPauseBtn.textContent = "⏸ Pause";
  const delay = Number(el.speedSelect.value);
  state.timerId = setInterval(() => {
    if (state.currentStep >= state.lastSim.makespan) {
      stopPlayback();
      return;
    }
    state.currentStep++;
    renderPlaybackState();
  }, delay);
});

el.speedSelect.addEventListener("change", () => {
  if (state.timerId !== null) {
    stopPlayback();
    el.playPauseBtn.click();
  }
});

el.timeScrubber.addEventListener("input", (e) => {
  stopPlayback();
  state.currentStep = Number(e.target.value);
  renderPlaybackState();
});

el.copyOutputBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(el.cliOutput.textContent);
    const old = el.copyOutputBtn.textContent;
    el.copyOutputBtn.textContent = "Copied!";
    setTimeout(() => {
      el.copyOutputBtn.textContent = old;
    }, 1500);
  } catch {
    el.copyOutputBtn.textContent = "Copy failed";
  }
});

el.refreshCompareBtn.addEventListener("click", renderComparison);
el.themeToggle.addEventListener("click", () => {
  const html = document.documentElement;
  const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
  html.setAttribute("data-theme", next);
  el.themeIcon.textContent = next === "dark" ? "☀" : "☾";
});

function initMatrixRain() {
  const canvas = document.getElementById("matrixBg");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const glyphs = "01アイウエオカキクケコサシスセソタチツテトナニヌネノAKR0NYX#$%*+";
  const fontSize = 15;
  let columns = 0;
  let drops = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    columns = Math.max(1, Math.floor(window.innerWidth / fontSize));
    drops = Array.from({ length: columns }, () =>
      Math.floor(Math.random() * -(window.innerHeight / fontSize))
    );
  }

  resize();
  window.addEventListener("resize", resize);

  let lastTime = 0;
  const frameInterval = 42;

  function drawFrame(now) {
    if (!prefersReduced) {
      requestAnimationFrame(drawFrame);
    }
    if (now - lastTime < frameInterval && !prefersReduced) return;
    lastTime = now;

    const isDark = document.documentElement.getAttribute("data-theme") !== "light";
    ctx.fillStyle = isDark ? "rgba(5, 5, 7, 0.085)" : "rgba(244, 246, 249, 0.16)";
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

    ctx.font = `600 ${fontSize}px "JetBrains Mono", Consolas, monospace`;

    for (let i = 0; i < columns; i++) {
      const ch = glyphs.charAt(Math.floor(Math.random() * glyphs.length));
      const x = i * fontSize;
      const y = drops[i] * fontSize;

      if (Math.random() > 0.85) {
        ctx.fillStyle = isDark ? "#fca5a5" : "#dc2626";
      } else {
        ctx.fillStyle = isDark ? "#ef4444" : "#b91c1c";
      }

      if (y > 0) {
        ctx.fillText(ch, x, y);
      }

      if (y > window.innerHeight && Math.random() > 0.975) {
        drops[i] = 0;
      } else {
        drops[i]++;
      }
    }
  }

  requestAnimationFrame(drawFrame);
}

syncAlgoUI();
renderProcessEditor();
runCurrentSimulation();
initMatrixRain();
