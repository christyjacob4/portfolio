# PG 101: Building Postgres Extensions

Source: `src/app/blog/posts/postgres-extensions.mdx` (2,400 words, no figures). Standalone.
Assumes: basic SQL. A little C helps and is not required; the post explains the C it uses.

## The story

**Opening puzzle.** `SELECT hello_world();` Postgres has never heard of this function. An hour from now
the same running database will answer it by executing C code the reader wrote, without being recompiled
or even restarted. "For that to work, Postgres needs to learn four things about your code. What do you
think they are?" (Where the compiled code is; what the function is called and what it takes and returns;
what the package is called and which version; how to build it.) Those are the four files.

**Running example.** The old post's `hello_world` extension, start to finish. One function, four files,
one container. Every figure shows those four files and where the current act sits among them.

**Through-line.** The post is a build, so the story is a chain of "what does Postgres need next?". C
that Postgres can call → SQL that introduces the function → a manifest that names the package → a
Makefile that builds and installs it → run it → the moment it works → prove it stays working with a
test. At each link the reader predicts what would break without it, then sees the real error message.

## Skill map

| # | Skill (the reader can...) | Old section |
|---|---|---|
| 1 | Name the four files and what Postgres uses each for | intro |
| 2 | Read the C file: the module marker, the function declaration macro, how arguments arrive and results return | The C source file |
| 3 | Read the SQL file: how a SQL function is tied to a C symbol | The SQL File |
| 4 | Read the control file and say what `CREATE EXTENSION` does with it | The Control File |
| 5 | Read the Makefile and say what PGXS provides | The Makefile |
| 6 | Trace `CREATE EXTENSION` and then a function call, from SQL to C and back | all of the above |
| 7 | Build and run it in a container | Local Development with Docker |
| 8 | Write a regression test and read a failing one | Writing Tests, Running Tests |

## Where are you starting? (diagnostic)
1. (easy, skill 1) Postgres is written in C. A function added by an extension is? *Compiled code loaded
   into the running server / SQL text / a separate program.*
2. (medium, skill 3) You write `CREATE FUNCTION add_one(int) RETURNS int LANGUAGE C ...`. What does
   Postgres still need to be told? *Which file holds the code and what the function is named in it /
   nothing / the source code.*
3. (hard, skill 2) Why can a Postgres C function not just take `int` and return `char *` like ordinary
   C? *Every SQL value must be passed in one common form (Datum) so any function can be called the same
   way / it can / C does not have strings.*
4. (hard, skill 8) A Postgres regression test passes when? *The output of the SQL script matches a
   saved expected file exactly / no error is raised / assertions pass.*

## Acts

### Act 1. Four files (skill 1)
- **Predict.** The opening. Then the map of the post: four file cards with lines between them (the SQL
  file points at the compiled C; the control file points at the SQL file; the Makefile lists all three).
  This figure stays as a small sticky map and lights the file each act is about.

### Act 2. C that Postgres can call (skill 2)
- **Figure.** The old post's C file with linked explanations: hovering a phrase in the prose lights the
  line it describes. Three stops: the module marker (`PG_MODULE_MAGIC`), the declaration macro
  (`PG_FUNCTION_INFO_V1`), the function body with its argument and return macros.
- **Predict.** Delete the module marker and load the extension. What happens? Then the real error
  message from Postgres. Same for the declaration macro.
- **Explain why.** Why does everything travel as a `Datum`? (Diagnostic 3.) Why can a C string not be
  returned as it is? (Postgres text is not null-terminated; show the conversion call the old post uses.)

### Act 3. Introducing the function (skill 3)
- **Exercise.** The SQL file with the function line built from parts: name, arguments, return type,
  `LANGUAGE C`, and the `AS 'MODULE_PATHNAME', 'symbol'` pair. The reader matches each part to the piece
  of the C file it must agree with. A mismatch (wrong symbol name, wrong return type) shows the error it
  causes.
- **Are you sure?** "Postgres checks that the C function really takes the types the SQL says." (It does
  not. A wrong declaration can crash the server. This is why extensions need trust.)

### Act 4. Naming the package (skill 4)
- **Tell.** The control file's few lines, each with what uses it. How the version in the control file
  selects the SQL script's file name.
- **Predict.** Rename the SQL file but not the control file's version. What does `CREATE EXTENSION` say?

### Act 5. Building it (skill 5)
- **Figure.** The Makefile beside a picture of what `make` and `make install` do: sources in, a shared
  library out, three files copied to the places Postgres looks. The reader clicks a Makefile variable
  and sees which arrow it controls.
- **Tell.** PGXS as "Postgres ships the hard parts of the Makefile; yours only names things". Uses
  `pg_config` to find the directories.

### Act 6. The whole trip (skill 6)
- **Figure.** The centrepiece: a scroll-stepped sequence. `CREATE EXTENSION hello_world` → find the
  control file → run the SQL script → the function is recorded in the catalogue, pointing at a library
  and a symbol. Then `SELECT hello_world()` → look up the function → load the library on first use and
  check the module marker → find the symbol → call it → turn the result into a row.
- **Predict.** At each step: which of the four files is being read now?
- **Callback (skills 2 to 5).** The three errors from Acts 2 to 4 are pinned on the step where each
  would happen.

### Act 7. Run it (skill 7)
- **Exercise.** The old post's Docker setup as a simulated terminal: build, start, connect, create the
  extension, call the function. The reader types or picks each command and predicts the output before
  it shows. The Dockerfile and compose file are folded beside it.
- **Tell.** Why a container: the build needs Postgres's server headers, which most machines do not have.

### Act 8. Keep it working (skill 8)
- **Predict.** The test is a SQL script and an expected-output file. The reader changes the function's
  greeting. What does the test report? Then the real diff output.
- **Exercise.** Add a second test case: write the SQL line and the expected output; the figure checks
  them character for character, as `pg_regress` does.
- **Close.** The opening line again, with the full path it takes. Then the old post's next steps and
  resources.

## Callbacks
Act 3 tests skill 2 (symbol names). Act 6 tests skills 2 to 5. Act 7 tests skill 5 (what `make install`
copied). Act 8 tests skill 3.

## Edge case (level 5)
The function is declared `STRICT` in SQL. What does Postgres then do when it is called with NULL, and
what would the C code have to do if it were not declared that way?

## Check yourself (final)
One per skill, then the integrative problem: three error messages (could not access file; incompatible
library, missing magic block; could not find function in file). For each, name the file to open and the
line to fix.

## Figures: keep, rebuild, new
The old post has no figures; everything is new: the four-file map, the linked C file, the matching
exercise, the build picture, the full sequence, the terminal, the test diff.

## Honesty notes
Error messages must be Postgres's real wording: get them by actually making each mistake in the old
post's container and copying the message. The terminal is a simulation and says so. Keep every code
listing from the old post intact and copyable.
