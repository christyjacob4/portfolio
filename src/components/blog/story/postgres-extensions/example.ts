// The running example for the story version of "Building Postgres Extensions".
// Every figure and every sentence of the post reads from here: the four files
// of the hello_world extension (exactly as the old post printed them), the ties
// between them, and the messages Postgres printed when each mistake was made.
//
// The messages were recorded by really making each mistake: PostgreSQL 17.5
// built from source (the official tarball) on macOS, a throwaway cluster, the
// old post's four files. Docker was not running on the machine, so the post's
// own container was not used. Only two things were changed afterwards, and only
// where the message names the machine: the library path and its ending (shown
// as the postgres:17 image would print them), and the control-file path.

export type FileId = 'c' | 'sql' | 'control' | 'make'
export const FILE_IDS: FileId[] = ['c', 'sql', 'control', 'make']

export const FILE_NAME: Record<FileId, string> = {
  c: 'hello_world.c',
  sql: 'hello_world--0.0.1.sql',
  control: 'hello_world.control',
  make: 'Makefile',
}
export const FILE_PATH: Record<FileId, string> = {
  c: 'src/hello_world.c',
  sql: 'sql/hello_world--0.0.1.sql',
  control: 'hello_world.control',
  make: 'Makefile',
}
/** One plain line for each file: what it is for. */
export const FILE_ROLE: Record<FileId, string> = {
  c: 'The code that runs',
  sql: 'Introduces the function to SQL',
  control: 'The package label',
  make: 'The recipe that builds and installs',
}
/** Short names for tight places. */
export const FILE_SHORT: Record<FileId, string> = {
  c: 'C file',
  sql: 'SQL file',
  control: 'Control file',
  make: 'Makefile',
}

// ---------------------------------------------------------------------------
// The four files, line by line. Line numbers in the figures count from 1.
// ---------------------------------------------------------------------------

export const C_LINES = [
  '#include "postgres.h"',
  '#include "fmgr.h"',
  '#include "utils/builtins.h"',
  '',
  'PG_MODULE_MAGIC;',
  '',
  'PG_FUNCTION_INFO_V1(hello_world);',
  '',
  'Datum hello_world(PG_FUNCTION_ARGS)',
  '{',
  '    PG_RETURN_TEXT_P(cstring_to_text("Hello from hello world extension!"));',
  '}',
]

export const SQL_LINES = [
  '-- complain if script is sourced in psql, rather than via CREATE EXTENSION',
  '\\echo Use "CREATE EXTENSION hello_world" to load this file. \\quit',
  '',
  'CREATE OR REPLACE FUNCTION hello_world()',
  'RETURNS text',
  "AS 'MODULE_PATHNAME', 'hello_world'",
  'LANGUAGE C IMMUTABLE STRICT;',
]

export const CONTROL_LINES = [
  '# hello_world extension',
  "comment = 'Simple hello world extension for PostgreSQL'",
  "default_version = '0.0.1'",
  "module_pathname = '$libdir/hello_world'",
  'relocatable = true',
]

export const MAKE_LINES = [
  'EXTENSION = hello_world',
  'MODULE_big = hello_world',
  'DATA = sql/hello_world--0.0.1.sql',
  'OBJS = src/hello_world.o',
  'PG_CONFIG = pg_config',
  'PGXS := $(shell $(PG_CONFIG) --pgxs)',
  'include $(PGXS)',
]

export const LINES: Record<FileId, string[]> = {
  c: C_LINES,
  sql: SQL_LINES,
  control: CONTROL_LINES,
  make: MAKE_LINES,
}

export const GREETING = 'Hello from hello world extension!'

// ---------------------------------------------------------------------------
// The ties: the places where one file must agree with another.
// ---------------------------------------------------------------------------

export type TieId = 'fn' | 'ext' | 'lib' | 'ver' | 'src'
export const TIE_IDS: TieId[] = ['fn', 'ext', 'lib', 'ver', 'src']

