import sys
import os
import json
import asyncio
from datetime import datetime, timezone

# Add the project directory to sys.path
sys.path.append(os.getcwd())

from api import get_telemetry

async def main():
    print("Simulating /api/telemetry output...")
    # Mocking the FastAPI request context isn't needed here as get_telemetry doesn't use 'req'
    data = await get_telemetry()
    print(json.dumps(data, indent=2))

if __name__ == "__main__":
    asyncio.run(main())
