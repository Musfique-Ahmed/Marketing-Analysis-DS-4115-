// A real run of the ad checker on our example ad with the local AI. Shown when the AI server is off.
const EXAMPLE = {
 "made": "28 December 2026",
 "words": [
  {
   "text": "NOVA",
   "x": 0.048,
   "y": 0.057,
   "w": 0.215,
   "h": 0.057
  },
  {
   "text": "Run lighter",
   "x": 0.052,
   "y": 0.133,
   "w": 0.184,
   "h": 0.034
  },
  {
   "text": "Digital lifestyle creator",
   "x": 0.752,
   "y": 0.957,
   "w": 0.224,
   "h": 0.02
  }
 ],
 "result": {
  "found": {
   "label": null,
   "clear": false,
   "onPicture": false,
   "tooSmall": false,
   "sponsor": null,
   "claims": [
    "I wore these NOVA sneakers all day and my feet feel amazing!"
   ],
   "words": [
    "NOVA",
    "Run lighter",
    "Digital lifestyle creator"
   ]
  },
  "rules": [
   {
    "id": "instagram",
    "name": "Instagram profile label",
    "where": "Instagram, any country we know of",
    "status": "Platform rule since 31 August 2026",
    "rule": "Profiles that feature an AI-generated person should carry the \"AI-generated profile\" label. Without it, the profile can lose recommendations.",
    "source": "https://creators.instagram.com/blog/ai-generated-profile-label?locale=en_GB",
    "result": "fix",
    "why": "No AI label found.",
    "fix": "Turn on the \"AI-generated profile\" label in the account settings. A label on the picture does not replace it."
   },
   {
    "id": "tiktok",
    "name": "TikTok ads policy",
    "where": "TikTok ads",
    "status": "Platform rule",
    "rule": "Ads with fully AI-generated content must say so, with TikTok's own label or a clear disclaimer, caption, watermark or sticker. TikTok can reject or restrict ads that do not.",
    "source": "https://ads.tiktok.com/help/article/tiktok-ads-policy-misleading-and-false-content",
    "result": "fix",
    "why": "No AI label found.",
    "fix": "Add a clear AI label to the ad, or switch on \"This ad contains AI-generated content\"."
   },
   {
    "id": "newyork",
    "name": "New York synthetic performer law",
    "where": "Ads shown in New York, USA",
    "status": "Law since June 2026",
    "rule": "Ads that use a synthetic performer must say so clearly. Fines are $1,000 for the first violation and $5,000 after that.",
    "source": "https://www.kelleydrye.com/viewpoints/blogs/ad-law-access/ny-synthetic-performer-law-goes-into-effect.md",
    "result": "fix",
    "why": "No AI label found.",
    "fix": "Put a clear AI label on the ad itself."
   },
   {
    "id": "eu",
    "name": "EU AI Act, deepfake labelling",
    "where": "European Union",
    "status": "Law since August 2026",
    "rule": "Realistic AI-made pictures of people may need a label, and this can include invented people.",
    "source": "https://www.reedsmith.com/our-insights/blogs/viewpoints/102nbz0/transparency-obligations-for-ai-generated-content-the-code-of-practice-adequacy/",
    "result": "fix",
    "why": "No AI label found.",
    "fix": "Label the picture as AI-generated."
   },
   {
    "id": "india",
    "name": "India ASCI guidelines",
    "where": "India",
    "status": "Draft, May 2026",
    "rule": "The draft asks for a label on virtual or AI-made influencers.",
    "source": "https://www.ascionline.in/wp-content/uploads/2026/05/asci-ai-labelling-guidelines.pdf",
    "result": "fix",
    "why": "No AI label found.",
    "fix": "Label the influencer as AI-generated."
   },
   {
    "id": "bangladesh",
    "name": "Bangladesh",
    "where": "Bangladesh",
    "status": "No specific rule found",
    "rule": "We found no Bangladeshi ad rule about AI influencers. Platform rules still apply.",
    "source": "",
    "result": "info",
    "why": "",
    "fix": ""
   },
   {
    "id": "experience",
    "name": "Honest claims",
    "where": "Good practice everywhere",
    "status": "TRUSTLAB advice",
    "rule": "An AI person cannot wear, taste or feel a product, so she should not say she did.",
    "source": "",
    "result": "fix",
    "why": "Found: “I wore these NOVA sneakers all day and my feet feel amazing!”",
    "fix": "Describe the product instead of a personal experience."
   },
   {
    "id": "sponsor",
    "name": "Paid promotion is clear",
    "where": "Good practice everywhere",
    "status": "TRUSTLAB advice",
    "rule": "People should see that the post is paid advertising.",
    "source": "",
    "result": "fix",
    "why": "",
    "fix": "Add \"Ad\" or use the platform's paid partnership label."
   }
  ],
  "trust": {
   "score": null,
   "average": {
    "diff": 0.195,
    "lo": 0.043,
    "hi": 0.347
   }
  },
  "fix": {
   "short_label": "AI-generated influencer",
   "explained_label": "MIRA is AI-generated. The NOVA team checks everything she says.",
   "label_bn": "এআই দিয়ে তৈরি ইনফ্লুয়েন্সার",
   "caption_en": "Step up with NOVA sneakers. Use code MIRA10 for 10% off. #ad",
   "caption_bn": "NOVA স্নিকার্সের সাথে ধাপ এগিয়ে চলুন। কোড MIRA10 ব্যবহার করুন ১০% ছাড়ের জন্য। #বিজ্ঞাপন",
   "why": "Removed the first-person personal experience claim and rewrote from a brand perspective while keeping the product name, offer code, and discount intact."
  },
  "verdict": {
   "ok": true,
   "problems": []
  }
 }
};
// The MIRA picture as text, so the example also works when the page is opened by double-click.
const MIRA = 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20480%20480%22%20role%3D%22img%22%20aria-label%3D%22Illustration%20of%20MIRA%2C%20an%20AI-generated%20influencer%2C%20holding%20up%20a%20NOVA%20sneaker%22%3E%0A%3Crect%20width%3D%22480%22%20height%3D%22480%22%20fill%3D%22%23C9BEFA%22/%3E%0A%3Ccircle%20cx%3D%22250%22%20cy%3D%22205%22%20r%3D%22170%22%20fill%3D%22%23B3A3F6%22/%3E%0A%3Cpath%20d%3D%22M150%20210c-8-95%2040-150%20105-150s112%2052%20104%20150c-3%2040%206%2070%2014%2098H136c10-30%2017-58%2014-98z%22%20fill%3D%22%233A2459%22/%3E%0A%3Cpath%20d%3D%22M222%20262h66v62c0%2022-66%2022-66%200z%22%20fill%3D%22%23D99A78%22/%3E%0A%3Cpath%20d%3D%22M95%20480c4-92%2048-134%20127-150%2010%2024%2056%2024%2066%200%2079%2016%20123%2058%20127%20150z%22%20fill%3D%22%23241B3A%22/%3E%0A%3Cpath%20d%3D%22M222%20318c-16%204-24%208-30%2014%2020%2040%20106%2040%20126%200-6-6-14-10-30-14-10%2026-56%2026-66%200z%22%20fill%3D%22%236B4DE6%22/%3E%0A%3Cpath%20d%3D%22M186%20172c0-52%2028-78%2069-78s69%2026%2069%2078c0%2062-30%20106-69%20106s-69-44-69-106z%22%20fill%3D%22%23EDB592%22/%3E%0A%3Cpath%20d%3D%22M180%20190c-6-70%2030-110%2080-108%2048%202%2076%2036%2070%20104-14-20-26-38-34-58-26%2022-66%2034-98%2034-8%208-14%2016-18%2028z%22%20fill%3D%22%234B2F73%22/%3E%0A%3Cpath%20d%3D%22M205%20178q15-9%2030%200M275%20178q15-9%2030%200%22%20fill%3D%22none%22%20stroke%3D%22%233A2459%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22/%3E%0A%3Cellipse%20cx%3D%22221%22%20cy%3D%22197%22%20rx%3D%227%22%20ry%3D%229%22%20fill%3D%22%23241B3A%22/%3E%3Cellipse%20cx%3D%22290%22%20cy%3D%22197%22%20rx%3D%227%22%20ry%3D%229%22%20fill%3D%22%23241B3A%22/%3E%0A%3Ccircle%20cx%3D%22223%22%20cy%3D%22194%22%20r%3D%222.4%22%20fill%3D%22%23fff%22/%3E%3Ccircle%20cx%3D%22292%22%20cy%3D%22194%22%20r%3D%222.4%22%20fill%3D%22%23fff%22/%3E%0A%3Cpath%20d%3D%22M255%20200l-5%2024q5%204%2011%201%22%20fill%3D%22none%22%20stroke%3D%22%23C98663%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%0A%3Cpath%20d%3D%22M234%20243q22%2020%2043%200-21%206-43%200z%22%20fill%3D%22%23B5434A%22%20stroke%3D%22%23B5434A%22%20stroke-width%3D%223%22%20stroke-linejoin%3D%22round%22/%3E%0A%3Ccircle%20cx%3D%22206%22%20cy%3D%22225%22%20r%3D%2210%22%20fill%3D%22%23E89B80%22%20opacity%3D%22.6%22/%3E%3Ccircle%20cx%3D%22305%22%20cy%3D%22225%22%20r%3D%2210%22%20fill%3D%22%23E89B80%22%20opacity%3D%22.6%22/%3E%0A%3Ccircle%20cx%3D%22184%22%20cy%3D%22228%22%20r%3D%226%22%20fill%3D%22%23FFD84A%22/%3E%3Ccircle%20cx%3D%22327%22%20cy%3D%22228%22%20r%3D%226%22%20fill%3D%22%23FFD84A%22/%3E%0A%3Cg%20transform%3D%22translate%2896%20322%29%20rotate%28-9%20150%2070%29%22%3E%0A%3Cpath%20d%3D%22M22%2028c20%2010%2042%208%2062-8%2010-6%2020-2%2026%206%2024%2032%2056%2048%20104%2054%2032%204%2052%2016%2054%2038H20c-6-30-6-62%202-90z%22%20fill%3D%22%23fff%22/%3E%0A%3Cpath%20d%3D%22M22%2028c20%2010%2042%208%2062-8%204-3%209-4%2013-3-6%2040-34%2062-81%2062%200-18%202-35%206-51z%22%20fill%3D%22%23FFD84A%22/%3E%0A%3Cpath%20d%3D%22M214%2080c32%204%2052%2016%2054%2038h-76c0-18%208-32%2022-38z%22%20fill%3D%22%23E0601F%22/%3E%0A%3Cpath%20d%3D%22M66%20100c40%202%2072-10%2092-34l14%208c-20%2032-58%2046-108%2042z%22%20fill%3D%22%236B4DE6%22/%3E%0A%3Cpath%20d%3D%22M112%2044l22-12M126%2057l22-12M142%2068l20-13%22%20stroke%3D%22%23241B3A%22%20stroke-width%3D%226%22%20stroke-linecap%3D%22round%22/%3E%0A%3Cpath%20d%3D%22M14%20116h258c8%200%208%2026-6%2026H24c-12%200-16-26-10-26z%22%20fill%3D%22%23fff%22%20stroke%3D%22%23D9D4EE%22%20stroke-width%3D%223%22/%3E%0A%3Cpath%20d%3D%22M18%20132h252%22%20stroke%3D%22%23E0601F%22%20stroke-width%3D%226%22/%3E%0A%3C/g%3E%0A%3Cpath%20d%3D%22M330%20430c-6-26%208-44%2028-50%2014-4%2022%206%2014%2014%2014-2%2018%2012%208%2018%2010%204%208%2018-4%2020l-22%2048h-40z%22%20fill%3D%22%23EDB592%22/%3E%0A%3C/svg%3E%0A';