export type Mark = { file: FileId; line: number; text: string; tie: TieId }
/** Where each tie shows up. `line` 0 is the file's name, not a line of it. */
export const MARKS: Mark[] = [
  // the function's name: C <-> SQL
  { file: 'c', line: 7, text: 'hello_world', tie: 'fn' },
  { file: 'c', line: 9, text: 'hello_world', tie: 'fn' },
  { file: 'sql', line: 6, text: "'hello_world'", tie: 'fn' },
  // the extension's name: control file name, Makefile, SQL file name
  { file: 'control', line: 0, text: 'hello_world', tie: 'ext' },
  { file: 'sql', line: 0, text: 'hello_world', tie: 'ext' },
  { file: 'sql', line: 2, text: 'CREATE EXTENSION hello_world', tie: 'ext' },
  { file: 'make', line: 1, text: 'EXTENSION = hello_world', tie: 'ext' },
  // the library's name: control <-> SQL placeholder <-> Makefile
  { file: 'control', line: 4, text: '$libdir/hello_world', tie: 'lib' },
  { file: 'sql', line: 6, text: 'MODULE_PATHNAME', tie: 'lib' },
  { file: 'make', line: 2, text: 'MODULE_big = hello_world', tie: 'lib' },
  // the version: control <-> SQL file name <-> Makefile
  { file: 'control', line: 3, text: '0.0.1', tie: 'ver' },
  { file: 'sql', line: 0, text: '0.0.1', tie: 'ver' },
  { file: 'make', line: 3, text: '0.0.1', tie: 'ver' },
  // the source file: Makefile <-> C
  { file: 'c', line: 0, text: 'src/hello_world.c', tie: 'src' },
  { file: 'make', line: 4, text: 'src/hello_world.o', tie: 'src' },
]

export const TIE_LABEL: Record<TieId, string> = {
  fn: 'The function’s name',
  ext: 'The extension’s name',
  lib: 'The library’s name',
  ver: 'The version',
  src: 'The source file',
}
export const TIE_COLOR_VAR: Record<TieId, string> = {
  fn: 'var(--sb-q)',
  ext: 'var(--sb-accent)',
  lib: 'var(--sb-k)',
  ver: 'var(--sb-v)',
  src: 'var(--sb-ink)',
}
/** One sentence per tie: who reads whom. */
export const TIE_SAYS: Record<TieId, string> = {
  fn: 'The SQL file names a symbol in the library. The C file must define a function with exactly that name.',
  ext: 'One name labels the control file, the SQL file and the Makefile’s EXTENSION line. CREATE EXTENSION uses it to find all three.',
  lib: 'The control file says where the library will live, the SQL file refers to it as MODULE_PATHNAME, and the Makefile builds a library of that name.',
  ver: 'The control file’s default_version picks the SQL file by name. The Makefile has to install a file that has that version in its name.',
  src: 'The Makefile lists the compiled object to link. It is built from the C file of the same name.',
}

// ---------------------------------------------------------------------------
// What Postgres printed. Recorded, see the top of this file.
// ---------------------------------------------------------------------------

const LIB_PATH = '/usr/lib/postgresql/17/lib/hello_world.so'
const CONTROL_PATH = '/usr/share/postgresql/17/extension/hello_world.control'

export type Recorded = { cmd: string; out: string }

export const SELECT_BEFORE: Recorded = {
  cmd: 'SELECT hello_world();',
  out: `ERROR:  function hello_world() does not exist
LINE 1: SELECT hello_world();
               ^
HINT:  No function matches the given name and argument types. You might need to add explicit type casts.`,
}

export const CREATE_OK: Recorded = { cmd: 'CREATE EXTENSION hello_world;', out: 'CREATE EXTENSION' }

export const SELECT_OK: Recorded = {
  cmd: 'SELECT hello_world();',
  out: `            hello_world
-----------------------------------
 Hello from hello world extension!
(1 row)`,
}

/** Mistakes and the messages they cause. Each has the one change that was made. */
export type Mistake = {
  id: string
  /** Button text. */
  label: string
  /** The file the change is made in. */
  file: FileId
  /** The line as it was, and as it became. `after` null means the line was deleted. */
  before: string
  after: string | null
  /** What was typed after the change, and what came back. */
  runs: Recorded[]
  /** Something worth showing from the server's own log. */
  log?: string
  /** What the message is saying, in plain words. */
  says: string
}

