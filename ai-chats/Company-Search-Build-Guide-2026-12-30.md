# Company Search Build Guide

> **Incomplete export:** Some messages could not be read, so this file is missing part of the chat. Scroll to the end of the chat and export again.

> Exported from ChatGPT on 2026-12-30T08:16:07.177Z · https://chatgpt.com/share/6b34bd4e-d574-83ee-bd20-7e6da62f3cf9

## You

[image: User attachment not included]

---

## Assistant

Deployment successful!

Congratulations! Your FileSure Company Search application is now **LIVE on Render**. 🎉

Your screenshot confirms:

- Deploy succeeded.
- Production build completed.
- 2,268 modules transformed.
- Website uploaded successfully.
- Status: Live.

## **Next step: Open your website**

1. Click **filesure-company-search** in the top navigation or left sidebar.
2. Find the **Live URL** (ending in `.onrender.com`).
3. Open it in a new browser tab.

## **Now verify these 6 things**

**Live website testing**

# **6****/6**

Website opens without login

Company search works

Misspelt company names return relevant results

Old company names are searchable

State and status filters work

Website works properly on mobile

**One more important thing:** Check that the original CSV loads on the deployed website, not just on your local computer.

## **Share your live URL**

Send me your Render website URL.

I'll help you conduct a final review of the actual website before you submit it to FileSure.

---

## You

done with all like first i run 8 prompts then changes in ui and then post it on github and the use render instad of vercel

---

## Assistant

Excellent, Radhika! 🎉 You've completed the main development and deployment process for your **FileSure Company Search** take-home project.

Your workflow is now:

1. **Application development**
   Completed
   Ran all 8 development prompts in Antigravity.
2. **UI redesign**
   Completed
   Applied the Sage & Forest professional colour palette.
3. **GitHub**
   Completed
   Pushed code to your public repository.
4. **Render deployment**
   Completed
   Successfully deployed your website.

## **Final three things before FileSure submission**

These are particularly important because FileSure explicitly says projects without AI chats and video will not be reviewed.

**1. AI conversation exports**

- Export your actual Antigravity and ChatGPT conversations.
- Save them as Markdown (`.md`) files.
- Put them inside the `ai-chats` folder.
- Push the folder to GitHub.
- Include accessible conversation share links.

**2. Project demonstration video**

Record a 5-minute video with your camera and screen sharing.

Show:

- Your website and its search functionality.
- One misspelt company search.
- One previous-name or CIN search.
- How your search architecture works.
- One genuine AI mistake and how you corrected it.

Speak naturally. Don't read an AI-written script.

**3. Submit everything**

