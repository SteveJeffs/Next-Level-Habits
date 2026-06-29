const habits = [
    { name: 'Morning exercise', done: false },
    { name: 'Morning exercise — extra 5 mins', done: false, bonus: true },
    { name: 'Drink 2L water', done: false },
    { name: 'No phone before 8am', done: false },
    { name: 'Evening wind-down routine', done: false },
];

const prizes = [
    { label: 'Nothing this time', percentage: 40 },
    { label: 'Small snack treat', percentage: 30 },
    { label: 'Favourite coffee', percentage: 15 },
    { label: 'Cinema trip', percentage: 10 },
    { label: 'Takeaway jackpot!', percentage: 5 },
];

let spinsEarned = 0;
let spinsUsed = 0;
let prizesEditMode = false;
let habitsEditMode = false;
let currentSegments = [];

function buildSegments() {
    const segments = [];
    const maxSegmentSize = 10;

    prizes.forEach(function(prize, i) {
        const numSegments = Math.ceil(prize.percentage / maxSegmentSize);
        const segmentSize = prize.percentage / numSegments;

        for (let s = 0; s < numSegments; s++) {
            segments.push({
                label: prize.label,
                size: segmentSize,
                colorIndex: i,
                prizeIndex: i,
            });
        }
    });

    return shuffleSegments(segments);
}

function shuffleSegments(segments) {
    const result = [];
    const remaining = segments.slice();

    while (remaining.length > 0) {
        const last = result[result.length - 1];

        const candidates = remaining.filter(function(seg) {
            return !last || seg.prizeIndex !== last.prizeIndex;
        });

        const pool = candidates.length > 0 ? candidates : remaining;
        const pick = Math.floor(Math.random() * pool.length);
        const chosen = pool[pick];

        remaining.splice(remaining.indexOf(chosen), 1);
        result.push(chosen);
    }

    return result;
}

const COLORS = [
    '#003366',
    '#228B22',
    '#E09428',
    '#5a8fd0',
    '#4a9e6b',
    '#c07820',
    '#7bafd4',
    '#6ab87e',
    '#2a5fa0',
];

function drawWheel(angle, segments) {
    const canvas = document.getElementById('wheel');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = 280 * dpr;
    canvas.height = 280 * dpr;
    canvas.style.width = '280px';
    canvas.style.height = '280px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const cx = 140;
    const cy = 140;
    const r = 130;

    const total = segments.reduce(function(sum, seg) {
        return sum + seg.size;
    }, 0);

    let start = angle;
    ctx.clearRect(0, 0, 280, 280);

    segments.forEach(function(seg) {
        const slice = (seg.size / total) * Math.PI * 2;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, start, start + slice);
        ctx.closePath();
        ctx.fillStyle = COLORS[seg.colorIndex % COLORS.length];
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(start + slice / 2);
        ctx.textAlign = 'right';
        ctx.fillStyle = 'white';
        ctx.font = '11px sans-serif';
        const label = seg.label.length > 14
            ? seg.label.slice(0, 12) + '...'
            : seg.label;
        ctx.fillText(label, r - 10, 4);
        ctx.restore();

        start += slice;
    });

    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fillStyle = 'white';
    ctx.fill();
}

let currentAngle = 0;
let spinning = false;

