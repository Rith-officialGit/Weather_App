// API Configuration
const WEATHER_API_KEY = '6293f606b41bd642497e4fcb75a3069e'; // Replace with your OpenWeatherMap API key
const WEATHER_BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';
// Google Maps variables
let map;
let marker;
let infoWindow;
let searchBox;
let geocoder;

// DOM Elements
const weatherInfo = document.getElementById('weatherInfo');
const loadingState = document.getElementById('loadingState');
const errorMessage = document.getElementById('errorMessage');
const cityName = document.getElementById('cityName');
const address = document.getElementById('address');
const coordinates = document.getElementById('coordinates');
const temperature = document.getElementById('temperature');
const weatherIcon = document.getElementById('weatherIcon');
const description = document.getElementById('description');
const feelsLike = document.getElementById('feelsLike');
const humidity = document.getElementById('humidity');
const windSpeed = document.getElementById('windSpeed');
const pressure = document.getElementById('pressure');
const visibility = document.getElementById('visibility');
const sunTimes = document.getElementById('sunTimes');
const locationInput = document.getElementById('locationInput');
const searchBtn = document.getElementById('searchBtn');
const currentLocationBtn = document.getElementById('currentLocationBtn');
const resetViewBtn = document.getElementById('resetViewBtn');

// Initialize Google Map
function initMap() {
    // Default center (New York)
    const defaultCenter = { lat: 40.7128, lng: -74.0060 };
    
    // Create map
    map = new google.maps.Map(document.getElementById('map'), {
        center: defaultCenter,
        zoom: 12,
        mapTypeId: google.maps.MapTypeId.ROADMAP,
        styles: [
            {
                featureType: 'poi',
                elementType: 'labels',
                stylers: [{ visibility: 'off' }]
            }
        ]
    });
    
    // Initialize geocoder
    geocoder = new google.maps.Geocoder();
    
    // Initialize info window
    infoWindow = new google.maps.InfoWindow();
    
    // Initialize marker
    marker = new google.maps.Marker({
        map: map,
        draggable: true,
        animation: google.maps.Animation.DROP
    });
    
    // Add click listener to map
    map.addListener('click', (e) => {
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();
        updateLocationFromCoords(lat, lng);
    });
    
    // Add drag end listener to marker
    marker.addListener('dragend', (e) => {
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();
        updateLocationFromCoords(lat, lng);
    });
    
    // Initialize search box
    const input = document.getElementById('locationInput');
    const searchBox = new google.maps.places.SearchBox(input);
    
    // Bias the SearchBox results towards current map's viewport
    map.addListener('bounds_changed', () => {
        searchBox.setBounds(map.getBounds());
    });
    
    // Listen for search box selection
    searchBox.addListener('places_changed', () => {
        const places = searchBox.getPlaces();
        
        if (places.length === 0) {
            return;
        }
        
        const place = places[0];
        if (!place.geometry || !place.geometry.location) {
            showError('Location not found');
            return;
        }
        
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        
        // Update map view
        map.setCenter(place.geometry.location);
        map.setZoom(14);
        
        // Update weather and location
        updateLocationFromCoords(lat, lng, place.formatted_address);
    });
    
    // Try to get user's location
    getUserLocation();
}

// Update location from coordinates
async function updateLocationFromCoords(lat, lng, customAddress = null) {
    try {
        showLoading();
        hideError();
        
        // Update coordinates display
        coordinates.textContent = `${lat.toFixed(4)}°, ${lng.toFixed(4)}°`;
        
        // Update marker position
        marker.setPosition({ lat, lng });
        map.panTo({ lat, lng });
        
        // Get address from coordinates if not provided
        let addressText = customAddress;
        if (!addressText) {
            addressText = await getAddressFromCoords(lat, lng);
        }
        address.textContent = addressText || 'Location found';
        
        // Fetch weather data
        await fetchWeather(lat, lng);
        
        // Open info window
        openInfoWindow(lat, lng, addressText);
        
    } catch (error) {
        console.error('Error:', error);
        showError('Failed to get weather data for this location');
        hideLoading();
    }
}

// Fetch weather from OpenWeatherMap API
async function fetchWeather(lat, lng) {
    try {
        const url = `${WEATHER_BASE_URL}?lat=${lat}&lon=${lng}&appid=${WEATHER_API_KEY}&units=metric`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Weather data not available');
        }
        
        const data = await response.json();
        displayWeather(data);
        hideLoading();
        
    } catch (error) {
        throw error;
    }
}

