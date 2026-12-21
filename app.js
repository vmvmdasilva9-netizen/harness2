const state = {
  unit: "c",
  lat: -23.5505,
  lon: -46.6333,
};

const icons = {
  sun: `<svg class="mini-icon" viewBox="0 0 48 48"><circle cx="24" cy="24" r="10" fill="#ffc85c"/><g stroke="#ffc85c" stroke-width="3" stroke-linecap="round"><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l5 5M33 33l5 5M38 10l-5 5M15 33l-5 5"/></g></svg>`,
  cloud: `<svg class="mini-icon" viewBox="0 0 48 48"><g fill="#c5cfdd"><circle cx="18" cy="26" r="8"/><circle cx="27" cy="21" r="10"/><circle cx="35" cy="28" r="7"/><rect x="13" y="26" width="27" height="9" rx="5"/></g></svg>`,
  rain: `<svg class="mini-icon" viewBox="0 0 48 48"><g fill="#bdc9da"><circle cx="18" cy="20" r="8"/><circle cx="27" cy="15" r="10"/><circle cx="35" cy="22" r="7"/><rect x="13" y="20" width="27" height="9" rx="5"/></g><g stroke="#71a4df" stroke-width="3" stroke-linecap="round"><path d="m17 32-3 7M27 32l-3 7M37 32l-3 7"/></g></svg>`,
  storm: `<svg class="mini-icon" viewBox="0 0 48 48"><g fill="#aebbd0"><circle cx="18" cy="20" r="8"/><circle cx="27" cy="15" r="10"/><circle cx="35" cy="22" r="7"/><rect x="13" y="20" width="27" height="9" rx="5"/></g><path d="m27 27-7 10h7l-3 8 11-13h-7z" fill="#ffc65b"/></svg>`,
};

function weatherIcon(code) {
  if (code === 0) return icons.sun;
  if ([1, 2].includes(code)) return icons.cloud;
  if (code >= 95) return icons.storm;
  if (code >= 51) return icons.rain;
  return icons.cloud;
}

function conditionName(code) {
  if (code === 0) return "Ensolarado";
  if (code === 1) return "Predominantemente limpo";
  if (code === 2) return "Parcialmente nublado";
  if (code === 3) return "Nublado";
  if (code >= 95) return "Trovoada";
  if (code >= 51) return "Chuva";
  return "Nublado";
}

function convertTemp(value) {
  return state.unit === "c" ? Math.round(value) : Math.round(value * 9 / 5 + 32);
}

function formatTemp(value) {
  return `${convertTemp(value)}°`;
}

