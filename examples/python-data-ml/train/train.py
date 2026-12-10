import joblib
from sklearn.linear_model import LogisticRegression

from features.build import build
from ingest.load import load


def main() -> None:
    df = load()
    model = LogisticRegression().fit(build(df), df["churned"])
    joblib.dump(model, "models/churn.joblib")


if __name__ == "__main__":
    main()
