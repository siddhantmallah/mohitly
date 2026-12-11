"""Publish the food server to a Hugging Face Space (Docker, free CPU).

First sign in once, in your own terminal (the token stays on this PC):
    .venv\\Scripts\\hf auth login
Then:
    .venv\\Scripts\\python scripts\\deploy_space.py
It prints the server URL to build the app with (use it as EXPO_PUBLIC_API_URL).
"""
import sys
from pathlib import Path

from huggingface_hub import HfApi

ROOT = Path(__file__).resolve().parent.parent
NAME = sys.argv[1] if len(sys.argv) > 1 else "mohitly-food"

# The Space's README header tells Hugging Face how to run it.
SPACE_README = """---
title: Mohitly Food
emoji: 🍛
colorFrom: green
colorTo: gray
sdk: docker
app_port: 7860
pinned: false
---

Food photo server for the Mohitly app: finds dishes in a meal photo (OWLv2 + SigLIP) and
returns calories from the Indian Nutrient Databank.

* `GET /health`
* `POST /api/meals/analyze` with `{ "imageBase64": "...", "mediaType": "image/jpeg" }`
"""

api = HfApi()
user = api.whoami()["name"]
repo_id = f"{user}/{NAME}"
api.create_repo(repo_id, repo_type="space", space_sdk="docker", exist_ok=True)
api.upload_file(path_or_fileobj=SPACE_README.encode(), path_in_repo="README.md", repo_id=repo_id, repo_type="space")
api.upload_folder(
    folder_path=ROOT, repo_id=repo_id, repo_type="space",
    allow_patterns=["Dockerfile", "requirements.txt", "app/*.py", "scripts/download_models.py", "data/foods.json", "data/dishes.json"],
    commit_message="Deploy Mohitly food server",
)
host = repo_id.replace("/", "-").replace("_", "-").lower()
print(f"Space: https://huggingface.co/spaces/{repo_id}")
print(f"Server URL (first build takes ~10 minutes): https://{host}.hf.space")
