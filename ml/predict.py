import os
import sys
import json
import joblib
import numpy as np
import pandas as pd


# ============================================================
# KONFIGURASI
# ============================================================

BASE_DIR = os.path.dirname(
    os.path.abspath(__file__)
)

MODEL_DIR = os.path.join(
    BASE_DIR,
    "models"
)

ALLOWED_HORIZONS = [3, 6, 8]


# ============================================================
# LOAD MODEL
# ============================================================

def load_model(horizon):
    if horizon not in ALLOWED_HORIZONS:
        raise ValueError(
            "Horizon hanya boleh 3, 6, atau 8 hari."
        )

    model_path = os.path.join(
        MODEL_DIR,
        f"model_{horizon}.pkl"
    )

    if not os.path.exists(model_path):
        raise FileNotFoundError(
            f"Model tidak ditemukan: {model_path}"
        )

    model_data = joblib.load(
        model_path
    )

    if "model" not in model_data:
        raise ValueError(
            f"Isi model_{horizon}.pkl tidak valid."
        )

    return model_data


# ============================================================
# BERSIHKAN HISTORY
# ============================================================

def prepare_history(history):
    if not isinstance(history, list):
        raise ValueError(
            "history harus berupa array/list."
        )

    if len(history) == 0:
        raise ValueError(
            "history tidak boleh kosong."
        )

    rows = []

    for item in history:
        date_value = (
            item.get("date") or
            item.get("recorded_date")
        )

        price_value = item.get("price")

        try:
            price_value = float(
                price_value
            )
        except (TypeError, ValueError):
            continue

        if not date_value:
            continue

        if (
            not np.isfinite(price_value) or
            price_value <= 0
        ):
            continue

        rows.append({
            "recorded_date": date_value,
            "price": price_value
        })

    if len(rows) == 0:
        raise ValueError(
            "Tidak ada histori harga yang valid."
        )

    df = pd.DataFrame(
        rows
    )

    # --------------------------------------------------------
    # PARSING TANGGAL
    # Mendukung:
    # 2026-08-20
    # 20-08-26
    # 20/08/26
    # --------------------------------------------------------

    raw_dates = (
        df["recorded_date"]
        .astype(str)
        .str.strip()
    )

    parsed_dates = pd.Series(
        pd.NaT,
        index=df.index,
        dtype="datetime64[ns]"
    )

    formats = [
        "%Y-%m-%d",
        "%d-%m-%y",
        "%d/%m/%y",
        "%d-%m-%Y",
        "%d/%m/%Y"
    ]

    for fmt in formats:
        mask = parsed_dates.isna()

        if not mask.any():
            break

        parsed = pd.to_datetime(
            raw_dates.loc[mask],
            format=fmt,
            errors="coerce"
        )

        parsed_dates.loc[mask] = parsed

    df["recorded_date"] = (
        parsed_dates
    )

    df = df.dropna(
        subset=[
            "recorded_date",
            "price"
        ]
    )

    if df.empty:
        raise ValueError(
            "Semua tanggal histori gagal dibaca."
        )

    # Jika ada tanggal duplikat, pakai rata-rata
    df = (
        df.groupby(
            "recorded_date",
            as_index=False
        )["price"]
        .mean()
    )

    df = df.sort_values(
        "recorded_date"
    ).reset_index(drop=True)

    return df


# ============================================================
# BUAT FEATURE TERAKHIR
# ============================================================

