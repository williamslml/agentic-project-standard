import os

import pandas as pd

DATA_PATH = os.environ.get("DATA_PATH", "data/raw/customers.csv")


def load() -> pd.DataFrame:
    return pd.read_csv(DATA_PATH)
