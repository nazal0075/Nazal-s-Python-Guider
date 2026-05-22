async function fetchHabits() {
    try {
        const response = await fetch('/api/habits');
        const habits = await response.json();
        renderHabits(habits);
        updateScore(habits);
    } catch (error) {
        console.error('Error fetching habits:', error);
    }
}

function renderHabits(habits) {
    const list = document.getElementById('habits-list');
    list.innerHTML = '';

    if (habits.length === 0) {
        list.innerHTML = `
            <div class="text-center py-12 text-neutral-600 italic">
                No habits added yet. Start your journey today.
            </div>
        `;
        return;
    }

    habits.forEach(habit => {
        const div = document.createElement('div');
        div.className = `habit-card bg-neutral-900/50 p-4 rounded-xl flex items-center justify-between ${habit.is_done_today ? 'opacity-70' : ''}`;

        div.innerHTML = `
            <div class="flex items-center gap-4">
                <button onclick="toggleHabit(${habit.id})"
                    class="w-10 h-10 rounded-full flex items-center justify-center transition-all ${habit.is_done_today ? 'done-ring bg-green-500/10' : 'undone-ring hover:border-neutral-500'}">
                    ${habit.is_done_today ? '<svg class="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>' : ''}
                </button>
                <div>
                    <h3 class="font-semibold text-lg ${habit.is_done_today ? 'line-through text-neutral-500' : 'text-white'}">${habit.name}</h3>
                    <p class="text-neutral-500 text-xs font-bold uppercase tracking-wider">Streak: ${habit.streak} days</p>
                </div>
            </div>
            <button onclick="deleteHabit(${habit.id})" class="text-neutral-700 hover:text-red-500 transition-colors p-2">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
            </button>
        `;
        list.appendChild(div);
    });
}

async function addHabit(e) {
    e.preventDefault();
    const input = document.getElementById('habit-name');
    const name = input.value.trim();
    if (!name) return;

    try {
        await fetch('/api/habits', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name })
        });
        input.value = '';
        fetchHabits();
    } catch (error) {
        console.error('Error adding habit:', error);
    }
}

async function toggleHabit(id) {
    try {
        await fetch(`/api/habits/${id}/toggle`, { method: 'POST' });
        fetchHabits();
    } catch (error) {
        console.error('Error toggling habit:', error);
    }
}

async function deleteHabit(id) {
    if (!confirm('Are you sure you want to delete this habit?')) return;
    try {
        await fetch(`/api/habits/${id}`, { method: 'DELETE' });
        fetchHabits();
    } catch (error) {
        console.error('Error deleting habit:', error);
    }
}

function updateScore(habits) {
    if (habits.length === 0) {
        document.getElementById('discipline-score').textContent = '0%';
        return;
    }
    const doneCount = habits.filter(h => h.is_done_today).length;
    const score = Math.round((doneCount / habits.length) * 100);
    document.getElementById('discipline-score').textContent = `${score}%`;

    const scoreEl = document.getElementById('discipline-score');
    if (score === 100) scoreEl.className = 'text-3xl font-bold text-green-500';
    else if (score > 50) scoreEl.className = 'text-3xl font-bold text-yellow-500';
    else scoreEl.className = 'text-3xl font-bold text-red-500';
}

// Initial fetch
fetchHabits();
