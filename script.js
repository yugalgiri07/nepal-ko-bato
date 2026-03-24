// Nepal Ko Bato - Main JavaScript File

// DOM Elements
const DOM = {
    // Navigation
    hamburger: document.querySelector('.hamburger'),
    navRight: document.querySelector('.nav-right'),
    navLinks: document.querySelectorAll('.nav-link'),
    themeSwitch: document.getElementById('theme-switch'),

    // Install Prompt
    installPrompt: document.getElementById('install-prompt'),
    installBtn: document.getElementById('install-btn'),
    cancelBtn: document.getElementById('cancel-btn'),
    installNavBtn: document.getElementById('install-nav-btn'),

    // Demo Elements
    demoMap: document.getElementById('demo-map'),
    heroMap: document.getElementById('hero-map'),
    viewHazards: document.getElementById('view-hazards'),
    viewVehicles: document.getElementById('view-vehicles'),
    viewRoutes: document.getElementById('view-routes'),
    tabBtns: document.querySelectorAll('.tab-btn'),
    tabContents: document.querySelectorAll('.tab-content'),
    submitHazard: document.getElementById('submit-hazard'),
    simulateVehicle: document.getElementById('simulate-vehicle'),
    getLocation: document.getElementById('get-location'),

    // Status Elements
    connectionStatus: document.getElementById('connection-status'),
    pwaStatus: document.getElementById('pwa-status'),
    offlineToggle: document.getElementById('offline-toggle'),
    clearData: document.getElementById('clear-data'),

    // Counters
    hazardCount: document.getElementById('hazard-count'),
    vehicleCount: document.getElementById('vehicle-count'),
    impactStats: document.querySelectorAll('.stat-number'),

    // Forms
    hazardType: document.getElementById('hazard-type'),
    hazardDesc: document.getElementById('hazard-desc'),
    locationInput: document.getElementById('location-input')
};

// State Variables
let state = {
    isOnline: navigator.onLine,
    isPWAInstalled: false,
    deferredPrompt: null,
    currentTheme: localStorage.getItem('theme') || 'light',
    demoData: {
        hazards: 5,
        vehicles: 12,
        vehicleInterval: null,
        vehicleMarker: null,
        hazardMarkers: [],
        map: null,
        demoMap: null
    }
};

// Initialize Application
function initApp() {
    // Set initial theme
    setTheme(state.currentTheme);

    // Initialize event listeners
    initEventListeners();

    // Initialize maps
    initMaps();

    // Check PWA capabilities
    checkPWAStatus();

    // Initialize counters animation
    initCounters();

    // Initialize GSAP animations
    initAnimations();

    // Check connection status
    updateConnectionStatus();
}

// Initialize Event Listeners
function initEventListeners() {
    // Mobile menu toggle
    DOM.hamburger.addEventListener('click', toggleMobileMenu);

    // Navigation links
    DOM.navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href');
            const targetElement = document.querySelector(targetId);

            if (targetElement) {
                // Close mobile menu if open
                DOM.navRight.classList.remove('active');
                DOM.hamburger.classList.remove('active');

                // Scroll to section
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });

                // Update active link
                DOM.navLinks.forEach(l => l.classList.remove('active'));
                link.classList.add('active');
            }
        });
    });

    // Theme toggle
    DOM.themeSwitch.addEventListener('change', toggleTheme);

    // Install PWA
    DOM.installBtn?.addEventListener('click', installPWA);
    DOM.cancelBtn?.addEventListener('click', hideInstallPrompt);
    DOM.installNavBtn?.addEventListener('click', showInstallPrompt);

    // Window events for install prompt
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        state.deferredPrompt = e;
        setTimeout(showInstallPrompt, 3000);
    });

    // Connection status
    window.addEventListener('online', updateConnectionStatus);
    window.addEventListener('offline', updateConnectionStatus);

    // Demo controls
    DOM.viewHazards?.addEventListener('click', () => setMapView('hazards'));
    DOM.viewVehicles?.addEventListener('click', () => setMapView('vehicles'));
    DOM.viewRoutes?.addEventListener('click', () => setMapView('routes'));

    // Tab switching
    DOM.tabBtns?.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.getAttribute('data-tab');
            switchTab(tabId);
        });
    });

    // Hazard reporting
    DOM.submitHazard?.addEventListener('click', reportHazard);
    DOM.simulateVehicle?.addEventListener('click', toggleVehicleSimulation);
    DOM.getLocation?.addEventListener('click', getCurrentLocation);

    // System controls
    DOM.offlineToggle?.addEventListener('click', toggleOfflineMode);
    DOM.clearData?.addEventListener('click', clearDemoData);

    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;

            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Initialize Maps
