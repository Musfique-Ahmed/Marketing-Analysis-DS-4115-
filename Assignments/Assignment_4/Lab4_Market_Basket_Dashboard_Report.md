<div align="center">

# MARKET BASKET ANALYSIS
### Apriori Association Rule Mining · Python · Power BI

**Marketing Analytics — Lab 04**

<p>
  <img src="assets/key-metrics.svg" alt="Lab 4 key metrics: 8,000 baskets, 28 products, 56 frequent itemsets and 84 rules" width="100%">
</p>

*An end-to-end workflow: synthetic POS data → Boolean basket matrix → frequent itemsets → association rules → interactive Power BI dashboard.*

</div>

---

## Project overview

This laboratory exercise implements a complete **Market Basket Analysis (MBA)** pipeline. The objective is to discover products that frequently occur together in retail transactions and express those patterns as directional association rules.

The analysis was implemented in a Jupyter notebook using **Python, pandas, NumPy, and mlxtend**. The resulting rule table was exported to CSV and used to build an interactive report in **Microsoft Power BI Desktop**.

> **Data provenance and interpretation:** the transaction data in this lab is synthetic. The notebook deliberately generates baskets from predefined product bundles to demonstrate the mechanics of Apriori. Therefore, the discovered associations are evidence that the algorithm recovered patterns embedded in the generator—not evidence of real-world customer behavior, causal effects, or measured sales uplift.

## At a glance

| Dimension | Result |
|---|---:|
| Unique shopping baskets | **8,000** |
| Distinct products | **28** |
| POS line items | **29,457** |
| Mean basket size | **3.68 items** |
| Frequent itemsets at 3% support | **56** |
| Rules generated at lift ≥ 1.5 | **84** |
| Rules retained by final filter | **84** |
| Missing values in Boolean matrix | **0** |

## Final Power BI dashboard

The final report combines four complementary views: a lift-based cross-sell affinity matrix, a force-directed relationship graph, an association-rule detail table, and interactive Antecedent and Confidence slicers.

<p align="center">
  <img src="assets/screenshots/07-final-powerbi-dashboard.png" alt="Final Power BI Market Basket Analytics dashboard" width="100%">
</p>

<sub><b>Figure 1.</b> Submitted Power BI Desktop dashboard screenshot. The top matrix highlights lift values; the bottom section contains the force-directed graph, slicers, and association-rule table.</sub>

### Dashboard components

| Component | Configuration | Analytical purpose |
|---|---|---|
| Product Cross-Sell Affinity Matrix | Rows = Antecedent; Columns = Consequent; Values = Average of lift | Scan rule strength across product combinations |
| Conditional background formatting | Light-to-green gradient | Make higher lift values visually prominent |
| Force-Directed Graph | Source = Antecedent; Target = Consequent; Weight = Average of lift | Explore the relationship structure between rule sides |
| Association Rules Table | Antecedent, Consequent, confidence, support, lift | Inspect and compare individual rules |
| Antecedent slicer | Categorical selection | Focus on rules with a selected left-hand side |
| Confidence slicer | Numeric range | Restrict the visible rules to a confidence interval |

**Visual modeling note:** Antecedents and consequents can contain multiple products. In the exported rule table they remain combined string labels; the graph therefore represents rule sides as labels and does not automatically split a multi-product set into separate product nodes.

---

## 1. Analytical workflow

The workflow below is intentionally **horizontal and compact** so it communicates the sequence without consuming a full page of vertical space. The GIF uses a subtle moving highlight to emphasize each stage; the static SVG is available as a fallback.

<p align="center">
  <img src="assets/workflow-animated.gif" alt="Animated horizontal Market Basket Analysis workflow" width="100%">
</p>

<details>
<summary>Static SVG fallback / high-resolution diagram</summary>

<p align="center">
  <img src="assets/workflow-horizontal.svg" alt="Horizontal workflow diagram" width="100%">
</p>
</details>

### Pipeline stages

1. **Generate:** create reproducible synthetic retail baskets.
2. **Transform:** pivot long-form POS logs into a basket-by-product matrix.
3. **Encode:** represent each product as present (`True`) or absent (`False`).
4. **Mine:** apply Apriori to discover frequent itemsets.
5. **Evaluate:** generate directional rules and filter by support, confidence, and lift.
6. **Visualize:** export a clean CSV and build the Power BI report.

