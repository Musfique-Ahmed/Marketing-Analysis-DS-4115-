# TRUSTLAB: labelling an AI influencer without losing trust

Draft report. Section 7 will be completed after our own survey.

## 1. Problem

An AI influencer costs a brand no photo shoots and never misses a deadline, but customers may feel misled. Labelling is also becoming a legal matter. [New York](https://www.kelleydrye.com/viewpoints/blogs/ad-law-access/ny-synthetic-performer-law-goes-into-effect.md) has required a clear notice for synthetic performers in ads since June 2026. [EU rules](https://www.reedsmith.com/our-insights/blogs/viewpoints/102nbz0/transparency-obligations-for-ai-generated-content-the-code-of-practice-adequacy/) on labelling deepfakes have applied since August 2026. [India](https://www.ascionline.in/wp-content/uploads/2026/05/asci-ai-labelling-guidelines.pdf) has draft ad guidelines that name virtual influencers. We found no such ad rule for Bangladesh.

So the useful question is no longer only "should we label?" It is "how do we label without losing trust, and who needs extra care?"

## 2. Data

[Elshanhaby et al. (2026)](https://doi.org/10.17632/ks69yfk5by.1) randomly showed 600 adults in Saudi Arabia one of two versions of a sneaker post by MIRA for the fictional brand NOVA: with an explicit AI label, or with "Digital lifestyle creator". There are no missing values or duplicates, everyone passed the attention check, and the two groups look alike on all 12 profile questions. People noticed the label (5.91 against 2.13 out of 7).

## 3. Average effect

| Outcome | Change caused by label | 95% interval | Holm p |
|---|---|---|---|
| Authenticity | −0.05 | −0.21 to 0.11 | 1.000 |
| Connection | 0.00 | −0.14 to 0.15 | 1.000 |
| **Brand trust** | **+0.20** | **0.04 to 0.35** | **.047** |
| Purchase intention | +0.11 | −0.05 to 0.26 | .534 |

![Average effect](../analysis/figures/1_average_effect.png)

The gain in trust is small. It is also unusual, because a [2026 meta-analysis](https://doi.org/10.1016/j.chbr.2026.101345) reports that AI disclosure usually lowers consumer response (about g = −0.44). *Team: we have seen only a summary of that paper. Read the full text before keeping this sentence.*

## 4. Main finding: connection matters

![Trust curve](../analysis/figures/2_trust_curve.png)

- **At a connection score of 4.3 or less** (58% of people), the label clearly raised trust.
- **At 5.3 or more** (62 people, 10%), it lowered trust.
- The interaction is −0.35 (p < .001). It holds when labels are shuffled 5,000 times, in random halves of the data, for each trust question, and after adding all profile questions.
- Purchase intention does not show the same clear split (p = .088).

The dataset's authors had already proposed disclosure as a moderator. Our addition is locating where the effect changes and turning it into a decision a brand can use. This part is exploratory.

## 5. What did not work, and why that is useful

- **Demographics cannot find the right audience.** Profile questions could not predict connection (cross-validated R² = −0.02) or high purchase intention (AUC 0.38 to 0.42, no better than guessing).
- **K-Means found no real customer segments.** It mostly separated low, middle and high scorers.
- **Hiding the label from loyal fans is not worth it.** It would add about 0.03 trust points.

So a brand should always label, and should measure connection instead of guessing it. Two questions track the full five-question score closely (r = .93).

## 6. The TRUSTLAB website

| Screen | What it does |
|---|---|
| Check my ad | Finds missing labels and false claims in a picture or video ad, compares it with platform rules, and returns a corrected picture and caption |
| Ask TRUSTLAB | Answers questions using only our results and saved rules, and shows its sources |
| Our study | An interactive dashboard that explains every result in this report |
| Campaign planner | Turns a connection score and costs into a recommendation, a break-even point, 10,000 simulated outcomes and a one-page brief |
| Try it | A visitor sees the ad as a customer and gets a connection score |

**How the ad check works.** Three AI agents do the language work. The Inspector finds the label and claims, the Writer rewrites the caption, and the Critic checks the result and can send it back. Three other steps use no generative AI: a text reader, a fixed list of rules, and our trust model from section 4. The label wording is fixed too. Code checks that every quoted claim is in the ad, that offer codes stay and that no new number appears.

**Which AI.** The agents use Qwen4 35B on our own computer, so checks are free and ads stay private. A paid Claude option is built in but switched off, and we have not tested it. We did not train either model.

**Not measured yet.** We do not know how often the agents are right. We plan to label 30 ads by hand and compare the answers.

The money part uses only the numbers the user types in. By default it assumes the label does not change sales, because our data does not show that it does.

## 7. Our own survey

We compare a short label with an explained label and measure connection before the ad. The target is 240 people. That gives about an 87% chance of detecting a small-to-medium difference (d = 0.4) but only 34% for a small one (d = 0.2).

*Results: not collected yet.*

## 8. Advice for a brand

1. Always place a clear AI label on the image.
2. Ask some followers the two connection questions before the campaign.
3. If the score is low, use the short label. If it is high, tell loyal followers first and say who checks the content. This wording advice is our suggestion until the survey tests it.
4. Test on a small budget and track real purchases.

## 9. Limits

One fictional brand, one post and one country. Answers are opinions, not purchases. Connection was measured after the post, so it may not be the cause of the split. The two questions were chosen on the same data and need checking on new people.
