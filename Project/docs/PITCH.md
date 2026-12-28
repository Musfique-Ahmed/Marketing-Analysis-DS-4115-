# Pitch and judge questions

## 5-minute pitch

**0:00 Hook.** "This is MIRA. She has perfect skin, she never sleeps, and she does not exist. If a brand tells you that, do you trust it more or less?" Hand a judge the phone with *Try it* open.

**0:45 Problem.** New York already requires a notice for AI performers in ads. The EU has labelling rules and India has drafted some. Brands will have to label. Nobody tells them what happens to trust.

**1:30 Finding.** Open *Our study*, then *Our main finding*. "In a 600-person experiment, the label raised trust slightly. The average hides the real story. It helped people who feel little connection to her. Among her closest fans, it may hurt." Drag the slider.

**2:30 Tool.** Open *Check my ad* and press *Use our example ad*. While the agents work, say: "Three AI agents find the problem, write a fix and check it. The rules and the trust numbers do not come from AI. They come from saved rules and our study." Show the before and after pictures.

**3:30 Honesty.** "We tested whether age, gender or platform could find the right audience. They could not. So we do not sell that. Two questions do the job."

**4:15 Next.** Our own survey compares a short label with an explained one. *(Add the result here when you have it. Do not mention a result before then.)*

**4:45 Close.** "The AI label is coming. TRUSTLAB helps brands use it without losing trust." Hand over the printed brief.

## Likely questions

**Is this just ChatGPT with a nice page?**
No. AI does three of the six steps: finding claims, writing and checking. The label wording and rules are fixed, and the trust estimate comes from our own model on 600 people. Code also blocks new numbers and lost offer codes.

**Which AI do you use?**
Qwen4 35B, running on our own laptop, so it is free and the ad stays private. A paid Claude option is built in but switched off.

**How accurate are the agents?**
We have not measured it yet. We plan to label 30 ads by hand and compare. *(Add the result here when you have it.)*

**Did you use deep learning?**
Not for the study. The study uses regression, a structural equation model, K-Means, logistic regression and random forest. The ad checker uses a ready-made language model. We did not train it.

**Isn't this just someone else's dataset?**
Yes, and we credit it. Its authors proposed the general model. We added where the effect changes, a test of whether demographics help, a two-question check, and the decision tool. We also designed our own survey.

**Does the label increase sales?**
We do not know. Purchase intention did not clearly change, so the planner assumes no sales effect unless the user changes it.

**Studies say AI labels hurt trust. Why is yours different?**
We cannot be sure. This label was shown from the start, for one product, in one country. People also reacted differently depending on connection.

**How sure are you that the label hurts loyal fans?**
Not very. Only 62 people were in that range. We call it a warning.

**Does connection cause the difference?**
We cannot prove that. It was measured after the post. Our survey measures it before the ad.

**Did you search until you found something?**
This part is exploratory, and we say so. We then tried to break it with 5,000 shuffles, random halves of the data and extra controls. It held. New data is the real test.

**Would it work in Bangladesh?**
We do not know yet. The data is from Saudi Arabia. That is why we designed our own survey.

**Why is your K-Means weak?**
Because the data has no clear groups. The separation score is low, and we report that instead of inventing personas.

**Where do the money numbers come from?**
The user types them in. The simulation shows what those numbers imply. It is not a forecast.

## On the day

- Start the server 10 minutes early and run one check, so the local AI is warm. No internet is needed.
- Backup: open `website/index.html` from the folder. *Use our example ad* then shows a saved real check.
- Print two copies of the brief.
- Keep the judge demo separate from the survey. Judge answers are never saved.
