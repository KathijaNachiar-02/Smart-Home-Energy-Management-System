/* ============================================
   SMART HOME EMS — Enhanced Script
   CSV Data Integration + Animations + Charts
   ============================================ */

// ---------------------
// 1. APPLIANCE TOGGLE
// ---------------------
function toggleSwitch(id) {
  const toggleEl = document.getElementById(id);
  if (!toggleEl) return;

  toggleEl.classList.toggle("active");

  const cardEl = toggleEl.closest('.appliance-card');
  if (cardEl) {
    cardEl.classList.toggle("active");
    const statusEl = cardEl.querySelector('.appliance-status');
    if (statusEl) {
      statusEl.textContent = cardEl.classList.contains("active") ? "On" : "Off";
    }
  }
}

// ---------------------
// 2. THEME TOGGLE
// ---------------------
const themeBtn = document.getElementById('theme-btn');
const rootElement = document.documentElement;

if (themeBtn) {
  themeBtn.addEventListener('click', () => {
    const currentTheme = rootElement.getAttribute('data-theme');

    if (currentTheme === 'light') {
      rootElement.removeAttribute('data-theme');
      themeBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
      localStorage.setItem('theme', 'dark');
    } else {
      rootElement.setAttribute('data-theme', 'light');
      themeBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
      localStorage.setItem('theme', 'light');
    }
  });
}

// ---------------------
// 3. COUNTER ANIMATION
// ---------------------
function animateCounter(el, target, decimals, duration) {
  duration = duration || 1600;
  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = eased * target;

    el.textContent = current.toFixed(decimals);

    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      el.textContent = target.toFixed(decimals);
    }
  }

  requestAnimationFrame(update);
}

function animateCounters() {
  const counters = document.querySelectorAll('[data-counter]');
  counters.forEach(el => {
    const target = parseFloat(el.getAttribute('data-counter'));
    if (target === 0) return; // Skip zeros — they'll be set by CSV loader
    const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    animateCounter(el, target, decimals);
  });
}

// ---------------------
// 4. SVG PROGRESS RING
// ---------------------
function animateProgressRings() {
  const rings = document.querySelectorAll('.progress-ring-fill[data-ring-percent]');
  rings.forEach(ring => {
    const percent = parseFloat(ring.getAttribute('data-ring-percent'));
    const circumference = parseFloat(ring.getAttribute('stroke-dasharray'));
    const targetOffset = circumference - (percent / 100) * circumference;

    ring.style.strokeDashoffset = circumference;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        ring.style.strokeDashoffset = targetOffset;
      });
    });
  });
}

// ============================
// 5. CHART COLOUR PALETTE
// ============================
const PALETTE = [
  '#0ea5e9', // sky blue (accent)
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#f97316', // orange
  '#14b8a6', // teal
  '#6366f1', // indigo
];

const CHART_FONT = { family: 'Outfit' };

function isLightMode() {
  return rootElement.getAttribute('data-theme') === 'light';
}

function gridColor() {
  return isLightMode() ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
}

function tickColor() {
  return isLightMode() ? '#6b7280' : '#8b95a8';
}

function tooltipBg() {
  return isLightMode() ? 'rgba(255,255,255,0.95)' : 'rgba(10,14,26,0.92)';
}

function tooltipTitle() {
  return isLightMode() ? '#1f2937' : '#f3f4f6';
}

function tooltipBody() {
  return isLightMode() ? '#6b7280' : '#8b95a8';
}

function tooltipBorder() {
  return isLightMode() ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)';
}

// ============================
// 6. CSV DATA LOADER
// ============================
async function loadEnergyData() {
  try {
    const res = await fetch('energy_data.json');
    if (!res.ok) throw new Error('energy_data.json not found');
    return await res.json();
  } catch (e) {
    console.warn('Could not load energy data:', e);
    return null;
  }
}

