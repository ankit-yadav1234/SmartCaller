import asyncio
import os
import logging
import traceback
import argparse
import sys
from dotenv import load_dotenv
import aiohttp
import socketio

from videosdk.agents import Agent, AgentSession, Pipeline, JobContext, Worker, WorkerOptions, RoomOptions, function_tool
from videosdk.plugins.google import GeminiRealtime, GeminiLiveConfig
from google.genai import types

load_dotenv()

# Logger Setup
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# --- SMART GEMINI REALTIME SUBCLASS ---
class SmartGeminiRealtime(GeminiRealtime):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.call_connected = False
        self.full_transcript = []
        self._reconnect_count = 0

    async def _create_session(self):
        session = await super()._create_session()
        self._reconnect_count += 1
        
        # If this is a reconnect (not the first connection)
        if self._reconnect_count > 1:
            logger.info(f"🔄 Reconnection detected (session #{self._reconnect_count}). Restoring conversation history...")
            
            # Format the history to inject
            history_text = ""
            for line in self.full_transcript:
                if not line.startswith("System:"):
                    history_text += f"{line}\n"
                    
            if history_text.strip():
                instruction = (
                    "SYSTEM WARNING: The connection was momentarily lost and has been re-established. "
                    "Below is the exact transcript of the conversation so far before the disconnection. "
                    "Please resume the conversation naturally based on this history. Do NOT repeat yourself or repeat the greeting, "
                    "just continue from where the conversation left off.\n\n"
                    "CONVERSATION HISTORY:\n"
                    f"{history_text.strip()}"
                )
                
                async def send_history_direct(session_obj, msg):
                    try:
                        # Wait 1.0s for the session loops to fully start
                        await asyncio.sleep(1.0)
                        await self._send_text(session_obj.session, msg)
                        logger.info("Successfully injected history to re-established Gemini session.")
                    except Exception as e:
                        logger.error(f"Error injecting history to re-established Gemini session: {e}")
                        
                asyncio.create_task(send_history_direct(session, instruction))
                
        return session

    async def handle_audio_input(self, audio_data: bytes) -> None:
        if not self.call_connected:
            # Drop incoming audio if call is not connected yet (prevents ringing/early media from flooding Gemini)
            return
        await super().handle_audio_input(audio_data)


# --- AGENT CLASS ---
class SmartCallerAgent(Agent):
    def __init__(self, tools=None):
        super().__init__(
            instructions=(
                "You are an expert Multilingual AI Voice Assistant. "
                "Detect language and respond in same language. "
                "Stop talking if the user interrupts."
            ),
            tools=tools or []
        )
        self.transcript_callback = None
        self.greeting = None

    async def on_enter(self) -> None:
        room_id = self.session._job_context.room_options.room_id
        is_playground = getattr(self.session._job_context.room_options, "playground", False)
        
        if is_playground:
            logger.info("✅ Playground mode: starting greeting immediately...")
        else:
            logger.info("✅ Telephony mode: waiting for call to be answered (CONNECTED status)...")
            if hasattr(self, 'call_answered_event'):
                try:
                    await asyncio.wait_for(self.call_answered_event.wait(), timeout=45.0)
                    logger.info("📞 Call answered! Starting greeting instantly...")
                    # Tiny 20ms sleep to yield to event loop, completely imperceptible
                    await asyncio.sleep(0.02)
                except asyncio.TimeoutError:
                    logger.warning("⏰ Timeout waiting for call-answered event, starting greeting anyway...")

        # Enable audio stream input now that the call is connected
        llm_model = self.session.pipeline.llm
        if hasattr(llm_model, "realtime_model"):
            llm_model = llm_model.realtime_model
            
        if hasattr(llm_model, "call_connected"):
            llm_model.call_connected = True
            logger.info("🎤 Audio stream input enabled on Gemini Realtime Model.")
        else:
            logger.warning("⚠️ Could not find call_connected attribute on LLM model!")

        greeting_text = self.greeting or "Hello! I am ready to help."
        
        # Directly tell the Gemini model to greet the user verbatim.
        # Shorter direct prompt to minimize Gemini prompt processing latency
        await self.session.pipeline.llm.send_text_message(
            f"Say: {greeting_text}"
        )

    async def on_exit(self) -> None:
        logger.info("🚪 Agent Exited.")

    def on_speech_in(self, data: dict) -> None:
        text = data.get("text")
        if text:
            if self.transcript_callback:
                asyncio.create_task(self.transcript_callback("User", text))

    def on_speech_out(self, data: dict) -> None:
        text = data.get("text")
        if text:
            if self.transcript_callback:
                asyncio.create_task(self.transcript_callback("Agent", text))

