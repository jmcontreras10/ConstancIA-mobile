# ConstancIA

Reviewed and approved on December 24, 2026.

## 1. What it is

ConstancIA is a small mobile app for tracking gym progress. It brings together in one place:

- **Training:** how much weight is lifted in each session.
- **Daily log:** body weight, calories, protein, sleep and steps.
- **Measurements:** the ones the user chooses, such as biceps, waist or thigh.
- **Photos:** front, side and back, to compare progress.

The first version is a simple demo. It runs entirely on the phone, with no login and no server.

## 2. Why React Native

- **One codebase.** The same app runs on iOS and Android.
- **It fits what we track.** There are libraries for using the camera, storing photos and keeping a database on the phone, which is what a local app needs.
- **Fast to test.** Changes show up on the phone almost instantly, which helps when tuning screens that are used in the middle of a workout.
- **It uses TypeScript and React.** Both are widely known, so it is easier for other people to read the code and contribute.

**Built with Expo.** The app uses React Native with Expo, which already includes SQLite, the camera and file storage.

**The trade-off.** Some features that are specific to one platform may need native code. The demo needs none of them.

## 3. Onboarding

It appears only once, when the newly installed app is opened. It is one short screen with:

- **Name** (required).
- **Date of birth** (required). From January 1, 1900 until today.
- **Height** (required), from 50 to 250 cm or the same in inches. The user picks cm or inches next to the number, and that becomes the default unit for lengths. See section 10.
- **About you:** a free-text description (optional).

Before these fields, the user picks the **language**, English or Spanish. English is preselected. See section 11.

Nothing is saved until the user finishes, so closing the app halfway starts it over. When it is done, Home opens. All of this data, including the language, can be edited later in Profile.

**Done when:**

- [ ] Without a name, date of birth or height the user cannot continue, and the app says what is missing.
- [ ] A date of birth in the future is rejected.
- [ ] After closing and reopening the app, onboarding does not appear again.
- [ ] Every onboarding field can be changed in Profile, and the new value is still there after reopening the app.

## 4. Navigation

A bottom bar with five buttons: **Home · Plan · Train · Progress · Profile**. Home is the main screen. Train sits in the center and is larger than the others. Profile holds the settings: the onboarding data, the language and the preferred units.

Daily data, measurements and photos are logged only from Home.

## 5. Home

It has three parts, from top to bottom: today, this month and the summary.

### 5.1 Today

A single-column checklist with four rows, one per item. The rows form one group. Each one shows an icon, its name, its status and an arrow, which becomes a check once it is logged. Tapping a row opens a full-screen form.

| Row | What is logged | Suggested time |
|---|---|---|
| Weight | In kg or lb, fasted and after using the bathroom | On waking up |
| Sleep | Hours and minutes slept | In the morning |
| Nutrition | Total calories and protein for the day | After the last meal |
| Steps | Estimated steps for the day | In the evening |

- **Gray:** not logged yet. **Green:** logged, with the value and a check icon.
- The suggested time is only a hint. The rows can be filled in at any time, in any order.
- There is one entry per row per day. Tapping a green row edits it.
- **Nutrition** can be saved with only the calories or only the protein, and the other value added later, on the same day or for an earlier one. The row stays gray until both are logged, and shows what is there and what is missing.
- **Removing an entry:** clearing its value and saving removes it, and the row goes back to gray. A form that is empty and had nothing saved asks for a value instead.
- **Limits,** to catch typing mistakes: weight from 20 to 400 kg or the same in lb, sleep from 1 minute to 24 hours, calories up to 20,000, protein up to 1,000 g and steps up to 200,000. Everything except weight is a whole number.
- Home shows only the current day. Every form has an optional date field for logging or correcting an earlier day. See section 12.
- Sleep counts toward the day the person wakes up.

### 5.2 This month

Two more rows, logged monthly, in their own group below the daily ones. They look and work the same way.

- **Measurements:** the ones the user chose, in cm or inches, with a tape measure. See section 13.
- **Photos:** front, side and back.
  - The three are shown together. Tapping an empty one offers the camera or the gallery, and the photo is saved as soon as it is accepted. Tapping a saved one opens it large, to change it or delete it. Deleting asks first.
  - There is one photo of each pose per day. The row counts the poses of the month, even if they are from different days.
  - A photo is saved on the day chosen in the form, also when it comes from the gallery and was taken earlier.

They turn green when complete and go back to gray at the start of the next month. They can be logged more than once a month.

### 5.3 Summary

A selector changes the period: **week, month, quarter or year**. These mean the last 7, 30, 90 or 365 days, including today. It starts on week each time the app opens.

| Metric | What it shows |
|---|---|
| Weight | Average, lowest, highest and trend |
| Calories | Daily average |
| Protein | Daily average |
| Sleep | Nightly average |
| Steps | Daily average |

- **Trend:** how much weight goes up or down per week, based on the line that best fits every entry in the period. It appears from the first weight, as 0 until there is a second day to compare.
- **Weight** is shown in the preferred unit.
- **Averages:** use only the days with an entry. An empty day does not count as zero.

**Home is done when:**

- [ ] After saving a weight, its row turns from gray to green and shows the value.
- [ ] When a new day starts, all four rows go back to gray and earlier data is kept.
- [ ] If one of the three photos or one of the chosen measurements is missing, its row stays gray and shows how many are done.
- [ ] With 120 g and 140 g of protein on two days and five empty days, the weekly average is 130 g.
- [ ] Changing the period recalculates every metric.
- [ ] A metric without enough data says so instead of showing 0.

## 6. Plan