function initMaps() {
    // Hero Map (Simplified)
    if (DOM.heroMap) {
        const heroMap = L.map('hero-map').setView([27.7172, 85.3240], 10);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(heroMap);

        // Add some sample markers
        const nepalLocations = [
            { lat: 27.7172, lng: 85.3240, type: 'hazard', title: 'Accident' },
            { lat: 27.7000, lng: 85.3000, type: 'vehicle', title: 'Bus #234' },
            { lat: 27.7300, lng: 85.3500, type: 'hazard', title: 'Landslide' },
            { lat: 27.7100, lng: 85.3100, type: 'vehicle', title: 'Bus #567' }
        ];

        nepalLocations.forEach(loc => {
            const icon = L.divIcon({
                html: `<div class="map-marker ${loc.type}">
                    <i class="fas fa-${loc.type === 'hazard' ? 'exclamation-triangle' : 'bus'}"></i>
                </div>`,
                className: 'custom-marker',
                iconSize: [30, 30]
            });

            L.marker([loc.lat, loc.lng], { icon })
                .addTo(heroMap)
                .bindPopup(loc.title);
        });

        state.demoData.map = heroMap;
    }

    // Demo Map
    if (DOM.demoMap) {
        const demoMap = L.map('demo-map').setView([27.7172, 85.3240], 11);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(demoMap);

        state.demoData.demoMap = demoMap;

        // Add initial demo data
        addDemoHazards();
        addDemoVehicle();

        // Click on map to report hazard
        demoMap.on('click', function (e) {
            if (document.querySelector('#report-tab').classList.contains('active')) {
                DOM.locationInput.value = `${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}`;
                DOM.locationInput.dataset.lat = e.latlng.lat;
                DOM.locationInput.dataset.lng = e.latlng.lng;
            }
        });
    }
}

// Add Demo Hazards to Map
function addDemoHazards() {
    const hazards = [
        { lat: 27.7172, lng: 85.3240, type: 'accident', title: 'Minor Accident', desc: 'Two vehicles involved, no injuries' },
        { lat: 27.7300, lng: 85.3500, type: 'landslide', title: 'Landslide Alert', desc: 'Rocks on road, proceed with caution' },
        { lat: 27.7100, lng: 85.2900, type: 'flood', title: 'Flooded Road', desc: 'Water level rising, avoid area' },
        { lat: 27.7000, lng: 85.3100, type: 'roadblock', title: 'Road Construction', desc: 'Detour available via side road' },
        { lat: 27.7250, lng: 85.3400, type: 'pothole', title: 'Large Pothole', desc: 'Reported by multiple drivers' }
    ];

    hazards.forEach((hazard, index) => {
        const icon = L.divIcon({
            html: `<div class="hazard-marker ${hazard.type}">
                <i class="fas fa-${getHazardIcon(hazard.type)}"></i>
            </div>`,
            className: 'hazard-marker-container',
            iconSize: [40, 40]
        });

        const marker = L.marker([hazard.lat, hazard.lng], { icon })
            .addTo(state.demoData.demoMap)
            .bindPopup(`
                <div class="hazard-popup">
                    <h4>${hazard.title}</h4>
                    <p>${hazard.desc}</p>
                    <small>Reported ${index + 1} hour ago</small>
                </div>
            `);

        state.demoData.hazardMarkers.push(marker);
    });
}

// Add Demo Vehicle
function addDemoVehicle() {
    const vehicleIcon = L.divIcon({
        html: `<div class="vehicle-marker">
            <i class="fas fa-bus"></i>
        </div>`,
        className: 'vehicle-marker-container',
        iconSize: [40, 40]
    });

    state.demoData.vehicleMarker = L.marker([27.7172, 85.3240], {
        icon: vehicleIcon,
        zIndexOffset: 1000
    }).addTo(state.demoData.demoMap)
        .bindPopup('<b>Bus NP-01-KHA 2345</b><br>Kathmandu → Pokhara<br>Status: On Time');
}

// Toggle Mobile Menu
function toggleMobileMenu() {
    DOM.navRight.classList.toggle('active');
    DOM.hamburger.classList.toggle('active');
}

// Theme Management
function toggleTheme() {
    const newTheme = state.currentTheme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
}

function setTheme(theme) {
    state.currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    DOM.themeSwitch.checked = theme === 'dark';
}

// PWA Installation
function showInstallPrompt() {
    if (state.deferredPrompt && !state.isPWAInstalled) {
        DOM.installPrompt.classList.add('show');
    }
}

