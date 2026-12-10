import pandas as pd

from features.build import build


def test_convierte_meses_en_anios():
    df = pd.DataFrame({"tenure_months": [24], "monthly_spend": [10.0]})
    assert build(df)["tenure_years"].iloc[0] == 2
