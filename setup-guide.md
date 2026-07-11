# Real-Time Bus Tracker Setup Guide

## Quick Start Instructions

### 1. Get Google Maps API Key (FREE)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable these APIs (all FREE for basic usage):
   - **Maps JavaScript API**
   - **Places API** 
   - **Directions API**
   - **Geocoding API**

4. Create API Key:
   - Go to "Credentials" > "Create Credentials" > "API Key"
   - Copy your API key (starts with `AIza...`)

5. Optional: Restrict your API key for security:
   - Add your domain (e.g., `yoursite.com`)
   - Restrict to specific APIs you enabled

### 2. Setup the App

1. Open the Real-Time Bus Tracker app
2. When prompted, paste your Google Maps API Key
3. Click "Save and Continue"
4. Grant location permission when browser asks

### 3. How to Use and what it contain

#### **Real Location Detection**
- Click "Enable Location" button
- Allow browser location access
- Your actual GPS position will show on map
- Location updates automatically every 5 minutes

#### **Find Real Bus Stops**
- App automatically finds nearby bus stops using Google Places API
- Shows actual bus stop names and addresses
- Displays walking distance and time to each stop
- Click markers to see more details

#### **Search for Destinations**
- Type any real address, landmark, or place name
- Uses Google Places Autocomplete for suggestions
- Get real bus routes and timings between locations
- See multiple route options with transfers

#### **Get Real Transit Directions**
- Search from your location to any destination
- Shows actual bus routes available in your area
- Displays real departure times and frequencies
- Includes walking directions to/from stops

## Features That Work with Real Data

### ✅ **Actual Location**
```javascript
navigator.geolocation.getCurrentPosition()
```
- Uses your device's real GPS coordinates
- Shows accuracy circle around your position
- Updates location automatically
- Works on mobile and desktop browsers

### ✅ **Real Bus Stops** 
```javascript
google.maps.places.PlacesService.nearbySearch({
  types: ['transit_station', 'bus_station']
})
```
- Finds actual bus stops near you using Google Places API
- Shows real stop names, addresses, photos
- Displays which routes serve each stop
- Includes user ratings and reviews

### ✅ **Real Transit Routes**
```javascript
google.maps.DirectionsService.route({
  travelMode: google.maps.TravelMode.TRANSIT
})
```
- Gets actual bus routes in your city using Google Transit
- Shows real departure times and frequencies  
- Includes route numbers and operator information
- Displays total travel time and transfers needed

### ✅ **Live Search**
```javascript
google.maps.places.AutocompleteService
```
- Searches real places using Google Places Autocomplete
- Suggests actual addresses, landmarks, businesses
- Works worldwide with local place names
- Provides detailed place information

## Coverage Areas

This app works in cities where Google Maps has transit data, including:

### **Major Indian Cities with Full Transit Data:**
- **Mumbai** - BEST buses, local trains
- **Delhi NCR** - DTC buses, metro integration  
- **Bangalore** - BMTC buses, metro lines
- **Chennai** - MTC buses, suburban trains
- **Hyderabad** - TSRTC buses, metro system
- **Kolkata** - CTC buses, metro network
- **Pune** - PMPML buses
- **Ahmedabad** - BRTS and city buses

### **International Cities:**
- **London** - TfL buses, tubes, rails
- **New York** - MTA buses and subways
- **San Francisco** - Muni and BART
- **Tokyo** - JR and private railways
- **And 18,000+ cities worldwide**

## API Usage Limits (Google Maps)

### **Free Tier (Monthly):**
- **Maps JavaScript API**: 28,500 free map loads
- **Places API**: $200 credit (≈40,000 requests)
- **Directions API**: $200 credit (≈40,000 requests)
- **Geocoding API**: $200 credit (≈40,000 requests)

### **Cost After Free Tier:**
- Maps loads: $7 per 1,000 additional
- Places requests: $17 per 1,000 additional  
- Directions: $5 per 1,000 additional
- Most personal/small business usage stays within free limits

## Troubleshooting

### **Location Not Working:**
- Make sure you clicked "Allow" for location permission
- Check if location services are enabled on your device
- Try refreshing the page and granting permission again
- Some browsers require HTTPS for location access

### **No Transit Data:**
- Google Transit coverage varies by city
- Try major cities listed above for best results
- Some smaller cities may have limited or no transit data
- Search will still work for driving/walking directions

### **API Errors:**
- Check your API key is entered correctly
- Ensure required APIs are enabled in Google Cloud Console
- Verify API key restrictions aren't blocking requests
- Check browser console for detailed error messages

### **Search Not Working:**
- Make sure Places API is enabled
- Try typing full addresses or landmark names
- Check spelling and try alternative names
- Some locations may not be in Google's database

## Privacy & Security

- **Location data** stays in your browser, not sent to third parties
- **API key** stored locally in browser storage
- **Google APIs** follow Google's privacy policies
- **No personal data** collected by this app

## Technical Notes

- Uses **Google Maps JavaScript API v3**
- Implements **HTML5 Geolocation API** for real location
- **Responsive design** works on mobile and desktop
- **Progressive Web App** features for offline capability
- **Error handling** for API failures and network issues

## Need Help?

1. **API Setup Issues**: Check Google Cloud Console documentation
2. **Location Problems**: Ensure HTTPS and browser permissions
3. **Transit Coverage**: Verify your city has Google Transit data
4. **Performance**: API calls are optimized to minimize usage

The app is designed to work exactly like Google Maps transit features but with a focused bus-tracking interface!
