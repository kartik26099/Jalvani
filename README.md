# Jalvani local web app

Use Node.js 22 and Python 3.12. From the project root, install the dependencies once.

```powershell
npm.cmd ci --legacy-peer-deps
python -m pip install -r Backend/requirements_flask.txt
```

Run each command in a separate terminal.

```powershell
npm.cmd run api
npm.cmd run dev -- --localhost --port 8082
```

Open [Jalvani](http://localhost:8082). The app uses [Flask on loopback](http://127.0.0.1:5050/api/data). The older standalone Python demos are unnecessary. The local server only accepts loopback hosts. Physical devices require a separately secured deployment.

## Data and credentials

Monitor starts in Pune. Search districts, blocks and villages in the Monitor or Map header. Block and village results are limited to the archive. Refresh requests up to 1,000 observations from the previous 28 days of India-WRIS and up to 1,000 recent Supabase rows. The newest dated source wins, with a historical CSV fallback. These are samples and coverage varies. The chart averages readings by date. The map uses the most recent observation per coordinate. The app retains signed values and does not infer official water risk categories. Browser notifications require permission and an open page. Limits and acknowledgements are local to the device.

Open-Meteo provides district weather estimates. Leaflet displays OpenStreetMap tiles. Neither requires a key for this local setup.

Optional configuration goes in the ignored Backend/.env file. The Gemini key is read per request. Restart Flask for other changes. Replace compromised keys at their providers. Never commit credentials.

- GOOGLE_API_KEY is required for all chat replies. GEMINI_MODEL overrides the default gemini-3.5-flash-lite. When enabled, the last two exchanges, current question and selected area observations and weather go to Gemini. The legacy FAISS demo runs separately.
- SUPABASE_URL and SUPABASE_KEY enable read-only queries. Use a publishable key with a suitable SELECT policy on SUPABASE_TABLE_NAME (default from Backend/supabase_config.env). The app does not require the service role. The table needs state, district, station_name, latitude, longitude, data_time, data_value and unit columns.

## Forecast

The Forecast tab accepts future dates in India. It estimates depth in metres from the selected area’s CSV history with at least three distinct sampling dates. Daily means are weighted by circular day-of-year distance using a Gaussian kernel with a 45-day bandwidth. Gemini formats the number and the server checks it. This seasonal baseline repeats each year, excludes weather and pumping, and has no validated accuracy for individual wells.

## Checks

```powershell
python -m unittest discover -s Backend -p test_api.py
node_modules/.bin/tsc.cmd --noEmit
```

