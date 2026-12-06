#include <algorithm>
#include <cctype>
#include <deque>
#include <iomanip>
#include <iostream>
#include <string>
#include <tuple>
#include <unordered_set>
#include <vector>
using namespace std;

struct Process {
    string pid;
    int arrival = 0;
    int burst = 0;
    int priority = 0;
    int remaining = 0;
    int start = -1;
    int finish = 0;
    bool done = false;
};

struct Segment {
    string label;
    int start = 0;
    int end = 0;
};

using Timeline = vector<Segment>;

enum class Algo { FCFS, SJF, SRTF, PRIO, PRIOP, RR };

void addSegment(Timeline &tl, const string &label, int s, int e) {
    if (s >= e) return;
    if (!tl.empty() && tl.back().label == label && tl.back().end == s) {
        tl.back().end = e;
    } else {
        tl.push_back({label, s, e});
    }
}

void markStart(Process &p, int time) {
    if (p.start == -1) p.start = time;
}

int nextArrival(const vector<Process> &procs, int time) {
    int best = -1;
    for (const auto &p : procs) {
        if (!p.done && p.arrival > time && (best == -1 || p.arrival < best)) {
            best = p.arrival;
        }
    }
    return best;
}

tuple<int, int, string> selectionKey(const Process &p, Algo algo) {
    switch (algo) {
        case Algo::FCFS:  return {p.arrival, p.arrival, p.pid};
        case Algo::SJF:   return {p.burst, p.arrival, p.pid};
        case Algo::SRTF:  return {p.remaining, p.arrival, p.pid};
        case Algo::PRIO:
        case Algo::PRIOP: return {p.priority, p.arrival, p.pid};
        default:          return {0, p.arrival, p.pid};
    }
}

int pickProcess(const vector<Process> &procs, int time, Algo algo) {
    int best = -1;
    for (int i = 0; i < static_cast<int>(procs.size()); ++i) {
        const Process &p = procs[i];
        if (p.done || p.arrival > time) continue;
        if (best == -1 || selectionKey(p, algo) < selectionKey(procs[best], algo)) {
            best = i;
        }
    }
    return best;
}

Timeline runNonPreemptive(vector<Process> &procs, Algo algo) {
    Timeline tl;
    int time = 0;
    int remainingCount = static_cast<int>(procs.size());

    while (remainingCount > 0) {
        int idx = pickProcess(procs, time, algo);
        if (idx == -1) {
            int next = nextArrival(procs, time);
            addSegment(tl, "idle", time, next);
            time = next;
            continue;
        }

        Process &p = procs[idx];
        markStart(p, time);
        addSegment(tl, p.pid, time, time + p.remaining);
        time += p.remaining;
        p.remaining = 0;
        p.finish = time;
        p.done = true;
        --remainingCount;
    }
    return tl;
}

Timeline runPreemptive(vector<Process> &procs, Algo algo) {
    Timeline tl;
    int time = 0;
    int remainingCount = static_cast<int>(procs.size());

    while (remainingCount > 0) {
        int idx = pickProcess(procs, time, algo);
        if (idx == -1) {
            int next = nextArrival(procs, time);
            addSegment(tl, "idle", time, next);
            time = next;
            continue;
        }

        Process &p = procs[idx];
        markStart(p, time);
        addSegment(tl, p.pid, time, time + 1);
        ++time;
        --p.remaining;
        if (p.remaining == 0) {
            p.finish = time;
            p.done = true;
            --remainingCount;
        }
    }
    return tl;
}

Timeline runRoundRobin(vector<Process> &procs, int quantum) {
    Timeline tl;
    int n = static_cast<int>(procs.size());
    vector<int> order(n);
    for (int i = 0; i < n; ++i) order[i] = i;
    sort(order.begin(), order.end(), [&](int a, int b) {
        return make_pair(procs[a].arrival, procs[a].pid) <
               make_pair(procs[b].arrival, procs[b].pid);
    });

    deque<int> ready;
    int nextIdx = 0;
    int time = 0;
    int remainingCount = n;
    auto admitArrivals = [&](int now) {
        while (nextIdx < n && procs[order[nextIdx]].arrival <= now) {
            ready.push_back(order[nextIdx++]);
        }
    };

    admitArrivals(time);
    while (remainingCount > 0) {
        if (ready.empty()) {
            int next = procs[order[nextIdx]].arrival;
            addSegment(tl, "idle", time, next);
            time = next;
            admitArrivals(time);
            continue;
        }

        int idx = ready.front();
        ready.pop_front();
        Process &p = procs[idx];

        int slice = min(quantum, p.remaining);
        markStart(p, time);
        addSegment(tl, p.pid, time, time + slice);
        time += slice;
        p.remaining -= slice;
        admitArrivals(time);

        if (p.remaining == 0) {
            p.finish = time;
            p.done = true;
            --remainingCount;
        } else {
            ready.push_back(idx);
        }
    }
    return tl;
}

