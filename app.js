// ─── Greeting & Clock ─────────────────────────────────────────────────────────

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning, J!';
  if (hour < 17) return 'Good afternoon, J!';
  return 'Good evening, J!';
}

function updateClock() {
  const now = new Date();

  document.getElementById('greeting').textContent = getGreeting();

  document.getElementById('time').textContent = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  document.getElementById('date').textContent = now.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

updateClock();
setInterval(updateClock, 1000);


// ─── Weather (Open-Meteo — no API key needed) ─────────────────────────────────

const WMO_CODES = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Foggy', 48: 'Icy fog',
  51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain',
  71: 'Light snow', 73: 'Snow', 75: 'Heavy snow',
  80: 'Rain showers', 81: 'Showers', 82: 'Heavy showers',
  95: 'Thunderstorm',
};

const ZIP_KEY = 'morning-dashboard-zip';

async function loadWeather(zip) {
  const weatherEl = document.getElementById('weather');
  weatherEl.textContent = 'Fetching weather...';

  // Step 1: zip → lat/lon + city name (zippopotam.us, free, no key)
  let latitude, longitude, city;
  try {
    const geoRes = await fetch(`https://api.zippopotam.us/us/${zip}`);
    if (!geoRes.ok) {
      weatherEl.textContent = `ZIP code "${zip}" not found.`;
      return;
    }
    const geoData = await geoRes.json();
    latitude = parseFloat(geoData.places[0].latitude);
    longitude = parseFloat(geoData.places[0].longitude);
    city = `${geoData.places[0]['place name']}, ${geoData.places[0]['state abbreviation']}`;
  } catch {
    weatherEl.textContent = 'Could not look up ZIP code.';
    return;
  }

  // Step 2: lat/lon → weather
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,weathercode` +
    `&temperature_unit=fahrenheit`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    const temp = Math.round(data.current.temperature_2m);
    const code = data.current.weathercode;
    const desc = WMO_CODES[code] ?? 'Unknown';

    weatherEl.innerHTML = `
      <span class="weather-temp">${temp}°F</span>
      <br/>
      <span class="weather-desc">${desc}</span>
      <br/>
      <span class="weather-location">${city}</span>
    `;
  } catch {
    weatherEl.textContent = 'Could not load weather data.';
  }
}

function initWeather() {
  const savedZip = localStorage.getItem(ZIP_KEY) || '30305';
  const zipInput = document.getElementById('zip-input');
  zipInput.value = savedZip;
  loadWeather(savedZip);
}

document.getElementById('zip-save').addEventListener('click', () => {
  const zip = document.getElementById('zip-input').value.trim();
  if (!/^\d{5}$/.test(zip)) {
    document.getElementById('weather').textContent = 'Please enter a valid 5-digit ZIP.';
    return;
  }
  localStorage.setItem(ZIP_KEY, zip);
  loadWeather(zip);
});

document.getElementById('zip-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('zip-save').click();
});

initWeather();


// ─── Quote of the Day ─────────────────────────────────────────────────────────

const QUOTES = [
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
  { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
  { text: "Whether you think you can or you think you can't, you're right.", author: "Henry Ford" },
  { text: "Small steps every day lead to big results.", author: "Unknown" },
  { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
  { text: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar" },
];

function loadQuote() {
  // Pick a quote based on today's date so it changes daily but stays consistent
  const dayIndex = new Date().getDate() % QUOTES.length;
  const q = QUOTES[dayIndex];
  document.getElementById('quote').textContent = `"${q.text}"`;
  document.getElementById('quote-author').textContent = `— ${q.author}`;
}

loadQuote();


// ─── To-Do List ───────────────────────────────────────────────────────────────

const STORAGE_KEY = 'morning-dashboard-todos';
const DATE_KEY = 'morning-dashboard-date';

function todayString() {
  return new Date().toLocaleDateString('en-CA'); // e.g. "2026-02-26"
}

function loadTodos() {
  // If the saved date is not today, wipe the list for a fresh start
  const savedDate = localStorage.getItem(DATE_KEY);
  if (savedDate !== todayString()) {
    localStorage.setItem(DATE_KEY, todayString());
    localStorage.removeItem(STORAGE_KEY);
  }
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

function saveTodos(todos) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function renderTodos() {
  const todos = loadTodos();
  const list = document.getElementById('todo-list');
  list.innerHTML = '';

  todos.forEach((todo, index) => {
    const li = document.createElement('li');
    if (todo.done) li.classList.add('done');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-check';
    checkbox.checked = todo.done;
    checkbox.addEventListener('change', () => toggleTodo(index));

    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    const del = document.createElement('button');
    del.className = 'todo-delete';
    del.textContent = '×';
    del.title = 'Delete task';
    del.addEventListener('click', () => deleteTodo(index));

    li.appendChild(checkbox);
    li.appendChild(text);
    li.appendChild(del);
    list.appendChild(li);
  });
}

function addTodo() {
  const input = document.getElementById('todo-input');
  const text = input.value.trim();
  if (!text) return;

  const todos = loadTodos();
  todos.push({ text, done: false });
  saveTodos(todos);
  renderTodos();
  input.value = '';
}

function toggleTodo(index) {
  const todos = loadTodos();
  todos[index].done = !todos[index].done;
  saveTodos(todos);
  renderTodos();
}

function deleteTodo(index) {
  const todos = loadTodos();
  todos.splice(index, 1);
  saveTodos(todos);
  renderTodos();
}

function clearCompleted() {
  const todos = loadTodos().filter(t => !t.done);
  saveTodos(todos);
  renderTodos();
}

// Wire up buttons and Enter key
document.getElementById('todo-add').addEventListener('click', addTodo);
document.getElementById('todo-clear').addEventListener('click', clearCompleted);
document.getElementById('todo-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTodo();
});

// Initial render
renderTodos();