export const MISTAKES: Record<string, Mistake> = {
  magic: {
    id: 'magic',
    label: 'Delete PG_MODULE_MAGIC',
    file: 'c',
    before: 'PG_MODULE_MAGIC;',
    after: null,
    runs: [{ cmd: 'CREATE EXTENSION hello_world;', out: `ERROR:  incompatible library "${LIB_PATH}": missing magic block
HINT:  Extension libraries are required to use the PG_MODULE_MAGIC macro.` }],
    says: 'Postgres opened the library, looked for the version stamp, and did not find one. It will not call anything in a library it cannot check.',
  },
  info: {
    id: 'info',
    label: 'Delete PG_FUNCTION_INFO_V1',
    file: 'c',
    before: 'PG_FUNCTION_INFO_V1(hello_world);',
    after: null,
    runs: [{ cmd: 'CREATE EXTENSION hello_world;', out: `ERROR:  could not find function "hello_world" in file "${LIB_PATH}"` }],
    says: 'Without the macro the function is not exported from the library, so Postgres cannot even find it by name.',
  },
  info_exported: {
    id: 'info_exported',
    label: 'Delete it, but export the function anyway',
    file: 'c',
    before: 'PG_FUNCTION_INFO_V1(hello_world);',
    after: null,
    runs: [{ cmd: 'CREATE EXTENSION hello_world;', out: `ERROR:  could not find function information for function "hello_world"
HINT:  SQL-callable functions need an accompanying PG_FUNCTION_INFO_V1(funcname).` }],
    says: 'The function is there, but the small record that says how to call it is not. (Here the function was marked PGDLLEXPORT by hand.)',
  },
  symbol: {
    id: 'symbol',
    label: 'Misspell the symbol in the SQL file',
    file: 'sql',
    before: "AS 'MODULE_PATHNAME', 'hello_world'",
    after: "AS 'MODULE_PATHNAME', 'hello_wrld'",
    runs: [{ cmd: 'CREATE EXTENSION hello_world;', out: `ERROR:  could not find function "hello_wrld" in file "${LIB_PATH}"` }],
    says: 'Postgres opened the right library and looked for the name the SQL file gave. There is no such name in it.',
  },
  libname: {
    id: 'libname',
    label: 'Misspell the library in the control file',
    file: 'control',
    before: "module_pathname = '$libdir/hello_world'",
    after: "module_pathname = '$libdir/hello_wor'",
    runs: [{ cmd: 'CREATE EXTENSION hello_world;', out: 'ERROR:  could not access file "$libdir/hello_wor": No such file or directory' }],
    says: 'The SQL file said MODULE_PATHNAME, the control file turned that into a path, and there is no file at that path.',
  },
  version: {
    id: 'version',
    label: 'Change default_version to 0.0.2',
    file: 'control',
    before: "default_version = '0.0.1'",
    after: "default_version = '0.0.2'",
    runs: [{ cmd: 'CREATE EXTENSION hello_world;', out: 'ERROR:  extension "hello_world" has no installation script nor update path for version "0.0.2"' }],
    says: 'Postgres built the file name hello_world--0.0.2.sql from the control file. No file of that name was installed.',
  },
  nocontrol: {
    id: 'nocontrol',
    label: 'Leave the control file out of the install',
    file: 'make',
    before: 'EXTENSION = hello_world',
    after: 'EXTENSION =',
    runs: [{ cmd: 'CREATE EXTENSION hello_world;', out: `ERROR:  extension "hello_world" is not available
DETAIL:  Could not open extension control file "${CONTROL_PATH}": No such file or directory.
HINT:  The extension must first be installed on the system where PostgreSQL is running.` }],
    says: 'The control file is the first thing CREATE EXTENSION looks for. Nothing was installed under that name.',
  },
  sqlname: {
    id: 'sqlname',
    label: 'Call the SQL function say_hi',
    file: 'sql',
    before: 'CREATE OR REPLACE FUNCTION hello_world()',
    after: 'CREATE OR REPLACE FUNCTION say_hi()',
    runs: [
      { cmd: 'CREATE EXTENSION hello_world;', out: 'CREATE EXTENSION' },
      {
        cmd: 'SELECT say_hi();',
        out: `              say_hi               
-----------------------------------
 Hello from hello world extension!
(1 row)`,
      },
    ],
    says: 'It works. The name SQL users see is free. Only the second name, the one in quotes after MODULE_PATHNAME, has to match the C function.',
  },
  ret_int: {
    id: 'ret_int',
    label: 'Say RETURNS int, return text from C',
    file: 'sql',
    before: 'RETURNS text',
    after: 'RETURNS int',
    runs: [
      { cmd: 'CREATE EXTENSION hello_world;', out: 'CREATE EXTENSION' },
      {
        cmd: 'SELECT hello_world();',
        out: ` hello_world 
-------------
  2118500600
(1 row)`,
      },
    ],
    says: 'No error. Postgres took the address in the box and printed the low part of it as a number.',
  },
  ret_crash: {
    id: 'ret_crash',
    label: 'Say RETURNS text, return a number from C',
    file: 'c',
    before: '    PG_RETURN_TEXT_P(cstring_to_text("Hello from hello world extension!"));',
    after: '    PG_RETURN_INT32(42);',
    runs: [
      { cmd: 'CREATE EXTENSION hello_world;', out: 'CREATE EXTENSION' },
      {
        cmd: 'SELECT hello_world();',
        out: `server closed the connection unexpectedly
	This probably means the server terminated abnormally
	before or while processing the request.
connection to server was lost`,
      },
    ],
    log: 'LOG:  server process (PID 68382) was terminated by signal 11: Segmentation fault',
    says: 'Postgres treated 42 as the address of a text value and followed it. The server process died, and the server restarted every session.',
  },
  nodata: {
    id: 'nodata',
    label: 'Leave the SQL file out of DATA',
    file: 'make',
    before: 'DATA = sql/hello_world--0.0.1.sql',
    after: 'DATA =',
    runs: [
      {
        cmd: 'CREATE EXTENSION hello_world;',
        out: 'ERROR:  extension "hello_world" has no installation script nor update path for version "0.0.1"',
      },
    ],
    says: 'The control file was installed, so Postgres knew the version. The script it names was never copied.',
  },
}

