import unittest
import subprocess
import sys
import os
import tempfile
import csv
import shutil
from pathlib import Path

try:
    import pandas
    HAS_PANDAS = True
except ImportError:
    HAS_PANDAS = False


@unittest.skipUnless(HAS_PANDAS, "pandas is not installed")
class TestDsBuilder(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.tmpdir = tempfile.mkdtemp()
        script_path = Path(__file__).parents[2] / 'Assignments' / 'Assignment_1' / 'ds_builder.py'
        result = subprocess.run(
            [sys.executable, str(script_path)],
            cwd=cls.tmpdir,
            capture_output=True,
            text=True,
        )
        if result.returncode != 0:
            raise RuntimeError(f"Script failed:\n{result.stderr}")

        cls.products = []
        with open(os.path.join(cls.tmpdir, "Products.csv"), newline="", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            cls.product_columns = reader.fieldnames
            cls.products = list(reader)

        cls.marketing = []
        with open(os.path.join(cls.tmpdir, "Marketing_Spend.csv"), newline="", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            cls.marketing_columns = reader.fieldnames
            cls.marketing = list(reader)

        cls.transactions = []
        with open(os.path.join(cls.tmpdir, "Transactions.csv"), newline="", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            cls.transaction_columns = reader.fieldnames
            cls.transactions = list(reader)

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmpdir)

    # --- Row counts ---

    def test_products_row_count(self):
        self.assertEqual(len(self.products), 50)

    def test_marketing_row_count(self):
        self.assertEqual(len(self.marketing), 5)

    def test_transactions_row_count(self):
        self.assertGreaterEqual(len(self.transactions), 100_000)
        self.assertEqual(len(self.transactions), 105_000)

    # --- Columns ---

    def test_products_columns(self):
        self.assertEqual(self.product_columns, ["Product ID", "Product Name", "Unit Price"])

    def test_marketing_columns(self):
        self.assertEqual(self.marketing_columns, ["Acquisition Channel", "Total Spend", "New Customers Acquired"])

    def test_transactions_columns(self):
        self.assertEqual(
            self.transaction_columns,
            ["Transaction ID", "Customer ID", "Date", "Product ID", "Units Sold", "Acquisition Channel"],
        )

    # --- Unique IDs ---

    def test_product_ids_unique(self):
        ids = [row["Product ID"] for row in self.products]
        self.assertEqual(len(ids), len(set(ids)))

    def test_transaction_ids_unique(self):
        ids = [row["Transaction ID"] for row in self.transactions]
        self.assertEqual(len(ids), len(set(ids)))

    # --- Value ranges ---

    def test_unit_prices_range(self):
        for row in self.products:
            price = float(row["Unit Price"])
            self.assertGreaterEqual(price, 10.0)
            self.assertLessEqual(price, 250.0)

    def test_units_sold_range(self):
        for row in self.transactions:
            units = int(row["Units Sold"])
            self.assertGreaterEqual(units, 1)
            self.assertLessEqual(units, 5)

    # --- Referential integrity: product IDs exist in master ---

    def test_transaction_product_ids_in_master(self):
        valid_ids = {row["Product ID"] for row in self.products}
        for row in self.transactions:
            self.assertIn(row["Product ID"], valid_ids)

    # --- Referential integrity: channels exist in marketing master ---

    def test_transaction_channels_in_master(self):
        valid_channels = {row["Acquisition Channel"] for row in self.marketing}
        for row in self.transactions:
            self.assertIn(row["Acquisition Channel"], valid_channels)

    # --- Dates in 2025 ---

    def test_dates_in_2025(self):
        for row in self.transactions:
            date_str = row["Date"]
            self.assertTrue(date_str.startswith("2025-"), f"Date {date_str} is not in 2025")

    # --- Deterministic reproducibility ---

    def test_second_run_identical(self):
        tmpdir2 = tempfile.mkdtemp()
        try:
            script_path = Path(__file__).parents[2] / 'Assignments' / 'Assignment_1' / 'ds_builder.py'
            result = subprocess.run(
                [sys.executable, str(script_path)],
                cwd=tmpdir2,
                capture_output=True,
                text=True,
            )
            self.assertEqual(result.returncode, 0)

            for filename in ["Products.csv", "Marketing_Spend.csv", "Transactions.csv"]:
                with open(os.path.join(self.tmpdir, filename), "rb") as f1:
                    content1 = f1.read()
                with open(os.path.join(tmpdir2, filename), "rb") as f2:
                    content2 = f2.read()
                self.assertEqual(content1, content2, f"{filename} differs between runs")
        finally:
            shutil.rmtree(tmpdir2)


if __name__ == "__main__":
    unittest.main()
