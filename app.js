// Free Bus Tracker - 100% Free APIs Implementation
// Uses OpenStreetMap, Nominatim, Overpass API, and OpenRouteService

class FreeBusTracker {
  constructor() {
    // Application state
    this.userLocation = null;
    this.map = null;
    this.userLocationMarker = null;
    this.busStopMarkers = [];
    this.routeControl = null;
    this.nearbyStops = [];
    this.currentRadius = 1000;
    this.orsApiKey = localStorage.getItem('ors_api_key') || null;
    this.markersVisible = true;
    this.mapInitialized = false;

    // API endpoints (all free!)
    this.apis = {
      nominatim: 'https://nominatim.openstreetmap.org',
      overpass: 'https://overpass-api.de/api/interpreter',
      openrouteservice: 'https://api.openrouteservice.org/v2',
      osmTiles: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
    };

    // DOM elements
    this.elements = {};
    
    this.init();
  }

  async init() {
    console.log('🚌 Initializing Free Bus Tracker...');
    
    this.initializeElements();
    this.setupEventListeners();
    
    // Initialize map first, then try location
    setTimeout(() => {
      this.initializeMap();
      this.updateServiceStatus();
    }, 100);
    
    console.log('✅ Free Bus Tracker initialized');
  }

  initializeElements() {
    this.elements = {
      // Header
      locationStatus: document.getElementById('location-status'),
      locationAccuracy: document.getElementById('location-accuracy'),
      connectionStatus: document.getElementById('connection-status'),
      refreshBtn: document.getElementById('refresh-btn'),
      
      // Search
      destinationSearch: document.getElementById('destination-search'),
      searchBtn: document.getElementById('search-btn'),
      searchSuggestions: document.getElementById('search-suggestions'),
      detectLocationBtn: document.getElementById('detect-location-btn'),
      refreshLocationBtn: document.getElementById('refresh-location-btn'),
      
      // Map
      leafletMap: document.getElementById('leaflet-map'),
      mapLoading: document.getElementById('map-loading'),
      centerLocationBtn: document.getElementById('center-location'),
      toggleMarkersBtn: document.getElementById('toggle-markers'),
      fullscreenMapBtn: document.getElementById('fullscreen-map'),
      
      // Stops
      radiusSelect: document.getElementById('radius-select'),
      stopsCount: document.getElementById('stops-count'),
      stopsList: document.getElementById('stops-list'),
      
      // Info panel
      tabBtns: document.querySelectorAll('.tab-btn'),
      routesTab: document.getElementById('routes-tab'),
      directionsTab: document.getElementById('directions-tab'),
      setupTab: document.getElementById('setup-tab'),
      routeStats: document.getElementById('route-stats'),
      routesList: document.getElementById('routes-list'),
      
      // Directions
      directionsFrom: document.getElementById('directions-from'),
      directionsTo: document.getElementById('directions-to'),
      travelMode: document.getElementById('travel-mode'),
      getDirectionsBtn: document.getElementById('get-directions'),
      directionsResults: document.getElementById('directions-results'),
      
      // Setup
      orsStatus: document.getElementById('ors-status'),
      orsApiKey: document.getElementById('ors-api-key'),
      saveOrsKeyBtn: document.getElementById('save-ors-key'),
      
      // Modals
      stopModal: document.getElementById('stop-modal'),
      stopModalOverlay: document.getElementById('stop-modal-overlay'),
      closeStopModalBtn: document.getElementById('close-stop-modal'),
      modalStopTitle: document.getElementById('modal-stop-title'),
      stopModalBody: document.getElementById('stop-modal-body'),
      
      directionsModal: document.getElementById('directions-modal'),
      directionsModalOverlay: document.getElementById('directions-modal-overlay'),
      closeDirectionsModalBtn: document.getElementById('close-directions-modal'),
      directionsModalBody: document.getElementById('directions-modal-body'),
      
      // FAB
      quickSearch: document.getElementById('quick-search')
    };
  }

