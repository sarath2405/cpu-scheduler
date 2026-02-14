/**
 * CPU Scheduling Visualizer
 * Logic for managing processes and running scheduling algorithms.
 */

// State
let processes = [];
let algorithm = 'fcfs';
let context = {
    currentTime: 0,
    gantt: [],
    completedProcesses: []
};

// DOM Elements
const elements = {
    algorithm: document.getElementById('algorithm'),
    quantumGroup: document.getElementById('quantum-group'),
    quantum: document.getElementById('quantum'),
    newArrival: document.getElementById('newArrival'),
    newBurst: document.getElementById('newBurst'),
    newPriority: document.getElementById('newPriority'),
    addBtn: document.getElementById('addBtn'),
    runBtn: document.getElementById('runBtn'),
    resetBtn: document.getElementById('resetBtn'),
    processTableBody: document.querySelector('#processTable tbody'),
    resultsTableBody: document.querySelector('#resultsTable tbody'),
    ganttChart: document.getElementById('ganttChart'),
    metrics: document.getElementById('metrics'),
    outputSection: document.getElementById('outputSection')
};

// Colors for visualization
const colors = [
    '#ff7b72', '#d2a8ff', '#79c0ff', '#7ee787',
    '#ffa657', '#f2cc60', '#ff7b72', '#3fb950'
];

// --- Initialization ---

function init() {
    elements.algorithm.addEventListener('change', handleAlgoChange);
    elements.addBtn.addEventListener('click', addProcess);
    elements.runBtn.addEventListener('click', runSimulation);
    elements.resetBtn.addEventListener('click', reset);

    // Initial Example Process - Removed as requested
    // addProcessToState(0, 5, 2);
    // addProcessToState(1, 3, 1);
    // addProcessToState(2, 8, 3);

    // Initialize UI state
    handleAlgoChange();
    renderTable();
}

// --- Event Handlers ---

function handleAlgoChange() {
    algorithm = elements.algorithm.value;

    // Toggle Quantum Input
    if (algorithm === 'rr') {
        elements.quantumGroup.style.display = 'block';
    } else {
        elements.quantumGroup.style.display = 'none';
    }

    // Toggle Priority Input
    // Find the parent .input-group of the priority input
    const priorityGroup = elements.newPriority.closest('.input-group');
    if (priorityGroup) {
        if (algorithm === 'priority' || algorithm === 'priorityP') {
            priorityGroup.style.display = 'block';
        } else {
            priorityGroup.style.display = 'none';
        }
    }

    // Re-render table to toggle columns
    renderTable();
}

function addProcess() {
    const arrival = parseInt(elements.newArrival.value);
    const burst = parseInt(elements.newBurst.value);
    const priority = parseInt(elements.newPriority.value);

    if (isNaN(arrival) || isNaN(burst) || burst <= 0) {
        alert('Please enter valid Arrival and Burst times.');
        return;
    }

    // Default priority to 1 if input is hidden or invalid (simpler UX)
    const safePriority = isNaN(priority) ? 1 : priority;

    addProcessToState(arrival, burst, safePriority);
    renderTable();
}

function addProcessToState(arrival, burst, priority) {
    const id = processes.length + 1;
    processes.push({
        id: id,
        arrival: arrival,
        burst: burst,
        priority: priority,
        remaining: burst, // for preemptive
        waiting: 0,
        turnaround: 0,
        completion: 0,
        color: colors[(id - 1) % colors.length]
    });
}

function removeProcess(index) {
    processes.splice(index, 1);
    // Re-assign IDs for cleanliness or keep them unique? 
    // Let's keep IDs unique based on original insertion to avoid confusion, 
    // but for this simple sim, re-indexing is fine visually.
    processes.forEach((p, i) => p.id = i + 1);
    renderTable();
}

function reset() {
    processes = [];
    context = { currentTime: 0, gantt: [], completedProcesses: [] };
    renderTable();
    elements.outputSection.classList.add('hidden');
    elements.newArrival.value = 0;
    elements.newBurst.value = 1;
}

// --- Rendering ---