function doSpin() {
    if (spinning || spinsEarned - spinsUsed === 0) return;

    spinning = true;
    document.getElementById('spin-btn').disabled = true;

    currentSegments = buildSegments();

    let rand = Math.random() * 100;
    let targetPrizeIndex = 0;

    for (let i = 0; i < prizes.length; i++) {
        rand -= prizes[i].percentage;
        if (rand <= 0) {
            targetPrizeIndex = i;
            break;
        }
    }

    const total = currentSegments.reduce(function(sum, seg) {
        return sum + seg.size;
    }, 0);

    const matchingSegments = [];
    let a = 0;
    currentSegments.forEach(function(seg) {
        const sliceSize = (seg.size / total) * Math.PI * 2;
        if (seg.prizeIndex === targetPrizeIndex) {
            matchingSegments.push(a + sliceSize / 2);
        }
        a += sliceSize;
    });

    const targetAngle = matchingSegments[
        Math.floor(Math.random() * matchingSegments.length)
    ];

    const pointerAngle = Math.PI * 1.5;
    const extraSpins = (Math.floor(Math.random() * 3) + 5) * Math.PI * 2;
    const diff = ((pointerAngle - targetAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const finalAngle = currentAngle - (currentAngle % (Math.PI * 2)) + extraSpins + diff;

    const duration = 3500 + Math.random() * 1000;
    const startTime = performance.now();
    const startAngle = currentAngle;

    function easeOut(t) {
        return 1 - Math.pow(1 - t, 4);
    }

    function frame(now) {
        const elapsed = now - startTime;
        const t = Math.min(elapsed / duration, 1);
        currentAngle = startAngle + (finalAngle - startAngle) * easeOut(t);
        drawWheel(currentAngle, currentSegments);

        if (t < 1) {
            requestAnimationFrame(frame);
            return;
        }

        currentAngle = finalAngle;
        spinning = false;
        spinsUsed++;
        document.getElementById('spin-btn').disabled = false;
        document.getElementById('result-text').textContent = prizes[targetPrizeIndex].label;
        addWin(prizes[targetPrizeIndex].label);
        renderHabits();
    }

    requestAnimationFrame(frame);
}

function renderHabits() {
    const habitList = document.getElementById('habit-list');
    habitList.innerHTML = '';

    habits.forEach(function(habit, index) {
        const row = document.createElement('div');
        row.className = 'habit-row';

        if (habitsEditMode) {
            row.innerHTML = `
                <input type="text" class="habit-input" value="${habit.name}"
                       onchange="habits[${index}].name = this.value">
                <label class="bonus-label">
                    <input type="checkbox" ${habit.bonus ? 'checked' : ''}
                           onchange="habits[${index}].bonus = this.checked">
                    bonus
                </label>
                <button class="remove-btn" onclick="removeHabit(${index})">✕</button>
            `;
        } else {
            row.innerHTML = `
                <div class="habit-check ${habit.done ? 'done' : ''}"
                     onclick="toggleHabit(${index})">
                </div>
                <span class="habit-name">${habit.name}</span>
                ${habit.bonus ? '<span class="bonus-tag">bonus spin</span>' : ''}
            `;
        }

        habitList.appendChild(row);
    });

    updateSpinsCount();
}

function toggleHabit(index) {
    habits[index].done = !habits[index].done;
    recalcSpins();
    renderHabits();
}

function removeHabit(index) {
    if (habits.length <= 1) return;
    habits.splice(index, 1);
    renderHabits();
}

function addHabit() {
    habits.push({ name: 'New habit', done: false, bonus: false });
    renderHabits();
}

function recalcSpins() {
    spinsEarned = 0;
    habits.forEach(function(habit) {
        if (habit.done) {
            spinsEarned++;
        }
    });
    if (spinsUsed > spinsEarned) {
        spinsUsed = spinsEarned;
    }
}

function updateSpinsCount() {
    document.getElementById('spins-count').textContent = spinsEarned - spinsUsed;
}

function getTotalPercentage() {
    return prizes.reduce(function(sum, prize) {
        return sum + prize.percentage;
    }, 0);
}

function renderPrizes() {
    const prizeList = document.getElementById('prize-list');
    prizeList.innerHTML = '';

    prizes.forEach(function(prize, index) {
        const row = document.createElement('div');
        row.className = 'prize-row';

        if (prizesEditMode) {
            row.innerHTML = `
                <input type="text" class="prize-input" value="${prize.label}"
                       onchange="prizes[${index}].label = this.value">
                <input type="number" class="prize-percentage" value="${prize.percentage}"
                       min="1" max="100"
                       onchange="prizes[${index}].percentage = parseInt(this.value); renderPrizes();">
                <span class="pct-sign">%</span>
                <button class="remove-btn" onclick="removePrize(${index})">✕</button>
            `;
        } else {
            row.innerHTML = `
                <div class="prize-dot" style="background:${COLORS[index % COLORS.length]}"></div>
                <span class="prize-name">${prize.label}</span>
                <span class="prize-pct">${prize.percentage}%</span>
            `;
        }

        prizeList.appendChild(row);
    });

    const totalBar = document.getElementById('pct-total-bar');
    const totalDisplay = document.getElementById('pct-total');
    if (totalBar) {
        totalBar.style.display = prizesEditMode ? 'block' : 'none';
    }
    if (totalDisplay) {
        const total = getTotalPercentage();
        totalDisplay.textContent = total + '%';
        totalDisplay.style.color = total === 100 ? '#228B22' : '#cc0000';
    }

    const prizeActions = document.getElementById('prize-actions');
    if (prizeActions) {
        prizeActions.style.display = prizesEditMode ? 'flex' : 'none';
    }
}

function removePrize(index) {
    if (prizes.length <= 2) return;
    prizes.splice(index, 1);
    renderPrizes();
    currentSegments = buildSegments();
    drawWheel(currentAngle, currentSegments);
}

function addPrize() {
    prizes.push({ label: 'New prize', percentage: 5 });
    renderPrizes();
    currentSegments = buildSegments();
    drawWheel(currentAngle, currentSegments);
}

function saveData() {
    localStorage.setItem('nlh-prizes', JSON.stringify(prizes));
    localStorage.setItem('nlh-habits', JSON.stringify(habits));
}

function loadData() {
    const savedPrizes = localStorage.getItem('nlh-prizes');
    const savedHabits = localStorage.getItem('nlh-habits');

    if (savedPrizes) {
        const parsed = JSON.parse(savedPrizes);
        prizes.length = 0;
        parsed.forEach(function(p) {
            prizes.push(p);
        });
    }

    if (savedHabits) {
        const parsed = JSON.parse(savedHabits);
        habits.length = 0;
        parsed.forEach(function(h) {
            h.done = false;
            habits.push(h);
        });
    }
}

function addWin(label) {
    const winsSection = document.getElementById('wins-section');
    const winsList = document.getElementById('wins-list');

    winsSection.style.display = 'block';

    const win = document.createElement('div');
    win.className = 'win-row';

    const time = new Date().toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit'
    });

    win.innerHTML = `
    <span class="win-time">${time}</span>
    <span class="win-label">${label}</span>
    `;
    
    winsList.appendChild(win);
}