---

## 2. Dataset engineering

### 2.1 Why synthetic POS data?

Market Basket Analysis requires transaction-level data where each transaction contains a set of purchased products. Real retailer data is often private or commercially sensitive. For this lab, the notebook constructs a controlled synthetic dataset so the complete workflow can be executed and reproduced.

A fixed random seed (`42`) is used so the random sampling process can be reproduced. The generator creates **8,000 baskets** from a retail catalog containing 28 distinct products.

### 2.2 Product bundle design

The notebook defines eight primary bundles that encode plausible co-purchase behavior.

| Bundle | Products |
|---|---|
| Bakery and dairy | Artisan Bread, Organic Butter, Whole Milk |
| Bakery and jam | Artisan Bread, Strawberry Jam, Whole Milk |
| Coffee | Arabica Coffee, Raw Sugar, Oat Creamer |
| Coffee and pastry | Arabica Coffee, Croissant |
| Computer accessories | Wireless Mouse, USB-C Hub, Laptop Sleeve |
| Pasta meal | Pasta Penne, Marinara Sauce, Parmesan Cheese |
| Snack | Tortilla Chips, Salsa Dip, Guacamole |
| Personal care | Shampoo, Conditioner, Body Wash |

Eight additional standalone products are sampled independently: Sparkling Water, Dark Chocolate, Bananas, Greek Yogurt, Paper Towels, AA Batteries, Notebook, and Olive Oil.

**Why bundles were defined:** Apriori needs repeated co-occurrence to identify frequent patterns. Defining bundles creates a controlled pattern structure that makes the behavior of frequent-itemset mining observable. This is a pedagogical design choice, but it also introduces a known limitation: the patterns are partly predetermined.

### 2.3 Transaction-generation logic

For each basket, the generator:

- assigns a unique identifier such as `BKT_00001`;
- selects one primary bundle;
- samples zero, one, or two additional standalone products with probabilities `0.40`, `0.40`, and `0.20`;
- merges the selected items and removes duplicates;
- records one row per product with `Quantity = 1`.

The raw POS table contains three fields:

| Field | Description |
|---|---|
| `BasketID` | Unique identifier for a shopping basket |
| `Product` | Product purchased in that basket |
| `Quantity` | Purchased quantity; generated as 1 |

**Notebook evidence — generated POS log**

<p align="center">
  <img src="assets/screenshots/01-transaction-log.png" alt="Notebook output showing generated POS line items and basket identifiers" width="100%">
</p>

<sub><b>Figure 2.</b> The notebook reports 29,457 line items across 8,000 unique baskets and displays the first transaction records.</sub>

### 2.4 Dataset sanity checks

The mean basket size is:

\[
\text{Mean basket size} = \frac{29,457}{8,000} \approx 3.68
\]

This is the average number of recorded product line items per basket. It is a descriptive property of the generated dataset, not a customer-level behavioral statistic.

---

## 3. Transaction matrix and Boolean encoding

### 3.1 Why pivot the data?

The raw POS log is in **long format**: one row represents one product in one basket. Apriori expects a transaction representation where each row is a basket and each product is a feature/column.

The notebook groups records by `BasketID` and `Product`, sums `Quantity`, unstacks the product dimension, and fills absent product-basket combinations with zero.

```python
basket_matrix = (
    pos_df.groupby(["BasketID", "Product"])["Quantity"]
    .sum()
    .unstack()
    .fillna(0)
)
```

The output is an **8,000 × 28** matrix.

### 3.2 Why Boolean values?

The mining question is whether a product occurs in a basket—not how many units of it were purchased. Positive quantities are therefore mapped to `True`; zero quantities are mapped to `False`.

```python
basket_encoded = basket_matrix.map(
    lambda x: True if x > 0 else False
)
```

This representation:
- expresses transaction presence/absence explicitly;
- avoids treating quantity as a separate frequency weight;
- provides Boolean input for `mlxtend` frequent-pattern mining.

### 3.3 Validation evidence

The notebook validates the matrix dimensions, missing-value count, Boolean data types, and total purchased item occurrences.

<p align="center">
  <img src="assets/screenshots/02-boolean-matrix-validation.png" alt="Boolean basket matrix and validation output from the notebook" width="100%">
