/**
 * Weather Application - Core Logic Script
 * Formatted and commented for clear modular evaluation.
 */

// API base URLs for geocoding and weather data
const API_GEO_BASE = "https://geocoding-api.open-meteo.com/v1/search";
const API_WEATHER_BASE = "https://api.open-meteo.com/v1/forecast";

// DOM element references
const cityInput = document.getElementById("city-input");
const errorMessage = document.getElementById("error-message");
const errorText = document.getElementById("error-text");
const loadingState = document.getElementById("loading-state");

const heroSection = document.getElementById("hero-section");
const weatherIcon = document.getElementById("weather-icon");
const cityNameEl = document.getElementById("city-name");
const temperatureEl = document.getElementById("temperature");
const weatherDescEl = document.getElementById("weather-description");

const humidityEl = document.getElementById("humidity-value");
const windEl = document.getElementById("wind-value");
const uvEl = document.getElementById("uv-value");
const forecastList = document.getElementById("forecast-list");

/**
 * Main function triggered by the Search button.
 * Gets the city name, fetches coordinates and weather, then displays results.
 */
async function handleSearch() {
    const query = cityInput.value.trim();
    if (!query) return;

    showLoading(true);
    hideError();

    try {
        // Step 1: Convert city name to latitude and longitude
        const locationData = await getCoordinates(query);

        if (!locationData) {
            showError("City not found. Please check the spelling and try again.");
            showLoading(false);
            return;
        }

        // Step 2: Use coordinates to fetch weather data
        const { latitude, longitude, name, country } = locationData;
        const weatherData = await getWeather(latitude, longitude);

        // Step 3: Display the weather data on the page
        displayCurrentWeather(weatherData, name, country);
        displayForecast(weatherData.daily);

    } catch (error) {
        console.error(error);
        showError("An unexpected error occurred. Please try again.");
    } finally {
        showLoading(false);
    }
}

/**
 * Fetches the latitude and longitude for a given city name.
 * @param {string} city - The city name entered by the user
 * @returns {Object|null} - Location object with lat, lon, name, country or null if not found
 */
async function getCoordinates(city) {
    const url = `${API_GEO_BASE}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const response = await fetch(url);

    if (!response.ok) throw new Error("Failed to fetch coordinates.");

    const data = await response.json();
    if (!data.results || data.results.length === 0) {
        return null;
    }

    // Return the first result which contains name, country, latitude, longitude
    return data.results[0];
}

/**
 * Fetches current weather and 5-day forecast using latitude and longitude.
 * @param {number} lat - Latitude of the city
 * @param {number} lon - Longitude of the city
 * @returns {Object} - Weather data object from Open-Meteo API
 */
async function getWeather(lat, lon) {
    const url = `${API_WEATHER_BASE}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,uv_index&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto`;
    const response = await fetch(url);

    if (!response.ok) throw new Error("Failed to fetch weather data.");

    return await response.json();
}

/**
 * Displays the current weather data in the hero section and stats row.
 * @param {Object} data - Weather data returned from the API
 * @param {string} cityName - Name of the city
 * @param {string} country - Name of the country
 */
function displayCurrentWeather(data, cityName, country) {
    const current = data.current;
    const info = getWeatherDescription(current.weather_code);

    // Update the hero section with city, temperature and description
    weatherIcon.textContent = info.icon;
    cityNameEl.textContent = `${cityName}, ${country}`;
    temperatureEl.textContent = `${Math.round(current.temperature_2m)}°C`;
    weatherDescEl.textContent = info.description;

    // Update the stats row
    humidityEl.textContent = `${current.relative_humidity_2m}%`;
    windEl.textContent = `${current.wind_speed_10m} km/h`;

    // Calculate UV index label
    const uvVal = current.uv_index !== undefined ? current.uv_index : null;
    uvEl.textContent = uvVal === null ? "N/A" : uvVal > 5 ? "High" : uvVal > 2 ? "Moderate" : "Low";

    // Show the hero, stats and forecast sections
    document.getElementById("hero-section").classList.remove("hidden");
    document.getElementById("stats-section").classList.remove("hidden");
    document.getElementById("forecast-section").classList.remove("hidden");
}

/**
 * Builds and displays the 5-day forecast rows in the forecast section.
 * @param {Object} daily - Daily forecast data from the API
 */
function displayForecast(daily) {
    forecastList.innerHTML = "";

    // Loop through 5 days and create a row for each
    for (let i = 0; i < 5; i++) {
        const dateString = daily.time[i];
        const maxTemp = Math.round(daily.temperature_2m_max[i]);
        const minTemp = Math.round(daily.temperature_2m_min[i]);
        const code = daily.weather_code[i];

        const dayInfo = getWeatherDescription(code);
        const dayName = getDayName(dateString, i);

        // Create a forecast row element
        const row = document.createElement("div");
        row.className = "forecast-row";
        row.innerHTML = `
            <span class="forecast-day">${dayName}</span>
            <span class="forecast-icon">${dayInfo.icon}</span>
            <span class="forecast-temps">
                <span class="high-temp">${maxTemp}°</span>
                <span class="low-temp">${minTemp}°</span>
            </span>
        `;
        forecastList.appendChild(row);
    }
}

/**
 * Converts a WMO weather code into a human-readable description and emoji icon.
 * @param {number} code - WMO weather code from the API
 * @returns {Object} - Object with description and icon properties
 */
function getWeatherDescription(code) {
    const mappings = {
        0:  { description: "Clear sky", icon: "☀️" },
        1:  { description: "Partly cloudy", icon: "⛅" },
        2:  { description: "Partly cloudy", icon: "⛅" },
        3:  { description: "Partly cloudy", icon: "⛅" },
        45: { description: "Foggy", icon: "🌫️" },
        48: { description: "Foggy", icon: "🌫️" },
        51: { description: "Drizzle", icon: "🌦️" },
        53: { description: "Drizzle", icon: "🌦️" },
        55: { description: "Drizzle", icon: "🌦️" },
        61: { description: "Rain", icon: "🌧️" },
        63: { description: "Rain", icon: "🌧️" },
        65: { description: "Rain", icon: "🌧️" },
        71: { description: "Snow", icon: "❄️" },
        73: { description: "Snow", icon: "❄️" },
        75: { description: "Snow", icon: "❄️" },
        80: { description: "Rain showers", icon: "🌦️" },
        81: { description: "Rain showers", icon: "🌦️" },
        82: { description: "Rain showers", icon: "🌦️" },
        95: { description: "Thunderstorm", icon: "⛈️" }
    };
    return mappings[code] || { description: "Unknown", icon: "🌡️" };
}

/**
 * Returns the day name for a given date string.
 * Returns "Today" for the first day, full day name for the rest.
 * @param {string} dateStr - Date string from the API e.g. "2026-06-22"
 * @param {number} index - Index of the day in the forecast loop
 * @returns {string} - Day name
 */
function getDayName(dateStr, index) {
    if (index === 0) return "Today";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { weekday: "long" });
}

/**
 * Shows or hides the loading message.
 * @param {boolean} isLoading - True to show, false to hide
 */
function showLoading(isLoading) {
    if (isLoading) {
        loadingState.classList.remove("hidden");
    } else {
        loadingState.classList.add("hidden");
    }
}

/**
 * Displays an error message on the page.
 * @param {string} message - The error message to show
 */
function showError(message) {
    errorText.textContent = message;
    errorMessage.classList.remove("hidden");
}

/**
 * Hides the error message from the page.
 */
function hideError() {
    errorMessage.classList.add("hidden");
}