A plan organizes training over a period of time: which sessions to do, with which exercises and toward which goals.

### 6.1 Plan list

Each plan is a card with its name, status, start date and end date. While it is active, the card shows the estimated end date. Once closed, it shows the date the plan actually ended.

| Status | Meaning |
|---|---|
| Draft | Being created. It is saved as it is built, so closing the app loses nothing |
| Scheduled | Locked and waiting for its start date, which is in the future |
| Active | The current plan. There can be only one |
| Finished | Completed, on the estimated date or earlier |
| Canceled | Abandoned |

- The active plan comes first, then the next one, and closed plans below from newest to oldest.
- There is only one next plan, either a draft or scheduled. While there is one, another cannot be created.
- A draft with nothing in it is not shown.
- A plan can be created while another is active. The current one does not change until the new one is started and confirmed. See section 12.2.
- When the estimated date passes and no other plan is scheduled, the plan does not close by itself. A card at the top of the Plan tab asks whether to finish it or continue with another one, and stays until the user decides. Continuing is the same as **Change plan**. See section 12.2.
- **Close plan** closes the active one today, as Finished or Canceled. It cannot be opened again.
- A closed plan can be viewed but not edited.

### 6.2 Creating a plan

1. **Details:** name, start date and estimated end date.
2. **Goals:** one row for each, which opens to set it or remove it. See 6.5.
3. **Sessions:** one or more. Each has a name, such as "Legs", and a list of exercises.

All of it is on one screen, in any order. Tapping a session opens its exercises, and **Done** goes back to the plan. Sessions and exercises stay in the order they were added.

Everything can be changed while the plan is being created, and a draft can be discarded after asking. The start date is today unless another one is chosen.

**Start plan** needs a name, both dates and at least one session, and every session needs a name and an exercise. If something is missing, it says what. It shows a short summary and asks before locking the plan:

- **With a start date of today or earlier,** the plan becomes Active.
- **With a future start date,** it becomes Scheduled, and turns Active by itself on that day. Until then it can go back to being a draft, to change it or discard it.

Once locked, changing a plan means closing it and opening a new one with new dates. See section 12.

### 6.3 Exercises

The app comes with a starter list of exercises. Each one has:

- **Name.**
- **Description.**
- **Whether it is timed**, such as a plank, for starting with time instead of reps. Cardio always is.
- **Muscle group**, for filtering the list. One per exercise: chest, back, shoulders, biceps, triceps, quads, hamstrings, glutes, calves, abs or cardio.
- **Link to a video or image** (optional). Opening it requires an internet connection. The starter exercises have none for now.

Users can also create their own, with a required name and everything else optional. Two exercises cannot share a name, so that an exercise's history is not split. Capitals, accents and extra spaces do not make a name different, and a starter exercise's name is taken in both languages.

The exercises have no section of their own. They are reached only through the picker, while logging a free workout, creating a plan or choosing which one to see in Progress. An exercise with no muscle group appears only when the list is not filtered.

**Catalog.** The starter exercises form a catalog with a version. The app includes one, so it works with no connection, and a future server can send a newer one that adds exercises or corrects them. An update never removes an exercise, because workouts and plans may point to it, and never touches the ones the user created. If it brings a name the user already had, both stay, each with its history.

The starter list also has **cardio**, such as running, swimming and cycling. These use the Time method and have their own Cardio group in the filter. Distance is not logged in the demo.

**Exercise picker.** One reusable component finds or creates an exercise. It searches by name as the user types, without caring about capitals or accents, can filter by muscle group, and offers to create the exercise if it does not exist. The same component is used when creating a plan, in a free workout and when adding an exercise during a planned one. Progress uses it too, to choose which exercise to see: there it lists only the ones already done, and creates none.

### 6.4 How each exercise is counted

When an exercise is added to a session, its name and description are already filled in. The user picks a method:

| Method | What is asked | Example |
|---|---|---|
| Classic | Sets and reps | 4 sets of 10 |
| Custom | Reps for each set | 12, 10, 8 and 6 |
| Time | Sets and duration | Plank: 3 sets of 45 seconds |

- Methods that use reps also accept a range, such as 8 to 12.
- **Limits,** to catch typing mistakes: up to 50 sets, 1,000 reps and 24 hours per set. The names of plans and sessions have up to 60 characters.
- In Custom, a set can be marked as a **drop**: it is done right after the previous one, with no rest and less weight. The first set cannot be one.
- The plan does not ask for the weight to lift. That is logged while training.

**Supersets.** Two or more exercises of a session can be grouped, to do them one after the other with no rest. In Spanish, a group of two is a "biserie" and one of three a "triserie".

- **Group exercises,** below the list of the session, opens the list to choose which ones. They move together, to the place of the first one.
- Each exercise keeps its own method, sets and reps, and they do not need to have the same number of sets.
- **Ungroup** separates them. Removing exercises until only one is left does the same.
- As with everything else, this can only be changed while the plan is a draft.

### 6.5 Goals

All goals are optional and are compared with the daily data from Home.

| Goal | What is set | How it is measured |
|---|---|---|
| Weight | Starting weight and target weight | How much is left, based on the average of the last 7 days |
| Sleep | A range of hours, such as 7 to 8 | Nightly average during the plan |
| Calories | A daily range | Daily average during the plan |
| Protein | A daily range | Daily average during the plan |

