import os
import json
import joblib
import numpy as np
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder


# ============================================================
# KONFIGURASI
# ============================================================

DATA_PATH = "src/data/commodity_prices.csv"
MODEL_DIR = "ml/models"

HORIZONS = [3, 6, 8]

# Jika tanggal target jatuh di Sabtu/Minggu/libur,
# boleh memakai data sesudah target maksimal 2 hari.
MAX_TARGET_GAP_DAYS = 2

RANDOM_STATE = 42

os.makedirs(MODEL_DIR, exist_ok=True)


# ============================================================
# LOAD DATA
# ============================================================

def load_data():
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(
            f"File tidak ditemukan: {DATA_PATH}"
        )

    df = pd.read_csv(DATA_PATH)

    # Bersihkan nama kolom
    df.columns = (
        df.columns
        .str.strip()
        .str.replace("\ufeff", "", regex=False)
    )

    required_columns = {
        "commodity_id",
        "price",
        "recorded_date"
    }

    missing = required_columns - set(df.columns)

    if missing:
        raise ValueError(
            f"Kolom CSV kurang: {missing}"
        )

    # ========================================================
    # COMMODITY ID
    # ========================================================

    df["commodity_id"] = (
        df["commodity_id"]
        .astype(str)
        .str.strip()
    )

    # ========================================================
    # PRICE
    # ========================================================

    df["price"] = pd.to_numeric(
        df["price"],
        errors="coerce"
    )

    # ========================================================
    # DATE
    #
    # Mendukung:
    # 03-08-26
    # 03/08/26
    # 03-08-2026
    # 03/08/2026
    # 2026-08-03
    # ========================================================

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

    supported_formats = [
        "%d-%m-%y",
        "%d/%m/%y",
        "%d-%m-%Y",
        "%d/%m/%Y",
        "%Y-%m-%d"
    ]

    for fmt in supported_formats:
        mask = parsed_dates.isna()

        if not mask.any():
            break

        parsed = pd.to_datetime(
            raw_dates.loc[mask],
            format=fmt,
            errors="coerce"
        )

        parsed_dates.loc[mask] = parsed

    df["recorded_date"] = parsed_dates

    # ========================================================
    # CEK DATA YANG GAGAL DIBACA
    # ========================================================

    invalid_rows = df[
        df[
            [
                "commodity_id",
                "price",
                "recorded_date"
            ]
        ].isna().any(axis=1)
    ]

    if len(invalid_rows) > 0:
        print()
        print("WARNING: Ada data yang gagal dibaca.")
        print(
            invalid_rows.head(10).to_string(
                index=False
            )
        )

    # ========================================================
    # HAPUS DATA INVALID
    # ========================================================

    df = df.dropna(
        subset=[
            "commodity_id",
            "price",
            "recorded_date"
        ]
    )

    # Harga harus positif
    df = df[
        df["price"] > 0
    ].copy()

    # ========================================================
    # DUPLIKAT
    #
    # Jika commodity + tanggal sama lebih dari satu,
    # gunakan rata-rata.
    # ========================================================

    df = (
        df.groupby(
            [
                "commodity_id",
                "recorded_date"
            ],
            as_index=False
        )["price"]
        .mean()
    )

    # Urutkan
    df = df.sort_values(
        [
            "commodity_id",
            "recorded_date"
        ]
    ).reset_index(drop=True)

    # ========================================================
    # VALIDASI
    # ========================================================

    if df.empty:
        raise ValueError(
            "Dataset kosong setelah parsing. "
            "Periksa src/data/commodity_prices.csv."
        )

    print()
    print("VALIDASI DATA")
    print("----------------------------------------")
    print(
        f"Jumlah record     : {len(df)}"
    )
    print(
        f"Jumlah komoditas  : {df['commodity_id'].nunique()}"
    )
    print(
        f"Tanggal awal      : {df['recorded_date'].min()}"
    )
    print(
        f"Tanggal akhir     : {df['recorded_date'].max()}"
    )

    print()
    print("JUMLAH DATA PER KOMODITAS")
    print("----------------------------------------")

    print(
        df.groupby("commodity_id")
        .size()
        .to_string()
    )

    return df


# ============================================================
# FEATURE ENGINEERING
# ============================================================