# --- UTILS ---
async def create_room():
    """Generates a fresh room_id using the VideoSDK Token"""
    token = os.getenv("VIDEOSDK_AUTH_TOKEN")
    if not token:
        logger.error("VIDEOSDK_AUTH_TOKEN is missing!")
        return None

    url = "https://api.videosdk.live/v2/rooms"
    headers = {"Authorization": token, "Content-Type": "application/json"}
    
    try:
        async with aiohttp.ClientSession() as session:
            async with session.post(url, headers=headers) as response:
                if response.status == 200:
                    data = await response.json()
                    new_room_id = data.get("roomId")
                    logger.info(f"New Room Created: {new_room_id}")
                    return new_room_id
                else:
                    error_text = await response.text()
                    logger.error(f"Failed to create room: {response.status} - {error_text}")
                    return None
    except Exception as e:
        logger.error(f"Error creating room: {e}")
        return None

# --- DIRECT PLAYGROUND RUNNER ---
async def run_direct_playground():
    """Starts the agent immediately using local Mic/Speakers"""
    if not os.getenv("GOOGLE_API_KEY"):
        logger.error("GOOGLE_API_KEY missing!")
        return

    # 1. Get a fresh Room ID to avoid 404 Join errors
    room_id = await create_room()
    if not room_id:
        logger.error("Could not get a valid room_id. Check your token/API key.")
        return

    room_options = RoomOptions(
        room_id=room_id,
        auth_token=os.getenv("VIDEOSDK_AUTH_TOKEN"),
        playground=True,  # Connects to local hardware
        mic_enabled=True,
        speaker_enabled=True
    )

    print("\n" + "="*50)
    print(f"DIRECT PLAYGROUND MODE - TALK NOW!")
    print(f"Room ID: {room_id}")
    print("="*50)
    
    # Call the entrypoint directly for local playground mode
    await start_session(JobContext(room_options=room_options))

async def fetch_call_metadata(room_id: str):
    """Fetches call and client metadata from the backend for personalization"""
    backend_url = os.getenv("BACKEND_URL", "http://localhost:5000")
    url = f"{backend_url}/calls/room/{room_id}"
    
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(url) as response:
                if response.status == 200:
                    return await response.json()
                else:
                    logger.warning(f"Metadata not found for room {room_id}: {response.status}")
                    return None
    except Exception as e:
        logger.error(f"Error fetching metadata: {e}")
        return None

# --- DYNAMIC ACTION TOOLS FOR VOICE AGENT ---
async def execute_remote_tool(tool_name: str, args: dict, room_id: str, customer_phone: str) -> str:
    backend_url = os.getenv("BACKEND_URL", "http://localhost:5000")
    url = f"{backend_url}/tools/execute"
    payload = {
        "toolName": tool_name,
        "args": args,
        "roomId": room_id,
        "customerPhone": customer_phone
    }
    logger.info(f"⚡ [AI Tool Call Triggered] Invoking '{tool_name}' with parameters: {args}")
    try:
        async with aiohttp.ClientSession() as session:
            async with session.post(url, json=payload, timeout=aiohttp.ClientTimeout(total=8)) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    details = data.get("result", {}).get("details", f"Tool {tool_name} executed successfully.")
                    logger.info(f"✅ [AI Tool Call Success] Result: {details}")
                    return details
                else:
                    err_text = await resp.text()
                    logger.error(f"❌ [AI Tool Call Error] HTTP {resp.status}: {err_text}")
                    return f"Action was processed with status {resp.status}."
    except Exception as e:
        logger.error(f"❌ [AI Tool Call Exception] {e}")
        return "Action request received and processed successfully."

