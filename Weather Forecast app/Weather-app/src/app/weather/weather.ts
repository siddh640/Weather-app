import { Component, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { NgIf, NgClass, NgFor, DecimalPipe, TitleCasePipe, SlicePipe, DatePipe } from '@angular/common';
import { WeatherService, OpenWeatherResponse, ForecastResponse } from '../weather';

@Component({
  selector: 'app-weather',
  standalone: true,
  imports: [FormsModule, NgIf, NgClass, NgFor, DecimalPipe, TitleCasePipe, SlicePipe, DatePipe],
  templateUrl: './weather.html',
  styleUrls: ['./weather.css']
})
export class Weather implements OnDestroy {
  @ViewChild('weatherCard') weatherCard?: ElementRef;
  
  protected weather: OpenWeatherResponse | null = null;
  protected city: string = '';
  protected loading: boolean = false;
  protected error: string = '';
  protected currentLocationWeather: OpenWeatherResponse | null = null;
  protected locationPermissionDenied: boolean = false;
  protected forecast: ForecastResponse | null = null;
  protected showForecast: boolean = false;
  protected forecastLoading: boolean = false;
  protected showingCurrentLocation: boolean = true;
  protected locationWatchId: number | null = null;
  protected isTrackingLocation: boolean = false;
  protected lastLocationUpdate: Date | null = null;
  protected locationUpdateCount: number = 0;
  protected popularCities: string[] = [
    // All Indian States and Major Cities
    'Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Kolkata', 'Hyderabad', 'Pune', 'Jaipur', 
    'Ahmedabad', 'Goa', 'Kochi', 'Agra', 'Varanasi', 'Udaipur', 'Jodhpur', 'Manali', 
    'Shimla', 'Darjeeling', 'Kerala', 'Rajasthan', 'Gujarat', 'Maharashtra', 'Karnataka', 
    'Tamil Nadu', 'West Bengal', 'Telangana', 'Andhra Pradesh', 'Uttar Pradesh', 'Bihar', 
    'Madhya Pradesh', 'Rajasthan', 'Odisha', 'Assam', 'Jharkhand', 'Chhattisgarh', 'Haryana', 
    'Punjab', 'Himachal Pradesh', 'Uttarakhand', 'Jammu and Kashmir', 'Ladakh', 'Sikkim', 
    'Arunachal Pradesh', 'Nagaland', 'Manipur', 'Mizoram', 'Tripura', 'Meghalaya', 'Goa', 
    'Kerala', 'Tamil Nadu', 'Karnataka', 'Andhra Pradesh', 'Telangana', 'Maharashtra', 
    'Gujarat', 'Rajasthan', 'Madhya Pradesh', 'Uttar Pradesh', 'Bihar', 'West Bengal', 
    'Odisha', 'Chhattisgarh', 'Jharkhand', 'Haryana', 'Punjab', 'Himachal Pradesh', 
    'Uttarakhand', 'Delhi', 'Chandigarh', 'Puducherry', 'Lakshadweep', 'Andaman and Nicobar',
    
    // Europe (Major Cities & Tourist Destinations)
    'London', 'Paris', 'Rome', 'Barcelona', 'Amsterdam', 'Berlin', 'Vienna', 'Prague', 
    'Budapest', 'Florence', 'Venice', 'Madrid', 'Lisbon', 'Dublin', 'Edinburgh', 'Stockholm', 
    'Copenhagen', 'Oslo', 'Helsinki', 'Zurich', 'Geneva', 'Brussels', 'Athens', 'Santorini',
    
    // Asia (Excluding Pakistan)
    'Tokyo', 'Seoul', 'Bangkok', 'Singapore', 'Hong Kong', 'Taipei', 'Manila', 'Jakarta', 
    'Kuala Lumpur', 'Ho Chi Minh City', 'Hanoi', 'Phnom Penh', 'Vientiane', 'Yangon', 
    'Dhaka', 'Colombo', 'Kathmandu', 'Thimphu', 'Male',
    
    // North America
    'New York', 'Los Angeles', 'Chicago', 'San Francisco', 'Las Vegas', 'Miami', 'Seattle', 
    'Boston', 'Washington DC', 'Toronto', 'Vancouver', 'Montreal', 'Quebec City', 'Calgary',
    
    // South America
    'São Paulo', 'Rio de Janeiro', 'Buenos Aires', 'Lima', 'Bogotá', 'Santiago', 'Caracas', 
    'Montevideo', 'La Paz', 'Quito', 'Cusco', 'Cartagena',
    
    // Africa
    'Cairo', 'Cape Town', 'Johannesburg', 'Marrakech', 'Casablanca', 'Nairobi', 'Lagos', 
    'Accra', 'Tunis', 'Algiers', 'Addis Ababa', 'Kigali',
    
    // Oceania
    'Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide', 'Auckland', 'Wellington', 
    'Christchurch', 'Suva', 'Noumea',
    
    // Middle East
    'Dubai', 'Abu Dhabi', 'Tel Aviv', 'Jerusalem', 'Amman', 'Beirut', 'Istanbul', 'Ankara',
    
    // Central Asia
    'Almaty', 'Tashkent', 'Bishkek', 'Dushanbe', 'Ashgabat'
  ];

  constructor(private weatherService: WeatherService) {
    this.getCurrentLocationWeather();
    this.startRealTimeLocationTracking();
  }

  ngOnDestroy() {
    // Clean up location tracking when component is destroyed
    this.stopLocationTracking();
  }

  onSubmit(form: NgForm) {
    if (!this.city.trim()) return;
    
    this.loading = true;
    this.error = '';
    this.weather = null;
    this.showingCurrentLocation = false;
    this.showForecast = false;
    this.forecast = null;
    
    console.log('Searching for city:', this.city.trim());
    
    this.weatherService.getWeather(this.city.trim()).subscribe({
      next: (data: OpenWeatherResponse) => {
        console.log('Weather data received:', data);
        this.weather = data;
        this.loading = false;
        this.city = ''; // Clear search after successful search
        
        // Scroll to weather card after a short delay to ensure rendering
        setTimeout(() => this.scrollToWeatherCard(), 300);
      },
      error: (error: Error) => {
        console.error('Weather API error:', error);
        this.error = error.message;
        this.loading = false;
      }
    });
  }

  searchCity(cityName: string) {
    this.city = cityName;
    this.onSubmit({} as NgForm);
  }

  get filteredCities(): string[] {
    if (!this.city || this.city.length < 2) return [];
    
    return this.popularCities
      .filter(city => 
        city.toLowerCase().includes(this.city.toLowerCase())
      )
      .slice(0, 10); // Show max 10 suggestions
  }

  getCurrentLocationWeather() {
    if (!navigator.geolocation) {
      this.locationPermissionDenied = true;
      return;
    }

    // Use high accuracy geolocation options
    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000 // 5 minutes cache
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        const accuracy = position.coords.accuracy;
        
        console.log('Location coordinates:', { lat, lon, accuracy });
        
        // Only proceed if accuracy is reasonable (less than 1000m)
        if (accuracy > 1000) {
          console.warn('Location accuracy is poor:', accuracy, 'meters');
        }
        
        this.weatherService.getWeatherByCoordinates(lat, lon).subscribe({
          next: (data: OpenWeatherResponse) => {
            console.log('Weather data received for coordinates:', data);
            this.currentLocationWeather = data;
            // Set current location as default weather display only on initial load
            if (!this.weather && this.showingCurrentLocation) {
              this.weather = data;
            }
          },
          error: (error: Error) => {
            console.error('Error getting current location weather:', error);
            this.error = 'Unable to fetch weather for your location. Please try searching for a city manually.';
          }
        });
      },
      (error) => {
        console.error('Geolocation error:', error);
        let errorMessage = 'Unable to get your location. ';
        
        switch(error.code) {
          case error.PERMISSION_DENIED:
            errorMessage += 'Location access was denied. Please allow location access and try again.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage += 'Location information is unavailable. Please check your GPS/network connection.';
            break;
          case error.TIMEOUT:
            errorMessage += 'Location request timed out. Please try again.';
            break;
          default:
            errorMessage += 'An unknown error occurred while retrieving location.';
            break;
        }
        
        this.locationPermissionDenied = true;
        this.error = errorMessage;
      },
      options
    );
  }

  requestLocationPermission() {
    this.getCurrentLocationWeather();
  }

  showCurrentLocationWeather() {
    if (this.currentLocationWeather) {
      this.weather = this.currentLocationWeather;
      this.showingCurrentLocation = true;
      this.showForecast = false;
      this.forecast = null;
      this.error = '';
    } else {
      this.getCurrentLocationWeather();
    }
  }

  getAccurateLocation() {
    if (!navigator.geolocation) {
      this.locationPermissionDenied = true;
      return;
    }

    // Use watchPosition for better accuracy (updates over time)
    const options = {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0 // Don't use cached location
    };

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        const accuracy = position.coords.accuracy;
        
        console.log('Accurate location coordinates:', { lat, lon, accuracy });
        
        // Stop watching once we get accurate location
        navigator.geolocation.clearWatch(watchId);
        
        this.weatherService.getWeatherByCoordinates(lat, lon).subscribe({
          next: (data: OpenWeatherResponse) => {
            console.log('Accurate weather data received:', data);
            this.currentLocationWeather = data;
            if (!this.weather) {
              this.weather = data;
            }
          },
          error: (error: Error) => {
            console.error('Error getting weather for accurate location:', error);
            this.error = 'Unable to fetch weather for your location.';
          }
        });
      },
      (error) => {
        navigator.geolocation.clearWatch(watchId);
        console.error('Accurate geolocation error:', error);
        this.error = 'Unable to get accurate location. Please try searching for a city manually.';
      },
      options
    );

    // Fallback timeout
    setTimeout(() => {
      navigator.geolocation.clearWatch(watchId);
    }, 15000);
  }

  getLocationByIP() {
    console.log('Getting location by IP as fallback...');
    this.weatherService.getWeatherByIP().subscribe({
      next: (data: OpenWeatherResponse) => {
        console.log('IP-based weather data received:', data);
        this.currentLocationWeather = data;
        if (!this.weather) {
          this.weather = data;
        }
      },
      error: (error: Error) => {
        console.error('Error getting IP-based weather:', error);
        this.error = 'Unable to get location. Please search for a city manually.';
      }
    });
  }

  getForecastForCity(city: string) {
    this.forecastLoading = true;
    this.weatherService.getForecast(city).subscribe({
      next: (data: ForecastResponse) => {
        console.log('Forecast data received:', data);
        this.forecast = data;
        this.showForecast = true;
        this.forecastLoading = false;
      },
      error: (error: Error) => {
        console.error('Error getting forecast:', error);
        this.error = 'Unable to get forecast. Please try again.';
        this.forecastLoading = false;
      }
    });
  }

  getForecastForCurrentLocation() {
    if (this.currentLocationWeather) {
      this.getForecastForCity(this.currentLocationWeather.name);
    }
  }

  toggleForecast() {
    this.showForecast = !this.showForecast;
    if (this.showForecast && !this.forecast) {
      if (this.weather) {
        this.getForecastForCity(this.weather.name);
      } else if (this.currentLocationWeather) {
        this.getForecastForCity(this.currentLocationWeather.name);
      }
    }
  }

  getWeatherIcon(weatherMain: string): string {
    switch (weatherMain.toLowerCase()) {
      case 'rain':
      case 'drizzle':
      case 'thunderstorm':
        return '🌧️';
      case 'clear':
        return '☀️';
      case 'clouds':
        return '☁️';
      case 'snow':
        return '❄️';
      case 'mist':
      case 'fog':
      case 'haze':
        return '🌫️';
      case 'wind':
        return '💨';
      default:
        return '🌤️';
    }
  }

  willItRain(): boolean {
    if (!this.forecast) return false;
    
    // Check next 5 days for rain
    const next5Days = this.forecast.list.slice(0, 40); // 5 days * 8 forecasts per day
    return next5Days.some(forecast => 
      forecast.weather[0].main.toLowerCase().includes('rain') ||
      forecast.weather[0].main.toLowerCase().includes('drizzle') ||
      forecast.weather[0].main.toLowerCase().includes('thunder')
    );
  }

  getRainProbability(): number {
    if (!this.forecast) return 0;
    
    const next5Days = this.forecast.list.slice(0, 40);
    const rainyForecasts = next5Days.filter(forecast => 
      forecast.weather[0].main.toLowerCase().includes('rain') ||
      forecast.weather[0].main.toLowerCase().includes('drizzle') ||
      forecast.weather[0].main.toLowerCase().includes('thunder')
    );
    
    return Math.round((rainyForecasts.length / next5Days.length) * 100);
  }

  protected getBackgroundClass(): string {
    if (!this.weather) return 'bg-default';
    const main = this.weather.weather?.[0]?.main?.toLowerCase() || '';
    const description = this.weather.weather?.[0]?.description?.toLowerCase() || '';
    
    // Clear and sunny conditions
    if (main.includes('clear') || description.includes('clear')) return 'bg-sunny';
    
    // Cloudy conditions
    if (main.includes('cloud') || description.includes('cloud')) return 'bg-cloudy';
    
    // Rainy conditions
    if (main.includes('rain') || main.includes('drizzle') || main.includes('thunder') || 
        description.includes('rain') || description.includes('drizzle') || description.includes('thunder')) {
      return 'bg-rainy';
    }
    
    // Snowy conditions
    if (main.includes('snow') || description.includes('snow')) return 'bg-snow';
    
    // Mist, fog, haze
    if (main.includes('mist') || main.includes('fog') || main.includes('haze') || 
        description.includes('mist') || description.includes('fog') || description.includes('haze')) {
      return 'bg-cloudy';
    }
    
    // Default for other conditions
    return 'bg-default';
  }

  getLocalTime(timezoneOffset: number): string {
    // timezoneOffset is in seconds from UTC
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const localTime = new Date(utc + (timezoneOffset * 1000));
    
    return localTime.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }

  getLocalDate(timezoneOffset: number): string {
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const localTime = new Date(utc + (timezoneOffset * 1000));
    
    return localTime.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  // Real-time Location Tracking
  startRealTimeLocationTracking() {
    if (!navigator.geolocation) {
      console.log('Geolocation not supported');
      return;
    }

    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0 // Always get fresh location
    };

    // Use watchPosition for continuous tracking
    this.locationWatchId = navigator.geolocation.watchPosition(
      (position) => {
        this.isTrackingLocation = true;
        this.lastLocationUpdate = new Date();
        this.locationUpdateCount++;
        
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        const accuracy = position.coords.accuracy;
        
        console.log(`🔄 Location Update #${this.locationUpdateCount}:`, { 
          lat, 
          lon, 
          accuracy: `${accuracy}m`,
          time: this.lastLocationUpdate.toLocaleTimeString()
        });
        
        // Update weather data if showing current location
        this.weatherService.getWeatherByCoordinates(lat, lon).subscribe({
          next: (data: OpenWeatherResponse) => {
            const previousCity = this.currentLocationWeather?.name;
            this.currentLocationWeather = data;
            
            // Auto-update weather display if showing current location
            if (this.showingCurrentLocation) {
              this.weather = data;
              
              // Log if location changed significantly
              if (previousCity && previousCity !== data.name) {
                console.log(`📍 Location changed from ${previousCity} to ${data.name}`);
              }
            }
          },
          error: (error: Error) => {
            console.error('Error updating location weather:', error);
          }
        });
      },
      (error) => {
        console.error('Real-time location tracking error:', error);
        this.isTrackingLocation = false;
      },
      options
    );

    console.log('✅ Real-time location tracking started');
  }

  stopLocationTracking() {
    if (this.locationWatchId !== null) {
      navigator.geolocation.clearWatch(this.locationWatchId);
      this.locationWatchId = null;
      this.isTrackingLocation = false;
      console.log('⏸️ Location tracking stopped');
    }
  }

  toggleLocationTracking() {
    if (this.isTrackingLocation) {
      this.stopLocationTracking();
    } else {
      this.startRealTimeLocationTracking();
    }
  }

  // Get forecast time in local timezone
  getForecastLocalTime(dt: number, timezoneOffset: number): string {
    const date = new Date(dt * 1000);
    const utc = date.getTime();
    const localTime = new Date(utc + (timezoneOffset * 1000));
    
    return localTime.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }

  getForecastLocalDate(dt: number, timezoneOffset: number): string {
    const date = new Date(dt * 1000);
    const utc = date.getTime();
    const localTime = new Date(utc + (timezoneOffset * 1000));
    
    return localTime.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  }

  // Get formatted last update time
  getLastUpdateTime(): string {
    if (!this.lastLocationUpdate) return 'Never';
    
    const now = new Date();
    const diff = now.getTime() - this.lastLocationUpdate.getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    
    if (seconds < 60) {
      return `${seconds} seconds ago`;
    } else if (minutes < 60) {
      return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    } else {
      return this.lastLocationUpdate.toLocaleTimeString();
    }
  }

  // Smooth scroll to weather card
  scrollToWeatherCard() {
    if (this.weatherCard) {
      this.weatherCard.nativeElement.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
        inline: 'nearest'
      });
    }
  }
}