function renderTable() {
    elements.processTableBody.innerHTML = '';

    const showPriority = (algorithm === 'priority' || algorithm === 'priorityP');

    // Toggle Header (4th column is Priority)
    const priorityTh = document.querySelector('#processTable th:nth-child(4)');
    if (priorityTh) {
        priorityTh.style.display = showPriority ? 'table-cell' : 'none';
    }

    processes.forEach((p, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><span style="display:inline-block;width:10px;height:10px;background:${p.color};margin-right:5px;border-radius:2px;"></span>P${p.id}</td>
            <td>${p.arrival}</td>
            <td>${p.burst}</td>
            <td style="display: ${showPriority ? 'table-cell' : 'none'}">${p.priority}</td>
            <td><button class="delete-btn" onclick="removeProcess(${index})">Remove</button></td>
        `;
        elements.processTableBody.appendChild(row);
    });
}

function renderGantt(ganttData) {
    elements.ganttChart.innerHTML = '';

    if (ganttData.length === 0) return;

    const totalTime = ganttData[ganttData.length - 1].end;

    ganttData.forEach(block => {
        const duration = block.end - block.start;
        const widthPercent = (duration / totalTime) * 100;

        const div = document.createElement('div');
        div.className = 'gantt-block';
        div.style.width = `${widthPercent}%`;
        div.style.backgroundColor = block.id === 'Idle' ? '#2d333b' : getProcessColor(block.id);

        // Label inside: P1, P2, etc.
        div.innerHTML = block.id === 'Idle' ? 'Idle' : `P${block.id}`;

        // Start Time Marker
        const startMarker = document.createElement('span');
        startMarker.className = 'time-marker start';
        startMarker.innerText = block.start;
        div.appendChild(startMarker);

        // End Time Marker
        const endMarker = document.createElement('span');
        endMarker.className = 'time-marker end';
        endMarker.innerText = block.end;
        div.appendChild(endMarker);

        elements.ganttChart.appendChild(div);
    });
}

function getProcessColor(id) {
    const p = processes.find(proc => proc.id === id);
    return p ? p.color : '#ccc';
}

function renderResults(completedInfo) {
    elements.resultsTableBody.innerHTML = '';

    let totalTAT = 0;
    let totalWT = 0;

    // completedInfo should be array of processes with calculated times
    completedInfo.sort((a, b) => a.id - b.id);

    completedInfo.forEach(p => {
        totalTAT += p.turnaround;
        totalWT += p.waiting;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>P${p.id}</td>
            <td>${p.arrival}</td>
            <td>${p.burst}</td>
            <td>${p.completion}</td>
            <td>${p.turnaround}</td>
            <td>${p.waiting}</td>
        `;
        elements.resultsTableBody.appendChild(row);
    });

    const avgTAT = (totalTAT / completedInfo.length).toFixed(2);
    const avgWT = (totalWT / completedInfo.length).toFixed(2);

    elements.metrics.innerHTML = `
        <div class="metric-card">
            <div class="metric-value">${avgTAT}</div>
            <div class="metric-label">Avg Turnaround Time</div>
        </div>
        <div class="metric-card">
            <div class="metric-value">${avgWT}</div>
            <div class="metric-label">Avg Waiting Time</div>
        </div>
    `;

    elements.outputSection.classList.remove('hidden');
}

// --- Algorithms ---

function runSimulation() {
    if (processes.length === 0) {
        alert("Add processes first!");
        return;
    }

    // Deep copy processes to avoid modifying input state for re-runs
    let procList = JSON.parse(JSON.stringify(processes));
    let gantt = [];
    let completed = [];

    switch (algorithm) {
        case 'fcfs':
            ({ gantt, completed } = runFCFS(procList));
            break;
        case 'sjf':
            ({ gantt, completed } = runSJF(procList));
            break;
        case 'srtf':
            ({ gantt, completed } = runSRTF(procList));
            break;
        case 'rr':
            const q = parseInt(elements.quantum.value);
            ({ gantt, completed } = runRR(procList, q));
            break;
        case 'priority':
            ({ gantt, completed } = runPriorityNP(procList));
            break;
        case 'priorityP':
            ({ gantt, completed } = runPriorityP(procList));
            break;
    }

    renderGantt(gantt);
    renderResults(completed);
}

// 1. FCFS
function runFCFS(procList) {
    procList.sort((a, b) => a.arrival - b.arrival);
    let currentTime = 0;
    let gantt = [];

    procList.forEach(p => {
        if (currentTime < p.arrival) {
            gantt.push({ id: 'Idle', start: currentTime, end: p.arrival });
            currentTime = p.arrival;
        }

        gantt.push({ id: p.id, start: currentTime, end: currentTime + p.burst });
        currentTime += p.burst;

        p.completion = currentTime;
        p.turnaround = p.completion - p.arrival;
        p.waiting = p.turnaround - p.burst;
    });

    return { gantt, completed: procList };
}