</p>

<sub><b>Figure 3.</b> The displayed validation confirms 8,000 baskets, 28 product columns, zero missing values, Boolean column types, and 29,457 purchased item occurrences.</sub>

| Validation | Result | Why it matters |
|---|---:|---|
| Basket rows | 8,000 | Confirms transaction count |
| Product columns | 28 | Confirms feature/catalog width |
| Missing values | 0 | Prevents ambiguous transaction states |
| All columns Boolean | `True` | Confirms expected input representation |
| Sum of Boolean occurrences | 29,457 | Reconciles with generated line items |

The final equality between Boolean `True` values and the raw line-item count is expected here because each basket-product pair is deduplicated and each generated line item has quantity 1.

---

## 4. Frequent itemset mining with Apriori

### 4.1 Why Apriori?

Apriori discovers sets of products that occur together frequently. It relies on the **downward-closure property**:

> If an itemset is frequent, every non-empty subset of that itemset must also be frequent.

This property enables candidate pruning. If a subset is already infrequent, a larger candidate containing that subset cannot be frequent and does not need to be retained.

### 4.2 Minimum support = 0.03

The notebook uses a minimum support threshold of **3%**.

\[
\text{Minimum basket count} = 0.03 \times 8,000 = 240
\]

An itemset must therefore occur in at least 240 baskets to be considered frequent.

**Reason for the threshold:** 3% provides a practical demonstration threshold: it removes very rare combinations while retaining recurring patterns. It is an analytical parameter selected for this dataset, not a universal retail standard. In a real deployment, support should be tuned to transaction volume, product velocity, catalog size, and business goals.

### 4.3 Implementation

```python
frequent_itemsets = apriori(
    basket_encoded,
    min_support=0.03,
    use_colnames=True
)

frequent_itemsets["length"] = (
    frequent_itemsets["itemsets"].apply(lambda x: len(x))
)
```

`use_colnames=True` keeps product names in the output rather than returning only encoded column positions. The `length` field records the number of products in each itemset.

### 4.4 Results

The notebook discovers **56 frequent itemsets**.

<p align="center">
  <img src="assets/screenshots/03-frequent-itemsets.png" alt="Apriori output showing 56 frequent itemsets sorted by support" width="100%">
</p>

<sub><b>Figure 4.</b> Apriori output: total frequent itemsets discovered and the highest-support itemsets.</sub>

Examples visible in the notebook output:

| Itemset | Support | Interpretation |
|---|---:|---|
| Arabica Coffee | 0.250625 | Present in about 25.06% of baskets |
| Artisan Bread | 0.248250 | Present in about 24.83% of baskets |
| Whole Milk | 0.248250 | Present in about 24.83% of baskets |
| Artisan Bread + Whole Milk | 0.248250 | Both products occur in about 24.83% of baskets |
| Strawberry Jam + Whole Milk | 0.128875 | Both products occur in about 12.89% of baskets |
| Artisan Bread + Strawberry Jam + Whole Milk | 0.128875 | The three-product set occurs in about 12.89% of baskets |

Support is calculated as:

\[
\operatorname{support}(X)=\frac{\text{Number of baskets containing }X}
{\text{Total number of baskets}}
\]

For example, a support of `0.128875` means that approximately 12.8875% of all baskets contain the specified itemset.

---

## 5. Association rule generation

### 5.1 Rule direction

An association rule has the form:

\[
X \Rightarrow Y
\]

- **Antecedent (X):** the left-hand side of the rule.
- **Consequent (Y):** the right-hand side of the rule.

Rules are directional. The rule `X → Y` does not imply that `Y → X` has the same confidence. Association rules describe co-occurrence, not causation.

### 5.2 Evaluation metrics

| Metric | Definition | Interpretation |
|---|---|---|
| Support | \(P(X \cup Y)\) | Fraction of all baskets containing both sides |
| Confidence | \(P(Y \mid X)=P(X\cup Y)/P(X)\) | Fraction of X baskets that also contain Y |
| Lift | \(P(Y\mid X)/P(Y)\) | Conditional frequency relative to the baseline frequency of Y |
| Leverage | \(P(X\cup Y)-P(X)P(Y)\) | Observed co-occurrence minus independence expectation |
| Conviction | \((1-P(Y))/(1-\text{confidence})\) | Directional implication measure |

