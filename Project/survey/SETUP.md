# Switching the survey on

**Get your teacher's approval first.** Until you finish these steps, the survey shows "Preview only" and saves nothing.

## 1. Make the answer sheet (about 10 minutes)

1. Create a new Google Sheet. Keep it private to the team.
2. Choose **Extensions > Apps Script**. Delete the sample code and paste in everything from `Code.gs`. Save.
3. Choose **Deploy > New deployment > Web app**. Set "Execute as" to **Me** and "Who has access" to **Anyone**.
4. Approve the permission Google asks for, then copy the web app address. It ends in `/exec`.

"Anyone" lets people send answers. It does not let them read the sheet.

## 2. Connect the survey

Open `website/survey-config.js` and fill in both lines:

```js
endpoint: "https://script.google.com/macros/s/.../exec",
contact: "Name, name@example.com"
```

Both must be filled in, or the survey stays in preview mode.

## 3. Put the website online

Host the `website` folder on any free static host. People then open `your-address/survey.html`. The home page shows a QR code for judges once it is on an `https` address.

## 4. Test before sharing

Complete the survey once yourself. Check that one row appears in the "answers" tab, then delete that row.

## 5. Collect answers

- Aim for 240 people, about 60 for each team member. With fewer than 200, call it a pilot.
- Do not tell people about the two labels.
- Decide the closing date now. Do not stop early because the result looks good.

## 6. Analyse

Download the "answers" tab as CSV, then run:

```bash
python survey/analyse_survey.py answers.csv
```

The rules are already fixed in that file: people who fail the attention check or finish in under 60 seconds are left out, and brand trust is the main test. Do not upload raw answers to GitHub.
