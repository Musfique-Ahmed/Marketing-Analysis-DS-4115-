# TRUSTLAB

**How should a brand label its AI influencer without losing trust?**

DS 4115 Marketing Analytics, Fall 2026, United International University.
Team: Atkia Mona Rahi, Nahian Rahman Khushboo, Abu Anas, Musfique Ahmed Anik

## The answer in short

- **Always show the AI label.** In a 600-person experiment, it raised brand trust slightly (+0.20 points on a 1 to 7 scale, 95% interval 0.04 to 0.35).
- **The label works best on people who feel little connection to the influencer.** For people who feel very close to her, trust may fall. That group is small, so this is a warning.
- **Age, gender and platform do not show who will react well.** A brand has to ask. Two short questions are enough.
- **We found no clear effect on purchase intention.** We do not claim that the label raises sales.

## What is in this folder

| Path | What it is |
|---|---|
| [website/index.html](website/index.html) | The live demo. Double-click to open it. It works without internet. |
| [analysis/trustlab_analysis.ipynb](analysis/trustlab_analysis.ipynb) | All the analysis, with results. A [web page copy](analysis/trustlab_analysis.html) opens without Jupyter. |
| [website/survey.html](website/survey.html) | Our own survey, in preview mode until it is set up |
| [survey/SETUP.md](survey/SETUP.md) | How to switch the survey on and analyse the answers |
| [docs/REPORT.md](docs/REPORT.md) | Draft project report |
| [docs/TEACHER_SUMMARY.md](docs/TEACHER_SUMMARY.md) | One page for the course teacher, with the approvals we need |
| [docs/PITCH.md](docs/PITCH.md) | 5-minute pitch and answers to likely judge questions |
| [data/](data) | The public dataset and its codebook |

## Run the analysis again

```bash
pip install -r requirements.txt
```

```bash
cd analysis && jupyter nbconvert --to notebook --execute --inplace trustlab_analysis.ipynb
```

This also updates `website/results.js`, the numbers the website uses.

The notebook's main analysis uses all five connection questions (cut-offs 4.3 and 5.3). The website uses the two-question score (cut-offs 4.25 and 5.2), so the numbers differ slightly.

## Credits

- Data: Elshanhaby, W., Noueldin, A., Elqassaby Atallah, H. K., Rakha, S. A., & Elshemi, A. A. (2026). Mendeley Data. https://doi.org/10.17632/ks69yfk5by.1 (CC BY 4.0). The data files are unchanged.
- Font: Bricolage Grotesque (SIL Open Font License). QR code: qrcode-generator by Kazuhiko Arase (MIT).
- MIRA and NOVA are fictional names from the dataset. The MIRA picture is our own illustration.
