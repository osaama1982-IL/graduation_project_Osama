require('dotenv').config({ path: __dirname + '/.env' });

const express = require("express");
const cors = require("cors");
const path = require("path");
const authRoutes = require("./routes/auth");
const loginRouter = require('./routes/login');
const authSessionRoutes = require('./routes/auth-session');
const weatherNewsRoutes = require('./routes/weatherNews');
const germanCities = require('./germanCities');

const app = express();
const PORT = process.env.PORT || 5000;

// CORS setup
const corsOptions = {
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    process.env.FRONTEND_URL
  ].filter(Boolean),
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));

// Basic security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// Debug middleware
app.use('/api', (req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`, {
    body: req.body,
    headers: req.headers
  });
  next();
});

// Routes
app.use("/api/auth", authRoutes);
app.use('/api', loginRouter);
app.use('/api/auth', authSessionRoutes);
// Weather-related routes (news, alerts, etc.)
app.use('/api/weather', weatherNewsRoutes);

// Serve static files
const frontendPath = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendPath));

// In development, proxy non-API requests to the Vite dev server so frontend and backend appear on the same port.
if (process.env.NODE_ENV !== 'production') {
  try {
    const { createProxyMiddleware } = require('http-proxy-middleware');
    const viteDevUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';

    // Proxy any request that is not under /api to Vite (includes HMR websocket)
    app.use((req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      return createProxyMiddleware({ target: viteDevUrl, changeOrigin: true, ws: true, logLevel: 'warn' })(req, res, next);
    });
  } catch (err) {
    console.warn('Dev proxy not configured (http-proxy-middleware missing):', err.message);
  }
}

app.get("/api/weather", async (req, res) => {
  try {
    const city = req.query.city || 'Berlin';
    const apiKey = process.env.OPENWEATHER_API_KEY || 'b6907d289e10d714a6e88b30761fae22';
    
    if (!apiKey || apiKey === 'your_openweather_api_key_here') {
      // Fallback data if no API key
      return res.json({
        city: city,
        country: 'Unknown',
        temperature: 18,
        condition: 'Cloudy',
        description: 'partly cloudy',
        humidity: 65,
        windSpeed: 5,
        pressure: 1013,
        icon: '02d',
        updatedAt: new Date().toISOString(),
        fallback: true
      });
    }

    // Real weather API call
    const axios = require('axios');
    const response = await axios.get(`https://api.openweathermap.org/data/2.5/weather`, {
      params: {
        q: city,
        appid: apiKey,
        units: 'metric'
      }
    });

    const weatherData = {
      city: response.data.name,
      country: response.data.sys.country,
      temperature: Math.round(response.data.main.temp),
      condition: response.data.weather[0].main,
      description: response.data.weather[0].description,
      humidity: response.data.main.humidity,
      windSpeed: response.data.wind.speed,
      pressure: response.data.main.pressure,
      icon: response.data.weather[0].icon,
      updatedAt: new Date().toISOString(),
      real: true
    };
    
    console.log(`Real weather for ${city}:`, weatherData);
    res.json(weatherData);
  } catch (error) {
    console.error('Weather API error:', error.message);
    // Fallback on error
    res.json({
      city: req.query.city || 'Berlin',
      country: 'Unknown',
      temperature: 20,
      condition: 'Clear',
      description: 'clear sky',
      humidity: 60,
      windSpeed: 3,
      pressure: 1015,
      icon: '01d',
      updatedAt: new Date().toISOString(),
      fallback: true,
      error: error.message
    });
  }
});