void printGantt(const Timeline &tl) {
    cout << "Gantt: ";
    for (size_t i = 0; i < tl.size(); ++i) {
        if (i > 0) cout << " -> ";
        cout << tl[i].label << ":" << tl[i].start << "-" << tl[i].end;
    }
    cout << "\n";
}

void printResults(vector<Process> procs) {
    sort(procs.begin(), procs.end(),
         [](const Process &a, const Process &b) { return a.pid < b.pid; });

    size_t pidWidth = 3;
    for (const auto &p : procs) {
        pidWidth = max(pidWidth, p.pid.size());
    }

    cout << left << setw(static_cast<int>(pidWidth)) << "PID" << right
         << setw(9) << "Arrival" << setw(7) << "Burst" << setw(7) << "Start"
         << setw(8) << "Finish" << setw(12) << "Turnaround" << setw(9)
         << "Waiting" << "\n";

    long long totalTurnaround = 0;
    long long totalWaiting = 0;
    for (const auto &p : procs) {
        long long turnaround = static_cast<long long>(p.finish) - p.arrival;
        long long waiting = turnaround - p.burst;
        totalTurnaround += turnaround;
        totalWaiting += waiting;
        cout << left << setw(static_cast<int>(pidWidth)) << p.pid << right
             << setw(9) << p.arrival << setw(7) << p.burst << setw(7)
             << p.start << setw(8) << p.finish << setw(12) << turnaround
             << setw(9) << waiting << "\n";
    }

    double count = static_cast<double>(procs.size());
    cout << fixed << setprecision(2);
    cout << "Average Turnaround Time = " << totalTurnaround / count << "\n";
    cout << "Average Waiting Time = " << totalWaiting / count << "\n";
}

bool readInput(vector<Process> &procs, string &algoName, int &quantum) {
    int n = 0;
    if (!(cin >> n) || n <= 0) {
        cerr << "Error: n must be a positive integer.\n";
        return false;
    }

    procs.resize(n);
    unordered_set<string> seenPids;
    for (auto &p : procs) {
        if (!(cin >> p.pid >> p.arrival >> p.burst >> p.priority)) {
            cerr << "Error: invalid process line.\n";
            return false;
        }
        if (!seenPids.insert(p.pid).second) {
            cerr << "Error: duplicate PID '" << p.pid << "'.\n";
            return false;
        }
        if (p.arrival < 0 || p.burst <= 0) {
            cerr << "Error: arrival must be >= 0 and burst must be > 0 (" << p.pid << ").\n";
            return false;
        }
        p.remaining = p.burst;
    }

    if (!(cin >> algoName)) {
        cerr << "Error: missing algorithm line.\n";
        return false;
    }
    for (char &c : algoName) {
        c = static_cast<char>(toupper(static_cast<unsigned char>(c)));
    }

    if (algoName == "RR") {
        if (!(cin >> quantum) || quantum <= 0) {
            cerr << "Error: RR requires a positive integer quantum.\n";
            return false;
        }
    } else if (algoName != "FCFS" && algoName != "SJF" && algoName != "SRTF" &&
               algoName != "PRIO" && algoName != "PRIOP") {
        cerr << "Error: unknown algorithm '" << algoName
             << "'. Use FCFS, SJF, SRTF, PRIO, PRIOP or RR <quantum>.\n";
        return false;
    }

    string extra;
    if (cin >> extra) {
        cerr << "Error: unexpected trailing input '" << extra << "'.\n";
        return false;
    }

    return true;
}

int main() {
    vector<Process> procs;
    string algoName;
    int quantum = 0;
    if (!readInput(procs, algoName, quantum)) return 1;

    Timeline tl;
    if (algoName == "FCFS")       tl = runNonPreemptive(procs, Algo::FCFS);
    else if (algoName == "SJF")   tl = runNonPreemptive(procs, Algo::SJF);
    else if (algoName == "PRIO")  tl = runNonPreemptive(procs, Algo::PRIO);
    else if (algoName == "SRTF")  tl = runPreemptive(procs, Algo::SRTF);
    else if (algoName == "PRIOP") tl = runPreemptive(procs, Algo::PRIOP);
    else if (algoName == "RR")    tl = runRoundRobin(procs, quantum);

    cout << "=== " << algoName << " ===\n";
    printGantt(tl);
    printResults(procs);
    return 0;
}

// Ak҉r0nyx