// 2. SJF (Non-preemptive)
function runSJF(procList) {
    let currentTime = 0;
    let completed = 0;
    let gantt = [];
    let n = procList.length;
    let isCompleted = new Array(n).fill(false);

    // Sort primarily by arrival to help with initial checks, 
    // but we need to scan fully in the loop.

    while (completed < n) {
        // Find available processes
        let available = [];
        for (let i = 0; i < n; i++) {
            if (!isCompleted[i] && procList[i].arrival <= currentTime) {
                available.push(i);
            }
        }

        if (available.length === 0) {
            // Check if any process is coming
            let nextArrival = Infinity;
            for (let i = 0; i < n; i++) {
                if (!isCompleted[i] && procList[i].arrival < nextArrival) {
                    nextArrival = procList[i].arrival;
                }
            }

            if (nextArrival === Infinity) break; // Should not happen if completed < n

            gantt.push({ id: 'Idle', start: currentTime, end: nextArrival });
            currentTime = nextArrival;
            continue;
        }

        // Pick shortest burst
        let idx = available.reduce((minIdx, currIdx) =>
            procList[currIdx].burst < procList[minIdx].burst ? currIdx : minIdx
            , available[0]);

        // Process
        let p = procList[idx];
        gantt.push({ id: p.id, start: currentTime, end: currentTime + p.burst });
        currentTime += p.burst;
        p.completion = currentTime;
        p.turnaround = p.completion - p.arrival;
        p.waiting = p.turnaround - p.burst;
        isCompleted[idx] = true;
        completed++;
    }

    return { gantt, completed: procList };
}

// 3. SRTF (Preemptive SJF)
function runSRTF(procList) {
    let currentTime = 0;
    let completed = 0;
    let gantt = [];
    let n = procList.length;

    // Total burst time to know when to stop loop roughly, 
    // but standard while(completed < n) is better.

    while (completed < n) {
        // Find process with min remaining time among those arrived
        let idx = -1;
        let minRemaining = Infinity;

        for (let i = 0; i < n; i++) {
            if (procList[i].arrival <= currentTime && procList[i].remaining > 0) {
                if (procList[i].remaining < minRemaining) {
                    minRemaining = procList[i].remaining;
                    idx = i;
                }
                // Tie breaking? FCFS implies lower index (arrived earlier or input earlier)
                else if (procList[i].remaining === minRemaining) {
                    if (procList[i].arrival < procList[idx].arrival) idx = i;
                }
            }
        }

        if (idx === -1) {
            gantt.push({ id: 'Idle', start: currentTime, end: currentTime + 1 });
            currentTime++;
        } else {
            // Optimization: Run until next critical event (completion or new arrival)
            // But step-by-step (1 unit) handling is safer for preemptive logic clarity

            let p = procList[idx];

            // Check if we can merge with previous gantt block
            if (gantt.length > 0 && gantt[gantt.length - 1].id === p.id) {
                gantt[gantt.length - 1].end++;
            } else {
                // Check if previous was Idle and merge
                if (gantt.length > 0 && gantt[gantt.length - 1].id === 'Idle' && gantt[gantt.length - 1].end === currentTime) {
                    // Just starting new block
                }
                gantt.push({ id: p.id, start: currentTime, end: currentTime + 1 });
            }

            p.remaining--;
            currentTime++;

            if (p.remaining === 0) {
                completed++;
                p.completion = currentTime;
                p.turnaround = p.completion - p.arrival;
                p.waiting = p.turnaround - p.burst;
            }
        }
    }

    // Clean up gantt (merge adjacent identical idle blocks if any)
    // The loop above already merges same-process blocks for display niceness,
    // but check for Idle fragmentation if needed.

    return { gantt, completed: procList };
}

