let fishChart;
let xpChart;

function formatNumber(value) {
    return new Intl.NumberFormat('en-US').format(value);
}

function formatCurrency(value) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
}

function formatTime(timestamp) {
    if (!timestamp || timestamp === 0) return '--:--:--';
    return new Date(timestamp * 1000).toLocaleTimeString();
}

function formatDuration(startTimestamp) {
    if (!startTimestamp || startTimestamp === 0) return '0h 0m';
    const now = Math.floor(Date.now() / 1000);
    const diff = now - startTimestamp;
    const hours = Math.floor(diff / 3600);
    const minutes = Math.floor((diff % 3600) / 60);
    return `${hours}h ${minutes}m`;
}

function createGradient(ctx, color1, color2) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, color1);
    gradient.addColorStop(1, color2);
    return gradient;
}

function initCharts(data) {
    const fishCtx = document.getElementById('fishChart').getContext('2d');
    const xpCtx = document.getElementById('xpChart').getContext('2d');

    const fishGradient = createGradient(fishCtx, 'rgba(88, 166, 255, 0.4)', 'rgba(88, 166, 255, 0)');
    const xpGradient = createGradient(xpCtx, 'rgba(136, 255, 136, 0.4)', 'rgba(136, 255, 136, 0)');

    const labels = data.history.map(h => new Date(h.timestamp * 1000).toLocaleTimeString());

    fishChart = new Chart(fishCtx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Fish',
                data: data.history.map(h => h.fish || 0),
                borderColor: '#58a6ff',
                backgroundColor: fishGradient,
                fill: true,
                tension: 0.4,
                pointRadius: 3,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#58a6ff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#8b949e' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#8b949e', maxTicksLimit: 10 }
                }
            }
        }
    });

    xpChart = new Chart(xpCtx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'XP',
                data: data.history.map(h => h.xp || 0),
                borderColor: '#88ff88',
                backgroundColor: xpGradient,
                fill: true,
                tension: 0.4,
                pointRadius: 3,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#88ff88',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#8b949e' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#8b949e', maxTicksLimit: 10 }
                }
            }
        }
    });
}

function updateCharts(data) {
    const labels = data.history.map(h => new Date(h.timestamp * 1000).toLocaleTimeString());

    fishChart.data.labels = labels;
    fishChart.data.datasets[0].data = data.history.map(h => h.fish || 0);
    fishChart.update('none');

    xpChart.data.labels = labels;
    xpChart.data.datasets[0].data = data.history.map(h => h.xp || 0);
    xpChart.update('none');
}

async function updateDashboard() {
    try {
        const response = await fetch('stats.json?t=' + Date.now());
        const data = await response.json();

        // Update stats
        document.getElementById('trips').textContent = formatNumber(data.trips || 0);
        document.getElementById('total-fish').textContent = formatNumber(data.total_fish || 0);
        document.getElementById('total-crates').textContent = formatNumber(data.total_crates || 0);
        document.getElementById('total-xp').textContent = formatNumber(data.total_xp || 0);
        document.getElementById('total-money').textContent = formatCurrency(data.total_money || 0);
        document.getElementById('last-update').textContent = formatTime(data.last_update);

        // Update time info
        document.getElementById('start-time').textContent = 'Started: ' + formatTime(data.start_time);
        document.getElementById('running-time').textContent = 'Running: ' + formatDuration(data.start_time);

        // Update Charts
        if (!fishChart || !xpChart) {
            initCharts(data);
        } else {
            updateCharts(data);
        }
    } catch (error) {
        console.error('Error fetching stats:', error);
    }
}

// Update every 5 seconds
setInterval(updateDashboard, 5000);
updateDashboard();
