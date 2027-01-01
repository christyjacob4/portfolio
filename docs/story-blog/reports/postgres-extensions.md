# Report: postgres-extensions

## 1. What was built
Opening: OpeningCall (same `SELECT hello_world();` before and after, recorded terminals). Diagnostic of 4 questions.
Acts (skill, prediction, figures):
1. Four files: predict what Postgres must be told; "Are you sure" (the build checks names agree). Figure FourFiles: four cards, pick a tie (function name, extension name, library name, version, source file) and the same colour lights everywhere it must match.
2. C that Postgres can call: predict delete PG_MODULE_MAGIC; CFileReader (Steps, C file with the line lit, expansion of each macro; Points in prose light lines); predict delete PG_FUNCTION_INFO_V1; MistakeLab c; DatumBoxes; TextBytes; NumberAnswer (37 bytes); two explain questions.
3. Introducing the function: predict rename the SQL function; MistakeLab sql; SqlLine (statement parts, partner lines, checked or not); callback on skill 2; Are-you-sure (types are not checked); MistakeLab types (garbage result and a real server crash).
4. Naming the package: predict renamed script; ControlLines; NameBuilder (9 combinations of control file and installed script, all recorded); MistakeLab control; apply question.
5. Building it: predict where compile commands come from; BuildPicture (click a Makefile line, see the arrows it steers, make vs make install); apply question; MistakeLab make; callback on control file.
6. The whole trip: Sort predict; TheTrip (Steps, 9 steps, file chip lit, real error for each step, Your code runs only at step 8); predict after library deleted; Match callback (messages to steps).
7. Run it: predict why server-dev; DockerfileSteps; predict SELECT output; PretendTerminal (simulated, says so); callback on make install.
8. Keep it working: predict test result; TestDiff (expected vs actual, pass, stale and failing runs); explain why the table border changed; callback on STRICT; AddTestCase (type the expected output, checked character by character); Stepper replay of TheTrip.
Edge case: STRICT and NULL (StrictSwitch, real runs of a second function add_one). Check yourself: 10 questions incl. Match of errors to lines and explain-it.

## 2. Departures from the plan
- Missing PG_FUNCTION_INFO_V1 gives, on PostgreSQL 17, `could not find function "hello_world" in file ...` (functions are hidden unless the macro exports them). The well-known `could not find function information` message appears only if the function is exported anyway; both are shown. The Act 2 question is built on that.
- CREATE FUNCTION loads the library and checks the stamp and symbol during CREATE EXTENSION (not only at first call), so the trip has those checks in the CREATE EXTENSION phase and a second load per session at call time. Verified by experiment.
- Plan's callback "Act 7 tests skill 5" done as a make install question; "Act 8 tests skill 3" as proisstrict question.
- The exercise of matching SQL parts to C is the clickable SqlLine plus callbacks, not a Match.
- Extra: types-not-checked experiment, stale-library gotcha in the test figure, 9-way name builder.

## 3. Facts
Checked by running: every error message, the two type-promise failures, NULL/STRICT behaviour, pg_column_size = 37 (33 + 4 header), \dx and pg_proc row, the test passing/failing and exact diff, the extra test output, stale library passing. Checked in source (PostgreSQL 17.5 tarball): PG_MODULE_MAGIC fields, PG_FUNCTION_INFO_V1 expansion, PG_RETURN_TEXT_P, Datum = uintptr_t, PGXS installs EXTENSION.control and DATA into share/extension, pg_regress diff options, the version-mismatch message (dfmgr.c, read, not run).
Corrections to the old post: `docker compose ps` sample showed `pghashlib-postgres-1`, a name from another project; printed as `hello_world-postgres-1`. Control-file comment said "Postgres" in one listing and "PostgreSQL" in the other; the full listing is used.
Not verified: Docker was not running, so nothing was run in the postgres:17 container. Messages come from a source-built PostgreSQL 17.5 on macOS; library path and ending (.so) and the control path are shown as the image would print them (/usr/lib/postgresql/17/lib, /usr/share/postgresql/17/extension; the lib path is confirmed by the old post's log, the share path is the standard Debian layout and unchecked). That the hidden-symbol message also occurs in the Debian build is inferred (PG17 builds with -fvisibility=hidden). The psql version line, docker compose up/ps/down outputs in the simulated terminal are made up and labelled. Linux link line (`-shared`) is from Makefile.linux, not run.

## 4. Last lines of checks
story-lint: `0 fail, 0 warn`
story-check: `0 fail, 0 warn` (8 acts, 39 questions, 21 figures, 2 stepped figures)
build: `✓ Compiled successfully`, static export written
lint: `✖ 35 problems (0 errors, 35 warnings)`, none in my files
test:story: `ℹ pass 24 ℹ fail 0`

## 5. Looked at by eye
All figures at 1440 and 390, every step of both stepped figures at 1440 and several at 390, the Sort and Match questions at 390. Fixed: code overflow in the C reader, cramped build picture (now a grid that stacks on phones), prose list styles leaking into figures, wrapped chip labels. Not done: a wrong-then-right click-through of every question kind with screenshots; NameBuilder, TestDiff and AddTestCase were checked only in their default states plus the run of the page checker; walk-390 not inspected for every step. DatumBoxes is the plainest figure.

## 6. For the shared system
- `.story.prose li/ol` and `.prose code` rules beat figure classes; figures need `.story.prose`-prefixed selectors for lists and code. A reset for lists and inline code inside `.sb-plate` would help everyone.
- A grid child holding `min-width: max-content` code widened the page at 360 (fixed locally with `min-width: 0` on grid children).
- Chips (wrapping radio buttons) and a labelled terminal (recorded or simulated) are in Shared.tsx and worth sharing; `Segmented` becomes equal-width columns on phones, which is too narrow for 4 or more labels.