function hideInstallPrompt() {
    DOM.installPrompt.classList.remove('show');
}

async function installPWA() {
    if (state.deferredPrompt) {
        state.deferredPrompt.prompt();
        const { outcome } = await state.deferredPrompt.userChoice;

        if (outcome === 'accepted') {
            state.isPWAInstalled = true;
            updatePWAStatus('installed');
        }

        state.deferredPrompt = null;
        hideInstallPrompt();
    }
}

// PWA Status
function checkPWAStatus() {
    if (window.matchMedia('(display-mode: standalone)').matches) {
        state.isPWAInstalled = true;
        updatePWAStatus('installed');
    }
}

function updatePWAStatus(status) {
    if (DOM.pwaStatus) {
        if (status === 'installed') {
            DOM.pwaStatus.innerHTML = '<i class="fas fa-check-circle"></i> Installed';
            DOM.pwaStatus.classList.add('installed');
        } else if (status === 'failed') {
            DOM.pwaStatus.innerHTML = '<i class="fas fa-times-circle"></i> Failed';
        }
    }
}

// Connection Status
function updateConnectionStatus() {
    state.isOnline = navigator.onLine;

    if (DOM.connectionStatus) {
        if (state.isOnline) {
            DOM.connectionStatus.innerHTML = '<i class="fas fa-circle"></i> Online';
            DOM.connectionStatus.classList.add('online');
        } else {
            DOM.connectionStatus.innerHTML = '<i class="fas fa-circle"></i> Offline';
            DOM.connectionStatus.classList.remove('online');
        }
    }
}

// Demo Controls
function setMapView(view) {
    // Update active button
    [DOM.viewHazards, DOM.viewVehicles, DOM.viewRoutes].forEach(btn => {
        btn.classList.remove('active');
    });

    document.getElementById(`view-${view}`).classList.add('active');

    // Show/hide layers based on view
    state.demoData.hazardMarkers.forEach(marker => {
        if (view === 'hazards' || view === 'routes') {
            state.demoData.demoMap.addLayer(marker);
        } else {
            state.demoData.demoMap.removeLayer(marker);
        }
    });

    if (state.demoData.vehicleMarker) {
        if (view === 'vehicles' || view === 'routes') {
            state.demoData.demoMap.addLayer(state.demoData.vehicleMarker);
        } else {
            state.demoData.demoMap.removeLayer(state.demoData.vehicleMarker);
        }
    }
}

// Tab Switching
function switchTab(tabId) {
    // Update active tab button
    DOM.tabBtns?.forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
    });

    // Show active tab content
    DOM.tabContents?.forEach(content => {
        content.classList.toggle('active', content.id === `${tabId}-tab`);
    });
}

// Hazard Reporting
async function reportHazard() {
    const type = DOM.hazardType.value;
    const desc = DOM.hazardDesc.value;
    const location = DOM.locationInput.value;

    if (!desc.trim()) {
        alert('Please describe the hazard');
        return;
    }

    if (!location) {
        alert('Please select a location on the map');
        return;
    }

    // Add marker to map
    const lat = parseFloat(DOM.locationInput.dataset.lat) || 27.7172;
    const lng = parseFloat(DOM.locationInput.dataset.lng) || 85.3240;

    const icon = L.divIcon({
        html: `<div class="hazard-marker ${type}">
            <i class="fas fa-${getHazardIcon(type)}"></i>
        </div>`,
        className: 'hazard-marker-container',
        iconSize: [40, 40]
    });

    const marker = L.marker([lat, lng], { icon })
        .addTo(state.demoData.demoMap)
        .bindPopup(`
            <div class="hazard-popup">
                <h4>${getHazardName(type)}</h4>
                <p>${desc}</p>
                <small>Reported just now</small>
            </div>
        `);

    state.demoData.hazardMarkers.push(marker);
    state.demoData.hazards++;
    DOM.hazardCount.textContent = state.demoData.hazards;

    // Reset form
    DOM.hazardDesc.value = '';
    DOM.locationInput.value = '';

    // Show success message
    showNotification('Hazard reported successfully!', 'success');
}

// Vehicle Simulation
function toggleVehicleSimulation() {
    if (state.demoData.vehicleInterval) {
        clearInterval(state.demoData.vehicleInterval);
        state.demoData.vehicleInterval = null;
        DOM.simulateVehicle.innerHTML = '<i class="fas fa-play"></i> Simulate Journey';
        showNotification('Vehicle simulation stopped', 'info');
    } else {
        simulateVehicleMovement();
        DOM.simulateVehicle.innerHTML = '<i class="fas fa-stop"></i> Stop Simulation';
        showNotification('Vehicle simulation started', 'success');
    }
}

