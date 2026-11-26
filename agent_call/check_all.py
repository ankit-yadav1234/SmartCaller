import os
import asyncio
from dotenv import load_dotenv
from google import genai

load_dotenv()

api_key = os.getenv("GOOGLE_API_KEY")
token = os.getenv("VIDEOSDK_AUTH_TOKEN")

print("=== 1. API KEY CHECK ===")
if api_key:
    print(f"GOOGLE_API_KEY: {api_key[:15]}...{api_key[-4:]}  [length: {len(api_key)}]")
else:
    print("ERROR: GOOGLE_API_KEY not found in .env!")

print()
if token:
    print(f"VIDEOSDK_AUTH_TOKEN: {token[:25]}... [length: {len(token)}]")
else:
    print("ERROR: VIDEOSDK_AUTH_TOKEN not found in .env!")

async def test_gemini():
    print()
    print("=== 2. GEMINI LIVE API TEST (v1alpha) ===")
    if not api_key:
        print("SKIPPED: No API key found")
        return
    try:
        client = genai.Client(
            api_key=api_key,
            http_options={"api_version": "v1alpha"}
        )
        async with client.aio.live.connect(
            model="models/gemini-3.1-flash-live-preview",
            config={"response_modalities": ["AUDIO"]}
        ) as session:
            print("SUCCESS: Gemini Live API connected!")
            print("  Model: gemini-3.1-flash-live-preview")
            print("  API Version: v1alpha")
    except Exception as e:
        print(f"FAILED: {e}")

asyncio.run(test_gemini())

print()
print("=== 3. MAIN.PY CONFIG CHECK ===")
try:
    import videosdk.agents as va
    print(f"videosdk-agents version: {va.__version__ if hasattr(va, '__version__') else 'unknown'}")
except Exception as e:
    print(f"videosdk-agents import error: {e}")

try:
    import videosdk.plugins.google as vpg
    print(f"videosdk-plugins-google: OK")
except Exception as e:
    print(f"videosdk-plugins-google import error: {e}")

print()
print("=== ALL CHECKS DONE ===")