// Display weather data
function displayWeather(data) {
    // Show weather info
    weatherInfo.classList.remove('hidden');
    
    // City name
    cityName.textContent = `${data.name}, ${data.sys.country}`;
    
    // Temperature and weather
    temperature.textContent = `${Math.round(data.main.temp)}°C`;
    weatherIcon.textContent = getWeatherIcon(data.weather[0].icon);
    description.textContent = data.weather[0].description;
    
    // Details
    feelsLike.textContent = `${Math.round(data.main.feels_like)}°C`;
    humidity.textContent = `${data.main.humidity}%`;
    windSpeed.textContent = `${(data.wind.speed * 3.6).toFixed(1)} km/h`;
    pressure.textContent = `${data.main.pressure} hPa`;
    visibility.textContent = `${(data.visibility / 1000).toFixed(1)} km`;
    
    // Sunrise and sunset
    const sunrise = new Date(data.sys.sunrise * 1000);
    const sunset = new Date(data.sys.sunset * 1000);
    sunTimes.textContent = `${formatTime(sunrise)} / ${formatTime(sunset)}`;
}

// Get address from coordinates using Google Geocoder
function getAddressFromCoords(lat, lng) {
    return new Promise((resolve, reject) => {
        const latlng = { lat, lng };
        geocoder.geocode({ location: latlng }, (results, status) => {
            if (status === 'OK' && results[0]) {
                resolve(results[0].formatted_address);
            } else {
                resolve(null);
            }
        });
    });
}

// Open custom info window on map
function openInfoWindow(lat, lng, address) {
    const temp = temperature.textContent;
    const desc = description.textContent;
    const icon = weatherIcon.textContent;
    
    const content = `
        <div class="custom-info-window">
            <h3>${cityName.textContent || 'Current Location'}</h3>
            <div class="temp-info">${icon} ${temp}</div>
            <div class="weather-desc">${desc}</div>
            <div style="font-size: 12px; margin-top: 5px;">💧 ${humidity.textContent}</div>
        </div>
    `;
    
    infoWindow.setContent(content);
    infoWindow.setPosition({ lat, lng });
    infoWindow.open(map);
}

// Get weather icon emoji
function getWeatherIcon(iconCode) {
    const iconMap = {
        '01d': '☀️', '01n': '🌙',
        '02d': '⛅', '02n': '☁️',
        '03d': '☁️', '03n': '☁️',
        '04d': '☁️', '04n': '☁️',
        '09d': '🌧️', '09n': '🌧️',
        '10d': '🌦️', '10n': '🌧️',
        '11d': '⛈️', '11n': '⛈️',
        '13d': '❄️', '13n': '❄️',
        '50d': '🌫️', '50n': '🌫️'
    };
    return iconMap[iconCode] || '🌡️';
}

// Format time
function formatTime(date) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Get user's current location
function getUserLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                map.setCenter({ lat: latitude, lng: longitude });
                map.setZoom(14);
                await updateLocationFromCoords(latitude, longitude, 'Your Location');
            },
            () => {
                showError('Unable to get your location. Click on the map to get weather.');
                // Default to New York
                updateLocationFromCoords(40.7128, -74.0060, 'New York, USA');
            }
        );
    } else {
        showError('Geolocation not supported');
        updateLocationFromCoords(40.7128, -74.0060, 'New York, USA');
    }
}

// Search for location
async function searchLocation() {
    const query = locationInput.value.trim();
    if (!query) {
        showError('Please enter a location');
        return;
    }
    
    try {
        showLoading();
        geocoder.geocode({ address: query }, async (results, status) => {
            if (status === 'OK' && results[0]) {
                const location = results[0].geometry.location;
                const lat = location.lat();
                const lng = location.lng();
                
                map.setCenter({ lat, lng });
                map.setZoom(14);
                
                await updateLocationFromCoords(lat, lng, results[0].formatted_address);
            } else {
                showError('Location not found');
                hideLoading();
            }
        });
    } catch (error) {
        showError('Error searching for location');
        hideLoading();
    }
}

// Show loading state
function showLoading() {
    loadingState.classList.remove('hidden');
    weatherInfo.classList.add('hidden');
    errorMessage.classList.add('hidden');
}

// Hide loading state
function hideLoading() {
    loadingState.classList.add('hidden');
}

// Show error message
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
    weatherInfo.classList.add('hidden');
    setTimeout(() => {
        errorMessage.classList.add('hidden');
    }, 5000);
}

// Hide error message
function hideError() {
    errorMessage.classList.add('hidden');
}

// Reset map view
function resetView() {
    map.setZoom(2);
    map.setCenter({ lat: 20, lng: 0 });
    weatherInfo.classList.add('hidden');
    if (infoWindow) {
        infoWindow.close();
    }
}

// Event Listeners
searchBtn.addEventListener('click', searchLocation);
locationInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchLocation();
    }
});
currentLocationBtn.addEventListener('click', getUserLocation);
resetViewBtn.addEventListener('click', resetView);  