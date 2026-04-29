"""MiMo AI Studio v2.0 — Deployment entry point."""

import os
import sys

# Add backend to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "backend"))

from backend_app import app  # noqa: E402, F401
