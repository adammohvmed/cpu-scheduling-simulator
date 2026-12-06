<div align="center">

# 🖥️ CPU Scheduling Simulator

**FCFS · SJF · SRTF · Priority (preemptive & non-preemptive) · Round Robin**

A C++17 command-line scheduler **plus** a zero-dependency interactive web simulator — with Gantt charts, step-by-step playback and side-by-side algorithm comparison.

![C++17](https://img.shields.io/badge/C%2B%2B-17-00599C?logo=cplusplus&logoColor=white)
![JavaScript](https://img.shields.io/badge/Web-Vanilla%20JS-F7DF1E?logo=javascript&logoColor=black)
![Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

<img src="docs/images/simulator-dark.png" alt="CPU Scheduling Simulator – dark theme" width="900">

</div>

> Built solo by **Ak҉r0nyx** ([@adammohvmed-blip](https://github.com/adammohvmed-blip)) — a personal project.

## ⚡ Quick Start

**Web simulator** — no install, no build (open `web/index.html` in your browser):

```bash
git clone https://github.com/adammohvmed-blip/cpu-scheduling-simulator.git
cd cpu-scheduling-simulator
```

**C++ CLI:**

```bash
g++ -std=c++17 src/source.cpp -o scheduler
./scheduler < datasets/dataset1_fcfs.txt
```

Or write your own input — the last line picks the algorithm (`FCFS`, `SJF`, `SRTF`, `PRIO`, `PRIOP`, `RR <q>`).

## 🗂️ Repository Structure

```text
.
├── src/source.cpp        # C++17 scheduler (CLI)
├── web/                  # Interactive web simulator
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── datasets/             # 7 ready-made test inputs (runs 1–7)
├── docs/images/          # Screenshots used in this README
├── licenses/             # Alternative license texts (MIT is the active one)
├── LICENSE               # Active license (MIT)
└── README.md
```

## 📸 Screenshots

| Compare all six algorithms | Step-by-step playback |
|:--:|:--:|
| <img src="docs/images/compare-all.png" alt="Compare all view"> | <img src="docs/images/gantt-playback.png" alt="Gantt playback"> |

| Round Robin with idle time | Light theme |
|:--:|:--:|
| <img src="docs/images/gantt-rr-idle.png" alt="RR with idle"> | <img src="docs/images/simulator-light.png" alt="Light theme"> |

<details>
<summary>Rules page</summary>

<img src="docs/images/rules.png" alt="Scheduling rules" width="900">

</details>

## Table of Contents

- [Quick Start](#-quick-start)
- [Repository Structure](#️-repository-structure)
- [Screenshots](#-screenshots)
- [Overview](#overview)
- [Compile and Run](#compile-and-run)
- [Input Format](#input-format)
- [Output Format](#output-format)
- [Assumptions](#assumptions)
- [Scheduling and Tie-Breaking Rules](#scheduling-and-tie-breaking-rules)
- [Code Structure](#code-structure)
- [Web Simulator](#web-simulator)
- [Test Datasets and Results](#test-datasets-and-results)
- [Test Coverage](#test-coverage)

## Overview

`src/source.cpp` is a single C++17 program that simulates six CPU scheduling algorithms on a single CPU. The algorithm is chosen by the last line of standard input. The program prints:

1. the algorithm name,
2. a textual Gantt chart (adjacent intervals of the same process are merged, idle time is shown explicitly),
3. a per-process table (PID, Arrival, Burst, Start, Finish, Turnaround, Waiting) in lexicographical PID order,
4. the average turnaround time and average waiting time (two decimals).

| Code | Algorithm | Type |
|------|-----------|------|
| `FCFS` | First Come First Serve | Non-preemptive |
| `SJF` | Shortest Job First | Non-preemptive |
| `SRTF` | Shortest Remaining Time First | Preemptive |
| `PRIO` | Priority Scheduling | Non-preemptive |
| `PRIOP` | Priority Scheduling | Preemptive |
| `RR <quantum>` | Round Robin | Time quantum |

## Compile and Run

Only the C++ standard library is used.

```bash
g++ -std=c++17 src/source.cpp -o scheduler
./scheduler < datasets/dataset1_fcfs.txt
```

The program reads standard input, so you can also type the input by hand or pipe it in. On Windows (MinGW) use `scheduler.exe < datasets\dataset1_fcfs.txt`.

## Input Format

```text
n
pid1 arrival1 burst1 priority1
...
pidn arrivaln burstn priorityn
ALGORITHM_NAME [quantum]
```

- `n` is a positive integer. PIDs are unique, case-sensitive strings without spaces. Processes may be listed in any order.
- Arrival time ≥ 0; burst time > 0; RR quantum > 0 (all integers). Priority is an integer, **lower value = higher priority**.
- Priority is read for every process but only affects `PRIO` and `PRIOP`. A quantum is given only for `RR` (e.g. `RR 3`).
- The algorithm name is case-insensitive in this implementation (`rr`, `Fcfs`, … are accepted).
- Invalid input (non-positive `n`, duplicate PID, negative arrival, non-positive burst or quantum, unknown algorithm, missing or trailing tokens) prints an error to `stderr` and exits with code 1.

## Output Format

```text
=== ALGORITHM_NAME ===
Gantt: PID:start-end -> idle:start-end -> PID:start-end
PID  Arrival  Burst  Start  Finish  Turnaround  Waiting
...
Average Turnaround Time = X.XX
Average Waiting Time = Y.YY
```

- An interval `start-end` includes `start` and excludes `end`.
- **Start** = first time the process gets the CPU. **Finish** = time its whole burst completes.
- **Turnaround** = Finish − Arrival. **Waiting** = Turnaround − Burst.

## Assumptions

- Single CPU, integer time units, one CPU burst per process, zero context-switch overhead, no I/O blocking.
- Only processes that have arrived and are unfinished are scheduled. If none is ready, the CPU is idle until the next arrival (shown as `idle:start-end`).
- PID ordering is lexicographical (`P1 < P10 < P2`).
- Time starts at 0.

## Scheduling and Tie-Breaking Rules

| Algorithm | Primary rule | Tie-breakers |
|-----------|--------------|--------------|
| FCFS | Earliest arrival | Smaller PID |
| SJF | Shortest original burst | Earlier arrival, then smaller PID |
| SRTF | Shortest remaining time | Earlier arrival, then smaller PID |
| PRIO | Lowest priority value | Earlier arrival, then smaller PID |
| PRIOP | Lowest priority value | Earlier arrival, then smaller PID |
| RR | Front of ready queue | Simultaneous arrivals: smaller PID first |

- **Non-preemptive** (FCFS, SJF, PRIO): once started, a process runs to completion (`runNonPreemptive`).
- **Preemptive** (SRTF, PRIOP): the choice is re-evaluated at every integer time unit, after completions and new arrivals (`runPreemptive`).
- **Round Robin** (`runRoundRobin`): the front process runs `min(quantum, remaining)`; a new arrival never interrupts the slice; arrivals during the slice are enqueued in arrival order (ties by PID); at a slice boundary, processes arriving at that exact time are enqueued **before** the unfinished running process is re-enqueued; a finished process is never re-enqueued; an empty queue with future arrivals means idle until the next arrival.

## Code Structure

| Part | Purpose |
|------|---------|
| `struct Process`, `struct Segment`, `Timeline` | Process data and Gantt-chart intervals |
| `addSegment` | Appends an interval, merging with the previous one if same label and contiguous |
| `selectionKey`, `pickProcess` | Per-algorithm selection key `(primary, arrival, pid)`; picks the best ready process |
| `nextArrival` | Finds the next arrival time for idle periods |
| `runNonPreemptive`, `runPreemptive`, `runRoundRobin` | The simulation engines |
| `printGantt`, `printResults` | Output formatting and averages |
| `readInput` | Parsing and validation |

## Web Simulator

An interactive, dependency-free web interface is included in [`web/index.html`](web/index.html) ([`styles.css`](web/styles.css), [`app.js`](web/app.js)) that mirrors the exact C++17 scheduling and tie-breaking rules:

- **Interactive Gantt chart & step playback**: Step unit-by-unit (`t = 0 .. makespan`), inspect the active CPU process and ready/FIFO queue, and scrub across time.
- **Input modes & presets**: Edit processes in a live table, paste/export raw `stdin` datasets, or load Runs 1–7 directly.
- **Compare All view**: Run FCFS, SJF, SRTF, PRIO, PRIOP, and RR side-by-side on the same process set with mini Gantt charts and highlighted best averages.
- **Exact CLI output**: Displays copy-ready output matching `source.cpp`.

Open `web/index.html` directly in any modern browser to run it.

## Test Datasets and Results

Seven input files are provided (three distinct process sets, six algorithms, and RR with two quanta). All outputs below were produced by compiling `source.cpp` with `g++ -std=c++17` and running it on each file.

| Run | File | Dataset | Algorithm |
|-----|------|---------|-----------|
| 1 | `datasets/dataset1_fcfs.txt` | A | FCFS |
| 2 | `datasets/dataset2_sjf.txt`  | B | SJF |
| 3 | `datasets/dataset3_srtf.txt` | A | SRTF |
| 4 | `datasets/dataset4_prio.txt` | B | PRIO |
| 5 | `datasets/dataset5_priop.txt`| A | PRIOP |
| 6 | `datasets/dataset6_rr.txt`   | B | RR (q = 2) |
| 7 | `datasets/dataset7_rr.txt`   | C | RR (q = 3) |

### Run 1 — FCFS (classic textbook example)

**Input** (`datasets/dataset1_fcfs.txt`)

```text
4
P1 0 8 2
P2 1 4 1
P3 2 9 3
P4 3 5 2
FCFS
```

**Output**

```text
=== FCFS ===
Gantt: P1:0-8 -> P2:8-12 -> P3:12-21 -> P4:21-26
PID  Arrival  Burst  Start  Finish  Turnaround  Waiting
P1         0      8      0       8           8        0
P2         1      4      8      12          11        7
P3         2      9     12      21          19       10
P4         3      5     21      26          23       18
Average Turnaround Time = 15.25
Average Waiting Time = 8.75
```

### Run 2 — SJF (idle time; tie between P5 and P10 resolved by smaller PID)

**Input** (`datasets/dataset2_sjf.txt`)

```text
5
P5 2 4 2
P10 2 4 2
P2 2 3 1
P1 15 5 3
P3 15 5 2
SJF
```

**Output**

```text
=== SJF ===
Gantt: idle:0-2 -> P2:2-5 -> P10:5-9 -> P5:9-13 -> idle:13-15 -> P1:15-20 -> P3:20-25
PID  Arrival  Burst  Start  Finish  Turnaround  Waiting
P1        15      5     15      20           5        0
P10        2      4      5       9           7        3
P2         2      3      2       5           3        0
P3        15      5     20      25          10        5
P5         2      4      9      13          11        7
Average Turnaround Time = 7.20
Average Waiting Time = 3.00
```

### Run 3 — SRTF (preemption: P1 is preempted by P2 at t=1)

**Input** (`datasets/dataset3_srtf.txt`)

```text
4
P1 0 8 2
P2 1 4 1
P3 2 9 3
P4 3 5 2
SRTF
```

**Output**

```text
=== SRTF ===
Gantt: P1:0-1 -> P2:1-5 -> P4:5-10 -> P1:10-17 -> P3:17-26
PID  Arrival  Burst  Start  Finish  Turnaround  Waiting
P1         0      8      0      17          17        9
P2         1      4      1       5           4        0
P3         2      9     17      26          24       15
P4         3      5      5      10           7        2
Average Turnaround Time = 13.00
Average Waiting Time = 6.50
```

### Run 4 — PRIO (idle time; ties on priority)

**Input** (`datasets/dataset4_prio.txt`)

```text
5
P5 2 4 2
P10 2 4 2
P2 2 3 1
P1 15 5 3
P3 15 5 2
PRIO
```

**Output**

```text
=== PRIO ===
Gantt: idle:0-2 -> P2:2-5 -> P10:5-9 -> P5:9-13 -> idle:13-15 -> P3:15-20 -> P1:20-25
PID  Arrival  Burst  Start  Finish  Turnaround  Waiting
P1        15      5     20      25          10        5
P10        2      4      5       9           7        3
P2         2      3      2       5           3        0
P3        15      5     15      20           5        0
P5         2      4      9      13          11        7
Average Turnaround Time = 7.20
Average Waiting Time = 3.00
```

### Run 5 — PRIOP (preemption by higher priority)

**Input** (`datasets/dataset5_priop.txt`)

```text
4
P1 0 8 2
P2 1 4 1
P3 2 9 3
P4 3 5 2
PRIOP
```

**Output**

```text
=== PRIOP ===
Gantt: P1:0-1 -> P2:1-5 -> P1:5-12 -> P4:12-17 -> P3:17-26
PID  Arrival  Burst  Start  Finish  Turnaround  Waiting
P1         0      8      0      12          12        4
P2         1      4      1       5           4        0
P3         2      9     17      26          24       15
P4         3      5     12      17          14        9
Average Turnaround Time = 13.50
Average Waiting Time = 7.00
```

### Run 6 — RR, quantum 2 (idle time, simultaneous arrivals, bursts > quantum)

**Input** (`datasets/dataset6_rr.txt`)

```text
5
P5 2 4 2
P10 2 4 2
P2 2 3 1
P1 15 5 3
P3 15 5 2
RR 2
```

**Output**

```text
=== RR ===
Gantt: idle:0-2 -> P10:2-4 -> P2:4-6 -> P5:6-8 -> P10:8-10 -> P2:10-11 -> P5:11-13 -> idle:13-15 -> P1:15-17 -> P3:17-19 -> P1:19-21 -> P3:21-23 -> P1:23-24 -> P3:24-25
PID  Arrival  Burst  Start  Finish  Turnaround  Waiting
P1        15      5     15      24           9        4
P10        2      4      2      10           8        4
P2         2      3      4      11           9        6
P3        15      5     17      25          10        5
P5         2      4      6      13          11        7
Average Turnaround Time = 9.40
Average Waiting Time = 5.20
```

### Run 7 — RR, quantum 3 (arrival exactly at a slice boundary: P3 arrives at t=6 and is queued before P2)

**Input** (`datasets/dataset7_rr.txt`)

```text
5
P2 0 7 2
P10 0 3 1
P1 3 5 3
P3 6 2 1
P4 12 4 2
RR 3
```

**Output**

```text
=== RR ===
Gantt: P10:0-3 -> P2:3-6 -> P1:6-9 -> P3:9-11 -> P2:11-14 -> P1:14-16 -> P4:16-19 -> P2:19-20 -> P4:20-21
PID  Arrival  Burst  Start  Finish  Turnaround  Waiting
P1         3      5      6      16          13        8
P10        0      3      0       3           3        0
P2         0      7      3      20          20       13
P3         6      2      9      11           5        3
P4        12      4     16      21           9        5
Average Turnaround Time = 10.00
Average Waiting Time = 5.80
```

## Test Coverage

| Feature | Where demonstrated |
|---------|--------------------|
| All six algorithms | Runs 1–7 |
| At least three distinct datasets | A (runs 1, 3, 5), B (runs 2, 4, 6), C (run 7) |
| Staggered arrivals | Runs 1, 3, 5, 7 |
| CPU idle time | Runs 2, 4, 6 (`idle:0-2`, `idle:13-15`) |
| Ties | Runs 2, 4, 6 (P5/P10/P2 at t=2; P1/P3 at t=15); run 7 (P10/P2 at t=0) |
| Preemption | Run 3 (SRTF), run 5 (PRIOP) |
| RR with burst > quantum | Runs 6 and 7 |
| Input not in sorted order | Datasets B and C |

## 🌐 Host the web simulator on GitHub Pages (optional)

Repo **Settings → Pages → Deploy from a branch → `main` / `/ (root)`**. The simulator will then be live at `https://adammohvmed-blip.github.io/cpu-scheduling-simulator/web/`.

## 📄 License

Released under the [MIT License](LICENSE). Other license texts (Apache-2.0, GPL-3.0, MPL-2.0, BSD-3-Clause, CC0-1.0) are in [`licenses/`](licenses/) — to switch, copy the one you want over `LICENSE` and update the badge.
