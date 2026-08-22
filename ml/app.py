from flask import Flask, request, jsonify
from predict import predict_price

app = Flask(__name__)


@app.get("/")
def root():
    return jsonify({
        "success": True,
        "service": "TitikTani ML API",
        "algorithm": "RandomForestRegressor"
    })


@app.get("/health")
def health():
    return jsonify({
        "success": True,
        "status": "healthy"
    })


@app.post("/predict")
def predict():
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "success": False,
                "error": "Body JSON wajib dikirim."
            }), 400

        commodity_id = data.get("commodityId")
        horizon = int(data.get("horizon", 3))
        history = data.get("history", [])

        if not commodity_id:
            return jsonify({
                "success": False,
                "error": "commodityId wajib diisi."
            }), 400

        if horizon not in [3, 6, 8]:
            return jsonify({
                "success": False,
                "error": "Horizon hanya boleh 3, 6, atau 8 hari."
            }), 400

        if not isinstance(history, list) or len(history) == 0:
            return jsonify({
                "success": False,
                "error": "history wajib berupa array dan tidak boleh kosong."
            }), 400

        result = predict_price(
            commodity_id=commodity_id,
            history=history,
            horizon=horizon
        )

        return jsonify({
            "success": True,
            **result
        })

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500