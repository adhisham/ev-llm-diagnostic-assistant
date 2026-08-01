import requests
import json

url = "http://127.0.0.1:8000/api/diagnose"
data = {"query": "BMS_001 error code analysis"}
headers = {"Content-Type": "application/json"}

try:
    response = requests.post(url, json=data, headers=headers)
    print(json.dumps(response.json(), indent=2))
except Exception as e:
    print(f"Error: {e}")
