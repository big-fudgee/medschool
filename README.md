# Med School Notes

Personal, non-commercial study notes for fifth-year medicine, one section per course.

## Structure
- `index.html`: the page shell (sidebar, header, footer)
- `topics/registry.js`: the list of courses and topics shown in the sidebar
- `topics/<course>/<id>.html`: one file per topic: summary HTML plus a JSON block with terminology, flashcards, questions, clinical cases and sources
- `js/app.js`: sidebar, routing, tabs, flashcards, quiz, cases
- `js/charts.js`: chart definitions used by topic files (`<canvas data-chart="name">`)
- `img/<course>/`: illustrations
- `vendor/`: Chart.js and Mermaid (MIT), Inter and Manrope fonts (SIL Open Font License), bundled so the site has no outside dependencies

To add a topic: add a line to `topics/registry.js` and a file in `topics/<course>/`.

### Permanent IDs
Every flashcard (`[question, answer, "c01"]`) and question (`"id": "q01"`) has an ID that saved progress depends on.
- Cards and questions can be reordered freely. Never change or reuse an ID; give new items the next unused number.
- Don't reorder the options inside an existing question: the chosen option is saved by position. If the options must change, give the question a new ID.

## Credits
Summaries written from lectures. Guideline additions are marked and sourced on the site. Illustrations were generated for this site and labelled by hand.

Photo of subconjunctival haemorrhage (`img/paediatrics/subconjunctival-haemorrhage.jpg`): Daniel Flather, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Subconjunctival_hemorrhage_eye.JPG), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), resized.

Not a substitute for the lectures, current guidelines or clinical judgement. Doses are deliberately left out.