- The starting weight is prefilled with the latest entry and can be changed. The target must be different from it.
- A range needs its minimum. The maximum is optional and is higher than the minimum. Without it, the goal is to get at least to the minimum.
- Calories can also have only a maximum, and the goal is then not to go over it. At least one of the two is needed.
- The weight goal says how much is left, or that it was reached once the average gets to the target or passes it.
- Sleep, calories and protein show the average and whether it is **below, within or above** the range. Without a maximum, it is below or reached. Without a minimum, it is within or above.
- Averages follow the Home rule: an empty day does not count as zero.
- When the plan closes, its results are calculated up to its closing date. A scheduled plan shows its goals without results.

**Plan is done when:**

- [ ] There are never two active plans at once.
- [ ] An end date earlier than the start date is rejected.
- [ ] If a plan estimated to end on March 30 is finished on March 15, its card shows March 15.
- [ ] A plan can have several sessions, and the same exercise can be in more than one.
- [ ] An exercise that uses the Time method asks for duration, not reps.
- [ ] An exercise created by the user is available for other sessions and other plans.
- [ ] Two exercises of a session can be grouped as a superset, and separated again.
- [ ] With a goal of 7 to 8 hours and an average of 6 h 40 min, the sleep goal says "below".
- [ ] A goal that was not set does not appear, and one without data says so.

## 7. Train

This is where the work actually done at the gym is logged. The plan says what was intended; the workout stores what was done.

### 7.1 Starting

For each workout, the user chooses:

- **Follow my plan:** pick any session from the active plan. There are no fixed days. Each session shows when it was last done.
  - The app suggests one: first the ones never done, in the order of the plan, and then the one that has waited the longest. The others are listed below, and any of them can be chosen.
- **Free workout:** a session made on the fly. It starts empty, and the user adds each exercise with the exercise picker from section 6.3. No plan is needed.

The date defaults to today, but an earlier day can be chosen to log something that was forgotten.

**An unfinished workout never gets in the way.** If there is one, Train shows its date and its sets, with three options:

- **Continue** goes back to it, to its exercise picker.
- **Finish and start another** saves it with whatever it has and starts a new one, in one tap. With an active plan, it goes to the sessions to choose from.
- **Discard** deletes it, after asking.

### 7.2 Logging

- **Every set has its own row with its own boxes**, whichever method the plan used:
  - **Exercises with reps:** an optional weight, in kg or lb, and reps done. With no weight, as in a pull-up, the set is saved as reps only.
  - **Timed exercises:** time done, and an optional weight, such as a weighted plank.
- **One exercise at a time.** The screen shows a single exercise, with its saved sets and the boxes of the next one. A free workout has no progress bar, because it grows as it is done and has no total to reach.
- **The exercise picker is the main screen of a free workout.** The user chooses an exercise, logs its sets, and **Finish exercise** goes back to the picker, clean and ready for the next one. A set that is written but not saved is saved too. The exercises already done have a check and their number of sets, and tapping one goes back to it.
- **An exercise joins the workout with its first saved set.** Before that, going back returns to the picker as it was left, with nothing to undo.
- **The list of the workout** opens only from the picker, with a button at the top right that says how many exercises there are, such as "Workout · 2", or by swiping from the right edge. It is a side panel with every exercise and its number of sets. From it the user goes back to any exercise, removes one with its trash button, or finishes the workout.
- **Reps or time in a free workout:** cardio and planks start with time, and the rest with reps. If the exercise was done before, it starts as it was the last time. It can be changed while it has no sets.
- **Suggestions in gray:** the boxes show the values of the previous set. For the first one, they show those of the first set of the last time. Saving with a box empty accepts its suggestion. Typing 0 as the weight saves the set with no weight.
- A saved set can be corrected by tapping it, and deleted with its trash button, after asking. An exercise leaves the workout with its last set, and choosing one that is already there goes to it.
- The plan is the guide and the row is the record. The planned reps or time appear next to the boxes, and the user enters what was really done. If a set planned for 10 reps reaches failure at 7, 7 is saved.
- Each exercise in a workout has a **Per side** checkbox. Checked means the weight is for one side, such as one dumbbell. Unchecked means it is the combined weight. The user decides, and the app shows the label next to the weight.
- The checkbox is only a label: the app never doubles or changes the number.
- An **info icon** next to Per side opens a short explanation from the bottom of the screen, since phones have no hover: "Turn this on if the weight is for one side only. With a 20 kg dumbbell in each hand, enter 20 and turn it on."
- The checkbox starts as it was the last time that exercise was done.
- When following the plan, the main screen is **the list of the session**, in place of the picker. It has a progress bar, every exercise with what the plan asks for, **Add exercise** and **Finish workout**. The exercises are read from the plan, not copied. See section 9.4.
  - They can be done in any order. **Finish exercise** goes back to the list.
  - An exercise counts as done from its first set, and the list says how many of its sets were done, such as "3 of 4 sets". More or fewer sets than planned can be saved.
  - The bar shows the exercises done out of the ones for today: the added ones count, and the skipped ones do not.
  - The reps or the time suggested in gray are the planned ones, and the weight comes from the previous set or the last time. For a range, the reps of the previous set are suggested if they are inside it, and otherwise its lowest number.
- **Supersets are logged together.** Grouped exercises share one screen, with one row of boxes for each, and **Save set** saves one set of all of them at once.
  - In a free workout, **Group with another exercise** is inside an exercise while it has no sets. It opens the picker, and more can be added, or taken out, until the first set is saved. When following a plan, the groups are the ones of the plan.
  - Exercises of a free workout that already have sets can be grouped too, with **Group exercises** in the list of the workout or **Group with another exercise** inside one of them, and also from History once it is finished. Their sets are paired in order: the first with the first, and so on. **Ungroup** separates them, and no set is ever lost.
  - Each exercise keeps its own history, suggestions, Per side, comment and load. The group only says that they were done together.
  - The options of each exercise are behind its "⋯" button: reps or time, Per side, History, the comment, Replace, Skip and leaving it out.
  - An exercise can be left out of one set. If one has fewer planned sets than another, it is left out by itself once they are done, and it can be put back.
  - Tapping a saved set corrects it for every exercise at once, and its trash button deletes it from all of them, after asking. To delete it from only one, that exercise is left out while correcting it.
  - **Finish superset** also saves what is written but not saved, only for the exercises where something was written.
