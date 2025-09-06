from fastapi import FastAPI, Request
import requests

app = FastAPI()

OLLAMA_URL = "http://localhost:11434/api/generate"  # Change if backend runs Ollama elsewhere

@app.post("/api/chat")
async def chat(request: Request):
    data = await request.json()
    prompt = data.get("prompt")
    payload = {
        "model": "gemma:3.1b",   # or any model you've downloaded
        "prompt": prompt,
        "stream": False
    }
    response = requests.post(OLLAMA_URL, json=payload)
    result = response.json()
    return {"response": result.get("response")}