/** After CREATE EXTENSION fails, nothing is left behind. */
export const AFTER_FAILED_CREATE: Recorded = SELECT_BEFORE

/** The library is loaded again by every new session. Removing it after a good CREATE breaks the next call. */
export const CALL_TIME_FAILURE: Recorded = {
  cmd: 'SELECT hello_world();',
  out: 'ERROR:  could not access file "$libdir/hello_world": No such file or directory',
}

// ---------------------------------------------------------------------------
// Act 3: the types are not checked. Two real runs.
// ---------------------------------------------------------------------------

export const WRONG_RETURN_INT: Recorded = {
  cmd: 'SELECT hello_world();',
  out: ` hello_world
-------------
  2118500600
(1 row)`,
}
export const WRONG_RETURN_CRASH: Recorded = {
  cmd: 'SELECT hello_world();',
  out: `server closed the connection unexpectedly
	This probably means the server terminated abnormally
	before or while processing the request.
connection to server was lost`,
}
export const CRASH_LOG = 'LOG:  server process (PID 68382) was terminated by signal 11: Segmentation fault'

// ---------------------------------------------------------------------------
// Act 2: how big is the text value in memory? (SELECT pg_column_size(hello_world()))
// ---------------------------------------------------------------------------

export const TEXT_LEN = GREETING.length // 33
export const VARHDRSZ = 4
export const TEXT_SIZE = TEXT_LEN + VARHDRSZ // 37, as pg_column_size printed

/** The record Postgres keeps about the function once the SQL file has run (pg_proc). */
export const PG_PROC_ROW = [
  ['proname', 'hello_world'],
  ['probin', '$libdir/hello_world'],
  ['prosrc', 'hello_world'],
]

// ---------------------------------------------------------------------------
// Act 4: which script file does CREATE EXTENSION look for?
// ---------------------------------------------------------------------------

const NO_CONTROL_MESSAGE = MISTAKES.nocontrol.runs[0].out

export type ControlState = '0.0.1' | '0.0.2' | 'none'
export type DiskState = '0.0.1' | '0.0.2' | 'none'

/** The message for each (control file, script on disk) pair, recorded by installing exactly that. */
export const NAME_RESULTS: Record<ControlState, Record<DiskState, string>> = {
  '0.0.1': {
    '0.0.1': 'CREATE EXTENSION',
    '0.0.2': 'ERROR:  extension "hello_world" has no installation script nor update path for version "0.0.1"',
    none: 'ERROR:  extension "hello_world" has no installation script nor update path for version "0.0.1"',
  },
  '0.0.2': {
    '0.0.1': 'ERROR:  extension "hello_world" has no installation script nor update path for version "0.0.2"',
    '0.0.2': 'CREATE EXTENSION',
    none: 'ERROR:  extension "hello_world" has no installation script nor update path for version "0.0.2"',
  },
  none: {
    '0.0.1': NO_CONTROL_MESSAGE,
    '0.0.2': NO_CONTROL_MESSAGE,
    none: NO_CONTROL_MESSAGE,
  },
}

// ---------------------------------------------------------------------------
// Act 5: what make and make install do. Real outputs, shortened (see the post).
// ---------------------------------------------------------------------------