def build_latest_features(
    df,
    commodity_id
):
    if len(df) < 4:
        raise ValueError(
            "Minimal membutuhkan 4 data histori harga untuk prediksi ML."
        )

    df = df.copy()

    # --------------------------------------------------------
    # LAG
    # --------------------------------------------------------

    df["lag_1"] = (
        df["price"]
        .shift(1)
    )

    df["lag_2"] = (
        df["price"]
        .shift(2)
    )

    df["lag_3"] = (
        df["price"]
        .shift(3)
    )

    # --------------------------------------------------------
    # MOVING AVERAGE
    # --------------------------------------------------------

    df["ma_3"] = (
        df["price"]
        .rolling(
            window=3,
            min_periods=2
        )
        .mean()
    )

    df["ma_5"] = (
        df["price"]
        .rolling(
            window=5,
            min_periods=2
        )
        .mean()
    )

    # --------------------------------------------------------
    # CHANGE
    # --------------------------------------------------------

    df["change_1"] = (
        df["price"]
        .pct_change(
            fill_method=None
        )
    )

    # --------------------------------------------------------
    # VOLATILITY
    # --------------------------------------------------------

    df["volatility_3"] = (
        df["price"]
        .rolling(
            window=3,
            min_periods=2
        )
        .std()
    )

    # --------------------------------------------------------
    # DAY GAP
    # --------------------------------------------------------

    df["days_since_previous"] = (
        df["recorded_date"]
        .diff()
        .dt.days
    )

    # --------------------------------------------------------
    # DATE FEATURES
    # --------------------------------------------------------

    df["day_of_week"] = (
        df["recorded_date"]
        .dt.dayofweek
    )

    df["day_of_month"] = (
        df["recorded_date"]
        .dt.day
    )

    df["month"] = (
        df["recorded_date"]
        .dt.month
    )

    df["year"] = (
        df["recorded_date"]
        .dt.year
    )

    # --------------------------------------------------------
    # AMBIL BARIS TERAKHIR
    # --------------------------------------------------------

    latest = df.iloc[-1]

    features = pd.DataFrame([
        {
            "commodity_id":
                str(commodity_id),

            "price":
                float(latest["price"]),

            "lag_1":
                float(latest["lag_1"]),

            "lag_2":
                float(latest["lag_2"]),

            "lag_3":
                float(latest["lag_3"]),

            "ma_3":
                float(latest["ma_3"]),

            "ma_5":
                float(latest["ma_5"]),

            "change_1":
                float(latest["change_1"]),

            "volatility_3":
                float(latest["volatility_3"]),

            "days_since_previous":
                float(
                    latest[
                        "days_since_previous"
                    ]
                ),

            "day_of_week":
                int(latest["day_of_week"]),

            "day_of_month":
                int(latest["day_of_month"]),

            "month":
                int(latest["month"]),

            "year":
                int(latest["year"])
        }
    ])

    if features.isna().any().any():
        raise ValueError(
            "Feature prediction masih mengandung nilai kosong."
        )

    return (
        features,
        float(latest["price"]),
        latest["recorded_date"]
    )


# ============================================================
# CONFIDENCE BERDASARKAN METRICS TRAINING
# ============================================================

def get_confidence(
    horizon,
    predicted_price
):
    metrics_path = os.path.join(
        MODEL_DIR,
        "metrics.json"
    )

    if not os.path.exists(
        metrics_path
    ):
        return 70

    try:
        with open(
            metrics_path,
            "r",
            encoding="utf-8"
        ) as file:
            metrics = json.load(
                file
            )

        metric = next(
            (
                item
                for item in metrics
                if int(
                    item.get(
                        "horizon",
                        -1
                    )
                ) == horizon
            ),
            None
        )

        if not metric:
            return 70

        mape = metric.get(
            "mape"
        )

        if mape is None:
            return 70

        # Contoh:
        # MAPE 1% -> confidence sekitar 89%
        # MAPE 5% -> confidence sekitar 85%
        # dst.
        confidence = round(
            90 - float(mape)
        )

        return max(
            60,
            min(
                90,
                confidence
            )
        )

    except Exception:
        return 70


# ============================================================
# RANGE HARGA
# ============================================================

def calculate_price_range(
    df,
    predicted_price,
    horizon
):
    prices = df[
        "price"
    ].to_numpy(
        dtype=float
    )

    mean_price = np.mean(
        prices
    )

    std_dev = np.std(
        prices
    )

    cv = (
        std_dev / mean_price
        if mean_price > 0
        else 0.03
    )

    # Horizon lebih jauh -> range lebih lebar
    if horizon == 3:
        multiplier = 1.0
    elif horizon == 6:
        multiplier = 1.35
    else:
        multiplier = 1.55

    margin_percent = max(
        0.025,
        min(
            0.08,
            cv * 0.85
        )
    )

    margin = (
        predicted_price *
        margin_percent *
        multiplier
    )

    min_price = round(
        predicted_price -
        margin
    )

    max_price = round(
        predicted_price +
        margin
    )

    return (
        max(1, min_price),
        max_price
    )


# ============================================================
# PREDICT
# ============================================================