**Lift interpretation**

- `Lift > 1`: positive association.
- `Lift = 1`: independence under this measure.
- `Lift < 1`: negative association.

Confidence alone can be misleading when the consequent is already common. Lift compares the conditional probability with the consequent's baseline probability, which helps identify relationships that are stronger than expected under independence.

### 5.3 Rule-generation configuration

The notebook generates rules using lift as the evaluation metric and sets the minimum lift threshold to `1.5`.

```python
rules = association_rules(
    frequent_itemsets,
    metric="lift",
    min_threshold=1.5
)
```

The notebook produces **84 association rules**.

### 5.4 Strong-rule filtering

A second filtering step applies three conditions:

| Filter | Threshold | Rationale |
|---|---:|---|
| Support | ≥ 0.04 | Retain rules occurring in at least 4% of baskets |
| Confidence | ≥ 0.40 | Retain rules with at least 40% conditional occurrence |
| Lift | ≥ 1.50 | Retain positive associations above the selected baseline |

```python
strong_rules = rules[
    (rules["support"] >= 0.04) &
    (rules["confidence"] >= 0.40) &
    (rules["lift"] >= 1.5)
].copy()
```

All **84 generated rules** pass these additional filters in this synthetic dataset. This is a property of the generated transactions and must not be generalized to real retail data.

### 5.5 Example rules and interpretation

| Association rule | Support | Confidence | Lift |
|---|---:|---:|---:|
| Arabica Coffee → Croissant | 0.126625 | 0.505237 | 3.990025 |
| Croissant → Arabica Coffee | 0.126625 | 1.000000 | 3.990025 |
| Arabica Coffee → Oat Creamer | 0.124000 | 0.494763 | 3.990025 |
| Oat Creamer → Arabica Coffee | 0.124000 | 1.000000 | 3.990025 |
| Organic Butter → Artisan Bread | 0.119375 | 1.000000 | 4.028197 |
| Artisan Bread → Organic Butter | 0.119375 | 0.480866 | 4.028197 |

The two directions of a rule share the same support and lift, but confidence differs because the antecedent frequencies differ. In the generated data, every basket containing Croissant also contains Arabica Coffee, so `Croissant → Arabica Coffee` has confidence 1.0. Arabica Coffee appears in additional baskets without Croissant, so the reverse confidence is lower.

### 5.6 Top exported rules

The notebook sorts the final rule table by lift in descending order. Its highest-lift rules include relationships among Pasta Penne, Marinara Sauce, and Parmesan Cheese, with lift around **8.2136**.

<p align="center">
  <img src="assets/screenshots/04-top-association-rules.png" alt="Top exported association rules showing support, confidence, lift, leverage and conviction" width="100%">
</p>

<sub><b>Figure 5.</b> Notebook output of the final rule table, sorted by lift. The strongest displayed rules include the pasta-meal product combinations.</sub>

**Conviction caveat:** Some rules have confidence exactly equal to 1.0, causing conviction to appear as `inf`. This occurs because the conviction denominator is `1 − confidence`, which becomes zero. It is mathematically consistent with the formula, but in this synthetic dataset it is also a consequence of deterministic bundle construction—not proof of a universal or causal relationship.

---

## 6. Rule formatting and CSV export

The `mlxtend` output stores antecedents and consequents as `frozenset` objects. These are useful in Python, but are not ideal labels for Power BI. The notebook converts each set to a sorted, comma-separated string.

```python
strong_rules["Antecedent"] = strong_rules["antecedents"].apply(
    lambda x: ", ".join(sorted(list(x)))
)

strong_rules["Consequent"] = strong_rules["consequents"].apply(
    lambda x: ", ".join(sorted(list(x)))
)
```

The final export keeps the following columns:

- `Antecedent`
- `Consequent`
- `support`
- `confidence`
- `lift`
- `leverage`
- `conviction`

Numeric values are rounded to four decimal places and rules are sorted by lift descending.

```python
export_cols = [
    "Antecedent",
    "Consequent",
    "support",
    "confidence",
    "lift",
    "leverage",
    "conviction"
]

final_rules_df = (
    strong_rules[export_cols]
    .round(4)
    .sort_values(by="lift", ascending=False)
)

final_rules_df.to_csv(
    "apriori_association_rules.csv",
    index=False
)
```