function simulateVehicleMovement() {
    const route = [
        [27.7172, 85.3240], // Kathmandu
        [27.7300, 85.3500],
        [27.7400, 85.3700],
        [27.7500, 85.3900],
        [27.7600, 85.4100],
        [27.7700, 85.4300]  // Pokhara (approximate)
    ];

    let currentIndex = 0;

    state.demoData.vehicleInterval = setInterval(() => {
        if (currentIndex < route.length - 1) {
            currentIndex++;
            const [lat, lng] = route[currentIndex];
            state.demoData.vehicleMarker.setLatLng([lat, lng]);
            state.demoData.demoMap.panTo([lat, lng]);

            // Update vehicle status
            const progress = Math.round((currentIndex / (route.length - 1)) * 100);
            document.querySelector('.progress-fill').style.width = `${progress}%`;
            document.querySelector('.progress-labels span:nth-child(2)').textContent = `${progress}%`;
        } else {
            clearInterval(state.demoData.vehicleInterval);
            state.demoData.vehicleInterval = null;
            DOM.simulateVehicle.innerHTML = '<i class="fas fa-play"></i> Simulate Journey';
            showNotification('Vehicle reached destination', 'success');
        }
    }, 2000);
}

// Location Services
function getCurrentLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;

                DOM.locationInput.value = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
                DOM.locationInput.dataset.lat = lat;
                DOM.locationInput.dataset.lng = lng;

                // Pan map to location
                if (state.demoData.demoMap) {
                    state.demoData.demoMap.panTo([lat, lng]);
                }

                showNotification('Location acquired successfully', 'success');
            },
            (error) => {
                console.error('Geolocation error:', error);
                showNotification('Unable to get location. Please click on the map instead.', 'error');
            }
        );
    } else {
        showNotification('Geolocation is not supported by your browser', 'error');
    }
}

// System Controls
function toggleOfflineMode() {
    if (state.isOnline) {
        state.isOnline = false;
        updateConnectionStatus();
        showNotification('Offline mode enabled. Data will be cached locally.', 'info');
    } else {
        state.isOnline = true;
        updateConnectionStatus();
        showNotification('Back online. Syncing data...', 'success');
    }
}

function clearDemoData() {
    // Clear markers from map
    state.demoData.hazardMarkers.forEach(marker => {
        state.demoData.demoMap.removeLayer(marker);
    });
    state.demoData.hazardMarkers = [];

    // Reset vehicle
    if (state.demoData.vehicleMarker) {
        state.demoData.vehicleMarker.setLatLng([27.7172, 85.3240]);
    }

    // Reset counters
    state.demoData.hazards = 0;
    state.demoData.vehicles = 1;
    DOM.hazardCount.textContent = '0';
    DOM.vehicleCount.textContent = '1';

    // Clear forms
    DOM.hazardDesc.value = '';
    DOM.locationInput.value = '';

    showNotification('Demo data cleared successfully', 'success');
}

// Helper Functions
function getHazardIcon(type) {
    const icons = {
        landslide: 'mountain',
        flood: 'water',
        accident: 'car-crash',
        roadblock: 'road',
        pothole: 'hole'
    };
    return icons[type] || 'exclamation-triangle';
}

function getHazardName(type) {
    const names = {
        landslide: 'Landslide',
        flood: 'Flood',
        accident: 'Accident',
        roadblock: 'Road Block',
        pothole: 'Pothole'
    };
    return names[type] || 'Hazard';
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;

    // Add to body
    document.body.appendChild(notification);

    // Animate in
    setTimeout(() => notification.classList.add('show'), 10);

    // Remove after delay
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Initialize Counters Animation
function initCounters() {
    DOM.impactStats?.forEach(stat => {
        const target = parseInt(stat.getAttribute('data-count'));
        const duration = 2000;
        const increment = target / (duration / 16);
        let current = 0;

        const updateCounter = () => {
            if (current < target) {
                current += increment;
                stat.textContent = Math.floor(current);
                setTimeout(updateCounter, 16);
            } else {
                stat.textContent = target;
            }
        };

        // Start counter when in viewport
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    updateCounter();
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });

        observer.observe(stat);
    });
}

