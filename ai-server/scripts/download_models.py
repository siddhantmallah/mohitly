"""Download the two food models into HF_HOME (default: ai-server/.models). Used by the Dockerfile.

    python scripts/download_models.py
"""
import os
from pathlib import Path

os.environ.setdefault("HF_HOME", str(Path(__file__).resolve().parent.parent / ".models"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")

from huggingface_hub import snapshot_download  # noqa: E402

# Only the files transformers loads: PyTorch safetensors weights, configs and tokenizers.
FILES = ["*.json", "*.safetensors", "*.txt", "*.model"]

for repo in ("google/siglip-base-patch16-224", "google/owlv2-base-patch16-ensemble"):
    path = snapshot_download(repo, allow_patterns=FILES)
    print(repo, "->", path)