- Each exercise in a workout, planned or free, has an optional **comment**, written while logging its weights, such as "last set was hard".
- While following the plan, the user can **add**, **skip** or **replace** an exercise, for example when the gym does not have the machine. This affects only today's workout. The plan does not change.
  - **Skip** and **Replace** are inside the exercise while it has no sets. A skipped exercise stays in the list, and tapping it brings it back.
  - An exercise that is already in the session cannot replace another one.
- **Replace** opens the exercise picker. The new exercise takes the place of the planned one and keeps its sets and reps as the guide. What is logged counts in the history of the exercise actually done.
- A small **History** button on each exercise opens a drawer with its past workouts, planned or free, from newest to oldest. Each line has the date and every set, such as "Dec 22: 20 kg × 10 | 20 kg × 9 | 50 lb × 7".
- A workout can have a name and a note, both optional.
- **Limits,** to catch typing mistakes: each set has up to 1,000 kg or the same in lb, 1,000 reps and 24 hours. A name has up to 60 characters, and a note or a comment up to 500.
- Only one workout can be in progress. If the app is closed, it is still there on return.

### 7.3 Finishing

The button says **Finish workout**, and it is in the list of the workout, away from the exercise, so it is not taken for finishing the exercise. It opens a screen with the name, the note and **Save workout**, and going back continues the workout.

Finishing never asks for anything: the name and the note are optional, only the saved sets count, and exercises with no sets are left out. A workout with no sets at all is not saved.

A workout finished on a later day than its own uses the time of its last set as the finish time, so it does not seem to have lasted all night.

The app shows a summary with the sets and the **total load**: the sum of weight × reps across every set, using each weight as entered. Sets with no weight, and timed sets, add nothing. It is shown in the preferred weight unit, and weights in the other unit are converted for the sum.

The total load is compared with something familiar, such as "You lifted the equivalent of an elephant". The app picks the heaviest object that does not exceed the load and, if it fits several times, says so: "2 cars".

| Reference | Approximate weight |
|---|---|
| Bicycle | 10 kg |
| Washing machine | 70 kg |
| Motorcycle | 200 kg |
| Grand piano | 450 kg |
| Car | 1,400 kg |
| Asian elephant | 4,000 kg |
| African elephant | 6,000 kg |
| Humpback whale | 30,000 kg |

A whale is too much for a single day, so it appears in Progress as a monthly achievement that adds up every workout (section 8.2).

A workout with no weight, such as 30 minutes of swimming, shows the total time of its sets instead of a load and a comparison.

**Duration.** Every workout saves the date and time it started and the date and time it finished. The app shows how long it took, in minutes, in the summary and in the history. A workout logged for an earlier day has no duration.

If the user forgot to tap Finish, the finish time can be corrected in the summary. A time earlier than the start is on the next day, for a workout that goes past midnight, and a time that has not happened yet is not accepted.

### 7.4 History

A single list of every workout, from newest to oldest. Each one shows its plan session or the label **Free**. It opens from a **History** button in Train. A workout with no name shows its exercises instead, such as "Squat | Plank".

A workout that followed a plan shows, for each exercise, a table with every set: what the plan asked for and what was done. It also says which exercises replaced another one, which were added that day and which were not done.

The exercises of a superset are shown together, under its name. Here, each one is opened and corrected on its own.

Opening a workout shows its exercises with their sets and comments, its load, its duration and its note. **Everything in it can be corrected:** the sets, comments, Per side, name, note and finish time. Exercises can be added or removed, and the whole workout can be deleted, after asking. A saved workout always has at least one set, so removing the last one offers to delete the workout.

**Train is done when:**

- [ ] A free workout can be done and saved without any plan.
- [ ] A free workout does not change the active plan.
- [ ] In a free workout, typing "row" in the exercise picker finds "Dumbbell row", and it can be added.
- [ ] In both a planned and a free workout, a comment written on an exercise is still there when the workout is opened from the history.
- [ ] A planned workout opened from the history shows what the plan asked for next to what was done, even after that plan is closed.
- [ ] With 4 sets of 10 planned, I can save 10, 10, 9 and 7 reps, each with its own weight.
- [ ] A plank set can be saved as 45 seconds with 10 kg, or as 45 seconds with no weight.
- [ ] I can save 30 minutes of swimming as a free workout, and it appears in the history.
- [ ] A workout started at 6:00 p.m. and finished at 6:52 p.m. shows 52 minutes.
- [ ] Tapping the info icon explains Per side without leaving the workout.
- [ ] If I replace leg press with squats today, the sets count for squats, the workout shows that they replaced leg press, and the plan still asks for leg press next time.
- [ ] If I bench press 60 kg in a free workout, I see those 60 kg in its History drawer the next time I do it in my plan.
- [ ] If the plan asked for 4 sets and 3 were done, 3 are saved.
- [ ] If I log 20 kg with Per side checked, the entry shows "20 kg per side" and 10 reps add 200 kg to the total load.
- [ ] Replacing a plan does not change workouts that were already saved.
- [ ] If the app is closed mid-workout, the logged sets are kept.
- [ ] In a planned and in a free workout, one tap saves a set of every exercise of a superset, each with its own weight and reps.
- [ ] Each exercise of a superset appears in its own history, and the workout shows them together.
- [ ] Exercises already logged in a free workout, in progress or finished, can be grouped and separated without losing a set.