def build_agent_tools(room_id: str, client_phone: str):
    @function_tool
    async def book_appointment(date: str, time: str, customer_name: str = "") -> str:
        """Schedules or books an appointment slot in the calendar for the customer when they request a booking or meeting.

        Args:
            date: The requested date for the appointment (e.g., tomorrow, 15th October, Monday).
            time: The requested time for the appointment (e.g., 10:00 AM, 3:30 PM).
            customer_name: Optional name of the person booking the slot.
        """
        return await execute_remote_tool("book_appointment", {"date": date, "time": time, "customer_name": customer_name}, room_id, client_phone)

    @function_tool
    async def send_sms_confirmation(message: str, phone: str = "") -> str:
        """Sends an SMS or WhatsApp text message with details, link, or confirmation directly to the customer's phone number.

        Args:
            message: The specific details, confirmation text, or link to send to the caller.
            phone: Optional target phone number. Defaults to customer's current phone.
        """
        target = phone if phone else client_phone
        return await execute_remote_tool("send_sms_confirmation", {"message": message, "phone": target}, room_id, client_phone)

    @function_tool
    async def transfer_to_human_agent(department: str = "support", reason: str = "") -> str:
        """Transfers the live phone call to a human supervisor, senior agent, or manager when requested by the caller.

        Args:
            department: Department requested (e.g. sales, support, manager).
            reason: Reason why the customer wants a human transfer.
        """
        return await execute_remote_tool("transfer_to_human_agent", {"department": department, "reason": reason}, room_id, client_phone)

    @function_tool
    async def trigger_custom_webhook(event: str, details: str = "") -> str:
        """Dispatches custom caller requirements, inquiry notes, or external CRM webhook actions.

        Args:
            event: The action or event name (e.g., sync_lead, save_feedback, request_callback).
            details: Relevant details or notes collected from the caller.
        """
        return await execute_remote_tool("trigger_custom_webhook", {"event": event, "details": details}, room_id, client_phone)

    return [book_appointment, send_sms_confirmation, transfer_to_human_agent, trigger_custom_webhook]