def predict_price(
    commodity_id,
    history,
    horizon
):
    horizon = int(
        horizon
    )

    if horizon not in ALLOWED_HORIZONS:
        raise ValueError(
            "Horizon hanya boleh 3, 6, atau 8."
        )

    # --------------------------------------------------------
    # HISTORY
    # --------------------------------------------------------

    df = prepare_history(
        history
    )

    # --------------------------------------------------------
    # FEATURES
    # --------------------------------------------------------

    (
        features,
        current_price,
        latest_date
    ) = build_latest_features(
        df,
        commodity_id
    )

    # --------------------------------------------------------
    # MODEL
    # --------------------------------------------------------

    model_data = load_model(
        horizon
    )

    model = model_data[
        "model"
    ]

    # --------------------------------------------------------
    # PREDICTION
    # --------------------------------------------------------

    predicted_price = float(
        model.predict(
            features
        )[0]
    )

    predicted_price = round(
        predicted_price
    )

    if (
        not np.isfinite(
            predicted_price
        ) or
        predicted_price <= 0
    ):
        raise ValueError(
            "Model menghasilkan harga prediksi tidak valid."
        )

    # --------------------------------------------------------
    # TARGET DATE
    # --------------------------------------------------------

    predicted_date = (
        latest_date +
        pd.Timedelta(
            days=horizon
        )
    )

    predicted_date_str = (
        predicted_date.strftime(
            "%Y-%m-%d"
        )
    )

    # --------------------------------------------------------
    # CHANGE
    # --------------------------------------------------------

    change_percent = (
        (
            predicted_price -
            current_price
        ) /
        current_price
    ) * 100

    change_percent = round(
        change_percent,
        1
    )

    # --------------------------------------------------------
    # DIRECTION
    # --------------------------------------------------------

    if change_percent > 1:
        direction = "Naik"
    elif change_percent < -1:
        direction = "Turun"
    else:
        direction = "Stabil"

    # --------------------------------------------------------
    # RANGE
    # --------------------------------------------------------

    min_price, max_price = (
        calculate_price_range(
            df,
            predicted_price,
            horizon
        )
    )

    # --------------------------------------------------------
    # CONFIDENCE
    # --------------------------------------------------------

    confidence = get_confidence(
        horizon,
        predicted_price
    )

    # --------------------------------------------------------
    # INSIGHT
    # --------------------------------------------------------

    if direction == "Naik":
        insight = (
            f"Model machine learning memperkirakan "
            f"harga naik dari Rp{current_price:,.0f}/kg "
            f"menjadi sekitar Rp{predicted_price:,.0f}/kg "
            f"dalam {horizon} hari."
        )

    elif direction == "Turun":
        insight = (
            f"Model machine learning memperkirakan "
            f"harga turun dari Rp{current_price:,.0f}/kg "
            f"menjadi sekitar Rp{predicted_price:,.0f}/kg "
            f"dalam {horizon} hari."
        )

    else:
        insight = (
            f"Model machine learning memperkirakan "
            f"harga relatif stabil di sekitar "
            f"Rp{predicted_price:,.0f}/kg "
            f"dalam {horizon} hari."
        )

    # --------------------------------------------------------
    # RESPONSE
    # --------------------------------------------------------

    return {
        "commodityId":
            commodity_id,

        "horizon":
            horizon,

        "currentPrice":
            current_price,

        "predictedPrice":
            predicted_price,

        "predicted_price":
            predicted_price,

        "predictedDate":
            predicted_date_str,

        "predicted_date":
            predicted_date_str,

        "minPrice":
            min_price,

        "maxPrice":
            max_price,

        "changePercent":
            change_percent,

        "direction":
            direction,

        "confidence":
            confidence,

        "model_name":
            f"TitikTani Random Forest ML {horizon}D",

        "insight":
            insight
    }


# ============================================================
# CLI
# ============================================================

def main():
    """
    Script menerima JSON melalui command-line.

    Contoh:

    python ml/predict.py "{\"commodityId\":\"xxx\",\"horizon\":3,\"history\":[...]}"
    """

    if len(sys.argv) < 2:
        print(
            json.dumps(
                {
                    "success": False,
                    "error":
                        "Input JSON belum diberikan."
                }
            )
        )

        sys.exit(1)

    try:
        raw_input = sys.argv[1]

        payload = json.loads(
            raw_input
        )

        commodity_id = payload.get(
            "commodityId"
        )

        horizon = payload.get(
            "horizon",
            3
        )

        history = payload.get(
            "history",
            []
        )

        if not commodity_id:
            raise ValueError(
                "commodityId wajib diisi."
            )

        result = predict_price(
            commodity_id,
            history,
            horizon
        )

        output = {
            "success": True,
            **result
        }

        print(
            json.dumps(
                output,
                ensure_ascii=False
            )
        )

    except Exception as error:
        output = {
            "success": False,
            "error":
                str(error)
        }

        print(
            json.dumps(
                output,
                ensure_ascii=False
            )
        )

        sys.exit(1)


# ============================================================
# RUN
# ============================================================

if __name__ == "__main__":
    main()