## 8. Progress

This is a visual view of what is logged in Home and Train. Nothing is logged on this screen.

At the top, **Body** and **Training** choose which reports are shown. It opens on Body.

Below is the same selector as in Home: week, month, quarter or year. It opens on month, because measurements and photos are logged once a month.

Under both there is one card per report, with its name, its value and a small chart. Tapping a card opens the report in full, where the period can be changed too. A report without data says what to log to start seeing it.

**Unit switch.** Every report that shows weights has a kg/lb switch, and every report that shows lengths has a cm/in switch. It changes only what is displayed, never the saved entries or the preferred units in Profile. Each report opens in the preferred unit.

### 8.1 Body and habits

| Metric | Chart | What it shows |
|---|---|---|
| Body weight | Smoothed curve | The trend, with each entry as a faint dot |
| Calories and protein | Bars | The total for each day |
| Sleep | Bars | The hours slept each night |
| Steps | Bars | The steps for each day |
| Measurements | Line | Each chosen measurement on its own |
| Photos | Gallery, and two photos side by side | Every photo by date, and the same pose on two different days |

- **Weight curve:** each point is the average of the weights logged in the last 7 days, so one high or low day does not make the chart jump. There is a point on each day with an entry.
- **Long periods:** for quarter and year, each bar is the average of one week. The weeks are counted back from today, and only the days with an entry count.
- **Values on the cards:** the last point of the curve for the weight, the latest size for the measurements, and the average of the period for the rest.
- **Goals:** if the active plan has a goal, the chart shows it. A range with both ends is a band. The target weight, or a range with only one end, is a line.
- **Measurements:** one is shown at a time. If it has two sides, each one is its own line.
- **Exact value:** tapping a point or a bar shows the value and its date.
- **Empty days:** are left blank, not shown as zero.
- **Gallery:** shows every photo, newest first, whatever the period. Tapping one opens it large.
- **Comparing photos:** choose a pose to see two of its photos side by side. It starts with the oldest and the most recent, and each one can be changed for another date.

### 8.2 Training

- **Weight lifted per exercise:** pick an exercise to see the heaviest weight of each workout, with its reps. Timed exercises show the longest duration. It opens on the last exercise done.
- **Records:** the heaviest weight for each exercise and the date it was reached, or the longest duration for timed ones. The newest records go first, and tapping one opens the chart of its exercise.
- **Total load per week:** how much was lifted across every workout.
- **Workouts per week:** how many were done, planned or free.
- **History:** the full list from section 7.4.
- **Whale of the month:** a bar with the total load of the calendar month, out of the 30,000 kg of a humpback whale. Reaching it says that a whale was lifted, and the bar starts again for the next one. It starts from zero each month.

The rules behind them:

- **What counts:** every finished workout, planned or free. The one in progress counts once it is finished.
- **Weight or time:** an exercise is timed if most of its sets are. The sets with reps and no weight, such as pull-ups, are not in the chart or the records.
- **Ties:** repeating the best weight keeps the first date, because that is when it was reached. Weights in different units are compared after converting them.
- **Two workouts on the same day** share a point in the chart, with the better of the two.
- **Records and history** look at everything ever done, whatever the period.
- **Weeks:** are counted back from today, and always have 7 days, so the first one can start a little before the period. For the week period there is one bar per day.
- **A week with no workouts is a zero,** not a blank, because it is a real result. The weeks before the first workout are left out.
- **Values on the cards:** the last point of the exercise chart, and the average per week for the load and the workouts.

### 8.3 Consistency

Shows how regularly data is logged: a calendar of the month marking the days when all four daily rows in Home were filled in, and the percentage of complete days.

- **Percentage:** counts from the first day with any entry until today, both included, so the days before using the app do not lower it. The period selector does not change it.
- **Calendar:** opens on the current month, with arrows to see the earlier ones.

**Progress is done when:**

- [ ] After an entry is saved in Home, its chart includes it.
- [ ] With weights of 74, 76 and 75 kg over the last three days and no other entry that week, the curve ends at 75 kg.
- [ ] The weight axis adjusts to the data. Bar axes always start at zero.
- [ ] A record set in a free workout counts the same as one from the plan.
- [ ] With 3 sets of 10 reps at 60 kg, the total load is 1,800 kg.
- [ ] Switching the body weight chart from kg to lb shows 75 kg as 165.3 lb. The saved entry still says 75 kg, and the preferred unit is still kg.
- [ ] A chart without data explains what to log to start seeing it.

## 9. Data

### 9.1 Where it is stored

Information is modeled as **documents**, MongoDB style. In the local app, those documents are stored as JSON in SQLite, on the phone. If there is a backend later, they can move to MongoDB in the same shape.

### 9.2 Collections

| Collection | One document per | Contains |
|---|---|---|
| `profile` | User | Name, date of birth, height, language, preferred units, chosen measurements and description |
| `dailyLogs` | Day | Weight, sleep, calories, protein and steps |
| `measurements` | Day measured | Each value with its type, side and unit |
| `photos` | Photo | Date, pose and file name |
| `exercises` | Exercise the user created | Name, description, muscle group and link |
| `catalog` | Only one | The last catalog received, with its version and its exercises in every language. Empty until there is a server: the one included in the app is used |
| `plans` | Plan | Dates, status, goals, and sessions with their exercises |
| `workouts` | Workout | What was done: exercises, sets and comments, with a reference to the plan session if there was one |

