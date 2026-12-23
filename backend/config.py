import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(BASE_DIR, "..", "data", "india_monthly_electricity.csv")
MODEL_SAVE_DIR = os.path.join(BASE_DIR, "saved_models")

os.makedirs(MODEL_SAVE_DIR, exist_ok=True)

# CORS — set FRONTEND_URL env var on Render to your Vercel URL
_extra = os.environ.get("FRONTEND_URL", "")
CORS_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
if _extra:
    CORS_ORIGINS.append(_extra)