The notebook exports **84 high-impact rules** to `apriori_association_rules.csv`. The raw POS line-item table is separately exported to `retail_pos_basket_logs.csv`.

### Why this export transformation matters

| Python representation | Power BI-ready representation | Benefit |
|---|---|---|
| `frozenset({"A", "B"})` | `"A, B"` | Human-readable label |
| Floating-point metric | Rounded numeric value | Cleaner table presentation |
| Unordered rule output | Sorted by lift descending | High-lift rules appear first |
| Nested rule objects | Flat CSV columns | Easier import and field assignment |

---

## 7. Power BI dashboard design and implementation

### 7.1 Importing the rule table

The exported `apriori_association_rules.csv` is imported into Power BI. The fields are assigned according to the analytical role of each visual. The report uses the antecedent and consequent as categorical dimensions and lift, confidence, and support as measures.

### 7.2 Product Cross-Sell Affinity Matrix

The matrix is configured as follows:

| Power BI field well | Field |
|---|---|
| Rows | Antecedent |
| Columns | Consequent |
| Values | Average of lift |

The background color uses conditional formatting with a light-to-green gradient. This makes higher-lift cells more visually prominent.

<p align="center">
  <img src="assets/screenshots/06-powerbi-matrix-formatting-applied.png" alt="Power BI conditional formatting dialog configured with a gradient based on average lift" width="100%">
</p>

<sub><b>Figure 6.</b> Matrix screenshot after the green background gradient was applied to lift values.</sub>

**Why average of lift?** Lift is the selected strength metric for the matrix. Using the average aggregation allows Power BI to summarize lift in the matrix's current filter context. For a one-row-per-rule table, the value corresponds to the individual rule's lift; if duplicate rule combinations are introduced, the average will summarize them.

### 7.3 Force-directed relationship graph

The force-directed graph is configured with:

| Field well | Field |
|---|---|
| Source | Antecedent |
| Target | Consequent |
| Weight | Average of lift |

The graph provides a network-oriented view of the rule relationships. It complements the matrix: the matrix is suited to scanning a cross-tabulated rule space, while the graph emphasizes connectivity among rule-side labels.

**Interpretation note:** Since multi-item antecedents and consequents remain combined text values, a multi-product set may appear as one graph node label. The report does not claim that each product in a bundle has been decomposed into a separate graph node.

### 7.4 Association-rule detail table

The final table displays:

- Antecedent
- Consequent
- confidence
- support
- lift

This view is intended for precise rule inspection. It provides the numeric evidence behind the color-coded matrix and network view.

### 7.5 Interactive filtering

Two slicers are included:

- **Antecedent:** filter rules by the left-hand side of the association.
- **Confidence:** set a numeric confidence interval.

These slicers make the report interactive without requiring the user to manually search the full rule table. The submitted dashboard screenshot shows the confidence range beginning at approximately 0.48.

### 7.6 Final dashboard evidence

<p align="center">
  <img src="assets/screenshots/06-powerbi-matrix-formatting-applied.png" alt="Power BI matrix and force-directed graph with association rule table" width="100%">
</p>

<sub><b>Figure 7.</b> Power BI matrix with the green lift gradient applied; the final dashboard layout is shown in Figure 8.</sub>

<p align="center">
  <img src="assets/screenshots/07-final-powerbi-dashboard.png" alt="Final completed Power BI dashboard" width="100%">
</p>

<sub><b>Figure 8.</b> Final submitted Power BI dashboard layout.</sub>

---

## 8. Findings and potential business applications

The strongest recurring relationships in the generated dataset align with the bundle structure.

| Product group | Observed pattern | Potential application |
|---|---|---|
| Coffee and pastry | Arabica Coffee, Oat Creamer, Raw Sugar, Croissant | Cross-sell recommendations or coffee bundle experiments |
| Bakery and dairy | Artisan Bread, Whole Milk, Organic Butter, Strawberry Jam | Product adjacency or breakfast bundles |
| Pasta meal | Pasta Penne, Marinara Sauce, Parmesan Cheese | Meal-kit or multi-item promotion hypotheses |
| Personal care | Shampoo, Conditioner, Body Wash | Routine-based bundle suggestions |
| Computer accessories | Wireless Mouse, USB-C Hub, Laptop Sleeve | Accessory recommendations |