// 4. Round Robin
function runRR(procList, quantum) {
    procList.sort((a, b) => a.arrival - b.arrival);

    let currentTime = 0;
    let completed = 0;
    let gantt = [];
    let n = procList.length;
    let queue = [];
    let visited = new Array(n).fill(false);

    // Initial fill
    // Push first process(es)
    if (procList.length > 0 && procList[0].arrival <= currentTime) {
        // queue handled dynamically
    }

    // Using a queue logic:
    // 1. Check for new arrivals -> enqueue
    // 2. If queue empty -> jump time or idle
    // 3. Dequeue -> run for MIN(quantum, remaining)
    // 4. Update time
    // 5. Check for new arrivals during exec -> enqueue
    // 6. If not finished -> enqueue current

    // To implement "arrivals during execution", we need to be careful with the order.
    // Standard: Execute P. If NEW processes arrive by (currentTime + execTime), enqueue them.
    // THEN enqueue P if it's not done.

    // Let's reset visited
    visited.fill(false);

    // Push initial
    // We need to keep checking arrivals at every step conceptually

    // Easier pattern: Step loop or detailed logic.
    // Let's go with detailed logic.

    let pushedCount = 0;
    // Push all that have arrived at 0
    while (pushedCount < n && procList[pushedCount].arrival <= 0) {
        queue.push(pushedCount);
        visited[pushedCount] = true;
        pushedCount++;
    }

    while (completed < n) {
        if (queue.length === 0) {
            // Jump to next arrival
            let nextArrival = Infinity;
            for (let i = 0; i < n; i++) {
                if (!visited[i] && procList[i].arrival < nextArrival) {
                    nextArrival = procList[i].arrival;
                }
            }

            if (nextArrival === Infinity) break; // Should not trigger

            gantt.push({ id: 'Idle', start: currentTime, end: nextArrival });
            currentTime = nextArrival;

            // Push newly arrived
            while (pushedCount < n && procList[pushedCount].arrival <= currentTime) {
                queue.push(pushedCount);
                visited[pushedCount] = true;
                pushedCount++;
            }
        }

        const idx = queue.shift();
        const p = procList[idx];

        const execTime = Math.min(quantum, p.remaining);

        gantt.push({ id: p.id, start: currentTime, end: currentTime + execTime });
        currentTime += execTime;
        p.remaining -= execTime;

        // Check for new arrivals
        while (pushedCount < n && procList[pushedCount].arrival <= currentTime) {
            queue.push(pushedCount);
            visited[pushedCount] = true;
            pushedCount++;
        }

        if (p.remaining > 0) {
            queue.push(idx);
        } else {
            completed++;
            p.completion = currentTime;
            p.turnaround = p.completion - p.arrival;
            p.waiting = p.turnaround - p.burst;
        }
    }

    return { gantt, completed: procList };
}

// 5. Priority (Non-Freemptive)
function runPriorityNP(procList) {
    let currentTime = 0;
    let completed = 0;
    let gantt = [];
    let n = procList.length;
    let isCompleted = new Array(n).fill(false);

    while (completed < n) {
        let available = [];
        for (let i = 0; i < n; i++) {
            if (!isCompleted[i] && procList[i].arrival <= currentTime) {
                available.push(i);
            }
        }

        if (available.length === 0) {
            let nextArrival = Infinity;
            for (let i = 0; i < n; i++) {
                if (!isCompleted[i] && procList[i].arrival < nextArrival) {
                    nextArrival = procList[i].arrival;
                }
            }
            gantt.push({ id: 'Idle', start: currentTime, end: nextArrival });
            currentTime = nextArrival;
            continue;
        }

        // Pick highest priority (Lowest Number = Higher Priority)
        let idx = available.reduce((bestIdx, currIdx) =>
            procList[currIdx].priority < procList[bestIdx].priority ? currIdx : bestIdx
            , available[0]);

        // Tie breaker? FCFS. Reduce keeps first found if equal, which is fine if filtered by index/arrival implicitly.

        let p = procList[idx];
        gantt.push({ id: p.id, start: currentTime, end: currentTime + p.burst });
        currentTime += p.burst;
        p.completion = currentTime;
        p.turnaround = p.completion - p.arrival;
        p.waiting = p.turnaround - p.burst;
        isCompleted[idx] = true;
        completed++;
    }

    return { gantt, completed: procList };
}

// 6. Priority (Preemptive)
function runPriorityP(procList) {
    let currentTime = 0;
    let completed = 0;
    let gantt = [];
    let n = procList.length;

    while (completed < n) {
        let idx = -1;
        let bestPriority = Infinity;

        for (let i = 0; i < n; i++) {
            if (procList[i].arrival <= currentTime && procList[i].remaining > 0) {
                if (procList[i].priority < bestPriority) {
                    bestPriority = procList[i].priority;
                    idx = i;
                }
            }
        }

        if (idx === -1) {
            gantt.push({ id: 'Idle', start: currentTime, end: currentTime + 1 });
            currentTime++;
        } else {
            let p = procList[idx];

            // Gantt merging
            if (gantt.length > 0 && gantt[gantt.length - 1].id === p.id) {
                gantt[gantt.length - 1].end++;
            } else {
                // Check idle merge
                if (gantt.length > 0 && gantt[gantt.length - 1].id === 'Idle' && gantt[gantt.length - 1].end === currentTime) {
                    // gap
                }
                gantt.push({ id: p.id, start: currentTime, end: currentTime + 1 });
            }

            p.remaining--;
            currentTime++;

            if (p.remaining === 0) {
                completed++;
                p.completion = currentTime;
                p.turnaround = p.completion - p.arrival;
                p.waiting = p.turnaround - p.burst;
            }
        }
    }

    return { gantt, completed: procList };
}

// Global scope expose for inline event handlers if needed, though we addEventListener
window.removeProcess = removeProcess;
window.onload = init;