loadData();
currentSegments = buildSegments();
renderHabits();
renderPrizes();
drawWheel(0, currentSegments);

document.getElementById('spin-btn').addEventListener('click', doSpin);

document.getElementById('add-prize').addEventListener('click', addPrize);

document.getElementById('edit-prizes-btn').addEventListener('click', function() {
    if (prizesEditMode) {
        const total = getTotalPercentage();
        if (total !== 100) {
            alert('Percentages must add up to 100%. Currently at ' + total + '%');
            return;
        }
        saveData();
        prizesEditMode = false;
        this.innerHTML = '<i class="ti ti-edit"></i> Edit';
        currentSegments = buildSegments();
        drawWheel(currentAngle, currentSegments);
    } else {
        prizesEditMode = true;
        this.innerHTML = '<i class="ti ti-check"></i> Done';
    }
    renderPrizes();
});

document.getElementById('edit-habits-btn').addEventListener('click', function() {
    if (habitsEditMode) {
        habitsEditMode = false;
        this.innerHTML = '<i class="ti ti-edit"></i> Edit';
        saveData();
        const addBtn = document.getElementById('add-habit-btn');
        if (addBtn) addBtn.remove();
    } else {
        habitsEditMode = true;
        this.innerHTML = '<i class="ti ti-check"></i> Done';
        const addBtn = document.createElement('button');
        addBtn.className = 'btn-add';
        addBtn.id = 'add-habit-btn';
        addBtn.textContent = '+ Add Habit';
        addBtn.addEventListener('click', addHabit);
        document.querySelector('.habits-panel').appendChild(addBtn);
    }
    renderHabits();
});