// Initialize GSAP Animations
function initAnimations() {
    // Animate elements on scroll
    gsap.registerPlugin(ScrollTrigger);

    // Animate cards
    gsap.utils.toArray('.overview-card, .feature-card, .tech-layer').forEach(card => {
        gsap.from(card, {
            scrollTrigger: {
                trigger: card,
                start: 'top 80%',
                end: 'bottom 20%',
                toggleActions: 'play none none reverse'
            },
            y: 50,
            opacity: 0,
            duration: 1,
            ease: 'power2.out'
        });
    });

    // Animate stats
    gsap.from('.impact-stat', {
        scrollTrigger: {
            trigger: '.impact-stats',
            start: 'top 70%',
            toggleActions: 'play none none reverse'
        },
        scale: 0.5,
        opacity: 0,
        duration: 1,
        stagger: 0.2,
        ease: 'back.out(1.7)'
    });
}

// Add CSS for custom markers and notifications
function addCustomStyles() {
    const style = document.createElement('style');
    style.textContent = `
        /* Custom Map Markers */
        .map-marker {
            width: 30px;
            height: 30px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 14px;
            box-shadow: 0 2px 5px rgba(0,0,0,0.2);
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .map-marker:hover {
            transform: scale(1.2);
        }
        
        .map-marker.hazard {
            background-color: #ef4444;
        }
        
        .map-marker.vehicle {
            background-color: #10b981;
        }
        
        /* Hazard Markers */
        .hazard-marker {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 18px;
            box-shadow: 0 3px 6px rgba(0,0,0,0.3);
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .hazard-marker:hover {
            transform: scale(1.2);
            box-shadow: 0 5px 15px rgba(0,0,0,0.4);
        }
        
        .hazard-marker.landslide { background-color: #f59e0b; }
        .hazard-marker.flood { background-color: #3b82f6; }
        .hazard-marker.accident { background-color: #ef4444; }
        .hazard-marker.roadblock { background-color: #6b7280; }
        .hazard-marker.pothole { background-color: #8b5cf6; }
        
        /* Vehicle Marker */
        .vehicle-marker {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            background-color: #10b981;
            color: white;
            font-size: 18px;
            box-shadow: 0 3px 6px rgba(0,0,0,0.3);
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .vehicle-marker:hover {
            transform: scale(1.2) rotate(15deg);
            box-shadow: 0 5px 15px rgba(0,0,0,0.4);
        }
        
        /* Popup Styles */
        .hazard-popup {
            min-width: 200px;
        }
        
        .hazard-popup h4 {
            margin-bottom: 5px;
            color: #1e293b;
        }
        
        .hazard-popup p {
            margin-bottom: 10px;
            color: #64748b;
            font-size: 14px;
        }
        
        .hazard-popup small {
            color: #94a3b8;
            font-size: 12px;
        }
        
        /* Notifications */
        .notification {
            position: fixed;
            top: 100px;
            right: 20px;
            background-color: white;
            color: #1e293b;
            padding: 1rem 1.5rem;
            border-radius: 0.5rem;
            box-shadow: 0 10px 25px rgba(0,0,0,0.1);
            display: flex;
            align-items: center;
            gap: 0.75rem;
            z-index: 10000;
            transform: translateX(150%);
            transition: transform 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
            border-left: 4px solid;
        }
        
        .notification.show {
            transform: translateX(0);
        }
        
        .notification-success {
            border-left-color: #10b981;
            background-color: #f0fdf4;
        }
        
        .notification-error {
            border-left-color: #ef4444;
            background-color: #fef2f2;
        }
        
        .notification-info {
            border-left-color: #3b82f6;
            background-color: #eff6ff;
        }
        
        .notification i {
            font-size: 1.25rem;
        }
        
        .notification-success i {
            color: #10b981;
        }
        
        .notification-error i {
            color: #ef4444;
        }
        
        .notification-info i {
            color: #3b82f6;
        }
        
        /* Leaflet Customizations */
        .leaflet-popup-content {
            margin: 1rem;
        }
        
        .leaflet-popup-content-wrapper {
            border-radius: 0.75rem;
            box-shadow: 0 10px 25px rgba(0,0,0,0.1);
        }
        
        /* Custom Scrollbar */
        ::-webkit-scrollbar {
            width: 10px;
        }
        
        ::-webkit-scrollbar-track {
            background-color: var(--bg-secondary);
        }
        
        ::-webkit-scrollbar-thumb {
            background-color: var(--primary-color);
            border-radius: 5px;
        }
        
        ::-webkit-scrollbar-thumb:hover {
            background-color: var(--primary-dark);
        }
    `;

    document.head.appendChild(style);
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    addCustomStyles();
    initApp();
    showNotification('Welcome to Nepal Ko Bato Demo!', 'success');
});

// Service Worker for PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('service-worker.js')
            .then(registration => {
                console.log('ServiceWorker registration successful with scope: ', registration.scope);
            })
            .catch(error => {
                console.log('ServiceWorker registration failed: ', error);
            });
    });
}