### 9.3 Examples

One day. Missing data is left out:

```json
{
  "_id": "d1",
  "date": "2026-12-23",
  "weight": { "value": 74.5, "unit": "kg" },
  "sleepMinutes": 440,
  "nutrition": { "kcal": 2300, "proteinG": 145 }
}
```

A plan, with the three counting methods:

```json
{
  "_id": "p1",
  "name": "Strength",
  "status": "active",
  "startDate": "2027-01-04",
  "estimatedEndDate": "2027-03-28",
  "endDate": null,
  "goals": {
    "weight": { "start": { "value": 74.5, "unit": "kg" }, "target": { "value": 77, "unit": "kg" } },
    "sleepMinutes": { "min": 420, "max": 480 },
    "proteinG": { "min": 140, "max": 160 }
  },
  "sessions": [
    {
      "_id": "s1",
      "name": "Push",
      "exercises": [
        { "exerciseId": "e1", "method": "classic", "sets": 4, "reps": { "min": 8, "max": 12 } },
        { "exerciseId": "e2", "method": "custom", "sets": [{ "reps": 10 }, { "reps": 8, "drop": true }] },
        { "exerciseId": "e3", "method": "time", "sets": 3, "seconds": 45 }
      ]
    }
  ]
}
```

A free workout:

```json
{
  "_id": "w1",
  "date": "2026-12-22",
  "status": "finished",
  "startedAt": "2026-12-22T22:48:00Z",
  "finishedAt": "2026-12-22T23:40:00Z",
  "planId": null,
  "sessionId": null,
  "name": "Back",
  "exercises": [
    {
      "exerciseId": "e4",
      "perSide": true,
      "comment": "Last set was hard",
      "sets": [
        { "weight": { "value": 20, "unit": "kg" }, "reps": 10 },
        { "weight": { "value": 50, "unit": "lb" }, "reps": 8 }
      ]
    },
    { "exerciseId": "e3", "perSide": false, "sets": [{ "seconds": 45, "weight": { "value": 10, "unit": "kg" } }, { "seconds": 40 }] }
  ]
}
```

A workout that follows the plan above. It points to the plan and its session, and holds only what was done. The plan asked for 4 sets of 8 to 12 reps, and the last set stopped at 7:

```json
{
  "_id": "w2",
  "date": "2027-01-04",
  "status": "finished",
  "startedAt": "2027-01-04T22:10:00Z",
  "finishedAt": "2027-01-04T23:15:00Z",
  "planId": "p1",
  "sessionId": "s1",
  "exercises": [
    {
      "exerciseId": "e1",
      "perSide": false,
      "comment": "Reached failure on the last set",
      "sets": [
        { "weight": { "value": 60, "unit": "kg" }, "reps": 10 },
        { "weight": { "value": 60, "unit": "kg" }, "reps": 10 },
        { "weight": { "value": 60, "unit": "kg" }, "reps": 9 },
        { "weight": { "value": 60, "unit": "kg" }, "reps": 7 }
      ]
    }
  ]
}
```

### 9.4 Rules

- **Together or apart:** sessions live inside the plan and sets inside the workout, because they are always read together. Exercises live apart, because they are reused.
- **Reference, do not copy:** a workout stores `planId`, `sessionId` and each `exerciseId`, plus what was actually done. What was planned is read from the plan. This is safe because a plan is locked once it starts, and changing it creates a new plan with its own id.
- **What is referenced is never deleted.** Closed plans stay, and so do exercises. If an exercise is renamed, its history shows the new name.
- **An unfinished draft** leaves out what is missing, such as its name or its end date.
- **An exercise appears once in each session,** so `exerciseId` is enough to match what was planned with what was done.
- **A replacement remembers what it replaced:** the exercise done also stores `replacesExerciseId`. A skipped exercise is simply missing from the workout. Only while it is in progress, `skipped` keeps the ones marked as skipped, so they are still marked if the app is closed.
- **A superset is a shared `supersetId`:** the exercises of a session that have the same one are done together. A workout that follows a plan reads it from there, and a free one stores it in its exercises. Each set logged in a superset also stores its `round`, because an exercise can be left out of one. A set without it, such as one logged before grouping, goes after the previous one.
- **Start and finish times:** a workout stores `startedAt` and `finishedAt`, the exact date and time of each, in UTC. The duration in minutes is calculated from them. A workout logged for an earlier day leaves both out, because the real times are not known. While a workout is in progress, it also stores `lastSetAt`, the time its last set was saved.
- **Identifiers** are generated on the phone and are unique (UUID). They are shortened in the examples. Starter exercises have a fixed one instead, such as `dumbbell-row`, which never changes.
- **Dates** are `YYYY-MM-DD` text using the local day, so a late-night entry does not move to another day.
- **Calculated values are not stored.** Averages, trend, records, total load, workout duration and goal progress come from the entries.
- **Photos** are stored as files on the phone, only inside the app. The phone's gallery is never changed, and the photos are lost if the app is deleted. The document holds only the file name. Changing or deleting a photo also deletes its file.
- **Flexibility has limits.** The app validates each document before saving it, so there are no negative reps, for example.

### 9.5 Persistence

Everything the user saves stays on the phone after the app is closed and opened again.

- **What persists:** profile, settings, daily entries, measurements, photos, exercises, plans and workouts.
- **When it is saved:** at the moment the user confirms, not when the app closes. Each set of a workout is saved as it is logged.
- **App updates:** installing a new version keeps the data.
- **Not covered in the demo:** if the app is deleted or the phone is lost, the data can be lost. Exporting a copy comes after the demo.

