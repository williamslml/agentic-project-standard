import pandas as pd


def build(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["tenure_years"] = df["tenure_months"] / 12
    return df[["tenure_years", "monthly_spend"]]