export const LIB_DIR = '/usr/lib/postgresql/17/lib'
export const SHARE_DIR = '/usr/share/postgresql/17'

// ---------------------------------------------------------------------------
// Act 8: the test, and what a failing run printed.
// ---------------------------------------------------------------------------

export const TEST_SQL_LINES = [
  '-- Test basic functionality',
  'SELECT hello_world();',
  '',
  '-- Test function properties',
  'SELECT ',
  '    proname,',
  '    provolatile,',
  '    proisstrict',
  'FROM pg_proc ',
  "WHERE proname = 'hello_world';",
  '',
  '-- Test extension metadata',
  'SELECT ',
  '    extname,',
  '    extversion',
  'FROM pg_extension ',
  "WHERE extname = 'hello_world';",
]

/** The first block of the expected file (the greeting query), as the old post printed it. */
export const EXPECTED_FIRST = [
  '-- Test basic functionality',
  'SELECT hello_world();',
  '            hello_world            ',
  '-----------------------------------',
  ' Hello from hello world extension!',
  '(1 row)',
  '',
]
export const CHANGED_GREETING = 'Hello from the hello world extension!'
/** What the same query printed after the greeting was changed, rebuilt and reinstalled. */
export const ACTUAL_FIRST_CHANGED = [
  '-- Test basic functionality',
  'SELECT hello_world();',
  '              hello_world              ',
  '---------------------------------------',
  ' Hello from the hello world extension!',
  '(1 row)',
  '',
]

export const PASS_OUT = `# using postmaster on Unix socket, default port
ok 1         - hello_world                                29 ms
1..1
# All 1 tests passed.`

export const FAIL_OUT = `# using postmaster on Unix socket, default port
not ok 1     - hello_world                                31 ms
1..1
# 1 of 1 tests failed.
# The differences that caused some tests to fail can be viewed in the file "regression.diffs".
# A copy of the test summary that you see above is saved in the file "regression.out".
make: *** [installcheck] Error 1`

export const DIFF_OUT = `--- tests/expected/hello_world.out
+++ results/hello_world.out
@@ -1,8 +1,8 @@
 -- Test basic functionality
 SELECT hello_world();
-            hello_world
------------------------------------
- Hello from hello world extension!
+              hello_world
+---------------------------------------
+ Hello from the hello world extension!
 (1 row)

 -- Test function properties`

/** The extra test of the exercise, and its real output (note the spaces psql puts around each column). */
export const EXTRA_SQL = ['-- Test greeting length', 'SELECT length(hello_world());']
export const EXTRA_EXPECTED = [' length ', '--------', '     33', '(1 row)', '']

/** The edge case: the same C function with STRICT on and off. Real runs. */
export type StrictCase = 'strict' | 'loose' | 'checked'
export const STRICT_C: Record<StrictCase, string[]> = {
  strict: [
    'Datum add_one(PG_FUNCTION_ARGS)',
    '{',
    '    elog(NOTICE, "add_one was called");',
    '    PG_RETURN_INT32(PG_GETARG_INT32(0) + 1);',
    '}',
  ],
  loose: [
    'Datum add_one(PG_FUNCTION_ARGS)',
    '{',
    '    elog(NOTICE, "add_one was called");',
    '    PG_RETURN_INT32(PG_GETARG_INT32(0) + 1);',
    '}',
  ],
  checked: [
    'Datum add_one(PG_FUNCTION_ARGS)',
    '{',
    '    elog(NOTICE, "add_one was called");',
    '    if (PG_ARGISNULL(0))',
    '        PG_RETURN_NULL();',
    '    PG_RETURN_INT32(PG_GETARG_INT32(0) + 1);',
    '}',
  ],
}
export const STRICT_SQL: Record<StrictCase, string> = {
  strict: 'LANGUAGE C IMMUTABLE STRICT;',
  loose: 'LANGUAGE C IMMUTABLE;',
  checked: 'LANGUAGE C IMMUTABLE;',
}
export const STRICT_RUNS: Record<StrictCase, Record<'41' | 'null', { notice: boolean; shown: string }>> = {
  strict: { '41': { notice: true, shown: '42' }, null: { notice: false, shown: '' } },
  loose: { '41': { notice: true, shown: '42' }, null: { notice: true, shown: '1' } },
  checked: { '41': { notice: true, shown: '42' }, null: { notice: true, shown: '' } },
}
