from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import get_settings

settings = get_settings()
app = FastAPI()

@app.get("/")
def read_root():
    return {"message": "Welcome to Travel Super-App API!", "status": "Running"}