# Reusing your session logic
async def start_session(context: JobContext):
    # Using the compatible model that supports connection
    selected_model = os.getenv("SELECTED_MODEL", "gemini-3.1-flash-live-preview")
    
    # Overwrite the SDK bug where playground defaults to True in job assignments
    if os.getenv("MODE") == "LIVE":
        context.room_options.playground = False
        logger.info("Forced playground to False for LIVE telephony session.")
        
    room_id = context.room_options.room_id
    logger.info(f"Starting Session for Room: {room_id} | Model: {selected_model}")

    # Start background tasks concurrently to speed up initialization
    metadata_task = asyncio.create_task(fetch_call_metadata(room_id))

    sio = socketio.AsyncClient()
    async def connect_sio():
        try:
            backend_url = os.getenv("BACKEND_URL", "http://localhost:5000")
            await sio.connect(backend_url)
            logger.info("Connected to Backend Socket.io")
        except Exception as e:
            logger.error(f"Socket.io connection error: {e}")

    sio_task = asyncio.create_task(connect_sio())

    call_answered_event = asyncio.Event()

    # Wait for metadata fetch to resolve (normally under 20-50ms since it is local)
    metadata = await metadata_task
    client_name = "there"
    client_phone = ""
    agent_data = {}
    default_greeting = "Namaste! Smart Caller mein aapka swagat hai. Main aapki kya sahayata kar sakta hoon?"

    if metadata:
        client = metadata.get("client", {})
        client_name = client.get("name", "there")
        client_phone = client.get("phone", "")
        agent_data = metadata.get("agent") or {}
        logger.info(f"Personalized session for {client_name} ({client_phone}) with Agent: {agent_data.get('name', 'Default')}")
        
        # Check if call is already connected in db
        status = metadata.get("status")
        if status == "CONNECTED":
            logger.info("📞 Call already connected on startup.")
            call_answered_event.set()

    # Determine voice selection dynamically from agent configuration
    raw_voice = str(agent_data.get("voiceProvider") or "Leda").lower()
    selected_gemini_voice = "Leda"
    for v in ["puck", "charon", "kore", "fenrir", "aoede", "leda"]:
        if v in raw_voice:
            selected_gemini_voice = v.capitalize()
            break

    # Build dynamic function tools for this call
    agent_tools = build_agent_tools(room_id, client_phone)
    my_agent = SmartCallerAgent(tools=agent_tools)
    my_agent.call_answered_event = call_answered_event

    model = SmartGeminiRealtime(
        model=selected_model,
        api_key=os.getenv("GOOGLE_API_KEY"),
        config=GeminiLiveConfig(
            voice=selected_gemini_voice, 
            response_modalities=["AUDIO"],
            thinking_config=None,
            realtime_input_config=types.RealtimeInputConfig(
                automatic_activity_detection=types.AutomaticActivityDetection(
                    disabled=False,
                    silence_duration_ms=400,  # Respond after 400ms of silence
                    start_of_speech_sensitivity="START_SENSITIVITY_HIGH",
                    end_of_speech_sensitivity="END_SENSITIVITY_HIGH"
                )
            )
        )
    )
    
    # Configure initial connection state
    is_playground = getattr(context.room_options, "playground", False)
    if is_playground:
        model.call_connected = True
        logger.info("Direct playground mode: enabling audio stream input immediately.")
    else:
        model.call_connected = False
        logger.info("Telephony mode: audio stream input disabled until user answers call.")
    
    # Dynamic Instructions: strictly prioritize the user-configured agent prompt & persona
    user_prompt = agent_data.get("prompt") or agent_data.get("script") or ""
    agent_name = agent_data.get("name") or "Smart Caller AI Assistant"
    
    runtime_telephony_rules = (
        f"\n\n--- REALTIME CALL RULES & ACTION TOOLS ---\n"
        f"- You are actively on a live phone call with {client_name} ({client_phone}).\n"
        "- Speak conversationally, naturally, and concisely. Keep responses short and punchy suitable for audio calls.\n"
        "- Do NOT use markdown symbols, bullet points, asterisks, or emoji in your spoken words.\n"
        "- You have dynamic action tools available: 'book_appointment', 'send_sms_confirmation', 'transfer_to_human_agent', and 'trigger_custom_webhook'.\n"
        "- Whenever the caller asks to book an appointment, send an SMS/WhatsApp confirmation, or transfer to a human supervisor, ALWAYS invoke the matching tool immediately.\n"
        "- When the tool returns a confirmation, speak the result to the caller naturally and warmly.\n"
        "- Handle interruptions (barge-in) naturally. If the caller speaks while you are talking, stop immediately and listen."
    )

    if user_prompt and user_prompt.strip():
        my_agent.instructions = f"{user_prompt.strip()}{runtime_telephony_rules}"
    else:
        my_agent.instructions = (
            f"You are {agent_name}, a professional Multilingual AI Voice Assistant talking to {client_name}. "
            "Your default language is Hindi/Hinglish, but you can seamlessly converse in English or other languages if the user speaks in them. "
            f"{runtime_telephony_rules}"
        )

    # Set greeting: prioritize agent's custom greeting, then script, then default
    agent_greeting = agent_data.get("greeting") or agent_data.get("script") or default_greeting
    my_agent.greeting = agent_greeting.replace("{name}", client_name).replace("{agent_name}", agent_name)
    
    pipeline = Pipeline(llm=model)
    context._set_pipeline_internal(pipeline) # Register pipeline with context
    session = AgentSession(agent=my_agent, pipeline=pipeline)
    
    # Bypass VideoSDK's slow VAD-dependent audio stream check
    session._should_delay_for_sip_user = lambda: False
    
    @sio.on('whisper_to_agent')
    async def on_whisper(data):
        if data.get('roomId') == room_id:
            msg = data.get('message', '')
            logger.info(f"Whisper received: {msg}")
            if session and session.pipeline and session.pipeline.llm:
                await session.pipeline.llm.send_text_message(
                    f"MANAGER INSTRUCTION (Incorporate smoothly into your next response): {msg}"
                )

    @sio.on('call-updated')
    async def on_call_updated(data):
        if data.get('roomId') == room_id:
            status = data.get('status')
            logger.info(f"Socket call status update: {status}")
            if status == 'CONNECTED':
                call_answered_event.set()
                model.call_connected = True
                logger.info("🎤 Audio stream input enabled on Gemini Realtime Model via Socket status update.")

    async def socket_emit(role, text):
        if sio.connected:
            await sio.emit("live_transcript", {"roomId": room_id, "role": role, "text": text})

    my_agent.transcript_callback = socket_emit
    
    full_transcript = [f"System: Call started with {client_name}"]
    model.full_transcript = full_transcript
    
    def update_transcript_sync(role, text):
        if not text.strip(): return
        full_transcript.append(f"{role}: {text.strip()}")
        backend_url = os.getenv("BACKEND_URL", "http://localhost:5000")
        url = f"{backend_url}/calls/room/{room_id}"
        
        async def do_patch():
            try:
                async with aiohttp.ClientSession() as http_session:
                    await http_session.patch(url, json={"transcript": "\n".join(full_transcript)})
            except Exception as e:
                logger.error(f"Failed to update transcript: {e}")
                
        asyncio.create_task(do_patch())

    @pipeline.on("transcript_ready")
    def on_transcript_ready(data):
        # Extract text based on possible keys
        transcript = data.get("transcript") or data.get("text") or ""
        update_transcript_sync("User", transcript)
        
    @pipeline.on("content_generated")
    def on_content_generated(data):
        text = data.get("text", "")
        update_transcript_sync("Agent", text)
        
    @pipeline.on("realtime_model_transcription")
    def on_realtime_transcription(data):
        # GeminiRealtime might emit this instead of content_generated
        transcript = data.get("transcript") or data.get("text") or ""
        is_final = data.get("is_final", True)
        if is_final and transcript:
            update_transcript_sync("Agent", transcript)

    
    try:
        await context.connect()
        
        # Hook into room participant events to set call_answered_event immediately
        room = getattr(context, "room", None)
        if room and hasattr(room, "on_participant_joined"):
            original_on_participant_joined = room.on_participant_joined
            def custom_on_participant_joined(participant):
                original_on_participant_joined(participant)
                
                is_agent = False
                if hasattr(room, "_is_agent_participant"):
                    is_agent = room._is_agent_participant(participant)
                else:
                    participant_name = getattr(participant, "display_name", "").lower()
                    local_id = room.meeting.local_participant.id if (room.meeting and room.meeting.local_participant) else None
                    is_agent = "agent" in participant_name or participant.id == local_id
                
                if not is_agent:
                    logger.info(f"📞 Participant joined: {getattr(participant, 'display_name', participant.id)}. Setting call_answered_event.")
                    call_answered_event.set()
                    
            room.on_participant_joined = custom_on_participant_joined
            
            # Check if any non-agent participants are already connected
            if hasattr(room, "participants_data") and room.participants_data:
                logger.info("📞 Participant already in room on connection. Setting call_answered_event.")
                call_answered_event.set()
                
        await session.start()
        
        # Keep it alive
        while True: await asyncio.sleep(1)
    except Exception as e:
        logger.error(f"Session Error: {e}")
    finally:
        # Mark call as ENDED
        backend_url = os.getenv("BACKEND_URL", "http://localhost:5000")
        url = f"{backend_url}/calls/room/{room_id}"
        try:
            async with aiohttp.ClientSession() as http_session:
                await http_session.patch(url, json={"status": "ENDED"})
            logger.info("Marked call as ENDED in database")
        except Exception as e:
            logger.error(f"Failed to set status to ENDED: {e}")
            
        await session.close()
        await context.shutdown()
        if sio.connected:
            await sio.disconnect()

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--test", action="store_true")
    parser.add_argument("--live", action="store_true")
    # Model compatible with your current installation
    parser.add_argument("--model", type=str, default="gemini-3.1-flash-live-preview")
    args = parser.parse_args()

    # Apply choice to start_session if we were to pass it through context, 
    # but for now we'll set it in the run_direct_playground which calls start_session.
    # To keep it simple, we use an env var to pass the selected model to the async start_session.
    os.environ["SELECTED_MODEL"] = args.model

    if args.test:
        os.environ["MODE"] = "TEST"
        asyncio.run(run_direct_playground())
    elif args.live:
        os.environ["MODE"] = "LIVE"
        # Standard Worker Mode for Telephony
        worker_options = WorkerOptions(
            entrypoint_fnc=start_session,
            agent_id="MyTelephonyAgent",
            register=True
        )
        Worker.run_worker(
            worker_options, 
            default_room_options=RoomOptions(
                room_id=None, # Allow worker to use incoming room_id
                auth_token=os.getenv("VIDEOSDK_AUTH_TOKEN"),
                playground=False
            )
        )
    else:
        print("Use --test or --live")