[Open FileSure submission page](https://careers.filesure.in/project/send)

Include your live Render URL, public GitHub repository, AI chat links and Markdown exports, and demonstration video.

**My advice:** Don't rush the video. It is your opportunity to demonstrate that you understand the application you built with AI.

You've completed the development stage. Now focus on presenting your work confidently! 🚀

---

## You

thanks

---

## Assistant

You're most welcome, Radhika! 😊

All the best for your FileSure AI Builder Internship application!

Be confident in your work. Remember, **you don't need to know everything; you need to understand what you built and explain your decisions.**

Hope you get shortlisted for the next round! All the best! ❤️

---

## You

so now i have to make a video so give me the script for that it should be for 5 to 7 mintues

---

## Assistant

Of course, Radhika! ❤️ Let's prepare you for your FileSure project demonstration.

One important thing: FileSure specifically says **don't read an AI-written script**. They want to understand how well you know your project and how confidently you can explain it.

So I'll give you a detailed **5–7 minute speaking guide** with simple English, a natural flow and key points. Practise it a few times, then explain it in your own words.

# **FileSure Company Search – Video Presentation**

**Presentation plan**

6–7 minutes

# **6:30**

Suggested total recording duration

0:00–0:40

**Introduction**

0:40–1:40

**What I built**

1:40–3:00

**Live demonstration**

3:00–4:00

**How the system works**

4:00–5:00

**My technical decisions**

5:00–6:00

**AI assistance and corrections**

6:00–6:30

**Conclusion**

## **1. Introduction (0:00–0:40)**

CAMERA ON · SHOW YOUR FACE

Talking points:

- Greet the FileSure team.
- Introduce yourself.
- Mention that you built the Company Search application.
- Explain the purpose in one sentence.

Example opening idea: Introduce yourself as a Computer Engineering student and explain that your project helps users find registered company records even when they don't know the exact registered name.

## **2. What I built (0:40–1:40)**

SHARE YOUR WEBSITE

Show your homepage.

Explain these points:

- I built a company search platform for FileSure.
- It uses the provided dataset of 600 fictional Indian companies.
- Users can search using company names, CIN/company numbers and previous company names.
- It supports spelling mistakes through fuzzy search.
- Users can filter results by state and company status.
- The interface is designed to be simple and professional.

**Show:** Homepage, search bar, filters and overall UI.

## **3. Live project demonstration (1:40–3:00)**

DEMONSTRATE THE ACTUAL WEBSITE

This is one of the most important sections.

Demonstrate these examples using actual records from your CSV.

**Demo 1 – Exact search**

Search for an actual company name.

Explain how the matching company appears with its details.

**Demo 2 – Spelling mistake**

Enter a slightly misspelt version of an actual company name.

Explain how fuzzy search helps identify the relevant record.

**Demo 3 – CIN search**

Enter an actual company registration number.

Show the corresponding company.

**Demo 4 – Filters**

Select a state and company status.

Show how the results change.

If your dataset contains a previous company name, demonstrate that too.

## **4. How the system works (3:00–4:00)**

SHOW THE CODE OR PROJECT STRUCTURE

Explain the flow in simple terms:

**User enters search query**

**CSV dataset loaded using PapaParse**

**Fuse.js performs fuzzy matching**

**Apply state and status filters**

**Display matching company records**

Mention your actual technology stack:

- React and Vite for frontend.
- Tailwind CSS for styling.
- PapaParse for CSV processing.
- Fuse.js for fuzzy search.
- Lucide React for icons.
- Render for deployment.
- GitHub for source-code management.

## **5. My technical decisions (4:00–5:00)**

Explain why you selected these technologies.

| Technology | Reason |
| --- | --- |
| React | Reusable UI components |
| Fuse.js | Handles approximate text matching |
| PapaParse | Reads CSV data |
| Tailwind CSS | Consistent responsive styling |
| Render | Public website deployment |
| GitHub | Version control |

Also explain one decision you made against.

For example, you could explain why you chose client-side CSV searching rather than building a backend database for this particular 600-record assignment.

Only mention this if it reflects your actual implementation.

## **6. AI assistance and corrections (5:00–6:00)**

Very important – 35 points for AI steering

This section deserves special attention.

Explain:

**How you used AI:**

- I used Antigravity to help develop the application.
- I provided prompts step by step rather than asking it to build everything in one go.
- I reviewed the generated code and tested the functionality.
- I refined the UI after the initial implementation.
- I used AI to identify and fix issues.

**What AI got wrong:**

Choose one genuine example from your development experience.

Explain these three things:

1. What did AI initially generate incorrectly?
2. How did you identify the problem?
3. What additional prompt or code change fixed it?

For example, if you genuinely encountered a search issue, explain how you tested it against the CSV and corrected the search configuration.

**Don't invent an AI mistake.** They specifically want to see a real example from your work.

## **7. Conclusion (6:00–6:30)**

CAMERA ON · FINISH CONFIDENTLY

Cover these points:

- The application is deployed publicly using Render.
- The source code is available on GitHub.
- You tested the main search and filtering scenarios.
- You learned how to guide AI, validate its output and improve a real application.

End by thanking the FileSure team for the opportunity.

# **Recording setup**

![Peatix](https://images.openai.com/static-rsc-4/fzM0158AMg2OLfk5wA83W8EFFNk2vEkCrg3PM8ETjCG7QBCdY1FoU3Dk_8ZdZBFWTBkFosYHHN_q2GL3Y9T3lg4pGi_dnHHOcj45BpizI2JUkBRvb4t6585Em_hwDd7ViNVBL2AjPsxUq_rRA8Jk8FUw7y3XmTnzyt4iI4UsJ0o?purpose=inline)

**Camera**

Keep your face visible and look towards the camera.

![Turn Your Screen Into High-Quality Videos With OBS Recording](https://images.openai.com/static-rsc-4/cjvsJVvPUlRHtpDt7iaPLzFoB70CLxJaXXKCRftO9q54vRS2VN1K638-OusGZGyG1jLtLAnOXQeX8XXUwhRuo00T1qj-S2NaPK-1Pg5DKn38q1KFSp2kmYSFXLh8sVXrPDFP5LNmQSM1to57AnYrmFAu9VYSlUrTJbIgBkG8Jk8?purpose=inline)

**Screen recording**

Use OBS Studio or another screen recorder.

My suggestions:

- Record in a quiet room.
- Use landscape video (16:9).
- Keep your microphone clear.
- Close unnecessary browser tabs.
- Keep your website ready before recording.
- Use simple English. Don't worry about small grammatical mistakes.
- Don't rush through the demonstration.

# **Final preparation checklist**

**Before recording**

# **0****/8**

Camera and microphone tested

Live Render website opened

Actual company names selected for demonstration

One real spelling-mistake example ready

CIN and previous-name examples ready, if available

GitHub repository ready to show

Actual AI mistake and correction identified

Screen recording tested

**One last suggestion:** Practise this presentation twice without reading. Your goal is not to sound like a professional speaker. Your goal is to sound like a developer who genuinely understands what she has built.

All the best, Radhika! I hope this video helps you get shortlisted for the FileSure interview. ❤️

---

## Assistant

Perfect! Your GitHub remote is configured, and your Vercel dashboard is ready. Now let's connect them.

You are currently at the correct stage. Follow these steps in order.

## **Step 1: Push your project to GitHub**

Go back to Antigravity.

1. Open the terminal inside Antigravity.
2. Make sure you are inside:

```powershell
C:\Users\user5\Desktop\FileSure-Company-Search
```

3. Execute:

```bash
git push -u origin main
```

4. If GitHub asks for authentication, complete the sign-in in your browser.
5. Wait until the push finishes successfully.

Expected result

Your code should now be available here:

[Open your GitHub repository](https://github.com/radhikapujari03/FileSure-Company-Search)

## **Step 2: Import your GitHub repository into Vercel**

Your second screenshot shows the correct Vercel dashboard.

![image](https://images.openai.com/static-rsc-4/W0M7Ba86x_1fnuu89u8dxTlAS5tknm9aFsqOQuWYHEJuebnyzhQVbU0Q5pxUyHQkCIYnRbRvbqVPu8b3EACmMmSFihnKbiebY96gr41osKX6iKAatLCiJ6f-jhWdNOUeCS9zCueoonloxeJPOW6YWwLTWsM8d1QQFWBhHccnZ4w?purpose=inline)

[vercel.com](https://vercel.com/docs/git)

1. Click **Import** under Import Project.
2. Connect your GitHub account if requested.
3. Find `FileSure-Company-Search`.
4. Click **Import**.

## **Step 3: Configure deployment**

Use these settings:

| Setting | Value |
| --- | --- |
| Project Name | filesure-company-search |
| Framework Preset | Vite |
| Root Directory | `./` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

If your `vercel.json` already configures these settings, check that Vercel has detected them correctly.

## **Step 4: Deploy**

Click **Deploy**.

Wait for Vercel to complete the build.

Successful deployment

You should receive a public URL similar to:

`https://filesure-company-search.vercel.app`

The actual URL will be assigned by Vercel.

## **Your next action**

**First, execute this command in Antigravity:**

```bash
git push -u origin main
```

Then share a screenshot of the terminal result with me.

I'll guide you through the Vercel import and deployment after the GitHub push succeeds.

---

## You

[image: User attachment not included]

---

## Assistant

You're on the correct Vercel screen! Now we need to connect your GitHub account.

### **Step 1: Add GitHub Scope**

In the dropdown currently open:

Click this option
 **Add GitHub Scope**

1. Click **Add GitHub Scope**.
2. Vercel will redirect you to GitHub.
3. Sign in if required.
4. Authorize Vercel to access your GitHub account.
5. Return to Vercel.

### **Step 2: Select Git Scope**

After authorization, select your GitHub account:

`radhikapujari03`

### **Step 3: Check project settings**

Keep these settings:

- Repository name: `FileSure-Company-Search`
- Project name: `filesure-company-search`
- Team: Your existing Hobby account.

### **Step 4: Create**

Once the Git Scope is selected, the **Create** button should become active.

**Don't click Create just yet.**

Send me the next screenshot after selecting your GitHub account. I'll verify the settings before deployment.

---

## You

instad of this can i use rendor

---

## Assistant

Yes! Absolutely. You can use **Render**** instead of Vercel**. It supports React + Vite applications and offers free static-site hosting.

For your FileSure project, Render is a perfectly suitable choice.

## **Step 1: Open Render**

![Render - Crunchbase Company Profile & Funding](https://images.openai.com/static-rsc-4/TXUtZq-lIrXEHqGYWsfGH8Ixjcd4I7DeFcUWQ-nU-9nc94DIMORWu4kJC3RWY9CB9qmnoNYO6UTaSKRx1mtGu1yBr0EsnUcSskoniDc2l5I8EP32d070refh5VWY_Xxz2HOqc0e-I-1tbp-Cjl0JJ_EKqN1legi5NDj6RXAbqxo?purpose=inline)

**Render**

Cloud deployment platform

[Open Render website](https://render.com/)

1. Sign up or log in using GitHub.
2. Authorize Render to access your GitHub repositories.
3. Open your Render dashboard.

## **Step 2: Create a Static Site**

![image](https://images.openai.com/static-rsc-4/UHiC67tsKPXGbsahf9_Ic0QqDeFeQuabNy94c1UfehwqwkSFO10qX5iFvFSu6DKFEC-TxnknAP7tTlXVaUKvxJOLy2jf87Yqj6otbBtvXpeidae3W_0njaP7jWZsZjQTQUbn9X84mOyAnhCvxM4rUEeMr-AxcPULAR0471oS9oc?purpose=inline)

[info.techup.live](https://info.techup.live/admin-instructions/tooling-and-software/render)

1. Click **New +**.
2. Select **Static Site**.
3. Connect your GitHub repository.
4. Select `FileSure-Company-Search`.

## **Step 3: Configure these settings**

**Render configuration**

Use these values

**Name**

filesure-company-search

**Branch** `main`

**Root Directory**

`.` (leave blank if accepted)

**Build Command** `npm install && npm run build`

**Publish Directory** `dist`

## **Step 4: Deploy**

Click **Create Static Site**.

Render will install dependencies, build your React application and publish it.

Your website URL will look similar to:

`https://filesure-company-search.onrender.com`

## **Step 5: Verify**

Check:

- Website opens without login.
- Company CSV loads correctly.
- Fuzzy search works.
- Old company names work.
- State and status filters work.
- Mobile layout works.

Note: Render's free static-site hosting is suitable for this project. It also supports automatic deployment when you push updates to GitHub.

**Your next step:** Open Render and sign in with GitHub. Share a screenshot of your dashboard, and I'll guide you through the next click.

---

## You

[image: User attachment not included]

[image: User attachment not included]

---

## Assistant

You're almost ready! I checked both screenshots. Your GitHub repository is connected correctly, and the build command is already configured.

Make these changes before deploying.

## **Step 1: Correct the site name**

Your current name `FileSure-Company-Search` contains uppercase letters, which Render doesn't accept.

Change it to:

```plaintext
filesure-company-search
```

## **Step 2: Configure the settings**

Use the following values:

| Setting | What to enter |
| --- | --- |
| Name | `filesure-company-search` |
| Branch | `main` |
| Root Directory | Leave blank |
| Build Command | `npm install && npm run build` |
| Publish Directory | `dist` |
| Environment Variables | Leave empty |

Already correct
 Your Build Command is configured properly.

## **Step 3: Environment Variables**

No environment variables are needed for a standard React + Vite application using a local CSV file. Leave this section empty.

## **Step 4: Deploy**

Scroll to the bottom of the page.

Click **Create Static Site**.

![How to deploy your Astro Starlight documentation to Render | Ritza Documentation](https://images.openai.com/static-rsc-4/TELwSBGhtyJZwBV4--XiyAwjBphV-lIHklqRZDEANDtW9Ie3oPHkQq53R7mh5CBwvf16j5x8D6kHQ-cG27pQvPd_0S25T42sO0xnrd8qXM6pDJKXI6QJqksmgJXoCPblCIl1jpUy7HyOUWWUhD7GC9BNR8cEKf6HJBkI0KbK23g?purpose=inline)

[docs.ritza.co](https://docs.ritza.co/how-tos/deploy-on-render/)

## **Step 5: Wait for deployment**

Render will:

1. Clone your GitHub repository.
2. Install npm dependencies.
3. Run the production build.
4. Publish the `dist` folder.

** Successful deployment**

You'll receive a public website URL ending in `.onrender.com`.

**Do this now:** Set the name to lowercase, enter `dist` as Publish Directory, and click Create Static Site. Share the deployment screen or any error message you receive.

---

## You

Company searchThank you for applying to FileSure. This is your take-home project: one task, about 3 hours.FileSure (filesure.in) holds the official records of every Indian company and LLP: master data, directors, financials, filings and the original MCA documents. A small team builds it with the best AI tools available.Use AI. We expect it. Claude, ChatGPT, Cursor, Copilot, anything you like. We are not testing whether you can work without AI. We are testing how well you work with it: how you prompt it, how you check it, and what you make with it.There is one task. It takes about 3 hours. Send everything from the Send your work tab by Thursday, 31 December at 11:59 pm India time.The task: build a company searchPeople rarely type a company’s name the way it’s registered. Build a search page over our list of 600 made-up companies that finds the right one anyway. It should:Find companies by name, old name or company number, even with a spelling mistakeShow enough to tell two similar companies apartFilter by state and statusMake it clear when nothing matches, and what to try nextDownload the company list (CSV)
Then put the page online on any free host (GitHub Pages, Vercel, Netlify, …).
How we assess the project. AI steering 35 points, system architecture 20, functionality 20, presentation 15 and design 10. We use automated checks and AI to assess submissions and rank qualified projects for interview slots. Design it as if it were going live on filesure.in tomorrow, for CAs, lawyers and business owners. We will judge:How clear and pleasant it is to use, the first time, with no instructionsLayout, typography, spacing and colourHow it looks and works on a phone as well as on a laptopWhat it shows when the input is empty, wrong, or very longWhat to sendLive link to the page. It must open for anyone, without signing in.Code repository. A public GitHub link, with all your code pushed.Your full AI chats. Every conversation you had with AI for this task, unedited. We read them to see how you prompt. For Claude.ai or ChatGPT, share links to the chats, and also save each chat as a Markdown file (.md) in a folder named ai-chats in your repository. Use a chat-export browser extension: it saves the whole chat as Markdown in one click. We need Markdown, not PDF or screenshots. Open the file and check it shows your own messages in full. Don’t ask the AI to write out the chat for you: that is a rewrite, not the chat. We can’t always open share links, and a chat we can’t read counts as not sent. For Claude Code, Cursor or another editor, export the chat history into that same folder.A video where you show us your project, as you would in a live interview. About 5 minutes, 10 at most. How to make it is just below.Without the AI chats and the video, the project is not reviewed.The video: show us your project, as you would in a live interviewImagine we are sitting across from you and we say, “Show us what you built.” Share your screen, turn your camera on, and talk us through it. About 5 minutes is enough, 10 at most.
We’d like to hear the story of your project:What you built. Open the page and use it, the way a customer would.How the parts connect. Trace one example from input to result. What could go wrong and how would you check it? You can use AI throughout. You don’t need to write or explain individual lines of code.The decisions you made. What did you choose, and why? What did you decide against?How you steered the AI. What did you ask for, and where did you have to change its direction?What the AI got wrong. Show us a real example.How you fixed it. How did you notice, and what did you do?Talk to us, don’t read to us. In an interview you wouldn’t read your answers from a page, so please don’t do it here, and don’t ask AI to write a script. A few points on paper are fine. So are pauses, small mistakes and simple English. You built this, so nobody can explain it better than you.If you read from a script, we can’t take your project forward, because we can’t tell what you understand.The next round: live, with your AI toolsIf we shortlist you, we meet for 30 minutes on a video call. You share your screen, and we ask you to change something in your own page, live, using whatever AI tools you like, while you talk us through it.What we look atDoes it work? We’ll search for misspelt names, old names and near-twins.Is it well designed? Would a first-time visitor understand it and enjoy it?How do you prompt? Clear asks, good context, steering the AI when it goes wrong, not just accepting its first answer.Do you understand what you built? Can you explain it simply?
i want to create this project on antigravity so give me step by step prompt for same and aslo the folder name so i can open it on antigravity

---

## Assistant

# **FileSure Company Search – Complete Antigravity Build Guide**

We'll build this project using **Google Antigravity** with AI assistance, step by step.

My recommendation is to build it as a professional, responsive company-search platform using:

- **Frontend:** React + Vite
- **Language:** JavaScript
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Search:** Fuzzy search using Fuse.js
- **Data:** The provided 600-company CSV file
- **Hosting:** Vercel
- **Repository:** Public GitHub repository

The goal is not just to make a search box. We want a polished product that looks like a real FileSure feature and performs well against the company's assessment criteria.

## **1. Create your project folder**

Create a folder on your computer with this exact name:

**FileSure-Company-Search**

Recommended

Your project root directory

Inside this folder, Antigravity will create the following structure:

```plaintext
FileSure-Company-Search/
│
├── public/
│   └── data/
│       └── companies.csv
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   ├── utils/
│   ├── data/
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
│
├── ai-chats/
│
├── README.md
├── package.json
├── index.html
└── .gitignore
```

## **2. Open the folder in Antigravity**

1. Open Google Antigravity.
2. Select **Open Folder**.
3. Select `FileSure-Company-Search`.
4. Open the Agent/Chat panel.
5. Select the appropriate coding agent.
6. Start with the prompts below, one at a time.

## **3. Download the company dataset**

Before asking Antigravity to build the search engine, download the original CSV.

[Download FileSure companies.csv](https://careers.filesure.in/public/data/companies.csv)

Put the downloaded file inside:

```plaintext
FileSure-Company-Search/
└── public/
    └── data/
        └── companies.csv
```

**Important:** Do not modify the original company names, registration numbers or other dataset values. Ask Antigravity to inspect the actual CSV headers before implementing search.

## **4. Build the project using these prompts**

Use the following prompts in sequence. Don't paste all of them together. Let Antigravity finish each stage, inspect the result, and then continue.

### **Prompt 1 – Project planning and initialization**

Start here

Copy this into Antigravity:

```plaintext
I want to build a professional company search web application
for FileSure as part of a developer internship take-home
assignment.

Project name: FileSure Company Search

Create a React + Vite application using JavaScript.

Technology stack:
- React
- Vite
- Tailwind CSS
- Lucide React icons
- Fuse.js for fuzzy searching
- PapaParse for CSV parsing

The application must search through 600 fictional Indian
companies using the original CSV dataset.

First, inspect the existing project folder and CSV file.

Before coding:
1. Inspect the CSV headers and sample records.
2. Understand the data structure.
3. Identify company name, CIN/company number, old names,
   state and company status fields.
4. Identify missing or inconsistent values.
5. Propose a clean component architecture.

Create a scalable project structure with separate components,
pages, utilities, hooks and data handling.

Do not invent company records or CSV field names.

Do not start implementing the complete application yet.
First show me the architecture and setup plan.

After approval, initialize the project and install dependencies.
```

### **Prompt 2 – Professional UI design**

```plaintext
Now design the frontend of FileSure Company Search.

Design inspiration:
Professional Indian corporate registry platform.
The interface should feel trustworthy, modern, minimal,
premium and suitable for Chartered Accountants, lawyers,
business owners and finance professionals.

Design requirements:

1. Brand:
   - FileSure logo text.
   - Professional typography.
   - Dark navy and white colour palette.
   - Subtle blue accent colour.
   - Clean icons.

2. Header:
   - FileSure logo.
   - Companies navigation.
   - About navigation.
   - Sign in button (visual only, no authentication).

3. Hero section:
   - Heading: Find any Indian company.
   - Supporting text explaining company search.
   - Large prominent search input.
   - Search icon.
   - Clear search button.
   - Search placeholder:
     "Search by company name, CIN or previous name..."

4. Search suggestions:
   - Display useful example searches.
   - Include misspelt company name examples.
   - Make the search experience intuitive.

5. Results section:
   - Company name.
   - CIN/company number.
   - Current company status.
   - State.
   - Previous company name when available.
   - Clear visual distinction between similar companies.

6. Responsive layout:
   - Desktop, tablet and mobile.
   - No horizontal overflow.
   - Comfortable spacing and readable text.

Use reusable React components.
Avoid unnecessary gradients, excessive animations and
unprofessional dashboard styling.

Make the interface look production-ready.
```

### **Prompt 3 – CSV integration and data processing**

```plaintext
Now implement the real CSV dataset integration.

Dataset location:
public/data/companies.csv

Requirements:

1. Load the CSV file dynamically using PapaParse.
2. Inspect and correctly map the actual CSV column names.
3. Handle headers with spaces, inconsistent capitalization
   and optional empty values.
4. Normalize text for searching without modifying original
   display values.
5. Handle missing company names, CIN and other fields safely.
6. Do not use manually created dummy company records.
7. Show a loading state while the dataset loads.
8. Show a meaningful error if the CSV cannot be loaded.
9. Verify that the expected dataset is loaded successfully.

Create a clean data utility module.

Keep the original values available for displaying results.

Add console-free, user-friendly error handling.

Do not proceed with hardcoded search results.
All search results must come from the provided CSV.
```

### **Prompt 4 – Advanced fuzzy company search**

Most important functionality

```plaintext
Implement a robust company search engine using Fuse.js.

The search must support:

1. Exact company name searches.
2. Partial company name searches.
3. Misspelt company names.
4. Previous/old company names.
5. CIN or company registration number searches.
6. Case-insensitive searching.
7. Extra spaces and punctuation differences.
8. Similar company names.

Search implementation:

- Use weighted Fuse.js fields based on the actual CSV schema.
- Give company name and CIN high priority.
- Include old company names where available.
- Configure fuzzy matching carefully.
- Use sensible thresholds and minimum query lengths.
- Avoid returning unrelated companies.
- Prioritize exact CIN matches.
- Avoid duplicate results.
- Highlight matching text where practical.

Important:
A search for an old company name must return its current
company record.

A misspelt company name should return the closest relevant
company when confidence is sufficient.

Do not show random results for unrelated searches.

Keep the original company name in the result card.

Add a debounce to avoid unnecessary repeated searches.
```

### **Prompt 5 – Filters and company result cards**

```plaintext
Now implement company filters and professional result cards.

Filters:

1. State filter.
2. Company status filter.
3. Clear all filters option.

Important:
Generate filter options dynamically from the actual CSV data.
Do not hardcode states or statuses.

Company result cards should show:

- Company legal name.
- CIN/company number.
- State.
- Company status.
- Previous company name, if available.

Design requirements:

- Make company names prominent.
- Use clear status badges.
- Use consistent card spacing.
- Make similar company records easy to distinguish.
- Display the number of matching results.
- Support combined search and filter operations.
- Keep filters usable on mobile.

Ensure filtering and searching work together correctly.
```

### **Prompt 6 – Empty states and error handling**

```plaintext
Now improve all search states and edge cases.

Implement these scenarios:

1. Empty search input:
   Show a helpful initial state with example searches.

2. No matching company:
   Display:
   "No companies found"

   Explain that the search may not match the registered
   company name.

   Suggest:
   - Check spelling.
   - Try a shorter company name.
   - Search using CIN.
   - Try a previous company name.
   - Remove filters.

3. Very long input:
   Handle extremely long search queries gracefully.
   Do not allow the layout to break.

4. Special characters:
   Handle punctuation, symbols and unusual input safely.

5. CSV loading error:
   Display a useful error message and retry option.

6. No results after filtering:
   Clearly explain that no companies match the selected
   filters.

7. Loading:
   Show a professional loading indicator or skeleton.

8. Invalid input:
   Do not crash the application.

Ensure every state is visually polished and mobile-friendly.
```

### **Prompt 7 – Final UI polish**

```plaintext
Perform a complete professional UI refinement.

The website should look like an actual FileSure product,
not a student demo or generic AI-generated template.

Improve:

- Typography hierarchy.
- Consistent spacing.
- Button sizes and hover states.
- Search input appearance.
- Filter layout.
- Result card design.
- Status badges.
- Mobile responsiveness.
- Accessibility and keyboard navigation.
- Focus states.
- Loading animations.
- Empty-state illustrations or icons.

Add subtle interactions without unnecessary animations.

Check the website at:
- 1440px desktop.
- 1024px tablet.
- 768px tablet.
- 390px mobile.
- 320px mobile.

Fix all horizontal overflow, broken layouts and overlapping
elements.

Keep the design minimal, premium and trustworthy.
```

### **Prompt 8 – Testing and quality assurance**

```plaintext
Act as a senior QA engineer.

Audit the entire FileSure Company Search application.

Test the following:

1. Exact company name.
2. Partial company name.
3. Misspelt company name.
4. Old company name.
5. Exact CIN.
6. Partial CIN.
7. Wrong company name.
8. Random unrelated text.
9. Empty input.
10. Very long input.
11. Special characters.
12. State filtering.
13. Status filtering.
14. Combined search and filters.
15. Clearing filters.
16. CSV loading failure.
17. Mobile responsiveness.

Use actual records from companies.csv.

Do not fabricate test results.

Identify bugs, explain their causes and fix them.

Check:
- No React console errors.
- No broken imports.
- No missing dependencies.
- No duplicate results.
- No incorrect company mappings.
- No layout overflow.
- No broken routes.

Run the production build and resolve all errors.

At the end, provide a QA report with:
- Tests performed.
- Passed tests.
- Failed tests.
- Fixes applied.
- Remaining limitations.
```

### **Prompt 9 – GitHub and deployment preparation**

```plaintext
Prepare the application for public production deployment.

Requirements:

1. Configure the Vite production build.
2. Check all asset paths.
3. Ensure the CSV loads correctly after deployment.
4. Configure Vercel deployment compatibility.
5. Remove unnecessary files and dependencies.
6. Add a proper .gitignore.
7. Ensure no secrets or private information are committed.
8. Create a professional README.md.

README must contain:
- Project overview.
- Features.
- Technology stack.
- Project folder structure.
- Installation instructions.
- Local development instructions.
- Build instructions.
- Deployment instructions.
- Search architecture explanation.
- Dataset information.
- Known limitations.

Do not initialize GitHub or deploy without my approval.

First verify that npm run build succeeds.
```

### **Prompt 10 – Final review as FileSure evaluator**

```plaintext
Now act as a FileSure technical interviewer and evaluate
this project against the original take-home assignment.

Assessment weights:

- AI steering: 35 points.
- System architecture: 20 points.
- Functionality: 20 points.
- Presentation: 15 points.
- Design: 10 points.

Evaluate honestly.

Check whether:
- Misspelt company names are found.
- Previous company names are searchable.
- CIN searches work.
- Similar companies are distinguishable.
- State and status filters work.
- Empty and incorrect searches are handled.
- Long inputs do not break the application.
- Mobile experience is polished.
- Architecture is maintainable.
- Actual CSV data is used.

Identify the 10 most important improvements that could
increase the project score.

Implement the improvements that are safe and appropriate.

Do not claim a feature works unless you have tested it.

Finish with a final readiness report.
```

## **5. Important project testing examples**

After development, manually test these types of searches.

| Test | What to enter | Expected behaviour |
| --- | --- | --- |
| Exact name | Correct company name | Find company |
| Typo | Slightly misspelt name | Find closest match |
| Old name | Previous company name | Show current record |
| CIN | Registration number | Find exact company |
| Partial | First few letters | Show relevant matches |
| Wrong | Random text | No results |
| Long | Very long sentence | Graceful handling |

Use actual company names and CINs from the CSV when testing.

## **6. Deployment and submission**

Once the application is complete, follow this order.

1. **Run the application locally**
   ```bash
   npm install
   npm run dev
   ```
   Test the application in your browser.
2. **Build the production version**
   ```bash
   npm run build
   ```
   Fix all build errors.
3. **Push to GitHub**
   Create a public repository named:
   `filesure-company-search`
   Push all source code and the required `ai-chats` folder.
4. **Deploy on Vercel**
   [Open Vercel](https://vercel.com/)
   Import your GitHub repository and deploy using Vite settings.
5. **Test the live website**
   Open the deployed URL in an incognito window and test it on desktop and mobile.
6. **Record your project demonstration**
   Record a 5-minute video showing the application, search examples, architecture, AI assistance, one genuine AI mistake and how you fixed it.

## **7. Very important – AI chat submission**

FileSure explicitly requires your actual, unedited AI conversations.

Your GitHub repository must contain:

```plaintext
FileSure-Company-Search/
└── ai-chats/
    ├── 01-project-planning.md
    ├── 02-ui-design.md
    ├── 03-csv-integration.md
    ├── 04-fuzzy-search.md
    ├── 05-filters.md
    ├── 06-error-handling.md
    ├── 07-ui-refinement.md
    ├── 08-testing.md
    ├── 09-deployment.md
    └── 10-final-review.md
```

These are suggested filenames only. Export the real conversations using a chat-export extension or supported export method. Do not create reconstructed conversations or ask AI to generate fake chat history. Also save your share links separately in your README if useful.

## **8. Final submission checklist**

**Submission progress**

# **8****/****13**

Live Vercel website opens without login

Public GitHub repository

Original companies.csv included

Working fuzzy search

Previous company name search

CIN search

State and status filters

Mobile responsive design

All actual AI conversations exported as Markdown

AI chat share links included

5-minute project demonstration video

README.md completed

Production build successful

## **My recommendation**

Don't try to finish everything in one AI prompt. Build it in stages and personally verify the results. The most important part of this assignment is **how intelligently you guide AI and how well you understand and validate the generated application.**

**Let's start with Prompt 1.** Open the `FileSure-Company-Search` folder in Antigravity, download the CSV, and send Prompt 1. Once Antigravity responds with its architecture and CSV analysis, share its response or screenshot here. I'll help you review it before moving to Prompt 2.

---

## You

before GitHub and deployment preparation i think make a more professional and simple whih different aestetic color combinations for UI

---

## Assistant

Absolutely! Before deployment, let's add a dedicated **Prompt 9 – Professional UI Redesign & Visual Polish**. This is important because FileSure specifically gives 25 points to presentation and design combined.

I recommend moving away from the typical dark navy corporate look. Let's use a more elegant, minimal fintech aesthetic.

## **Recommended colour combinations**

**FileSure**

# **Company search.**

Search companies...

**01. Sage & Forest**

My recommendation
Elegant, trustworthy, premium corporate feel.

**FileSure**

# **Company search.**

Search companies...

**02. Slate & Lavender**

Modern, sophisticated, professional SaaS.

**FileSure**

# **Company search.**

Search companies...

**03. Warm Sand**

Warm, understated, premium editorial design.

**FileSure**

# **Company search.**

Search companies...

**04. Teal & Ice**

Fresh, clean, modern technology platform.

## **Prompt 9 – Professional UI redesign**

I recommend **01. Sage & Forest** for FileSure. Paste this prompt into Antigravity:

Writing

Act as a senior product designer and frontend UI/UX engineer.

I want you to redesign the entire FileSure Company Search application to make it look like a premium, production-ready Indian corporate information platform.

IMPORTANT: This is a visual redesign, not a complete application rewrite.

**Design direction:**  
Minimal, elegant, sophisticated, clean and professional. Take inspiration from premium fintech, financial research and modern SaaS products.

**Colour palette – Sage & Forest:**

- Primary dark forest: #173F35
- Secondary forest: #285B4B
- Main background: #F7F8F5
- Card background: #FFFFFF
- Soft sage: #DCE9E0
- Accent gold: #C5A46D
- Main text: #202923
- Secondary text: #737D76
- Border: #E6EAE5

Use these colours consistently throughout the application.

**Typography:**

- Use Inter or another elegant modern sans-serif.
- Clear typography hierarchy.
- Strong but restrained headings.
- Comfortable paragraph readability.
- Avoid oversized typography.

**Redesign these sections:**

1. Navigation header:
   - Minimal FileSure branding.
   - Elegant navigation.
   - Clean alignment.
   - Subtle bottom border.
2. Hero section:
   - Refined heading: "Find the company you're looking for."
   - Short professional description.
   - Large elegant search input.
   - Clearly visible search action.
   - Balanced whitespace.
3. Search interface:
   - White search field.
   - Subtle shadow and border.
   - Smooth focus state.
   - Clear search functionality.
   - Elegant example search suggestions.
4. Search results:
   - Clean white company cards.
   - Company name as the visual priority.
   - CIN in a secondary information row.
   - State and company status clearly visible.
   - Previous name displayed only when available.
   - Subtle dividers and consistent spacing.
5. Filters:
   - Minimal dropdowns.
   - Professional labels.
   - Easy-to-use clear filters action.
6. Empty and loading states:
   - Simple icons.
   - Helpful messages.
   - No unnecessary illustrations.
7. Footer:
   - Minimal FileSure branding.
   - Useful navigation.
   - Copyright information.

**Design rules:**

- Avoid excessive gradients.
- Avoid glassmorphism.
- Avoid excessive rounded corners.
- Avoid bright neon colours.
- Avoid unnecessary decorative elements.
- Avoid oversized cards.
- Use consistent spacing and alignment.
- Use subtle hover effects.
- Maintain excellent readability.

**Responsive design:**  
Make the complete experience work beautifully on desktop, tablet and mobile.

**Important functional constraint:**  
Do not break existing CSV loading, fuzzy search, old-name search, CIN search, filters or result handling.

Preserve existing functionality and data architecture.

After redesigning, run the application, inspect all pages and fix visual inconsistencies and responsive issues.

The final result should look like a real premium FileSure product, not a generic AI-generated template.

## **What to do next**

Your updated development order should be:

1. Prompts 1–8: Development and testing.
2. **Prompt 9: Professional UI redesign.**
3. Prompt 10: GitHub and deployment preparation (previously Prompt 9).
4. Prompt 11: Final evaluator review (previously Prompt 10).

This way, your application gets both functional quality and a distinctive visual identity.

---

## You

ok done

---

## Assistant

Great! Now let's move to the next stage: **GitHub setup and Vercel deployment preparation.**

Run the GitHub and deployment prompt in Antigravity (previous Prompt 9).

Once Antigravity finishes, share its response or screenshot here. I'll guide you through publishing your project and completing the FileSure submission.

---

## You

[image: User attachment not included]

[image: User attachment not included]

---

## You

give me that anyway so now i am practice it

---

## Assistant

Sure, Radhika! ❤️ Here is your complete **5–7 minute English presentation script**. I've kept the English simple, professional and natural so you can practise speaking confidently.

Practise this version first, then make it sound like your own explanation when recording. Replace the bracketed examples with actual records and your real AI experience.

# **FileSure Company Search – Video Presentation Script**

Practice script

6–7 minutes

Writing

# 1. Introduction (0:00–0:40)

Hello everyone!

My name is Radhika Pujari, and I am currently pursuing my B.Tech in Computer Engineering with AI and Analytics.

Thank you, FileSure team, for giving me this opportunity to work on this take-home assignment.

For this task, I have developed a Company Search application that helps users find Indian company records easily, even when they don't remember the exact registered company name or make spelling mistakes.

So, let me show you what I have built.

# 2. What I Built (0:40–1:40)

This is my FileSure Company Search application.

The main objective of this application is to make company searching simple, fast and user-friendly.

For this project, I used the provided dataset containing 600 fictional Indian company records.

Users can search for companies using different types of information, such as company name, CIN or registration number, and previous company names.

One important feature is fuzzy searching, which helps users find relevant companies even if they enter an incorrectly spelled name.

I have also implemented state and company status filters to make searching more convenient.

I focused on creating a clean and professional interface so that users like Chartered Accountants, lawyers and business owners can easily understand and use the platform.

# 3. Live Project Demonstration (1:40–3:00)

Now, let me demonstrate the main functionality.

First, I will search for a company using its exact registered name.

[Enter an actual company name from the dataset.]

As you can see, the application displays the matching company details, including its name, CIN, state and company status.

Now, I will try searching with a spelling mistake.

[Enter an actual misspelt company name.]

Even though the spelling is not completely correct, the fuzzy search functionality helps identify the closest relevant company.

Next, I will demonstrate searching using the CIN.

[Enter an actual CIN from the dataset.]

The application identifies the corresponding company record.

If a previous company name is available in the dataset, users can also search using that name to find the current company record.

Finally, I will demonstrate the filters.

I can select a particular state and company status, and the results are updated accordingly.

These features make it easier to find the correct company without manually checking hundreds of records.

# 4. How the Application Works (3:00–4:00)

Now, I will briefly explain how the application works internally.

I used React with Vite for developing the frontend.

First, the application loads the company CSV dataset using PapaParse.

The data is processed and prepared for searching.

For fuzzy searching, I used Fuse.js. It compares the user's search query with the available company information and identifies relevant matches.

I configured the searchable fields based on the actual dataset, including company names, previous names and registration numbers where available.

After getting the search results, state and status filters can further narrow down the results.

Finally, the matching company information is displayed through reusable React components.

I also included loading states, empty states and error handling to make the application more reliable.

# 5. Technical Decisions and Design (4:00–5:00)

For this project, I selected technologies based on the requirements and the size of the dataset.

I used React because it helps create reusable components and maintain a structured frontend.

I selected Fuse.js because fuzzy matching was one of the most important requirements of this assignment.

PapaParse made it easier to process the provided CSV dataset.

For styling, I used Tailwind CSS.

I also worked on improving the visual appearance of the application.

I selected a Sage and Forest colour palette because I wanted the interface to look professional, simple and trustworthy.

I avoided unnecessary animations and complicated layouts so that users can focus on searching and understanding company information.

For deployment, I used Render instead of Vercel, and I maintained my source code in a public GitHub repository.

# 6. How I Used AI and What I Improved (5:00–6:00)

One interesting part of this assignment was using AI throughout the development process.

I used Google Antigravity as my main AI-assisted development environment.

Instead of giving one large prompt to generate the complete application, I divided the development into multiple stages.

First, I asked AI to understand the project requirements and suggest an architecture.

Then I worked on the user interface, CSV integration, fuzzy search, filters, error handling and testing.

After the initial implementation, I reviewed the application and asked AI to improve the overall design.

I also tested the generated functionality instead of blindly accepting the AI output.

One example of an issue I encountered was:

[Explain one genuine mistake made by AI during your development.]

I identified this issue by testing the application against the actual dataset.

Then I gave AI additional context and instructions to correct the problem, and tested the updated implementation again.

This experience taught me that AI can speed up development, but reviewing, testing and guiding its output are equally important.

# 7. Conclusion (6:00–6:30)

So, this is my FileSure Company Search project.

I have developed the application, tested its main functionalities and deployed it publicly using Render.

The source code is available in my GitHub repository.

Overall, this assignment helped me understand how to use AI effectively in a real development task, make technical decisions and improve an application through testing and feedback.

Thank you, FileSure team, for giving me this opportunity.

I look forward to hearing from you!

## **How I suggest you practise**

1. Read the script aloud twice.
2. Practise the live demonstration separately.
3. Record one trial video and check your speaking speed.
4. Practise the AI mistake section using your actual development experience.
5. For the final recording, explain naturally instead of reading every sentence.

**One important thing:** The AI mistake section is especially important because FileSure specifically wants to know what AI got wrong and how you corrected it. Make sure you have a genuine example ready.

You've got this, Radhika! All the best! ❤️

If you want, I can:

- Practice the full presentation script
- Get detailed live demo talking points
- Explain the AI mistake and correction story
