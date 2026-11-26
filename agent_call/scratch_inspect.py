from videosdk.agents import Agent, AgentSession, Pipeline
from videosdk.plugins.google import GeminiRealtime
import os
from dotenv import load_dotenv

load_dotenv()

class MyAgent(Agent):
    async def on_enter(self) -> None:
        pass
    async def on_exit(self) -> None:
        pass

agent = MyAgent(instructions="test")
print("Agent methods:", dir(agent))
if hasattr(agent, "on"):
    print("Agent has 'on' method")

try:
    pipeline = Pipeline(llm=GeminiRealtime(model="gemini-2.5-flash-preview-tts", api_key=os.getenv("GOOGLE_API_KEY")))
    session = AgentSession(agent=agent, pipeline=pipeline)
    print("Session methods:", dir(session))
    if hasattr(session, "on"):
        print("Session has 'on' method")
except Exception as e:
    print(e)