These are **hypotheses for business use**, not outcomes measured in the lab. A real retailer would need to test whether recommendations improve conversion, basket value, gross margin, or customer experience.

### What the metrics can and cannot tell a business

| Metric | Can help answer | Cannot establish by itself |
|---|---|---|
| Support | Is the combination common enough to matter? | Profitability or incremental demand |
| Confidence | How often does Y appear when X appears? | Causal influence of X on Y |
| Lift | Is the relationship stronger than baseline co-occurrence? | Whether a promotion will increase sales |
| Leverage | How much excess co-occurrence exists over independence? | Financial impact |
| Conviction | How strongly does the directional rule depart from implication-error expectation? | Guaranteed future behavior |

---

## 9. Critical evaluation and limitations

1. **Synthetic data:** the data is generated from predefined bundles. The discovered rules are partly embedded in the data-generation process.
2. **No customer-level identifiers:** customer segmentation, loyalty, and repeat-purchase behavior cannot be evaluated.
3. **No temporal information:** seasonality, trends, and changes in buying patterns cannot be measured.
4. **No commercial variables:** price, discount, margin, inventory, and promotion data are absent.
5. **No causal inference:** association rules measure co-occurrence and do not establish causation.
6. **Threshold sensitivity:** support, confidence, and lift thresholds affect the number and nature of retained rules.
7. **Perfect confidence and infinite conviction:** deterministic bundle generation can produce confidence 1.0 and infinite conviction.
8. **No independent validation:** the discovered rules were not tested on a holdout period or an independent real-world dataset.
9. **Network graph granularity:** combined multi-product rule sides are displayed as combined labels rather than decomposed product-level edges.

### Recommended next steps for a real retail deployment

- Replace synthetic transactions with anonymized POS baskets.
- Validate rules on a later time window or holdout sample.
- Add product margin, price, promotion, and inventory context.
- Compare recommendations against a baseline using controlled experiments.
- Monitor rule stability over time and across customer/store segments.

---

## 10. Reproducibility and deliverables

### Files used in this lab

| File | Role |
|---|---|
| `Lab4_Market_Basket_Apriori.ipynb` | Executable Python workflow |
| `retail_pos_basket_logs.csv` | Generated raw POS line-item data |
| `apriori_association_rules.csv` | Formatted association rules for Power BI |
| `Lab4_Market_Basket_Dashboard.pbix` | Editable Power BI report |
| `Lab4_Market_Basket_Dashboard.pdf` | Submitted dashboard export |
| `assets/` | Screenshots and report diagrams used in this README |

### Reproduction sequence

1. Open the submitted notebook in Jupyter or Google Colab.
2. Run the dependency installation cell.
3. Execute the notebook from top to bottom.
4. Confirm the generated basket, itemset, and rule counts.
5. Locate the generated CSV files.
6. Import `apriori_association_rules.csv` into Power BI.
7. Recreate or inspect the visual field assignments documented above.

### Environment and dependencies

```bash
pip install pandas numpy mlxtend
```

The notebook uses `mlxtend.frequent_patterns.apriori` and `association_rules`.

---

## 11. Conclusion

This lab demonstrates how transaction-level data can be transformed into interpretable product associations through frequent-itemset mining and association-rule evaluation. The workflow generated 8,000 synthetic baskets, transformed them into an 8,000 × 28 Boolean matrix, identified 56 frequent itemsets, and produced 84 association rules. All 84 rules passed the final support, confidence, and lift filters in this generated dataset.

The Power BI report translates the exported rules into three complementary analytical views—a lift affinity matrix, a force-directed relationship graph, and a rule detail table—supported by Antecedent and Confidence slicers.

The central methodological takeaway is that **Apriori provides a systematic way to identify recurring product combinations**, while support, confidence, and lift provide complementary evidence for interpreting those combinations. The results are useful as a demonstration of the method; real merchandising decisions require validation on observed retail transactions and evaluation against commercial outcomes.

---

<div align="center">

**Lab 04 · Marketing Analytics**

*Market Basket Analysis using Apriori Association Rule Mining*

</div>
