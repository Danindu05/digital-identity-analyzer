"""
Web Identity Analyzer — Flask Backend
Serves static files and provides API routes for:
  - IP geolocation (server-side fetch)
  - Gemini 2.5 Flash AI analysis
No data is stored server-side.
"""

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
import requests
import os
import json
from google import genai

app = Flask(__name__, static_folder='static', static_url_path='')
CORS(app)

GEMINI_API_KEY = ""

# ---------- Serve Frontend ----------
@app.route('/')
def index():
    return send_from_directory('static', 'index.html')

# ---------- IP Geolocation ----------
@app.route('/api/ip')
def get_ip_info():
    """Fetch IP geolocation data using ip-api.com (free, no key required)."""
    try:
        # Get the real client IP
        client_ip = request.headers.get('X-Forwarded-For', request.remote_addr)
        if client_ip == '127.0.0.1' or client_ip == '::1':
            # For local development, fetch the public IP
            resp = requests.get('https://api.ipify.org?format=json', timeout=5)
            client_ip = resp.json().get('ip', '127.0.0.1')
        
        # Fetch geolocation
        geo = requests.get(f'http://ip-api.com/json/{client_ip}?fields=status,message,country,regionName,city,zip,lat,lon,timezone,isp,org,as,query', timeout=5)
        data = geo.json()
        
        if data.get('status') == 'success':
            return jsonify({
                'ip': data.get('query', 'N/A'),
                'city': data.get('city', 'N/A'),
                'region': data.get('regionName', 'N/A'),
                'country': data.get('country', 'N/A'),
                'lat': data.get('lat', 0),
                'lon': data.get('lon', 0),
                'timezone': data.get('timezone', 'N/A'),
                'isp': data.get('isp', 'N/A'),
                'org': data.get('org', 'N/A'),
                'zip': data.get('zip', 'N/A'),
                'as': data.get('as', 'N/A')
            })
        else:
            return jsonify({'error': data.get('message', 'Failed to fetch IP info')}), 500
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ---------- Gemini AI Analysis ----------
@app.route('/api/analyze', methods=['POST'])
def analyze_with_gemini():
    """Send collected browser data to Gemini 2.5 Flash for AI-powered analysis."""
    try:
        body = request.get_json()
        if not body:
            return jsonify({'error': 'No data provided'}), 400

        client = genai.Client(api_key=GEMINI_API_KEY)

        prompt = f"""You are analyzing browser/device fingerprint data for a "Web Identity Analyzer" demo tool.
Based on the following collected data, provide a JSON response with these fields:

1. "advertiserProfile": {{
   "humanScore": (0-100, likelihood this is a real human vs bot),
   "fraudRisk": "low"|"medium"|"high",
   "deviceTier": "budget"|"mid-range"|"premium"|"enterprise",
   "deviceValue": "$XXX estimated device value",
   "deviceAge": "estimated age like 'Less than 1 year' or '2-3 years'",
   "incomeLevel": "low"|"middle"|"upper-middle"|"high",
   "ageRange": "18-24"|"25-34"|"35-44"|"45-54"|"55+",
   "occupation": "best guess occupation"
}}

2. "persona": {{
   "developer": (0-100 confidence),
   "gamer": (0-100),
   "designer": (0-100),
   "powerUser": (0-100),
   "privacyConscious": (0-100),
   "techSavvy": (0-100),
   "mobileUser": (0-100),
   "workDevice": (0-100)
}}

3. "personality": {{
   "analytical": (0-100),
   "detailOriented": (0-100),
   "interests": ["Software Development", "Technology", "Gaming", "Entertainment", etc.]
}}

Here is the collected browser/device data:
{json.dumps(body, indent=2)}

IMPORTANT: Return ONLY valid JSON, no markdown, no explanation. Just the JSON object."""

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt
        )
        
        # Parse the response text as JSON
        response_text = response.text.strip()
        # Remove markdown code block if present
        if response_text.startswith('```'):
            response_text = response_text.split('\n', 1)[1]
            if response_text.endswith('```'):
                response_text = response_text[:-3]
            response_text = response_text.strip()
        
        result = json.loads(response_text)
        return jsonify(result)
    except json.JSONDecodeError:
        return jsonify({'error': 'Failed to parse AI response', 'raw': response_text}), 500
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ---------- Header Analysis ----------
@app.route('/api/headers')
def get_headers():
    """Fetch response headers from the app itself for client-side analysis.
    This lets the header analyzer inspect the real HTTP headers the server sends."""
    try:
        # Build the URL to fetch our own index page
        host = request.host_url.rstrip('/')
        target = host + '/'

        resp = requests.get(target, timeout=5, allow_redirects=True)
        # Convert headers to a plain dict
        h = dict(resp.headers)

        # Also add info about the request itself
        h['_target_url'] = target
        h['_status_code'] = str(resp.status_code)

        return jsonify({'headers': h})
    except Exception as e:
        return jsonify({'error': str(e), 'headers': {}}), 500


if __name__ == '__main__':
    print("\n[*] NEON TRACE - Surveillance Dashboard")
    print("    Open http://localhost:5000 in your browser\n")
    app.run(debug=True, port=5000)