def create_features(df):
    results = []

    for commodity_id, group in df.groupby(
        "commodity_id"
    ):
        group = group.copy()

        group = group.sort_values(
            "recorded_date"
        ).reset_index(drop=True)

        # ====================================================
        # LAG
        # ====================================================

        group["lag_1"] = (
            group["price"]
            .shift(1)
        )

        group["lag_2"] = (
            group["price"]
            .shift(2)
        )

        group["lag_3"] = (
            group["price"]
            .shift(3)
        )

        # ====================================================
        # MOVING AVERAGE
        # ====================================================

        group["ma_3"] = (
            group["price"]
            .rolling(
                window=3,
                min_periods=2
            )
            .mean()
        )

        group["ma_5"] = (
            group["price"]
            .rolling(
                window=5,
                min_periods=2
            )
            .mean()
        )

        # ====================================================
        # PRICE CHANGE
        # ====================================================

        group["change_1"] = (
            group["price"]
            .pct_change(
                fill_method=None
            )
        )

        # ====================================================
        # VOLATILITY
        # ====================================================

        group["volatility_3"] = (
            group["price"]
            .rolling(
                window=3,
                min_periods=2
            )
            .std()
        )

        # ====================================================
        # JARAK HARI DARI DATA SEBELUMNYA
        # ====================================================

        group["days_since_previous"] = (
            group["recorded_date"]
            .diff()
            .dt.days
        )

        # ====================================================
        # FITUR TANGGAL
        # ====================================================

        group["day_of_week"] = (
            group["recorded_date"]
            .dt.dayofweek
        )

        group["day_of_month"] = (
            group["recorded_date"]
            .dt.day
        )

        group["month"] = (
            group["recorded_date"]
            .dt.month
        )

        group["year"] = (
            group["recorded_date"]
            .dt.year
        )

        results.append(group)

    if not results:
        raise ValueError(
            "Tidak ada data yang bisa diproses untuk feature engineering."
        )

    return pd.concat(
        results,
        ignore_index=True
    )


# ============================================================
# TARGET BERDASARKAN HARI KALENDER
# ============================================================

def add_calendar_target(
    df,
    horizon
):
    target_column = f"target_{horizon}"
    target_date_column = f"target_date_{horizon}"

    df[target_column] = np.nan
    df[target_date_column] = pd.NaT

    for commodity_id, group in df.groupby(
        "commodity_id"
    ):
        group = group.sort_values(
            "recorded_date"
        )

        dates = (
            group["recorded_date"]
            .to_numpy(
                dtype="datetime64[ns]"
            )
        )

        prices = (
            group["price"]
            .to_numpy(
                dtype=float
            )
        )

        indexes = group.index.to_numpy()

        for position, row_index in enumerate(
            indexes
        ):
            current_date = pd.Timestamp(
                dates[position]
            )

            desired_date = (
                current_date +
                pd.Timedelta(
                    days=horizon
                )
            )

            # Cari tanggal pertama yang >= target
            future_position = np.searchsorted(
                dates,
                np.datetime64(desired_date),
                side="left"
            )

            if future_position >= len(dates):
                continue

            actual_date = pd.Timestamp(
                dates[future_position]
            )

            gap_days = (
                actual_date -
                desired_date
            ).days

            # Jangan pakai target kalau terlalu jauh
            if (
                gap_days < 0 or
                gap_days > MAX_TARGET_GAP_DAYS
            ):
                continue

            df.loc[
                row_index,
                target_column
            ] = prices[
                future_position
            ]

            df.loc[
                row_index,
                target_date_column
            ] = actual_date

    return df


# ============================================================
# MAPE
# ============================================================

def calculate_mape(
    y_true,
    y_pred
):
    y_true = np.asarray(
        y_true,
        dtype=float
    )

    y_pred = np.asarray(
        y_pred,
        dtype=float
    )

    mask = y_true != 0

    if not mask.any():
        return None

    mape = np.mean(
        np.abs(
            (
                y_true[mask] -
                y_pred[mask]
            ) /
            y_true[mask]
        )
    ) * 100

    return float(mape)


# ============================================================
# TRAIN MODEL
# ============================================================

