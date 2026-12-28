import csv
import importlib.util
import random
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).parents[1] / "survey" / "analyse_survey.py"
MISSING = [m for m in ("pandas", "scipy", "statsmodels") if not importlib.util.find_spec(m)]
RATINGS = {"psi": 5, "bt": 4, "pi": 4}


def answers(per_arm, trust_gain=0.0):
    """Made-up answers with some noise. trust_gain is added to trust in the explained group."""
    r, rows = random.Random(1), []
    for arm in ("short", "explained"):
        for i in range(per_arm):
            row = {"id": f"{arm}{i}", "arm": arm, "attention": 6, "totalSeconds": 120, "clear2": r.uniform(3, 5)}
            for name, count in RATINGS.items():
                gain = trust_gain if name == "bt" and arm == "explained" else 0
                row.update({f"{name}{k}": r.uniform(2, 5) + gain for k in range(1, count + 1)})
            rows.append(row)
    return rows


@unittest.skipIf(MISSING, f"not installed: {', '.join(MISSING)}")
class TestAnalyseSurvey(unittest.TestCase):
    def run_script(self, rows, ok=True):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "answers.csv"
            with open(path, "w", newline="") as f:
                writer = csv.DictWriter(f, rows[0])
                writer.writeheader()
                writer.writerows(rows)
            r = subprocess.run([sys.executable, str(SCRIPT), str(path)], capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode == 0, ok, r.stderr)
        return r

    def test_repeated_careless_and_rushed_answers_are_dropped(self):
        good = answers(30)
        bad = [good[0], {**good[0], "id": "careless", "attention": 3}, {**good[0], "id": "rushed", "totalSeconds": 59}]
        edge = [{**good[0], "id": "edge", "totalSeconds": 60}]
        first = self.run_script(good + bad + edge).stdout.splitlines()[0]
        self.assertEqual(first, "64 answers, 61 kept (31 short label, 30 explained label)")

    def test_too_few_answers_stop_the_analysis(self):
        self.assertIn("Too few answers", self.run_script(answers(19), ok=False).stderr)
        self.run_script(answers(20))

    def test_under_200_answers_is_a_pilot(self):
        self.assertIn("pilot", self.run_script(answers(99)).stdout)
        self.assertNotIn("pilot", self.run_script(answers(100)).stdout)

    def test_a_real_trust_difference_is_found(self):
        out = self.run_script(answers(60, trust_gain=1.5)).stdout
        line = next(x for x in out.splitlines() if "Brand trust" in x)
        short, explained, diff, low, high, d, p, holm = map(float, re.findall(r"-?\d+\.\d+", line))
        self.assertAlmostEqual(diff, explained - short, places=2)
        self.assertGreater(low, 1)
        self.assertLess(high, 2)
        self.assertGreater(d, 0)
        self.assertLess(p, 0.001)
        self.assertGreaterEqual(holm, p)

    def test_connection_result_is_reported(self):
        self.assertRegex(self.run_script(answers(60)).stdout, r"depend on connection\? -?\d\.\d+ \(-?\d\.\d+ to -?\d\.\d+\), p = \d\.\d+")


if __name__ == "__main__":
    unittest.main()
