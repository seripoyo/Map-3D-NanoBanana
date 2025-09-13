import React, { useState, useRef, useCallback, useEffect } from 'react';
import { MapPin } from 'lucide-react';
import { Location, Place } from '../types';

interface MapSearchProps {
  onLocationSelect: (location: Location) => void;
}

export function MapSearch({ onLocationSelect }: MapSearchProps) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const autocompleteServiceRef = useRef<google.maps.places.AutocompleteService | null>(null);
  const placesServiceRef = useRef<google.maps.places.PlacesService | null>(null);
  const geocoderRef = useRef<google.maps.Geocoder | null>(null);

  useEffect(() => {
    // Initialize Google Maps services when API is loaded
    const initializeServices = () => {
      console.log('🗺️ Initializing Google Maps services...');
      if (window.google && window.google.maps) {
        try {
          // Test API access first with a simple geocoder instance
          const testGeocoder = new window.google.maps.Geocoder();
          
          autocompleteServiceRef.current = new window.google.maps.places.AutocompleteService();
          placesServiceRef.current = new window.google.maps.places.PlacesService(
            document.createElement('div')
          );
          geocoderRef.current = testGeocoder;
          
          console.log('✅ Google Maps services initialized successfully');
          
          // Optional: Test API access with a simple request
          testGeocoder.geocode(
            { address: 'Tokyo, Japan' },
            (results, status) => {
              if (status === google.maps.GeocoderStatus.REQUEST_DENIED) {
                console.error('🔐 Google Maps API Key Issue Detected:', {
                  status: status,
                  message: 'API key is invalid or has insufficient permissions',
                  recommendations: [
                    'Verify API key in Google Cloud Console',
                    'Enable Geocoding API for this project',
                    'Check domain/IP restrictions on API key',
                    'Ensure billing is enabled',
                    'Check API usage quotas'
                  ]
                });
              } else if (status === google.maps.GeocoderStatus.OK) {
                console.log('✅ Google Maps API key validation successful');
              } else {
                console.warn('⚠️ Google Maps API test returned:', status);
              }
            }
          );
          
        } catch (error) {
          console.error('❌ Failed to initialize Google Maps services:', error);
        }
      } else {
        console.error('❌ Google Maps API not available');
      }
    };

    if (window.google) {
      console.log('✅ Google Maps API already loaded');
      initializeServices();
    } else {
      console.log('⏳ Waiting for Google Maps API to load...');
      // Wait for Google Maps to load
      const checkGoogle = setInterval(() => {
        if (window.google) {
          console.log('✅ Google Maps API loaded');
          initializeServices();
          clearInterval(checkGoogle);
        }
      }, 100);

      return () => clearInterval(checkGoogle);
    }
  }, []);

  // Fallback static data for popular Japanese locations
  const popularPlaces = [
    { name: '東京タワー', address: '東京都港区芝公園4丁目2-8', lat: 35.6586, lng: 139.7454 },
    { name: '東京スカイツリー', address: '東京都墨田区押上1丁目1-2', lat: 35.7101, lng: 139.8107 },
    { name: '浅草寺', address: '東京都台東区浅草2丁目3-1', lat: 35.7148, lng: 139.7967 },
    { name: '渋谷スクランブル交差点', address: '東京都渋谷区道玄坂2丁目', lat: 35.6594, lng: 139.7006 },
    { name: '新宿駅', address: '東京都新宿区新宿3丁目', lat: 35.6896, lng: 139.7006 },
  ];

  const searchPlaces = useCallback(async (searchQuery: string) => {
    console.log('🔍 searchPlaces called with query:', searchQuery);
    
    if (!searchQuery.trim()) {
      console.log('❌ Empty search query, clearing suggestions');
      setSuggestions([]);
      return;
    }

    setIsSearching(true);
    
    try {
      // First try static data fallback for reliable suggestions
      const query = searchQuery.toLowerCase();
      const staticMatches = popularPlaces
        .filter(place => 
          place.name.toLowerCase().includes(query) || 
          place.address.toLowerCase().includes(query)
        )
        .slice(0, 5)
        .map((place, index) => ({
          place_id: `static_${index}_${Date.now()}`,
          description: `${place.name}, ${place.address}`,
          geometry: {
            location: {
              lat: place.lat,
              lng: place.lng,
            }
          }
        }));

      if (staticMatches.length > 0) {
        console.log('✅ Found static matches:', staticMatches);
        setSuggestions(staticMatches);
        setIsSearching(false);
        return;
      }

      // Try Geocoding API as fallback if Places API is not available
      if (geocoderRef.current) {
        console.log('🗺️ Trying Geocoding API as fallback...');
        geocoderRef.current.geocode(
          { address: searchQuery },
          (results, status) => {
            console.log('🗺️ Geocoding API response:', { status, results });
            
            if (status === google.maps.GeocoderStatus.OK && results) {
              const places: Place[] = results.slice(0, 5).map((result, index) => ({
                place_id: `geocode_${index}_${Date.now()}`,
                description: result.formatted_address || '',
                geometry: {
                  location: {
                    lat: result.geometry.location.lat(),
                    lng: result.geometry.location.lng(),
                  }
                }
              }));
              console.log('✅ Generated geocoding suggestions:', places);
              setSuggestions(places);
            } else {
              console.error('❌ Geocoding API error:', status);
              
              // Handle REQUEST_DENIED error specifically
              if (status === google.maps.GeocoderStatus.REQUEST_DENIED) {
                console.error('🔐 Google Maps API Key Error - REQUEST_DENIED:', {
                  error: 'API key is invalid, missing, or has insufficient permissions',
                  commonCauses: [
                    'Invalid API key',
                    'API key not enabled for Geocoding API',
                    'Billing not enabled on Google Cloud project',
                    'Domain restrictions preventing access',
                    'IP restrictions blocking current location',
                    'API usage quota exceeded'
                  ],
                  solution: 'Check Google Cloud Console for API key configuration and billing'
                });
              }
              
              // Use static fallback when API fails
              console.log('🔄 Falling back to static location data...');
              const staticMatches = popularPlaces
                .filter(place => 
                  place.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                  place.address.toLowerCase().includes(searchQuery.toLowerCase())
                )
                .slice(0, 3)
                .map((place, index) => ({
                  place_id: `static_fallback_${index}_${Date.now()}`,
                  description: `${place.name}, ${place.address}`,
                  geometry: {
                    location: {
                      lat: place.lat,
                      lng: place.lng,
                    }
                  }
                }));
              
              if (staticMatches.length > 0) {
                console.log('✅ Using static fallback data:', staticMatches);
                setSuggestions(staticMatches);
              } else {
                // Provide default Tokyo locations if no matches
                const defaultSuggestions = popularPlaces.slice(0, 3).map((place, index) => ({
                  place_id: `default_${index}_${Date.now()}`,
                  description: `${place.name}, ${place.address}`,
                  geometry: {
                    location: {
                      lat: place.lat,
                      lng: place.lng,
                    }
                  }
                }));
                console.log('✅ Using default location suggestions:', defaultSuggestions);
                setSuggestions(defaultSuggestions);
              }
            }
            setIsSearching(false);
          }
        );
        return;
      }

      // If both APIs fail, provide a helpful message
      console.error('❌ No search methods available');
      setSuggestions([]);
      setIsSearching(false);
      
    } catch (error) {
      console.error('❌ Search error:', error);
      setIsSearching(false);
      setSuggestions([]);
    }
  }, []);

  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    setShowSuggestions(true);
    
    // Clear previous timeout
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    // Debounce search - start searching immediately if there's input
    if (value.trim()) {
      debounceTimeoutRef.current = setTimeout(() => {
        searchPlaces(value);
      }, 300);
    } else {
      setSuggestions([]);
      setIsSearching(false);
    }
  };

  const handlePlaceSelect = useCallback((place: Place) => {
    console.log('📍 Place selected:', place);
    
    // Check if this is a place with coordinates already available
    if (place.geometry?.location?.lat && place.geometry?.location?.lng) {
      const location: Location = {
        lat: place.geometry.location.lat,
        lng: place.geometry.location.lng,
        address: place.description,
      };
      
      setQuery(location.address);
      setShowSuggestions(false);
      setSuggestions([]);
      onLocationSelect(location);
      
      console.log('✅ Direct location selected:', location);
      return;
    }

    // Fallback: use geocoding for address lookup
    handleGeocodeSearch(place.description);
  }, [onLocationSelect]);

  const handleGeocodeSearch = useCallback((address: string) => {
    if (!geocoderRef.current) {
      // Final fallback: use default Tokyo coordinates
      const fallbackLocation: Location = {
        lat: 35.6762,
        lng: 139.6503,
        address: address,
      };
      
      setQuery(fallbackLocation.address);
      setShowSuggestions(false);
      setSuggestions([]);
      onLocationSelect(fallbackLocation);
      
      console.log('📍 Final fallback location selected:', fallbackLocation);
      return;
    }

    setIsSearching(true);
    
    geocoderRef.current.geocode(
      { address: address },
      (results, status) => {
        if (status === google.maps.GeocoderStatus.OK && results && results.length > 0) {
          const result = results[0];
          const location: Location = {
            lat: result.geometry.location.lat(),
            lng: result.geometry.location.lng(),
            address: result.formatted_address || address,
          };
          
          setQuery(location.address);
          setShowSuggestions(false);
          setSuggestions([]);
          onLocationSelect(location);
          
          console.log('✅ Geocoded location selected:', location);
        } else {
          console.error('❌ Geocoding failed:', status);
          
          // Enhanced error handling for REQUEST_DENIED
          if (status === google.maps.GeocoderStatus.REQUEST_DENIED) {
            console.error('🔐 Google Maps API Key Error - REQUEST_DENIED in geocode search:', {
              error: 'API key is invalid, missing, or has insufficient permissions',
              address: address,
              suggestion: 'Check Google Cloud Console for API key configuration',
              fallbackAction: 'Using Tokyo coordinates as fallback'
            });
          }
          
          // Enhanced fallback location selection
          const bestFallback = popularPlaces.find(place => 
            place.name.toLowerCase().includes(address.toLowerCase()) ||
            place.address.toLowerCase().includes(address.toLowerCase())
          ) || popularPlaces[0]; // Default to first popular place (Tokyo Tower)
          
          const fallbackLocation: Location = {
            lat: bestFallback.lat,
            lng: bestFallback.lng,
            address: address, // Keep user's original address but use known coordinates
          };
          
          setQuery(fallbackLocation.address);
          setShowSuggestions(false);
          setSuggestions([]);
          onLocationSelect(fallbackLocation);
          
          console.log('📍 Enhanced fallback location selected:', {
            userAddress: address,
            fallbackCoordinates: { lat: bestFallback.lat, lng: bestFallback.lng },
            fallbackPlace: bestFallback.name
          });
        }
        setIsSearching(false);
      }
    );
  }, [onLocationSelect]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  return (
    <div className="search-form-container relative">
      <form className="search-form-1" onSubmit={(e) => e.preventDefault()}>
        <label>
          <input
            type="text"
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => setShowSuggestions(true)}
            placeholder="Please enter the building name, address, coordinates, etc."
          />
        </label>
        <button
          type="submit"
          aria-label="検索"
          onClick={() => {
            if (query.trim()) {
              searchPlaces(query);
              setShowSuggestions(true);
            }
          }}
          disabled={isSearching}
        />
      </form>

      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg">
          {suggestions.slice(0, 5).map((p) => (
            <button
              key={p.place_id}
              onClick={() => handlePlaceSelect(p)}
              className="w-full text-left px-4 py-3 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none border-b border-gray-100 last:border-b-0 transition-colors"
            >
              <div className="flex items-center space-x-3">
                <MapPin className="h-4 w-4 text-gray-500 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 truncate">
                    {p.description.split(',')[0]}
                  </div>
                  <div className="text-xs text-gray-500 truncate">
                    {p.description.split(',').slice(1).join(',').trim()}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="absolute z-10 mt-1 w-full bg-red-50 border border-red-200 rounded-lg shadow-lg p-3">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      )}

      {showSuggestions && <div className="fixed inset-0 z-0" onClick={() => setShowSuggestions(false)} />}
    </div>
  );
}