**Persistence is done when:**

- [ ] After force-closing the app and opening it again, every saved entry, plan, workout and photo is still there.
- [ ] After restarting the phone, the data is still there.
- [ ] After reopening, the active plan, the language and the preferred units are the same as before.
- [ ] All of this works in airplane mode.

## 10. Units

A unit is not a fixed app setting. Every weight and every body measurement carries its own, because some machines are in kilograms and others in pounds, and some people measure in centimeters and others in inches.

All of them use one shared type, `Quantity`: a number with its unit. See 10.1.

```json
{ "value": 165, "unit": "lb" }
```

| Quantity | Units | Used in |
|---|---|---|
| Weight | kg, lb | Body weight, sets, weight goal |
| Length | cm, in | Body measurements, height |

- **When logging:** a unit selector sits next to the number. It can be changed for each body weight, each set and each measurement.
- **When saving:** the number and the unit are stored exactly as entered. They are never replaced by a conversion.
- **Selector's starting unit:** the last unit used for that exercise, for that body measurement or for weighing in. With no entries, the one preferred in Profile.
- **Preferred units:** one for length and one for weight, used as defaults. Onboarding has no separate question for them. Length takes the unit picked for height, and weight starts as kg. Both can be changed in Profile. After onboarding, changing the unit of the height does not change the preferred one.
- **Independent choices:** weight and length units are never tied together. Any mix is allowed, such as kg with inches, and the app never guesses one from the other. There is no metric or imperial mode.
- **Weight before the first entry:** the selector starts in kg, and the user can change it right there.
- **When showing an entry:** it appears as saved, in its original unit.
- **When calculating:** averages, trends, charts, records, goals and total load are converted to the preferred unit for display only. In Progress, each report can be switched to the other unit. See section 8. The app uses 1 lb = 0.45359237 kg and 1 in = 2.54 cm, and rounds at the end.
- **When a preferred unit changes in Profile:** calculations and charts change, but saved entries do not.

**Units are done when:**

- [ ] If I save 165 lb, the database holds 165 and `lb`, and opening the entry shows 165 lb.
- [ ] If I save a waist of 33 in, the database holds 33 and `in`, and opening the entry shows 33 in.
- [ ] In the same workout I can do one set in kg and another in lb.
- [ ] With kg preferred, a weight of 74 kg and another of 165 lb average 74.4 kg.
- [ ] With cm preferred, the waist chart shows 33 in as 83.8 cm.
- [ ] 120 lb counts as less than 55 kg when finding the record.
- [ ] I can enter my height in inches and my weight in kg, and choosing one never changes the other.
- [ ] Switching a preferred unit and switching it back changes no saved entry.

### 10.1 Architecture decision: one `Quantity` type

**Decision.** Any value that can be entered in more than one unit is stored as a `Quantity`. There is no separate object for body weight, set weight, waist or height.

```ts
type Units = {
  weight: "kg" | "lb";
  length: "cm" | "in";
};

type Quantity<K extends keyof Units> = {
  value: number;
  unit: Units[K];
};

type Weight = Quantity<"weight">;
type Length = Quantity<"length">;
```

**Why.** The code is reused instead of repeated, and the data keeps the same shape everywhere.

**What it means in practice**

- One input component, one conversion function, one formatter and one validation rule serve the whole app.
- TypeScript stops a length from being used where a weight is expected.
- Adding a unit, or a new kind of quantity, happens in one place.
- Values with a single unit stay as plain numbers with the unit in their name, such as `sleepMinutes` and `proteinG`.

**The decision is applied when:**

- [ ] Body weight, set weight, weight goal, height and body measurements all use `Quantity`.
- [ ] The conversion factors appear only once in the code.

## 11. Languages

The app is internationalized (i18n) from the first version. It supports English and Spanish, and **English is the default**.

- **Choosing:** onboarding asks for the language first, so the rest of onboarding already appears in it.
- **Changing:** the language can be changed at any time in Profile, and the app updates without restarting.
- **App text:** every label, message and error comes from a translation file per language. No text is written directly in the screens.
- **Starter exercises:** their names and descriptions come in both languages.
- **What the user writes:** names, notes and custom exercises stay exactly as typed. They are never translated.
- **Dates and numbers:** follow the language, such as 74.5 in English and 74,5 in Spanish. Both the point and the comma are accepted when typing.
- **Saved data:** does not depend on the language. Changing it alters only what is shown.

**Languages are done when:**

- [ ] On a new install, onboarding opens in English even if the phone is set to Spanish.
- [ ] Choosing Spanish in onboarding shows the rest of the app in Spanish.
- [ ] Changing the language in Profile updates every screen and changes no saved entry.
- [ ] No screen shows mixed languages, except for text the user wrote.
- [ ] A starter exercise keeps a single history when the language changes.
- [ ] Typing 74.5 or 74,5 saves the same weight in either language.

## 12. Editing and past days

### 12.1 What can be edited

| Data | Editable | How |
|---|---|---|
| Weight, sleep, nutrition and steps | Yes, for any day | From its row in Home |
| Measurements and photos | Yes | From its row in Home |
| Plan being created | Yes, all of it | Sessions, exercises, sets, goals and dates |
| Scheduled plan | No | It can go back to being a draft until its start date |
| Active plan | No | Changing it means replacing it, which can also make it end earlier. See 12.2 |
| Closed plan | No | It can only be viewed |
| Workout in progress | Yes | While training |
| Finished workout | Yes, all of it | From History. It can also be deleted |
| Exercises the user created | Yes | From the exercise picker |
| Starter exercises | No | They come in the catalog |
| Profile, language and preferred units | Yes | From Profile |