app.get("/api/weather/forecast", async (req, res) => {
  try {
    const city = req.query.city || 'Berlin';
    const apiKey = process.env.OPENWEATHER_API_KEY || 'b6907d289e10d714a6e88b30761fae22';
    
    if (!apiKey || apiKey === 'your_openweather_api_key_here') {
      // Fallback data if no API key
      return res.json({
        city: city,
        country: 'Unknown',
        forecasts: [
          { date: '2025-10-24', dayName: 'Today', minTemp: 18, maxTemp: 24, condition: 'Sunny', icon: '01d' },
          { date: '2025-10-25', dayName: 'Tomorrow', minTemp: 15, maxTemp: 25, condition: 'Cloudy', icon: '02d' },
          { date: '2025-10-26', dayName: 'Saturday', minTemp: 16, maxTemp: 28, condition: 'Rainy', icon: '10d' },
          { date: '2025-10-27', dayName: 'Sunday', minTemp: 19, maxTemp: 26, condition: 'Clear', icon: '01d' },
          { date: '2025-10-28', dayName: 'Monday', minTemp: 17, maxTemp: 24, condition: 'Partly Cloudy', icon: '03d' }
        ],
        fallback: true
      });
    }

    // Real forecast API call
    const axios = require('axios');
    const response = await axios.get(`https://api.openweathermap.org/data/2.5/forecast`, {
      params: {
        q: city,
        appid: apiKey,
        units: 'metric'
      }
    });

    // Group forecasts by day (API returns 5-day forecast with 3-hour intervals)
    const dailyForecasts = [];
    const groupedByDate = {};

    response.data.list.forEach(item => {
      const date = item.dt_txt.split(' ')[0];
      if (!groupedByDate[date]) {
        groupedByDate[date] = [];
      }
      groupedByDate[date].push(item);
    });

    Object.keys(groupedByDate).slice(0, 7).forEach((date, index) => {
      const dayData = groupedByDate[date];
      const temps = dayData.map(d => d.main.temp);
      const minTemp = Math.round(Math.min(...temps));
      const maxTemp = Math.round(Math.max(...temps));
      
      // Get most common weather condition for the day
      const conditions = dayData.map(d => d.weather[0]);
      const mainCondition = conditions[Math.floor(conditions.length / 2)];
      
      const dayNames = ['Today', 'Tomorrow', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday'];
      
      dailyForecasts.push({
        date: date,
        dayName: dayNames[index] || new Date(date).toLocaleDateString('en', { weekday: 'long' }),
        minTemp: minTemp,
        maxTemp: maxTemp,
        avgTemp: Math.round((minTemp + maxTemp) / 2),
        condition: mainCondition.main,
        description: mainCondition.description,
        humidity: dayData[0].main.humidity,
        windSpeed: dayData[0].wind.speed,
        icon: mainCondition.icon
      });
    });

    const forecastData = {
      city: response.data.city.name,
      country: response.data.city.country,
      forecasts: dailyForecasts,
      real: true
    };
    
    console.log(`Real forecast for ${city}:`, forecastData);
    res.json(forecastData);
  } catch (error) {
    console.error('Forecast API error:', error.message);
    // Fallback on error
    res.json({
      city: req.query.city || 'Berlin',
      country: 'Unknown',
      forecasts: [
        { date: '2025-10-24', dayName: 'Today', minTemp: 18, maxTemp: 24, condition: 'Sunny', icon: '01d' },
        { date: '2025-10-25', dayName: 'Tomorrow', minTemp: 15, maxTemp: 25, condition: 'Cloudy', icon: '02d' },
        { date: '2025-10-26', dayName: 'Saturday', minTemp: 16, maxTemp: 28, condition: 'Rainy', icon: '10d' }
      ],
      fallback: true,
      error: error.message
    });
  }
});

// German Cities Endpoints
app.get("/api/cities/german", (req, res) => {
  try {
    const allCities = germanCities.getAllGermanCities();
    res.json({
      cities: allCities,
      count: allCities.length,
      country: 'Germany'
    });
  } catch (error) {
    console.error('German cities API error:', error);
    res.status(500).json({ error: 'Failed to fetch German cities' });
  }
});

app.get("/api/cities/german/major", (req, res) => {
  try {
    const majorCities = germanCities.getMajorGermanCities();
    res.json({
      cities: majorCities,
      count: majorCities.length,
      country: 'Germany',
      type: 'major'
    });
  } catch (error) {
    console.error('Major German cities API error:', error);
    res.status(500).json({ error: 'Failed to fetch major German cities' });
  }
});

app.get("/api/cities/german/states", (req, res) => {
  try {
    const states = germanCities.getGermanStates();
    res.json({
      states: states,
      count: states.length,
      country: 'Germany'
    });
  } catch (error) {
    console.error('German states API error:', error);
    res.status(500).json({ error: 'Failed to fetch German states' });
  }
});

app.get("/api/cities/german/state/:state", (req, res) => {
  try {
    const state = req.params.state;
    const cities = germanCities.getCitiesByState(state);
    res.json({
      state: state,
      cities: cities,
      count: cities.length,
      country: 'Germany'
    });
  } catch (error) {
    console.error('Cities by state API error:', error);
    res.status(500).json({ error: 'Failed to fetch cities for state' });
  }
});

app.get("/api/cities/german/search", (req, res) => {
  try {
    const searchTerm = req.query.q || '';
    if (!searchTerm) {
      return res.status(400).json({ error: 'Search term is required' });
    }
    
    const matchingCities = germanCities.searchGermanCities(searchTerm);
    res.json({
      searchTerm: searchTerm,
      cities: matchingCities,
      count: matchingCities.length,
      country: 'Germany'
    });
  } catch (error) {
    console.error('German cities search API error:', error);
    res.status(500).json({ error: 'Failed to search German cities' });
  }
});

app.get("/", (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    res.sendFile(path.join(frontendPath, 'index.html'));
  } else {
    res.send("Weather API Server");
  }
});

// Handle SPA routing
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api/')) {
    res.sendFile(path.join(frontendPath, 'index.html'));
  } else {
    next();
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});