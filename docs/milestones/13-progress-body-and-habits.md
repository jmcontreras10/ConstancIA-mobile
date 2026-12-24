# Milestone 13: Progress: body and habits

**Spec sections:** 8.1, 8.3 · **Needs milestones:** 4, 9, 12

## What will be visible

The Progress tab shows charts for weight, nutrition, sleep, steps and measurements, the photo comparison and the consistency calendar.

## Build

- Build the period selector and the unit switch.
- Build the smoothed weight curve, the bar charts and the measurement lines.
- Show the active plan's goals on the charts.
- Build the photo comparison and the consistency calendar.

## To settle first

The chart library (19). See section 7 of [ARCHITECTURE.md](../ARCHITECTURE.md).

## Not in this milestone

- Training charts and records come in milestone 14.

## Review on the phone

1. Switch the weight chart from kg to lb.
2. Tap a point to see its value and date.
3. Compare the same pose in two months.

## Done when

From the spec:

- [ ] After an entry is saved in Home, its chart includes it.
- [ ] With weights of 74, 76 and 75 kg over the last three days and no other entry that week, the curve ends at 75 kg.
- [ ] The weight axis adjusts to the data. Bar axes always start at zero.
- [ ] Switching the body weight chart from kg to lb shows 75 kg as 165.3 lb. The saved entry still says 75 kg, and the preferred unit is still kg.
- [ ] A chart without data explains what to log to start seeing it.
- [ ] With cm preferred, the waist chart shows 33 in as 83.8 cm.
- [ ] Correcting a past day updates the averages, charts and goals that include it.
- [ ] Left and right values for the same measurement are saved and charted separately.

Also:

- [ ] Empty days are left blank, not shown as zero.

Then stop and wait for the review. Do not start the next milestone.