// ============================
// 7. POPULATE SUMMARY CARDS
// ============================
function populateSummary(data) {
  const s = data.summary;

  const map = {
    'stat-records': { value: s.totalRecords, decimals: 0 },
    'stat-total-energy': { value: s.totalEnergyKwh, decimals: 0 },
    'stat-avg-energy': { value: s.avgEnergyPerRecord, decimals: 2 },
    'stat-bill': { value: s.estimatedBill, decimals: 0 },
  };

  for (const [id, cfg] of Object.entries(map)) {
    const el = document.getElementById(id);
    if (el) {
      el.setAttribute('data-counter', cfg.value);
      el.setAttribute('data-decimals', cfg.decimals);
      animateCounter(el, cfg.value, cfg.decimals, 2000);
    }
  }
}

// ============================
// 8. APPLIANCE DOUGHNUT
// ============================
function initApplianceChart(data) {
  const canvas = document.getElementById('applianceChart');
  if (!canvas || typeof Chart === 'undefined') return;

  const labels = data.applianceBreakdown.map(a => a.name);
  const values = data.applianceBreakdown.map(a => a.totalKwh);

  new Chart(canvas.getContext('2d'), {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: PALETTE,
        borderColor: isLightMode() ? '#fff' : '#0a0e1a',
        borderWidth: 2,
        hoverOffset: 8,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '58%',
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: tickColor(),
            font: { ...CHART_FONT, size: 12 },
            padding: 14,
            usePointStyle: true,
            pointStyleWidth: 10,
          }
        },
        tooltip: {
          backgroundColor: tooltipBg(),
          titleColor: tooltipTitle(),
          bodyColor: tooltipBody(),
          borderColor: tooltipBorder(),
          borderWidth: 1,
          cornerRadius: 10,
          padding: 12,
          titleFont: { ...CHART_FONT, size: 13, weight: '600' },
          bodyFont: { ...CHART_FONT, size: 12 },
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.parsed.toLocaleString()} kWh`
          }
        }
      },
      animation: { duration: 1400, easing: 'easeOutQuart' }
    }
  });
}

// ============================
// 9. MONTHLY TREND LINE
// ============================
function initMonthlyChart(data) {
  const canvas = document.getElementById('monthlyChart');
  if (!canvas || typeof Chart === 'undefined') return;

  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 320);
  gradient.addColorStop(0, 'rgba(14,165,233,0.22)');
  gradient.addColorStop(1, 'rgba(14,165,233,0)');

  const labels = data.monthlyTrend.map(m => {
    const [y, mo] = m.month.split('-');
    const names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return names[parseInt(mo) - 1] + ' ' + y.slice(2);
  });

  new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Energy (kWh)',
        data: data.monthlyTrend.map(m => m.totalKwh),
        fill: true,
        backgroundColor: gradient,
        borderColor: '#0ea5e9',
        borderWidth: 2.5,
        pointBackgroundColor: '#0ea5e9',
        pointBorderColor: isLightMode() ? '#fff' : '#0a0e1a',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 7,
        tension: 0.35,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tooltipBg(),
          titleColor: tooltipTitle(),
          bodyColor: tooltipBody(),
          borderColor: tooltipBorder(),
          borderWidth: 1,
          cornerRadius: 10,
          padding: 12,
          displayColors: false,
          titleFont: { ...CHART_FONT, size: 13, weight: '600' },
          bodyFont: { ...CHART_FONT, size: 12 },
          callbacks: {
            label: ctx => `${ctx.parsed.y.toLocaleString()} kWh`
          }
        }
      },
      scales: {
        x: {
          grid: { color: gridColor(), drawBorder: false },
          ticks: { color: tickColor(), font: { ...CHART_FONT, size: 11 }, maxRotation: 45 },
          border: { display: false }
        },
        y: {
          grid: { color: gridColor(), drawBorder: false },
          ticks: {
            color: tickColor(),
            font: { ...CHART_FONT, size: 11 },
            callback: v => (v / 1000).toFixed(1) + 'k'
          },
          border: { display: false }
        }
      },
      animation: { duration: 1600, easing: 'easeOutQuart' }
    }
  });
}

// ============================
// 10. SEASONAL BAR CHART
// ============================
function initSeasonChart(data) {
  const canvas = document.getElementById('seasonChart');
  if (!canvas || typeof Chart === 'undefined') return;

  const seasonColors = {
    'Spring': '#10b981',
    'Summer': '#f59e0b',
    'Fall':   '#f97316',
    'Winter': '#0ea5e9',
  };

  const order = ['Spring', 'Summer', 'Fall', 'Winter'];
  const sorted = order.map(s => data.seasonBreakdown.find(x => x.season === s)).filter(Boolean);

  new Chart(canvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels: sorted.map(s => s.season),
      datasets: [{
        data: sorted.map(s => s.totalKwh),
        backgroundColor: sorted.map(s => seasonColors[s.season] || '#8b95a8'),
        borderRadius: 8,
        borderSkipped: false,
        barPercentage: 0.6,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tooltipBg(),
          titleColor: tooltipTitle(),
          bodyColor: tooltipBody(),
          borderColor: tooltipBorder(),
          borderWidth: 1,
          cornerRadius: 10,
          padding: 12,
          titleFont: { ...CHART_FONT, size: 13, weight: '600' },
          bodyFont: { ...CHART_FONT, size: 12 },
          callbacks: {
            label: ctx => `${ctx.parsed.y.toLocaleString()} kWh`
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tickColor(), font: { ...CHART_FONT, size: 12, weight: '500' } },
          border: { display: false }
        },
        y: {
          grid: { color: gridColor(), drawBorder: false },
          ticks: {
            color: tickColor(),
            font: { ...CHART_FONT, size: 11 },
            callback: v => (v / 1000).toFixed(0) + 'k'
          },
          border: { display: false }
        }
      },
      animation: { duration: 1400, easing: 'easeOutQuart' }
    }
  });
}

// ============================
// 11. HOURLY AREA CHART
// ============================
function initHourlyChart(data) {
  const canvas = document.getElementById('hourlyChart');
  if (!canvas || typeof Chart === 'undefined') return;

  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 280);
  gradient.addColorStop(0, 'rgba(139,92,246,0.25)');
  gradient.addColorStop(1, 'rgba(139,92,246,0)');

  const labels = data.hourlyPattern.map(h => {
    const hr = h.hour;
    if (hr === 0) return '12 AM';
    if (hr === 12) return '12 PM';
    return hr < 12 ? hr + ' AM' : (hr - 12) + ' PM';
  });

  new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Energy (kWh)',
        data: data.hourlyPattern.map(h => h.totalKwh),
        fill: true,
        backgroundColor: gradient,
        borderColor: '#8b5cf6',
        borderWidth: 2,
        pointRadius: 2,
        pointHoverRadius: 5,
        pointBackgroundColor: '#8b5cf6',
        tension: 0.4,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tooltipBg(),
          titleColor: tooltipTitle(),
          bodyColor: tooltipBody(),
          borderColor: tooltipBorder(),
          borderWidth: 1,
          cornerRadius: 10,
          padding: 12,
          displayColors: false,
          titleFont: { ...CHART_FONT, size: 13, weight: '600' },
          bodyFont: { ...CHART_FONT, size: 12 },
          callbacks: {
            label: ctx => `${ctx.parsed.y.toLocaleString()} kWh`
          }
        }
      },
      scales: {
        x: {
          grid: { color: gridColor(), drawBorder: false },
          ticks: {
            color: tickColor(),
            font: { ...CHART_FONT, size: 10 },
            maxRotation: 45,
            autoSkip: true,
            maxTicksLimit: 12,
          },
          border: { display: false }
        },
        y: {
          grid: { color: gridColor(), drawBorder: false },
          ticks: {
            color: tickColor(),
            font: { ...CHART_FONT, size: 11 },
            callback: v => (v / 1000).toFixed(1) + 'k'
          },
          border: { display: false }
        }
      },
      animation: { duration: 1600, easing: 'easeOutQuart' }
    }
  });
}

// ============================
// 12. INIT ON DOM READY
// ============================
window.addEventListener('DOMContentLoaded', async () => {
  // Theme restore
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light') {
    rootElement.setAttribute('data-theme', 'light');
    if (themeBtn) themeBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
  }

  // Run static animations
  animateCounters();
  animateProgressRings();

  // Load CSV data and render charts
  const data = await loadEnergyData();
  if (data) {
    populateSummary(data);
    initApplianceChart(data);
    initMonthlyChart(data);
    initSeasonChart(data);
    initHourlyChart(data);
  }
});