  setupEventListeners() {
    // Location
    this.elements.detectLocationBtn.addEventListener('click', () => this.detectLocation());
    this.elements.refreshLocationBtn.addEventListener('click', () => this.refreshLocation());
    this.elements.centerLocationBtn.addEventListener('click', () => this.centerOnUserLocation());
    
    // Search
    this.elements.searchBtn.addEventListener('click', () => this.searchDestination());
    this.elements.destinationSearch.addEventListener('input', (e) => this.handleSearchInput(e));
    this.elements.destinationSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.searchDestination();
    });
    
    // Map controls
    this.elements.toggleMarkersBtn.addEventListener('click', () => this.toggleBusStopMarkers());
    this.elements.fullscreenMapBtn.addEventListener('click', () => this.toggleFullscreenMap());
    this.elements.refreshBtn.addEventListener('click', () => this.refreshData());
    
    // Radius change
    this.elements.radiusSelect.addEventListener('change', (e) => {
      this.currentRadius = parseInt(e.target.value);
      if (this.userLocation) {
        this.searchNearbyStops();
      }
    });
    
    // Tabs
    this.elements.tabBtns.forEach(btn => {
      btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
    });
    
    // Directions
    this.elements.getDirectionsBtn.addEventListener('click', () => this.getDirections());
    this.elements.directionsTo.addEventListener('input', (e) => this.handleDirectionsInput(e));
    
    // Setup
    this.elements.saveOrsKeyBtn.addEventListener('click', () => this.saveOrsApiKey());
    
    // Modals
    this.elements.stopModalOverlay.addEventListener('click', () => this.closeStopModal());
    this.elements.closeStopModalBtn.addEventListener('click', () => this.closeStopModal());
    this.elements.directionsModalOverlay.addEventListener('click', () => this.closeDirectionsModal());
    this.elements.closeDirectionsModalBtn.addEventListener('click', () => this.closeDirectionsModal());
    
    // FAB
    this.elements.quickSearch.addEventListener('click', () => this.quickSearch());
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
    
    // Hide suggestions when clicking outside
    document.addEventListener('click', (e) => {
      if (!this.elements.destinationSearch.contains(e.target) && 
          !this.elements.searchSuggestions.contains(e.target)) {
        this.elements.searchSuggestions.style.display = 'none';
      }
    });
  }

  initializeMap() {
    console.log('🗺️ Initializing OpenStreetMap...');
    
    try {
      // Ensure the map container is ready
      if (!this.elements.leafletMap) {
        console.error('Map container not found');
        return;
      }

      // Initialize Leaflet map with OpenStreetMap tiles
      this.map = L.map(this.elements.leafletMap, {
        center: [40.7128, -74.0060], // Default to NYC
        zoom: 13,
        zoomControl: true,
        attributionControl: true,
        preferCanvas: true
      });

      // Add OpenStreetMap tile layer (completely free!)
      const tileLayer = L.tileLayer(this.apis.osmTiles, {
        attribution: '© <a href="https://openstreetmap.org" target="_blank">OpenStreetMap</a> contributors',
        maxZoom: 18,
        minZoom: 3
      });
      
      tileLayer.on('load', () => {
        console.log('✅ Map tiles loaded successfully');
        this.elements.mapLoading.style.display = 'none';
        this.mapInitialized = true;
        
        // Auto-detect location after map is ready
        setTimeout(() => this.detectLocation(), 500);
      });
      
      tileLayer.on('tileerror', (e) => {
        console.warn('Map tile error:', e);
      });
      
      tileLayer.addTo(this.map);
      
      // Update status
      this.elements.connectionStatus.textContent = 'Online';
      this.elements.connectionStatus.className = 'status status--success';
      
      console.log('✅ OpenStreetMap initialized');
      
    } catch (error) {
      console.error('❌ Failed to initialize map:', error);
      this.showMapError();
    }
  }

  showMapError() {
    this.elements.mapLoading.innerHTML = `
      <div class="error-icon">⚠️</div>
      <h3>Map Loading Failed</h3>
      <p>Please check your internet connection and refresh the page.</p>
      <button class="btn btn--primary" onclick="location.reload()">Refresh Page</button>
    `;
  }

  async detectLocation() {
    console.log('📍 Detecting user location...');
    
    if (!navigator.geolocation) {
      this.showLocationError('Geolocation not supported by your browser');
      return;
    }
    
    // Update UI
    this.elements.locationStatus.textContent = '📍 Requesting location access...';
    this.elements.detectLocationBtn.textContent = '⟳ Requesting...';
    this.elements.detectLocationBtn.disabled = true;
    
    const options = {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 60000
    };
    
    // Use the proper geolocation API
    navigator.geolocation.getCurrentPosition(
      (position) => this.handleLocationSuccess(position),
      (error) => this.handleLocationError(error),
      options
    );
  }

  async handleLocationSuccess(position) {
    console.log('✅ Location detected:', position.coords);
    
    this.userLocation = [position.coords.latitude, position.coords.longitude];
    const accuracy = Math.round(position.coords.accuracy);
    
    try {
      // Get address using free Nominatim API
      const address = await this.getAddressFromCoords(this.userLocation);
      
      // Update UI
      this.elements.locationStatus.textContent = `📍 ${address}`;
      this.elements.locationAccuracy.textContent = `±${accuracy}m`;
      this.elements.locationAccuracy.style.display = 'inline-block';
      
      this.elements.detectLocationBtn.textContent = '✓ Location Set';
      this.elements.detectLocationBtn.disabled = false;
      this.elements.refreshLocationBtn.style.display = 'inline-block';
      
      // Update directions form
      this.elements.directionsFrom.value = address;
      
      // Center map on user location
      if (this.map) {
        this.map.setView(this.userLocation, 15);
        this.showUserLocationOnMap();
      }
      
      // Search for nearby bus stops using free Overpass API
      await this.searchNearbyStops();
      
      // Reset button text after delay
      setTimeout(() => {
        if (this.elements.detectLocationBtn.textContent === '✓ Location Set') {
          this.elements.detectLocationBtn.textContent = '📍 Update Location';
        }
      }, 3000);
      
    } catch (error) {
      console.error('Error processing location:', error);
      this.elements.locationStatus.textContent = `📍 Location detected (${accuracy}m accuracy)`;
      this.elements.directionsFrom.value = 'Current Location';
    }
  }

  handleLocationError(error) {
    console.error('❌ Location error:', error);
    
    let message = 'Location access denied';
    let suggestion = '';
    
    switch(error.code) {
      case error.PERMISSION_DENIED:
        message = 'Location access denied';
        suggestion = 'Please allow location access in your browser and try again.';
        break;
      case error.POSITION_UNAVAILABLE:
        message = 'Location unavailable';
        suggestion = 'Please check your device location settings.';
        break;
      case error.TIMEOUT:
        message = 'Location request timeout';
        suggestion = 'Please try again or check your internet connection.';
        break;
      default:
        message = 'Location error occurred';
        suggestion = 'Please try again.';
        break;
    }
    
    this.showLocationError(message, suggestion);
  }

  showLocationError(message, suggestion = '') {
    this.elements.locationStatus.textContent = `❌ ${message}`;
    this.elements.detectLocationBtn.textContent = '📍 Try Again';
    this.elements.detectLocationBtn.disabled = false;
    this.elements.locationAccuracy.style.display = 'none';
    
    if (suggestion) {
      // Show helpful message in the stops list
      this.elements.stopsList.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">📍</div>
          <h3>Location Access Needed</h3>
          <p>${suggestion}</p>
          <p><small>Manual search is available in the search bar above.</small></p>
          <button class="btn btn--primary" onclick="busTracker.detectLocation()">
            Try Location Again
          </button>
        </div>
      `;
    }
    
    // Reset status after delay if no success
    setTimeout(() => {
      if (this.elements.locationStatus.textContent.includes('❌')) {
        this.elements.locationStatus.textContent = '📍 Location not detected';
      }
    }, 5000);
  }

  async getAddressFromCoords(location) {
    try {
      const [lat, lng] = location;
      const url = `${this.apis.nominatim}/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Geocoding failed: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data && data.display_name) {
        const address = data.address;
        if (address) {
          // Format: neighborhood, city or city, country
          const parts = [
            address.neighbourhood || address.suburb,
            address.city || address.town || address.village,
            address.country
          ].filter(Boolean);
          
          return parts.slice(0, 2).join(', ') || data.display_name.split(',')[0];
        }
      }
    } catch (error) {
      console.error('Geocoding error:', error);
    }
    
    return 'Current Location';
  }

  showUserLocationOnMap() {
    if (!this.map || !this.userLocation) return;
    
    // Remove existing marker
    if (this.userLocationMarker) {
      this.map.removeLayer(this.userLocationMarker);
    }
    
    // Add user location marker with custom icon
    this.userLocationMarker = L.circleMarker(this.userLocation, {
      color: '#ffffff',
      fillColor: '#4285F4',
      fillOpacity: 1,
      weight: 3,
      radius: 8
    }).addTo(this.map);
    
    this.userLocationMarker.bindPopup(`
      <div class="popup-content">
        <div class="popup-title">📍 Your Location</div>
        <div class="popup-info">Current GPS position</div>
        <div class="popup-actions">
          <button class="btn btn--primary btn--sm" onclick="busTracker.centerOnUserLocation()">Center Map</button>
        </div>
      </div>
    `);
  }

  async searchNearbyStops() {
    if (!this.userLocation) {
      console.log('No user location available');
      return;
    }
    
    console.log('🚏 Searching for nearby bus stops...');
    
    this.elements.stopsCount.textContent = 'Searching...';
    this.elements.stopsList.innerHTML = '<div class="loading">Searching for bus stops...</div>';
    
    try {
      // Use Overpass API to query bus stops from OpenStreetMap (completely free!)
      const [lat, lng] = this.userLocation;
      const radius = this.currentRadius;
      
      const overpassQuery = `
        [out:json][timeout:25];
        (
          node["highway"="bus_stop"](around:${radius},${lat},${lng});
          node["public_transport"="stop_position"](around:${radius},${lat},${lng});
          node["amenity"="bus_station"](around:${radius},${lat},${lng});
        );
        out geom;
      `;
      
      const response = await fetch(this.apis.overpass, {
        method: 'POST',
        body: overpassQuery,
        headers: {
          'Content-Type': 'text/plain'
        }
      });
      
      if (!response.ok) {
        throw new Error(`Overpass API error: ${response.status}`);
      }
      
      const data = await response.json();
      this.nearbyStops = data.elements || [];
      
      this.renderNearbyStops();
      this.showStopsOnMap();
      
      console.log(`✅ Found ${this.nearbyStops.length} bus stops`);
      
    } catch (error) {
      console.error('❌ Error searching bus stops:', error);
      this.elements.stopsCount.textContent = 'Search failed';
      this.elements.stopsList.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">⚠️</div>
          <h3>Search Failed</h3>
          <p>Unable to search for bus stops. This could be due to network issues or high server load.</p>
          <button class="btn btn--primary" onclick="busTracker.searchNearbyStops()">Retry Search</button>
          <p><small>Try using the destination search instead.</small></p>
        </div>
      `;
    }
  }

  renderNearbyStops() {
    const stopsCount = this.nearbyStops.length;
    this.elements.stopsCount.textContent = `${stopsCount} stops found`;
    
    if (stopsCount === 0) {
      this.elements.stopsList.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">🚏</div>
          <h3>No Bus Stops Found</h3>
          <p>No bus stops found within ${this.currentRadius/1000}km. Try:</p>
          <button class="btn btn--secondary" onclick="document.getElementById('radius-select').value='2000'; busTracker.currentRadius=2000; busTracker.searchNearbyStops();">Search 2km radius</button>
          <p><small>Or use the search bar to find destinations.</small></p>
        </div>
      `;
      return;
    }
    
    // Sort by distance from user
    const stopsWithDistance = this.nearbyStops.map(stop => ({
      ...stop,
      distance: this.calculateDistance(this.userLocation, [stop.lat, stop.lon])
    })).sort((a, b) => a.distance - b.distance);
    
    // Update routes tab stats
    this.elements.routeStats.textContent = `${stopsCount} bus stops within ${this.currentRadius/1000}km`;
    
    // Render stops list
    this.elements.stopsList.innerHTML = stopsWithDistance.map(stop => {
      const name = stop.tags?.name || stop.tags?.ref || 'Bus Stop';
      const walkingTime = Math.ceil(stop.distance * 12); // ~12 min per km
      const routes = this.extractRoutes(stop.tags);
      
      return `
        <div class="stop-item" onclick="busTracker.showStopDetails(${stop.id})">
          <div class="stop-item__header">
            <div class="stop-item__name">${name}</div>
            <div class="stop-item__distance">
              ${stop.distance.toFixed(1)}km<br>
              ~${walkingTime} min walk
            </div>
          </div>
          <div class="stop-item__info">
            ${stop.tags?.operator || stop.tags?.network || ''}
          </div>
          <div class="stop-item__routes">
            <span class="route-tag">🚌 Bus Stop</span>
            ${routes.map(route => `<span class="route-tag">${route}</span>`).join('')}
          </div>
          <div class="stop-item__meta">
            <span>ID: ${stop.id}</span>
            <span>→ Tap for details</span>
          </div>
        </div>
      `;
    }).join('');
    
    // Update routes list
    this.updateRoutesTab(stopsWithDistance);
  }

  extractRoutes(tags) {
    if (!tags) return [];
    
    const routes = [];
    if (tags.route_ref) routes.push(...tags.route_ref.split(';'));
    if (tags.bus_routes) routes.push(...tags.bus_routes.split(';'));
    if (tags.ref) routes.push(tags.ref);
    
    return routes.filter(Boolean).slice(0, 3); // Limit to 3 routes
  }

  updateRoutesTab(stops) {
    this.elements.routesList.innerHTML = stops.slice(0, 8).map(stop => {
      const name = stop.tags?.name || stop.tags?.ref || 'Bus Stop';
      const routes = this.extractRoutes(stop.tags);
      
      return `
        <div class="route-card" onclick="busTracker.showStopDetails(${stop.id})">
          <div class="route-card__header">
            <div class="route-card__name">🚌 ${name}</div>
            <div class="route-card__distance">${stop.distance.toFixed(1)}km</div>
          </div>
          <div class="route-card__info">
            ${stop.tags?.operator || stop.tags?.network || 'Public Transit'}
          </div>
          <div class="route-card__tags">
            ${routes.map(route => `<span class="route-tag">${route}</span>`).join('')}
            <span class="route-tag">OSM ID: ${stop.id}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  calculateDistance(point1, point2) {
    const [lat1, lng1] = point1;
    const [lat2, lng2] = point2;
    
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  showStopsOnMap() {
    if (!this.map) return;
    
    // Clear existing markers
    this.busStopMarkers.forEach(marker => this.map.removeLayer(marker));
    this.busStopMarkers = [];
    
    if (!this.markersVisible) return;
    
    // Add bus stop markers
    this.nearbyStops.forEach(stop => {
      const marker = L.circleMarker([stop.lat, stop.lon], {
        color: '#ffffff',
        fillColor: '#34A853',
        fillOpacity: 0.8,
        weight: 2,
        radius: 6
      });
      
      const name = stop.tags?.name || stop.tags?.ref || 'Bus Stop';
      const distance = this.calculateDistance(this.userLocation, [stop.lat, stop.lon]);
      const walkingTime = Math.ceil(distance * 12);
      const routes = this.extractRoutes(stop.tags);
      
      marker.bindPopup(`
        <div class="popup-content">
          <div class="popup-title">🚌 ${name}</div>
          <div class="popup-info">
            🚶 ${walkingTime} min walk (${distance.toFixed(1)}km)<br>
            ${stop.tags?.operator || stop.tags?.network || 'Public Transit'}
            ${routes.length > 0 ? `<br>Routes: ${routes.join(', ')}` : ''}
          </div>
          <div class="popup-actions">
            <button class="btn btn--primary btn--sm" onclick="busTracker.showStopDetails(${stop.id})">Details</button>
            <button class="btn btn--secondary btn--sm" onclick="busTracker.getDirectionsToStop([${stop.lat}, ${stop.lon}], '${name.replace(/'/g, "\\'")}')" style="font-size: 10px;">Directions</button>
          </div>
        </div>
      `);
      
      marker.addTo(this.map);
      this.busStopMarkers.push(marker);
    });
  }

  showStopDetails(stopId) {
    const stop = this.nearbyStops.find(s => s.id === stopId);
    if (!stop) return;
    
    const name = stop.tags?.name || stop.tags?.ref || 'Bus Stop';
    const distance = this.calculateDistance(this.userLocation, [stop.lat, stop.lon]);
    const walkingTime = Math.ceil(distance * 12);
    const routes = this.extractRoutes(stop.tags);
    
    this.elements.modalStopTitle.textContent = name;
    
    // Show modal with stop information
    this.elements.stopModalBody.innerHTML = `
      <div class="stop-details">
        <div class="detail-section">
          <h4>Stop Information</h4>
          <div class="detail-item"><strong>Name:</strong> ${name}</div>
          <div class="detail-item"><strong>Distance:</strong> ${distance.toFixed(1)}km (~${walkingTime} min walk)</div>
          <div class="detail-item"><strong>Coordinates:</strong> ${stop.lat.toFixed(6)}, ${stop.lon.toFixed(6)}</div>
          <div class="detail-item"><strong>OSM ID:</strong> ${stop.id}</div>
          ${stop.tags?.operator ? `<div class="detail-item"><strong>Operator:</strong> ${stop.tags.operator}</div>` : ''}
          ${stop.tags?.network ? `<div class="detail-item"><strong>Network:</strong> ${stop.tags.network}</div>` : ''}
        </div>
        
        ${routes.length > 0 ? `
        <div class="detail-section">
          <h4>Routes</h4>
          <div class="routes-tags">
            ${routes.map(route => `<span class="route-tag">${route}</span>`).join('')}
          </div>
        </div>
        ` : ''}
        
        <div class="detail-section">
          <h4>Actions</h4>
          <div class="modal-actions">
            <button class="btn btn--primary" onclick="busTracker.getDirectionsToStop([${stop.lat}, ${stop.lon}], '${name.replace(/'/g, "\\'")}')">Get Directions</button>
            <button class="btn btn--secondary" onclick="busTracker.centerMapOnStop([${stop.lat}, ${stop.lon}])">Show on Map</button>
          </div>
        </div>
        
        <div class="detail-section">
          <div class="api-notice">
            <strong>Real-time Data:</strong> This app uses free OpenStreetMap data. For live arrival times, 
            local transit agencies would need to provide real-time feeds (GTFS-RT) which can be integrated 
            with additional development.
          </div>
        </div>
      </div>
    `;
    
    this.elements.stopModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  centerMapOnStop(coords) {
    if (this.map) {
      this.map.setView(coords, 17);
    }
    this.closeStopModal();
  }

  async getDirectionsToStop(coords, name) {
    this.elements.directionsTo.value = name;
    this.switchTab('directions');
    this.closeStopModal();
    
    // Small delay to allow tab switch
    setTimeout(() => {
      this.getDirections(coords);
    }, 100);
  }

  async handleSearchInput(e) {
    const query = e.target.value.trim();
    
    if (query.length < 3) {
      this.elements.searchSuggestions.style.display = 'none';
      return;
    }
    
    try {
      // Use free Nominatim API for search suggestions
      const suggestions = await this.getSearchSuggestions(query);
      this.showSearchSuggestions(suggestions);
    } catch (error) {
      console.error('Search error:', error);
    }
  }

  async getSearchSuggestions(query) {
    const url = `${this.apis.nominatim}/search?q=${encodeURIComponent(query)}&format=json&limit=5&addressdetails=1&bounded=1&viewbox=${this.getSearchBounds()}`;
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Search failed: ${response.status}`);
    }
    
    return await response.json();
  }

  getSearchBounds() {
    if (!this.userLocation) return '';
    
    const [lat, lng] = this.userLocation;
    const offset = 0.1; // ~11km
    return `${lng-offset},${lat+offset},${lng+offset},${lat-offset}`;
  }

  showSearchSuggestions(suggestions) {
    if (!suggestions || suggestions.length === 0) {
      this.elements.searchSuggestions.style.display = 'none';
      return;
    }
    
    this.elements.searchSuggestions.innerHTML = suggestions.map(suggestion => `
      <div class="suggestion-item" onclick="busTracker.selectSuggestion('${suggestion.place_id}', '${suggestion.display_name.replace(/'/g, "\\'")}', ${suggestion.lat}, ${suggestion.lon})">
        <div class="suggestion-primary">${suggestion.display_name.split(',')[0]}</div>
        <div class="suggestion-secondary">${suggestion.display_name.split(',').slice(1, 3).join(',')}</div>
      </div>
    `).join('');
    
    this.elements.searchSuggestions.style.display = 'block';
  }

  selectSuggestion(placeId, displayName, lat, lng) {
    this.elements.destinationSearch.value = displayName.split(',')[0];
    this.elements.searchSuggestions.style.display = 'none';
    
    // Pan map to selected location
    if (this.map) {
      this.map.setView([parseFloat(lat), parseFloat(lng)], 15);
      
      // Add temporary marker
      const tempMarker = L.marker([parseFloat(lat), parseFloat(lng)])
        .addTo(this.map)
        .bindPopup(displayName.split(',')[0])
        .openPopup();
      
      // Remove marker after 5 seconds
      setTimeout(() => {
        this.map.removeLayer(tempMarker);
      }, 5000);
    }
  }

  async searchDestination() {
    const destination = this.elements.destinationSearch.value.trim();
    
    if (!destination) {
      alert('Please enter a destination');
      return;
    }
    
    this.elements.directionsTo.value = destination;
    this.switchTab('directions');
  }

  async handleDirectionsInput(e) {
    const query = e.target.value.trim();
    
    if (query.length < 3) return;
    
    // Could add autocomplete here similar to search
  }

  async getDirections(destinationCoords = null) {
    if (!this.userLocation) {
      alert('Please enable location access first');
      return;
    }
    
    let destination = this.elements.directionsTo.value.trim();
    let destCoords = destinationCoords;
    
    if (!destination && !destCoords) {
      alert('Please enter a destination');
      return;
    }
    
    console.log('🧭 Getting directions...');
    
    this.elements.directionsResults.innerHTML = '<div class="loading">Calculating route...</div>';
    
    try {
      // If no coordinates provided, geocode the destination
      if (!destCoords) {
        destCoords = await this.geocodeDestination(destination);
        if (!destCoords) {
          throw new Error('Destination not found');
        }
      }
      
      // Use OpenRouteService API for directions (free tier: 2000 requests/day)
      const route = await this.calculateRoute(this.userLocation, destCoords);
      this.displayDirections(route);
      
    } catch (error) {
      console.error('❌ Directions error:', error);
      
      let errorMessage = 'Unable to calculate route. ';
      if (error.message.includes('API key')) {
        errorMessage += 'OpenRouteService API key required for directions.';
      } else if (error.message.includes('not found')) {
        errorMessage += 'Destination not found. Please try a different search term.';
      } else {
        errorMessage += 'Please check your connection and try again.';
      }
      
      this.elements.directionsResults.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">⚠️</div>
          <h3>Route Not Available</h3>
          <p>${errorMessage}</p>
          ${!this.orsApiKey ? `
            <button class="btn btn--primary" onclick="busTracker.switchTab('setup')">Setup API Key</button>
          ` : ''}
        </div>
      `;
    }
  }

  async geocodeDestination(destination) {
    const url = `${this.apis.nominatim}/search?q=${encodeURIComponent(destination)}&format=json&limit=1`;
    
    const response = await fetch(url);
    const results = await response.json();
    
    if (results && results.length > 0) {
      return [parseFloat(results[0].lat), parseFloat(results[0].lon)];
    }
    
    return null;
  }

  async calculateRoute(start, end) {
    if (!this.orsApiKey) {
      throw new Error('OpenRouteService API key required for directions');
    }
    
    const [startLat, startLng] = start;
    const [endLat, endLng] = end;
    const profile = this.elements.travelMode.value;
    
    const url = `${this.apis.openrouteservice}/directions/${profile}?api_key=${this.orsApiKey}&start=${startLng},${startLat}&end=${endLng},${endLat}`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error('Invalid API key or quota exceeded');
      }
      throw new Error(`Routing service error: ${response.status}`);
    }
    
    const data = await response.json();
    return data;
  }

  displayDirections(routeData) {
    const route = routeData.features[0];
    const summary = route.properties.summary;
    
    // Draw route on map
    const routeCoords = route.geometry.coordinates.map(coord => [coord[1], coord[0]]);
    
    if (this.routeControl) {
      this.map.removeLayer(this.routeControl);
    }
    
    this.routeControl = L.polyline(routeCoords, {
      color: '#4285F4',
      weight: 4,
      opacity: 0.8
    }).addTo(this.map);
    
    // Fit map to route
    this.map.fitBounds(this.routeControl.getBounds(), { padding: [20, 20] });
    
    // Display route information
    const duration = Math.round(summary.duration / 60); // minutes
    const distance = (summary.distance / 1000).toFixed(1); // km
    const mode = this.getTravelModeIcon(this.elements.travelMode.value);
    
    this.elements.directionsResults.innerHTML = `
      <div class="direction-option">
        <div class="direction-header">
          <span class="direction-duration">${duration} min</span>
          <span class="direction-distance">${distance} km</span>
        </div>
        <div class="direction-summary">
          ${mode} ${this.getTravelModeText(this.elements.travelMode.value)} route via OpenRouteService
        </div>
        <div class="direction-actions">
          <button class="btn btn--primary btn--sm" onclick="busTracker.showDetailedDirections()">View Step-by-Step</button>
          <button class="btn btn--secondary btn--sm" onclick="busTracker.clearRoute()">Clear Route</button>
        </div>
      </div>
    `;
    
    console.log('✅ Directions displayed successfully');
  }

  getTravelModeIcon(mode) {
    const icons = {
      'foot-walking': '🚶',
      'cycling-regular': '🚴',
      'driving-car': '🚗'
    };
    return icons[mode] || '🚶';
  }

  getTravelModeText(mode) {
    const texts = {
      'foot-walking': 'Walking',
      'cycling-regular': 'Cycling',
      'driving-car': 'Driving'
    };
    return texts[mode] || 'Walking';
  }

  showDetailedDirections() {
    this.elements.directionsModalBody.innerHTML = `
      <div class="loading">Loading detailed directions...</div>
    `;
    
    this.elements.directionsModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    
    // Simulate loading detailed directions
    setTimeout(() => {
      this.elements.directionsModalBody.innerHTML = `
        <div class="detailed-directions">
          <p><strong>Note:</strong> Detailed turn-by-turn navigation would be implemented here using the OpenRouteService response data.</p>
          <p>The route has been displayed on the map with the optimal path calculated by OpenRouteService.</p>
          <div class="modal-actions">
            <button class="btn btn--secondary" onclick="busTracker.closeDirectionsModal()">Close</button>
          </div>
        </div>
      `;
    }, 1000);
  }

  clearRoute() {
    if (this.routeControl) {
      this.map.removeLayer(this.routeControl);
      this.routeControl = null;
    }
    this.elements.directionsResults.innerHTML = '';
  }

  // UI Methods
  switchTab(tabName) {
    this.elements.tabBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    
    this.elements.routesTab.classList.toggle('active', tabName === 'routes');
    this.elements.directionsTab.classList.toggle('active', tabName === 'directions');
    this.elements.setupTab.classList.toggle('active', tabName === 'setup');
  }

  centerOnUserLocation() {
    if (!this.userLocation || !this.map) {
      alert('Location not available');
      return;
    }
    
    this.map.setView(this.userLocation, 16);
  }

  toggleBusStopMarkers() {
    this.markersVisible = !this.markersVisible;
    
    if (this.markersVisible) {
      this.showStopsOnMap();
      this.elements.toggleMarkersBtn.style.opacity = '1';
    } else {
      this.busStopMarkers.forEach(marker => this.map.removeLayer(marker));
      this.busStopMarkers = [];
      this.elements.toggleMarkersBtn.style.opacity = '0.5';
    }
  }

  toggleFullscreenMap() {
    const mapContainer = this.elements.leafletMap.parentElement;
    
    if (!document.fullscreenElement) {
      mapContainer.requestFullscreen().then(() => {
        setTimeout(() => this.map.invalidateSize(), 100);
        this.elements.fullscreenMapBtn.textContent = '⛶';
      }).catch(() => {
        console.log('Fullscreen not supported');
      });
    } else {
      document.exitFullscreen().then(() => {
        setTimeout(() => this.map.invalidateSize(), 100);
        this.elements.fullscreenMapBtn.textContent = '⛶';
      });
    }
  }

  refreshLocation() {
    this.detectLocation();
  }

  refreshData() {
    this.elements.refreshBtn.innerHTML = '⟳';
    this.elements.refreshBtn.style.animation = 'spin 1s linear infinite';
    
    Promise.all([
      this.searchNearbyStops(),
      this.updateServiceStatus()
    ]).finally(() => {
      this.elements.refreshBtn.innerHTML = '↻';
      this.elements.refreshBtn.style.animation = '';
    });
  }

  updateServiceStatus() {
    // Update connection status
    const isOnline = navigator.onLine;
    
    if (isOnline) {
      this.elements.connectionStatus.textContent = 'Online';
      this.elements.connectionStatus.className = 'status status--success';
    } else {
      this.elements.connectionStatus.textContent = 'Offline';
      this.elements.connectionStatus.className = 'status status--error';
    }
    
    // Update ORS status
    if (this.orsApiKey) {
      this.elements.orsStatus.textContent = '✓';
      this.elements.orsStatus.className = 'service-status status--success';
    } else {
      this.elements.orsStatus.textContent = '⚙️';
      this.elements.orsStatus.className = 'service-status status--warning';
    }
  }

  saveOrsApiKey() {
    const apiKey = this.elements.orsApiKey.value.trim();
    
    if (!apiKey) {
      alert('Please enter a valid OpenRouteService API key');
      return;
    }
    
    this.orsApiKey = apiKey;
    localStorage.setItem('ors_api_key', apiKey);
    
    this.updateServiceStatus();
    alert('API key saved! You can now get directions.');
    
    this.elements.orsApiKey.value = '';
  }

  quickSearch() {
    const destination = prompt('Quick search - Enter destination:');
    if (destination) {
      this.elements.destinationSearch.value = destination;
      this.searchDestination();
    }
  }

  // Modal management
  closeStopModal() {
    this.elements.stopModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  closeDirectionsModal() {
    this.elements.directionsModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  handleKeyboardShortcuts(e) {
    if (e.key === 'Escape') {
      this.elements.searchSuggestions.style.display = 'none';
      if (!this.elements.stopModal.classList.contains('hidden')) this.closeStopModal();
      if (!this.elements.directionsModal.classList.contains('hidden')) this.closeDirectionsModal();
    }
    
    if (e.ctrlKey || e.metaKey) {
      switch(e.key) {
        case 'l':
          e.preventDefault();
          this.detectLocation();
          break;
        case 'r':
          e.preventDefault();
          this.refreshData();
          break;
        case 'f':
          e.preventDefault();
          this.elements.destinationSearch.focus();
          break;
        case 'm':
          e.preventDefault();
          this.centerOnUserLocation();
          break;
      }
    }
  }
}

// Initialize the application
let busTracker;

document.addEventListener('DOMContentLoaded', function() {
  console.log('🚀 Starting Free Bus Tracker...');
  busTracker = new FreeBusTracker();
  
  // Set global reference for HTML onclick handlers
  window.busTracker = busTracker;
});

console.log('📋 Free Bus Tracker loaded - using 100% free APIs!');
console.log('🗺️ OpenStreetMap tiles - FREE');
console.log('📍 Nominatim geocoding - FREE');
console.log('🚌 Overpass API bus stops - FREE');
console.log('🧭 OpenRouteService directions - FREE tier (2000 req/day)');