async function geocodeCity(name) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=pt&format=json`;
  const response = await fetch(url);
  const data = await response.json();
  if (!data.results?.length) throw new Error("Cidade não encontrada");
  return data.results[0];
}

async function loadWeather(city = "São Paulo") {
  try {
    const place = await geocodeCity(city);
    state.lat = place.latitude;
    state.lon = place.longitude;
    await fetchWeather(place.name);
  } catch (error) {
    console.warn(error);
    renderFallback(city);
  }
}

function renderFallback(cityName) {
  const presets = {
    "São Paulo": { temp: 28, feels: 30, humidity: 58, wind: 14, pressure: 1014, code: 0 },
    "Rio de Janeiro": { temp: 30, feels: 33, humidity: 69, wind: 18, pressure: 1012, code: 2 },
    "Curitiba": { temp: 21, feels: 20, humidity: 82, wind: 11, pressure: 1018, code: 61 },
  };
  const preset = presets[cityName] || presets["São Paulo"];
  const now = new Date();
  document.getElementById("cityName").textContent = cityName;
  document.getElementById("currentTemp").textContent = formatTemp(preset.temp);
  document.getElementById("feelsLike").textContent = formatTemp(preset.feels);
  document.getElementById("humidity").textContent = `${preset.humidity}%`;
  document.getElementById("wind").textContent = `${preset.wind} km/h`;
  document.getElementById("pressure").textContent = `${preset.pressure} hPa`;
  document.getElementById("condition").textContent = conditionName(preset.code);
  document.getElementById("sideTempSp").textContent = cityName === "São Paulo" ? formatTemp(preset.temp) : document.getElementById("sideTempSp").textContent;
  document.getElementById("sideTempRj").textContent = cityName === "Rio de Janeiro" ? formatTemp(preset.temp) : document.getElementById("sideTempRj").textContent;
  document.getElementById("sideTempCt").textContent = cityName === "Curitiba" ? formatTemp(preset.temp) : document.getElementById("sideTempCt").textContent;
  document.getElementById("rainChance").textContent = preset.code >= 51 ? "68%" : "12%";
  document.getElementById("uv").textContent = preset.code === 0 ? "7 Alto" : "4 Moderado";
  document.getElementById("sunrise").textContent = "05:54";
  document.getElementById("sunset").textContent = "19:18";
  document.getElementById("dateLabel").textContent = now.toLocaleDateString("pt-BR", {
    weekday: "long", day: "numeric", month: "long",
  }).replace(/^./, c => c.toUpperCase());
  document.querySelector("#currentIcon").innerHTML = preset.code === 0 ? '<div class="sun"></div>' : weatherIcon(preset.code);

  const hourlyTemps = [preset.temp, preset.temp + 1, preset.temp + 1, preset.temp, preset.temp - 1, preset.temp - 2, preset.temp - 2, preset.temp - 3];
  const hourlyCodes = [preset.code, preset.code, preset.code === 0 ? 1 : preset.code, preset.code, 2, 2, 1, 0];
  const hourlyList = document.getElementById("hourlyList");
  hourlyList.innerHTML = "";
  hourlyTemps.forEach((temp, i) => {
    const hour = i === 0 ? "Agora" : `${String((now.getHours() + i) % 24).padStart(2, "0")}:00`;
    hourlyList.insertAdjacentHTML("beforeend", `<div class="hour-item${i === 0 ? " active" : ""}"><time>${hour}</time>${weatherIcon(hourlyCodes[i])}<b>${formatTemp(temp)}</b></div>`);
  });

  const forecast = [
    [preset.temp + 1, preset.temp - 3, preset.code],
    [preset.temp, preset.temp - 4, preset.code === 61 ? 51 : 2],
    [preset.temp - 1, preset.temp - 5, 2],
    [preset.temp + 1, preset.temp - 3, 0],
    [preset.temp + 2, preset.temp - 2, 1],
  ];
  const forecastList = document.getElementById("forecastList");
  forecastList.innerHTML = "";
  forecast.forEach((day, i) => {
    const date = new Date(now);
    date.setDate(now.getDate() + i);
    const label = i === 0 ? "Hoje" : date.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
    forecastList.insertAdjacentHTML("beforeend", `<div class="forecast-item"><strong>${label.charAt(0).toUpperCase() + label.slice(1)}</strong>${weatherIcon(day[2])}<span class="temps">${formatTemp(day[0])}<b>${formatTemp(day[1])}</b></span></div>`);
  });
}

async function fetchWeather(cityName) {
  try {
    const params = new URLSearchParams({
      latitude: state.lat,
      longitude: state.lon,
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,pressure_msl,wind_speed_10m",
      hourly: "temperature_2m,weather_code,precipitation_probability",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",
      timezone: "auto",
    });
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
    if (!response.ok) throw new Error("Serviço indisponível");
    const data = await response.json();
    renderWeather(data, cityName);
  } catch (error) {
    console.warn(error);
    renderFallback(cityName);
  }
}

function renderWeather(data, cityName) {
  const current = data.current;
  const code = current.weather_code;
  document.getElementById("cityName").textContent = cityName;
  document.getElementById("currentTemp").textContent = formatTemp(current.temperature_2m);
  document.getElementById("sideTempSp").textContent = formatTemp(current.temperature_2m);
  document.getElementById("feelsLike").textContent = formatTemp(current.apparent_temperature);
  document.getElementById("humidity").textContent = `${current.relative_humidity_2m}%`;
  document.getElementById("wind").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  document.getElementById("pressure").textContent = `${Math.round(current.pressure_msl)} hPa`;
  document.getElementById("condition").textContent = conditionName(code);
  document.getElementById("rainChance").textContent = `${data.daily.precipitation_probability_max[0]}%`;
  document.getElementById("visibility").textContent = "10 km";
  document.getElementById("uv").textContent = `${Math.round(data.daily.uv_index_max[0])} ${uvLabel(data.daily.uv_index_max[0])}`;
  document.getElementById("sunrise").textContent = data.daily.sunrise[0].slice(11);
  document.getElementById("sunset").textContent = data.daily.sunset[0].slice(11);

  const now = new Date();
  document.getElementById("dateLabel").textContent = now.toLocaleDateString("pt-BR", {
    weekday: "long", day: "numeric", month: "long",
  }).replace(/^./, c => c.toUpperCase());

  const icon = weatherIcon(code);
  const sunIcon = document.querySelector("#currentIcon");
  sunIcon.innerHTML = code === 0 ? '<div class="sun"></div>' : icon;

  renderHourly(data);
  renderForecast(data);
}

function uvLabel(uv) {
  if (uv >= 8) return "Muito alto";
  if (uv >= 6) return "Alto";
  if (uv >= 3) return "Moderado";
  return "Baixo";
}

function renderHourly(data) {
  const now = new Date();
  const start = data.hourly.time.findIndex(time => new Date(time) >= now);
  const from = start >= 0 ? start : 0;
  const list = document.getElementById("hourlyList");
  list.innerHTML = "";
  for (let i = from; i < from + 8 && i < data.hourly.time.length; i++) {
    const date = new Date(data.hourly.time[i]);
    const hour = i === from ? "Agora" : date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const item = document.createElement("div");
    item.className = `hour-item${i === from ? " active" : ""}`;
    item.innerHTML = `<time>${hour}</time>${weatherIcon(data.hourly.weather_code[i])}<b>${formatTemp(data.hourly.temperature_2m[i])}</b>`;
    list.appendChild(item);
  }
}

function renderForecast(data) {
  const list = document.getElementById("forecastList");
  list.innerHTML = "";
  for (let i = 0; i < 5; i++) {
    const date = new Date(data.daily.time[i] + "T12:00:00");
    const label = i === 0 ? "Hoje" : date.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
    const item = document.createElement("div");
    item.className = "forecast-item";
    item.innerHTML = `
      <strong>${label.charAt(0).toUpperCase() + label.slice(1)}</strong>
      ${weatherIcon(data.daily.weather_code[i])}
      <span class="temps">${formatTemp(data.daily.temperature_2m_max[i])}<b>${formatTemp(data.daily.temperature_2m_min[i])}</b></span>
    `;
    list.appendChild(item);
  }
}

document.getElementById("searchForm").addEventListener("submit", event => {
  event.preventDefault();
});

document.getElementById("searchInput").addEventListener("keydown", event => {
  if (event.key === "Enter") {
    event.preventDefault();
    const value = event.target.value.trim();
    if (value) loadWeather(value);
  }
});

document.getElementById("addCity").addEventListener("click", () => {
  document.getElementById("searchInput").focus();
});

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    loadWeather(button.dataset.city);
  });
});

document.getElementById("unitsButton").addEventListener("click", () => {
  state.unit = state.unit === "c" ? "f" : "c";
  document.getElementById("unitLabel").textContent = state.unit === "c" ? "°C" : "°F";
  fetchWeather(document.getElementById("cityName").textContent);
});

document.getElementById("locationButton").addEventListener("click", () => {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(async position => {
    state.lat = position.coords.latitude;
    state.lon = position.coords.longitude;
    await fetchWeather("Minha localização");
  });
});

loadWeather("São Paulo");
