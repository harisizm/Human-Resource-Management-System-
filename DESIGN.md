# Design

One idea carries the app: **every score is a dot on a scale from 1 to 5**. A
biased manager shows up as a single pile. Keep the screens around it quiet.

- **Colour:** dark green for structure, lime for the main thing to notice, pale
  green behind white panels. The five score colours run from red (1) to green (5)
  and are only used for scores. All of them are in `app/globals.css`.
- **Hierarchy:** wherever people are listed, the line manager is a dark row on top and
  their people hang below it on connector lines (`tree`). A page about one person
  shows their line manager above the name.
- **Type:** Bricolage Grotesque for headings and large numbers, Figtree for the rest.
- **Buttons:** `btn` for the main action, `btn-soft` for others, `btn-lime` on
  dark green. One main action per panel.
- **Text:** show it when someone asks for it. Flags open from a chip, score
  descriptions appear on the scale, and long forms open in a panel.
- **Motion:** content rises in on a page change, dots drop onto the scale, bars
  fill, and confetti plays only when a review is finalised. All of it turns off
  when the computer is set to reduce motion.