### 12.2 Changing an active plan

- A plan is locked once it starts. To change it, the user closes it and opens a new one with new dates.
- The app makes this one step: **Change plan** opens a new plan already filled in with the current name, sessions, exercises and goals.
  - The starting weight becomes the latest entry. If the weight goal was already reached, it is left out. The user chooses the dates.
  - If there is already a draft or a scheduled plan, the app asks whether to open it or replace it.
- Leaving the new plan halfway changes nothing in the current one.

**Starting a plan while another is active.** The app compares the dates of both. If the new plan starts on or before the day the current one is estimated to end, the user chooses what happens to the current one:

- **Finish it the day before the new one starts.** It stays active until then, showing its new end date, and closes by itself as Finished. If the new one starts today, it finished yesterday. This is not offered when the current plan would end before its own start date.
- **Cancel it.** It closes today as Canceled. If the new one starts later, there is no active plan until that day.
- **Go back.** Nothing changes, and the new plan is still a draft.

If the dates do not overlap, there is nothing to choose: the current plan closes as Finished the day before the new one starts.

In every case, a last message says what will happen to each plan and when, and nothing changes until the user confirms it. The new plan is then Active or Scheduled, as in section 6.2.

- If the new plan goes back to being a draft before it starts, a current plan that was going to finish earlier keeps its original end date. One that was canceled stays canceled.
- Workouts already logged stay with the plan they were done in.

### 12.3 Logging an earlier day

Home shows only the current day. To log or correct another day, the user changes the date inside the form.

- **Date field:** every daily form has one. It is optional and set to today. Future dates are not allowed.
- **Day with data:** choosing it loads the saved value, ready to correct.
- **Day without data:** choosing it shows an empty form, ready to fill in.
- **Yesterday shortcut:** one tap selects the previous day, the most common case.
- **After midnight:** Home moves to the new day. A form that was already open keeps the date it was opened with.
- **When saving another day:** the app confirms which date was saved, and today's rows do not change.

**Editing is done when:**

- [ ] If I logged the wrong weight on Monday, on Thursday I can choose Monday, see that weight and correct it.
- [ ] At 12:10 a.m., I can log yesterday's steps, and today's Steps row stays gray.
- [ ] A form opened at 11:58 p.m. and saved at 12:01 a.m. is saved for the day it was opened.
- [ ] Correcting a past day updates the averages, charts and goals that include it.
- [ ] An active plan has no way to edit its sessions, exercises, sets, goals or dates in place.
- [ ] Replacing a plan leaves the old one closed with its real end date and the new one as the only active plan.
- [ ] While creating a plan, I can change or remove any exercise or set before starting it.

## 13. Body measurements

The user decides which measurements to track. The app offers a list and never requires all of them.

### 13.1 Available measurements

| Measurement | Where to measure | Mostly shows |
|---|---|---|
| Neck | Widest point, below the Adam's apple | Upper body size |
| Shoulders | Widest point, around both shoulders | Upper body size |
| Chest | At nipple level | Chest and back |
| Biceps | Widest point, arm flexed | Arm muscle |
| Forearm | Widest point, arm relaxed | Arm muscle |
| Waist | At navel level | Fat around the middle |
| Hips | Widest point of the glutes | Glutes and fat |
| Thigh | Midway between hip crease and kneecap | Leg muscle |
| Calf | Widest point | Leg muscle |

- **Preselected:** biceps, chest, waist, thigh and calf. The user can change this before saving anything.
- **Left out:** wrist, ankle and head, because they are mostly bone and change very little.

### 13.2 Choosing

- The list appears the first time the Measurements row is opened, not in onboarding.
- The choice can be changed at any time, from the form or from Profile.
- Turning a measurement off hides it from the form and from Progress. Its saved values are kept and return if it is turned on again.
- The row turns green when every chosen measurement has been logged that month, on one day or on several. Until then it says how many are done, such as "2 of 5". With none chosen, the row is hidden, and Profile brings it back.

### 13.3 Measuring

- **Side:** biceps, forearm, thigh and calf always show two boxes, right and left. Either one is enough for the measurement to count as logged.
- **Only some:** the form can be saved with some boxes empty, and the rest added later. Emptying a box that had a value removes it from that day.
- **Limits,** to catch typing mistakes: from 10 to 250 cm or the same in inches.
- **Help:** each measurement shows where to place the tape.
- **Reminder in the form:** measure in the morning, before eating or training, always at the same point.

A measurement day is stored like this:

```json
{
  "_id": "m1",
  "date": "2026-12-24",
  "values": [
    { "type": "waist", "size": { "value": 84.5, "unit": "cm" } },
    { "type": "thigh", "side": "right", "size": { "value": 58, "unit": "cm" } }
  ]
}
```

**Measurements are done when:**

- [ ] I can choose only waist and calf, and the form asks for just those two.
- [ ] After logging both, the row is green, even though the list has more measurements.
- [ ] Turning off calf and turning it on again brings back its history.
- [ ] Left and right values for the same measurement are saved and charted separately.

Sources: measuring points adapted from [ExRx](https://exrx.net/Testing/Circumferences) and [University Hospital Southampton](https://www.uhs.nhs.uk/Media/Southampton-Clinical-Research/Procedures/BRCProcedures/Procedure-for-adult-circumference-measurements.pdf); frequency and conditions from [MacroFactor](https://help.macrofactorapp.com/en/articles/118-tips-for-taking-good-body-measurements).
