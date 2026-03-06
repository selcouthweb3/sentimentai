"""
On-chain Sentiment Analyzer — powered by OpenGradient SDK
----------------------------------------------------------
Setup:
  pip install opengradient flask flask-cors

Run:
  export OG_PRIVATE_KEY="0xYOUR_KEY"
  python sentiment.py
"""

import opengradient as og
from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import json

PRIVATE_KEY = os.getenv("OG_PRIVATE_KEY", "YOUR_PRIVATE_KEY_HERE")
client = og.Client(private_key=PRIVATE_KEY)
client.llm.ensure_opg_approval(opg_amount=1.0)

app = Flask(__name__)
CORS(app)

SENTIMENT_PROMPT = """You are a sentiment analysis engine. Analyze the sentiment of the given text.
Respond ONLY with a valid JSON object in this exact format, no other text:
{
  "sentiment": "positive" | "negative" | "neutral" | "mixed",
  "score": <float between -1.0 (very negative) and 1.0 (very positive)>,
  "confidence": <float between 0.0 and 1.0>,
  "emotions": ["emotion1", "emotion2"],
  "summary": "<one sentence explanation>"
}"""

history = []

@app.route("/analyze", methods=["POST"])
def analyze():
    data = request.json
    text = data.get("text", "").strip()
    if not text:
        return jsonify({"error": "No text provided"}), 400
    if len(text) > 2000:
        return jsonify({"error": "Text too long (max 2000 chars)"}), 400

    try:
        result = client.llm.chat(
            model=og.TEE_LLM.CLAUDE_HAIKU_4_5,
            messages=[
                {"role": "system", "content": SENTIMENT_PROMPT},
                {"role": "user", "content": f"Analyze this text:\n\n{text}"}
            ],
            max_tokens=200,
            temperature=0.0,
        )

        raw = result.chat_output
        if isinstance(raw, dict):
            raw = raw.get("content", "")

        # Parse JSON from response
        parsed = json.loads(raw.strip())

        # Store in history
        history.append({
            "text": text[:100] + ("..." if len(text) > 100 else ""),
            "sentiment": parsed["sentiment"],
            "score": parsed["score"],
            "tx_hash": result.transaction_hash
        })

        return jsonify({
            **parsed,
            "tx_hash": result.transaction_hash,
            "explorer_url": f"https://explorer.opengradient.ai/tx/{result.transaction_hash}",
            "text_preview": text[:100] + ("..." if len(text) > 100 else "")
        })

    except json.JSONDecodeError:
        # Fallback if model doesn't return clean JSON
        return jsonify({
            "sentiment": "unknown",
            "score": 0,
            "confidence": 0,
            "emotions": [],
            "summary": raw if isinstance(raw, str) else "Could not parse response",
            "tx_hash": result.transaction_hash if result else None
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/history", methods=["GET"])
def get_history():
    return jsonify({"history": history[-10:]})


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "SentimentAI"})


if __name__ == "__main__":
    print("SentimentAI running at http://localhost:5001")
    app.run(debug=True, port=5001)