def train_model(
    df,
    horizon
):
    target_column = f"target_{horizon}"

    numeric_features = [
        "price",
        "lag_1",
        "lag_2",
        "lag_3",
        "ma_3",
        "ma_5",
        "change_1",
        "volatility_3",
        "days_since_previous",
        "day_of_week",
        "day_of_month",
        "month",
        "year"
    ]

    categorical_features = [
        "commodity_id"
    ]

    features = (
        categorical_features +
        numeric_features
    )

    dataset = df[
        features +
        [
            target_column,
            "recorded_date"
        ]
    ].copy()

    dataset = dataset.replace(
        [np.inf, -np.inf],
        np.nan
    )

    dataset = dataset.dropna(
        subset=
        features +
        [target_column]
    )

    print()
    print(
        f"[HORIZON {horizon} HARI]"
    )

    print(
        f"Sample tersedia : {len(dataset)}"
    )

    # ========================================================
    # DATA MINIMUM
    # ========================================================

    if len(dataset) < 10:
        print(
            "Data training masih terlalu sedikit."
        )

        return None

    # ========================================================
    # SORT TIME
    # ========================================================

    dataset = dataset.sort_values(
        "recorded_date"
    ).reset_index(drop=True)

    # ========================================================
    # TRAIN / TEST SPLIT
    # ========================================================

    split_index = int(
        len(dataset) * 0.8
    )

    if split_index < 1:
        return None

    if split_index >= len(dataset):
        split_index = (
            len(dataset) - 1
        )

    train = dataset.iloc[
        :split_index
    ]

    test = dataset.iloc[
        split_index:
    ]

    if len(test) == 0:
        print(
            "Data testing kosong."
        )

        return None

    X_train = train[
        features
    ]

    y_train = train[
        target_column
    ]

    X_test = test[
        features
    ]

    y_test = test[
        target_column
    ]

    # ========================================================
    # PREPROCESSING
    # ========================================================

    preprocessor = ColumnTransformer(
        transformers=[
            (
                "commodity",
                OneHotEncoder(
                    handle_unknown="ignore"
                ),
                categorical_features
            ),
            (
                "numeric",
                "passthrough",
                numeric_features
            )
        ]
    )

    # ========================================================
    # RANDOM FOREST
    # ========================================================

    random_forest = RandomForestRegressor(
        n_estimators=300,
        max_depth=8,
        min_samples_leaf=1,
        random_state=RANDOM_STATE,
        n_jobs=-1
    )

    model = Pipeline(
        steps=[
            (
                "preprocessor",
                preprocessor
            ),
            (
                "model",
                random_forest
            )
        ]
    )

    # ========================================================
    # TRAINING
    # ========================================================

    model.fit(
        X_train,
        y_train
    )

    # ========================================================
    # PREDICTION
    # ========================================================

    predictions = model.predict(
        X_test
    )

    # ========================================================
    # METRICS
    # ========================================================

    mae = mean_absolute_error(
        y_test,
        predictions
    )

    rmse = np.sqrt(
        mean_squared_error(
            y_test,
            predictions
        )
    )

    mape = calculate_mape(
        y_test,
        predictions
    )

    print()
    print(
        "========================================"
    )

    print(
        f"MODEL HORIZON {horizon} HARI"
    )

    print(
        "========================================"
    )

    print(
        f"Total sample : {len(dataset)}"
    )

    print(
        f"Training     : {len(train)}"
    )

    print(
        f"Testing      : {len(test)}"
    )

    print(
        f"MAE          : Rp{mae:,.2f}"
    )

    print(
        f"RMSE         : Rp{rmse:,.2f}"
    )

    if mape is not None:
        print(
            f"MAPE         : {mape:.2f}%"
        )

    # ========================================================
    # SAVE MODEL
    # ========================================================

    model_path = os.path.join(
        MODEL_DIR,
        f"model_{horizon}.pkl"
    )

    joblib.dump(
        {
            "model": model,
            "horizon": horizon,
            "features": features,
            "numeric_features": numeric_features,
            "categorical_features": categorical_features
        },
        model_path
    )

    print(
        f"Model saved  : {model_path}"
    )

    return {
        "horizon": horizon,
        "samples": int(
            len(dataset)
        ),
        "training_samples": int(
            len(train)
        ),
        "testing_samples": int(
            len(test)
        ),
        "mae": float(
            mae
        ),
        "rmse": float(
            rmse
        ),
        "mape": (
            float(mape)
            if mape is not None
            else None
        ),
        "model_path": model_path
    }


# ============================================================
# MAIN
# ============================================================

def main():
    print()
    print(
        "========================================"
    )
    print(
        "TITIKTANI MACHINE LEARNING TRAINING"
    )
    print(
        "========================================"
    )

    # ========================================================
    # LOAD DATA
    # ========================================================

    df = load_data()

    # ========================================================
    # FEATURES
    # ========================================================

    df = create_features(
        df
    )

    # ========================================================
    # TARGET 3 / 6 / 8 HARI
    # ========================================================

    for horizon in HORIZONS:
        df = add_calendar_target(
            df,
            horizon
        )

    # ========================================================
    # DEBUG TARGET
    # ========================================================

    print()
    print(
        "JUMLAH TARGET YANG TERBENTUK"
    )

    print(
        "----------------------------------------"
    )

    for horizon in HORIZONS:
        target_column = (
            f"target_{horizon}"
        )

        count = (
            df[target_column]
            .notna()
            .sum()
        )

        print(
            f"{horizon} hari : {count} target"
        )

    # ========================================================
    # TRAIN
    # ========================================================

    metrics = []

    for horizon in HORIZONS:
        result = train_model(
            df,
            horizon
        )

        if result:
            metrics.append(
                result
            )

    # ========================================================
    # SAVE METRICS
    # ========================================================

    metrics_path = os.path.join(
        MODEL_DIR,
        "metrics.json"
    )

    with open(
        metrics_path,
        "w",
        encoding="utf-8"
    ) as file:
        json.dump(
            metrics,
            file,
            indent=4
        )

    # ========================================================
    # RESULT
    # ========================================================

    print()
    print(
        "========================================"
    )

    print(
        "TRAINING SELESAI"
    )

    print(
        "========================================"
    )

    if metrics:
        print(
            f"Metrics tersimpan: {metrics_path}"
        )

        print()
        print(
            "Model yang berhasil dibuat:"
        )

        for item in metrics:
            print(
                f"- model_{item['horizon']}.pkl"
            )

    else:
        print(
            "Belum ada model yang berhasil dibuat."
        )

        print(
            "Data historis mungkin masih terlalu sedikit "
            "untuk fitur dan horizon yang dipilih."
        )


# ============================================================
# RUN
# ============================================================

if __name__ == "__main__":
    main()