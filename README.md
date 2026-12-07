# Multiplication Unlocked

**Build it. Break it down. Work it out.**

A free classroom maths game for Years 2–4 and for older pupils revisiting multiplication. The first factor is the number of rows (groups). The second factor is the number of squares in each row.

## Play locally

Open `index.html` in a current browser. No install, network connection or account is needed. To test through a local web server, run `python3 -m http.server 3000` in this folder and open `http://localhost:3000`.

## GitHub Pages

1. Create a GitHub repository and put `index.html`, `styles.css`, `script.js`, `known-facts.js`, `assets/` and this README in the root of its `main` branch.
2. Under **Settings → Pages**, select **Deploy from a branch** as the source.
3. Choose **main** and **/(root)**, then save.
4. When deployment completes, use the site address shown under **Settings → Pages**.

The branding image is bundled and paths are relative, so the same files work at a repository subpath.

## Practice

All six levels are open from the start. In Build It and Work It Out, tick one or more times tables, or leave the boxes unticked for mixed facts. The other levels offer a single times table or mixed facts. Choose a question count and a scaffold level before starting. Guided practice adds a prompt to each question. Timed practice shows elapsed time and lets pupils continue at their own pace. When a small fact pool is selected, the game cycles through it after the unique facts are exhausted.

**Use What You Know (Level 3)** covers all facts from 1 × 1 to 12 × 12. Practice progresses through using a supplied fact, choosing the operation, choosing an adjacent fact and explaining an independent strategy. The blue array shows the retained squares. Green marks the row or column to add and red marks the row or column to subtract.

The strategy bank compares both factors. Familiar anchors are the 1, 2, 5 and 10 times tables and 11 × 1 to 11 × 10 in either order. When available, facts previously solved independently on the first attempt in the current session take priority. Pupils can use any valid adjacent fact, and can open a short sequence of one-group steps to see how an unfamiliar starting fact follows from an anchor.

Run the strategy checks with `node --test tests/known-facts.test.js`.

Use **Divider** in Build It and Work It Out to split the grid without changing the selected squares. In Level 3, **Show model** lets pupils in stages C and D move the divider between valid neighbouring facts. Levels 5 and 6 start with tens and ones and let pupils try different splits, then select **Use tens and ones** to restore the default. For an exact multiple of ten, choose **Split rows** to try a split.

The independent setting hides optional scaffolds. The editable array stays available in Build It because making the array is the task. For the older levels, use full or on-demand support to bring back the visual strategy as the numbers grow. The practice summary separates answers with help from those completed independently and can be printed.

## Whiteboard

In **Teacher mode**, set the factors and grid dimensions, then shade freely or use **Shade calculation**. Choose **Divider**, then drag its handle or use the range control to partition rows. **Remove group** marks the last shaded row for removal. Press it again to clear the marked row. Use **Expressions**, **Answers** and **Reveal next step** to control what is shown. **Blank canvas** clears the model and removes the question.

To operate an array by keyboard, Tab into it, move with the arrow keys and press Space to shade or clear the current square. In the accessibility settings, enable the on-screen keypad, reduced motion, sound or the dyslexia-friendly display.

The game saves settings and the most recent anonymous practice totals on the current browser. It asks for no pupil details and sends no data to a server.

Created by [Classroom Companion](https://classroomcompanion.co.uk). Every Voice Counts.
