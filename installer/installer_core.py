"""Pure logic for the LIMS lab installer (Phase 98B1).

Standard library only. No tkinter, no network, no subprocess: every function
here takes plain values and returns plain values (or raises InstallerError),
so all of it is covered by installer/test_installer_core.py.

Safety rules carried by this module:
  * the project "scs-lims" is always refused (any case, surrounding spaces);
  * a lab copy is only ever created as <parent>/LIMS-<lab>, never inside the
    main folder and never around it, never over an existing folder;
  * the copy never receives .github/, local tooling folders, key files,
    .env files, .firebaserc, LIMS-Note.txt or the serial backup file;
  * the service-account key's private_key is never returned or logged;
  * copy_tree never deletes anything: a failed copy stays as
    <target>.incomplete for the owner to inspect.

Phase 98B2a adds the pure parts of the "Install" section (bottom of this
file): the nested-folder guard (R8), read_lab_folder, the install state file,
judge_seed, secret_state and the install record section. The Gmail App
Password is only ever passed to normalize_app_password, which never puts it
in a message.

Phase 98B2b adds (bottom of this file) the pure parts of "Update program
files" (plan_update / apply_update / the record section: never deletes, never
writes a lab's own files), and of "Check deploy" / "Deploy" (deploy-state.json,
the program stamp, the deploy commands, the door verdict, the Token Creator
steps).
"""

from __future__ import annotations

import datetime as _dt
import fnmatch
import json
import os
import re
import shutil
from pathlib import Path, PurePosixPath
from typing import Iterable, Mapping, Sequence

REFUSED_PROJECT = "scs-lims"
INCOMPLETE_SUFFIX = ".incomplete"
FOLDER_PREFIX = "LIMS-"
THAI_TZ = _dt.timezone(_dt.timedelta(hours=7))

# Web SDK config field -> .env key. vite.config.ts:7-14 requires these six.
REQUIRED_SDK_KEYS: tuple[tuple[str, str], ...] = (
    ("apiKey", "VITE_FIREBASE_API_KEY"),
    ("authDomain", "VITE_FIREBASE_AUTH_DOMAIN"),
    ("projectId", "VITE_FIREBASE_PROJECT_ID"),
    ("storageBucket", "VITE_FIREBASE_STORAGE_BUCKET"),
    ("messagingSenderId", "VITE_FIREBASE_MESSAGING_SENDER_ID"),
    ("appId", "VITE_FIREBASE_APP_ID"),
)
# src/config/firebase.ts:25-30 - written only when the SDK config has them.
OPTIONAL_SDK_KEYS: tuple[tuple[str, str], ...] = (
    ("measurementId", "VITE_FIREBASE_MEASUREMENT_ID"),
    ("databaseURL", "VITE_FIREBASE_DATABASE_URL"),
)

# Top-level folders that never go into a lab copy.
EXCLUDED_TOP_DIRS = frozenset({".github", ".claude", ".agents", "Claude outputs", "installer"})
# File names (at any depth) that never go into a lab copy.
EXCLUDED_NAMES = frozenset({"LIMS-Note.txt", ".firebaserc"})
EXCLUDED_NAME_PATTERNS = ("serial-bracket-fix-backup-*.json",)
# Path text that marks a credential file; dropped AND reported.
CREDENTIAL_MARKERS = ("service-account", "client_secret")
# Largest .json file scanned for an embedded private key.
KEY_SCAN_LIMIT_BYTES = 256 * 1024
KEY_FILE_LIMIT_BYTES = 64 * 1024

_LAB_NAME_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9-]{1,19}$")
# Firebase / Google Cloud project ids: 6-30 chars, lower-case letters, digits, hyphens.
_PROJECT_ID_RE = re.compile(r"^[a-z][a-z0-9-]{4,28}[a-z0-9]$")
# Web app ids look like 1:123456789012:web:0123abcd...
_WEB_APP_ID_RE = re.compile(r"^[0-9]+:[0-9]+:web:[0-9a-f]+$")


class InstallerError(ValueError):
    """A refusal or failure, with a plain-English reason for the window."""


class CopyError(InstallerError):
    """copy_tree stopped; `incomplete` is the folder left in place."""

    def __init__(self, message: str, incomplete: Path):
        super().__init__(message)
        self.incomplete = incomplete


# ---------------------------------------------------------------- a. lab name
def validate_lab_name(name: str) -> str:
    """Return the lab short name, or raise InstallerError."""
    if not isinstance(name, str) or name == "":
        raise InstallerError("Lab short name is empty.")
    if not _LAB_NAME_RE.match(name):
        raise InstallerError(
            "Lab short name must be 2-20 characters: letters, digits and hyphens, "
            "starting with a letter or digit (no spaces)."
        )
    if name.lower() == "new":
        raise InstallerError('Lab short name "new" is not allowed (LIMS-New is the main folder).')
    return name


# ---------------------------------------------------------- b. project refusal
def refuse_project(project_id: str) -> str:
    """Return the trimmed project id, or raise when it is empty or scs-lims."""
    trimmed = project_id.strip() if isinstance(project_id, str) else ""
    if trimmed == "":
        raise InstallerError("Firebase project id is empty.")
    if trimmed.lower() == REFUSED_PROJECT:
        raise InstallerError(
            f'Refused: "{trimmed}" is the SCS production project. The installer never touches it.'
        )
    return trimmed


def validate_project_id_format(project_id: str) -> str:
    """Project id shape check (it is later passed to the Firebase CLI)."""
    pid = refuse_project(project_id)
    if not _PROJECT_ID_RE.match(pid):
        raise InstallerError(
            f'"{pid}" is not a valid Firebase project id '
            "(6-30 characters: lower-case letters, digits, hyphens)."
        )
    return pid


def validate_web_app_id(app_id: str) -> str:
    if not isinstance(app_id, str) or not _WEB_APP_ID_RE.match(app_id):
        raise InstallerError(f"Unexpected Web app id from the Firebase CLI: {app_id!r}")
    return app_id


# ------------------------------------------------------------- c. key file
def read_key_file(path: str | os.PathLike) -> str:
    """Read a service-account key file and return its project_id ONLY.

    Error messages never contain the file's contents.
    """
    p = Path(path)
    if not p.is_file():
        raise InstallerError("Service-account key file not found.")
    if p.stat().st_size > KEY_FILE_LIMIT_BYTES:
        raise InstallerError("This file is too large to be a service-account key file.")
    try:
        data = json.loads(p.read_text(encoding="utf-8-sig"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError):
        raise InstallerError("Key file is not readable JSON.") from None
    if not isinstance(data, dict):
        raise InstallerError("Key file is not a service-account key (not a JSON object).")
    if data.get("type") != "service_account":
        raise InstallerError('Key file is not a service-account key (type is not "service_account").')
    project_id = data.get("project_id")
    client_email = data.get("client_email")
    if not isinstance(project_id, str) or project_id.strip() == "":
        raise InstallerError("Key file has no project_id.")
    if not isinstance(client_email, str) or client_email.strip() == "":
        raise InstallerError("Key file has no client_email.")
    return project_id.strip()


# --------------------------------------------------------- d. target folder
def _norm(p: Path) -> str:
    return os.path.normcase(str(p))


def _is_same_or_inside(child: Path, parent: Path) -> bool:
    c, par = _norm(child), _norm(parent)
    if c == par:
        return True
    try:
        return os.path.commonpath([c, par]) == par
    except ValueError:  # different drives
        return False


def refuse_lab_folder_as_parent(parent: Path) -> None:
    """R8 (Phase 98B2a): a lab folder must never be made inside another lab
    folder (or inside the main folder, which is also a LIMS-* folder)."""
    if (
        parent.name.lower().startswith(FOLDER_PREFIX.lower())
        or (parent / ".firebaserc").exists()
        or (parent / "docs" / "INSTALL_RECORD.md").exists()
    ):
        raise InstallerError(
            f"The parent folder looks like a LIMS folder itself: {parent} - "
            "choose the folder that should CONTAIN the lab folder (for example your Desktop)."
        )


def target_folder(main_dir: str | os.PathLike, parent_dir: str | os.PathLike, lab: str) -> Path:
    """Return <parent>/LIMS-<lab> (resolved), or raise InstallerError."""
    validate_lab_name(lab)
    if str(parent_dir).strip() == "":
        raise InstallerError("Parent folder is empty.")
    main = Path(main_dir).resolve()
    parent = Path(parent_dir).resolve()
    if not parent.is_dir():
        raise InstallerError(f"Parent folder does not exist: {parent}")
    refuse_lab_folder_as_parent(parent)
    target = parent / f"{FOLDER_PREFIX}{lab}"
    incomplete = Path(str(target) + INCOMPLETE_SUFFIX)
    if os.path.lexists(target):
        raise InstallerError(f"Folder already exists: {target}")
    if os.path.lexists(incomplete):
        raise InstallerError(
            f"An unfinished copy exists: {incomplete} - inspect it and remove it yourself first."
        )
    if _is_same_or_inside(target, main):
        raise InstallerError(f"The lab folder would be inside the main folder: {target}")
    if _is_same_or_inside(main, target):
        raise InstallerError(f"The main folder would be inside the lab folder: {target}")
    return target


# ---------------------------------------------------------- e. files to copy
def parse_z_list(output: str) -> list[str]:
    """Split NUL-separated git output (ls-files -z) into paths."""
    return [p for p in output.split("\0") if p != ""]


def parse_porcelain_z(output: str) -> list[str]:
    """Paths named by `git status --porcelain -z` (renames: the new path)."""
    paths: list[str] = []
    parts = output.split("\0")
    i = 0
    while i < len(parts):
        entry = parts[i]
        i += 1
        if len(entry) < 4:
            continue
        status, path = entry[:2], entry[3:]
        paths.append(path)
        if "R" in status or "C" in status:
            i += 1  # skip the original path that follows a rename/copy
    return paths


def _looks_like_key_json(file_path: Path) -> bool:
    """True when a small .json file holds a private key (credential by content)."""
    if file_path.suffix.lower() != ".json":
        return False
    try:
        if file_path.stat().st_size > KEY_SCAN_LIMIT_BYTES:
            return False
        text = file_path.read_text(encoding="utf-8", errors="ignore")
    except OSError:
        return False
    return '"private_key"' in text and '"client_email"' in text


def _exclusion_reason(rel: str) -> str | None:
    parts = PurePosixPath(rel).parts
    if not parts:
        return "empty path"
    if parts[0] in EXCLUDED_TOP_DIRS and len(parts) > 1:
        return f"folder {parts[0]}/"
    if parts[0] in EXCLUDED_TOP_DIRS and rel.endswith("/"):
        return f"folder {parts[0]}/"
    name = parts[-1]
    if name in EXCLUDED_NAMES:
        return name
    for pattern in EXCLUDED_NAME_PATTERNS:
        if fnmatch.fnmatch(name, pattern):
            return pattern
    if name.startswith(".env") and name != ".env.example":
        return ".env file"
    return None


def files_to_copy(main_dir: str | os.PathLike, paths: Iterable[str]):
    """Decide which git-listed paths go into the lab copy.

    Returns (kept, excluded, credentials):
      kept        - relative paths to copy (existing regular files only)
      excluded    - [(path, reason)] dropped by the rules, or because missing
      credentials - paths dropped because they look like credential files
                    (also listed in `excluded`); the window reports these.
    """
    main = Path(main_dir)
    kept: list[str] = []
    excluded: list[tuple[str, str]] = []
    credentials: list[str] = []
    for raw in paths:
        rel = raw.replace("\\", "/")
        pure = PurePosixPath(rel.rstrip("/"))
        if rel.startswith("/") or ".." in pure.parts or (len(rel) > 1 and rel[1] == ":"):
            excluded.append((rel, "not a relative path inside the main folder"))
            continue
        lowered = rel.lower()
        if any(marker in lowered for marker in CREDENTIAL_MARKERS):
            excluded.append((rel, "credential file name"))
            credentials.append(rel)
            continue
        reason = _exclusion_reason(rel)
        if reason is not None:
            excluded.append((rel, reason))
            continue
        full = main / pure
        if not full.is_file():
            excluded.append((rel, "not an existing file"))
            continue
        if _looks_like_key_json(full):
            excluded.append((rel, "contains a private key"))
            credentials.append(rel)
            continue
        kept.append(str(pure))
    return kept, excluded, credentials


# ---------------------------------------------------------------- f. .env
def _clean_value(field: str, value) -> str:
    if not isinstance(value, str) or value.strip() == "":
        raise InstallerError(f"The Web app's SDK config has no {field}.")
    v = value.strip()
    if any(ord(ch) < 32 for ch in v) or "#" in v or '"' in v or "'" in v:
        raise InstallerError(f"The Web app's SDK config value for {field} has unexpected characters.")
    return v


def render_env(sdk: Mapping, project_id: str) -> str:
    """The lab copy's .env text (write as UTF-8 without BOM, LF line ends)."""
    pid = refuse_project(project_id)
    if not isinstance(sdk, Mapping):
        raise InstallerError("The Web app's SDK config is missing.")
    values: list[tuple[str, str]] = []
    for field, key in REQUIRED_SDK_KEYS:
        values.append((key, _clean_value(field, sdk.get(field))))
    sdk_project = dict(values)["VITE_FIREBASE_PROJECT_ID"]
    if sdk_project != pid:
        raise InstallerError(
            f'The Web app belongs to project "{sdk_project}", not to the key\'s project "{pid}".'
        )
    for field, key in OPTIONAL_SDK_KEYS:
        raw = sdk.get(field)
        if isinstance(raw, str) and raw.strip() != "":
            values.append((key, _clean_value(field, raw)))
    values.append(("VITE_APP_URL", f"https://{pid}.web.app"))
    lines = [f"# Written by the LIMS installer for Firebase project {pid}."]
    lines += [f"{k}={v}" for k, v in values]
    return "\n".join(lines) + "\n"


# ---------------------------------------------------------- g. .firebaserc
def render_firebaserc(project_id: str) -> str:
    pid = refuse_project(project_id)
    return json.dumps({"projects": {"default": pid}}, indent=2) + "\n"


# --------------------------------------------------------------- h. verdict
def verdict(check_json, expected_project: str | None = None) -> tuple[bool, str]:
    """(passed, reason) from checkTargetProject.ts output (dict or JSON text)."""
    data = check_json
    if isinstance(check_json, str):
        try:
            data = json.loads(check_json)
        except json.JSONDecodeError:
            return False, "The project check gave no readable answer."
    if not isinstance(data, dict):
        return False, "The project check gave no readable answer."
    if data.get("error"):
        return False, f"The project check stopped: {data['error']}"
    if expected_project is not None and data.get("projectId") != expected_project:
        return False, (
            f'The project check read project "{data.get("projectId")}", '
            f'expected "{expected_project}".'
        )
    has_users = data.get("authHasUsers")
    if has_users is True:
        return False, "The project already has users (Authentication). Nothing was changed."
    if has_users is not False:
        return False, "The project check could not tell whether the project has users."
    if data.get("firestore") != "ok":
        message = data.get("firestoreError") or "unknown error"
        return False, (
            "No Firestore database could be read - create the Firestore database in the "
            f"Firebase console (location asia-southeast1). Error: {message}"
        )
    collections = data.get("topCollections")
    if not isinstance(collections, list):
        return False, "The project check gave no collection list."
    if collections:
        return False, "The project already has data: " + ", ".join(map(str, collections))
    return True, "No users and no data - the project is empty."


# --------------------------------------------------- Firebase CLI JSON output
def parse_cli_json(stdout: str):
    """The `result` of a `firebase ... --json` run, or raise with its error.

    The CLI writes {"status":"success","result":...} or
    {"status":"error","error":"..."} to stdout when --json is given.
    """
    start = stdout.find("{")
    if start < 0:
        raise InstallerError("The Firebase CLI gave no JSON output.")
    try:
        data = json.loads(stdout[start:])
    except json.JSONDecodeError:
        raise InstallerError("The Firebase CLI output is not readable JSON.") from None
    if not isinstance(data, dict):
        raise InstallerError("The Firebase CLI output is not readable JSON.")
    if data.get("status") == "success":
        return data.get("result")
    raise InstallerError(f"Firebase CLI error: {data.get('error', 'unknown error')}")


def project_in_list(result, project_id: str) -> bool:
    if not isinstance(result, list):
        return False
    return any(isinstance(p, dict) and p.get("projectId") == project_id for p in result)


def single_web_app_id(result) -> str:
    apps = [a for a in (result or []) if isinstance(a, dict)] if isinstance(result, list) else []
    web = [a for a in apps if str(a.get("platform", "WEB")).upper() == "WEB"]
    if not web:
        raise InstallerError(
            "The project has no Web app - register a Web app in the Firebase console "
            "(Project settings > Your apps > Add app > Web)."
        )
    if len(web) > 1:
        raise InstallerError(
            f"The project has {len(web)} Web apps; exactly one is expected. "
            "Remove the extra Web apps in the Firebase console."
        )
    return validate_web_app_id(web[0].get("appId"))


def sdk_config_from_result(result) -> dict:
    """The Web SDK config from `apps:sdkconfig WEB <appId> --json`."""
    if isinstance(result, dict):
        sdk = result.get("sdkConfig")
        if isinstance(sdk, dict):
            return sdk
        contents = result.get("fileContents")
        if isinstance(contents, str):
            try:
                parsed = json.loads(contents)
            except json.JSONDecodeError:
                parsed = None
            if isinstance(parsed, dict):
                return parsed
    raise InstallerError("The Firebase CLI did not return the Web app's SDK config.")


# -------------------------------------------------------- i. install record
def _md_list(items: Sequence[str], empty: str = "(none)") -> list[str]:
    if not items:
        return [f"- {empty}"]
    return [f"- `{item}`" for item in items]


def render_install_record(
    *,
    lab: str,
    project_id: str,
    copy_folder: str,
    source_folder: str,
    source_branch: str,
    source_head: str,
    changed_paths: Sequence[str],
    excluded: Sequence[tuple[str, str]],
    versions: Mapping[str, str],
    key_file_path: str,
    now: _dt.datetime | None = None,
) -> str:
    """Markdown for <copy>/docs/INSTALL_RECORD.md. Key file PATH only."""
    stamp = (now or _dt.datetime.now(THAI_TZ)).astimezone(THAI_TZ).isoformat(timespec="seconds")
    lines = [
        f"# Install record - LIMS-{lab}",
        "",
        "Written by installer/lims_installer.py (Phase 98B1: folder copy only;",
        "nothing was written to any Firebase project).",
        "",
        f"- Date-time: {stamp}",
        f"- Lab short name: {lab}",
        f"- Firebase project id: {project_id}",
        f"- Copy folder: `{copy_folder}`",
        f"- Source folder: `{source_folder}`",
        f"- Source branch: {source_branch}",
        f"- Source HEAD: {source_head}",
        f"- Service-account key file (path only): `{key_file_path}`",
        "",
        "## Tool versions",
        "",
    ]
    for name in sorted(versions):
        lines.append(f"- {name}: {versions[name]}")
    lines += [
        "",
        f"## Copied files not committed at the source HEAD ({len(changed_paths)})",
        "",
        "Modified or untracked in the source folder when the copy was made.",
        "",
    ]
    lines += _md_list(list(changed_paths))
    lines += ["", f"## Paths not copied ({len(excluded)})", ""]
    if excluded:
        lines += [f"- `{path}` - {reason}" for path, reason in excluded]
    else:
        lines.append("- (none)")
    return "\n".join(lines) + "\n"


# ------------------------------------------------------------- j. copy tree
def _safe_join(base: Path, rel: str) -> Path:
    pure = PurePosixPath(rel)
    if pure.is_absolute() or ".." in pure.parts or (len(rel) > 1 and rel[1] == ":"):
        raise InstallerError(f"Refused path outside the folder: {rel}")
    return base.joinpath(*pure.parts)


def write_text_lf(path: Path, text: str) -> None:
    """UTF-8 without BOM, LF line ends, never overwrites."""
    with open(path, "x", encoding="utf-8", newline="\n") as fh:
        fh.write(text)


def copy_tree(
    main_dir: str | os.PathLike,
    target: str | os.PathLike,
    paths: Iterable[str],
    extra_files: Mapping[str, str] | None = None,
) -> Path:
    """Copy `paths` (relative to main_dir) into <target>.incomplete, write
    `extra_files` ({relative path: text}) there, then rename it to <target>.

    On any error: stop, leave <target>.incomplete in place, raise CopyError.
    Never deletes anything.
    """
    main = Path(main_dir)
    target = Path(target)
    staging = Path(str(target) + INCOMPLETE_SUFFIX)
    paths = list(paths)
    extra_files = dict(extra_files or {})
    clash = {PurePosixPath(p).as_posix().lower() for p in paths} & {
        PurePosixPath(p).as_posix().lower() for p in extra_files
    }
    if clash:
        raise InstallerError(f"Refused: these files would be both copied and written: {sorted(clash)}")
    if os.path.lexists(target):
        raise InstallerError(f"Folder already exists: {target}")
    if os.path.lexists(staging):
        raise InstallerError(f"An unfinished copy exists: {staging}")
    staging.mkdir(parents=False, exist_ok=False)
    current = "(start)"
    try:
        for rel in paths:
            current = rel
            src = _safe_join(main, rel)
            dst = _safe_join(staging, rel)
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
        for rel, text in extra_files.items():
            current = rel
            dst = _safe_join(staging, rel)
            dst.parent.mkdir(parents=True, exist_ok=True)
            write_text_lf(dst, text)
        current = "(rename)"
        os.rename(staging, target)
    except Exception as exc:  # noqa: BLE001 - reported, nothing deleted
        raise CopyError(
            f"Copy stopped at {current}: {exc}. The unfinished copy was left at {staging}.",
            staging,
        ) from exc
    return target


# =====================================================================
# Phase 98B2a - the "Install" section: lab folder, install state, seed
# helper verdict, Gmail secret state, install record section.
# None of these functions ever receives the Gmail App Password, except
# normalize_app_password, which never puts it in a message.
# =====================================================================

STATE_FILE = "install-state.json"
STATE_STEPS = ("emailTest", "secret", "data")
SECRET_NAME = "GMAIL_APP_PASSWORD"
INSTALL_SECTION_TITLE = "## Install (Phase 98B2a)"
SEED_ITEM_STATUSES = ("missing", "same", "different")
_ISO_RE = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$")


def now_iso(now: _dt.datetime | None = None) -> str:
    return (now or _dt.datetime.now(THAI_TZ)).astimezone(THAI_TZ).isoformat(timespec="seconds")


# ------------------------------------------------------------ k. lab folder
def read_lab_folder(path: str | os.PathLike, main_dir: str | os.PathLike) -> str:
    """Check an EXISTING lab folder made by 'Create lab folder' and return its
    Firebase project id (from its .firebaserc), or raise InstallerError."""
    if str(path).strip() == "":
        raise InstallerError("Choose the lab folder (LIMS-<lab>).")
    folder = Path(path).resolve()
    main = Path(main_dir).resolve()
    if not folder.is_dir():
        raise InstallerError(f"Lab folder not found: {folder}")
    if not folder.name.lower().startswith(FOLDER_PREFIX.lower()) or folder.name.lower().endswith(INCOMPLETE_SUFFIX):
        raise InstallerError(f"Not a lab folder (the name must be LIMS-<lab>): {folder}")
    if _is_same_or_inside(folder, main):
        raise InstallerError(f"This is the main folder or a folder inside it, not a lab folder: {folder}")
    if _is_same_or_inside(main, folder):
        raise InstallerError(f"The main folder is inside this folder; choose the lab folder itself: {folder}")
    for rel in ("firebase.json", "docs/INSTALL_RECORD.md", ".firebaserc"):
        if not (folder / rel).is_file():
            raise InstallerError(f"The lab folder has no {rel} - is it a folder made by 'Create lab folder'? {folder}")
    try:
        data = json.loads((folder / ".firebaserc").read_text(encoding="utf-8-sig"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError):
        raise InstallerError("The lab folder's .firebaserc is not readable JSON.") from None
    projects = data.get("projects") if isinstance(data, dict) else None
    default = projects.get("default") if isinstance(projects, dict) else None
    if not isinstance(default, str):
        raise InstallerError("The lab folder's .firebaserc has no default project.")
    return validate_project_id_format(default)  # refuses scs-lims


# ------------------------------------------------------- l. App Password
def normalize_app_password(text) -> str:
    """The Gmail App Password without any whitespace (Google shows it in
    groups of four). The value never appears in an error message."""
    if not isinstance(text, str):
        raise InstallerError("The Gmail App Password is missing.")
    value = "".join(text.split())
    if value == "":
        raise InstallerError("The Gmail App Password is empty.")
    return value


# ----------------------------------------------------- m. install state
def new_install_state(project_id: str) -> dict:
    return {
        "projectId": validate_project_id_format(project_id),
        "firstWriteAt": None,
        "steps": {name: None for name in STATE_STEPS},
    }


def _check_time(value, label: str):
    if value is None:
        return None
    if not isinstance(value, str) or not _ISO_RE.match(value):
        raise InstallerError(f"{STATE_FILE}: {label} is not a date-time.")
    return value


def parse_install_state(text: str, project_id: str) -> dict:
    """The state from install-state.json text. Refuses another project's
    state and any field that is not part of the state (so it can never
    carry a password)."""
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        raise InstallerError(f"{STATE_FILE} is not readable JSON - inspect it.") from None
    if not isinstance(data, dict) or set(data) != {"projectId", "firstWriteAt", "steps"}:
        raise InstallerError(f"{STATE_FILE} has unexpected contents - inspect it.")
    if data["projectId"] != project_id:
        raise InstallerError(
            f'{STATE_FILE} belongs to project "{data["projectId"]}", not to this lab folder\'s '
            f'project "{project_id}".'
        )
    steps = data["steps"]
    if not isinstance(steps, dict) or set(steps) != set(STATE_STEPS):
        raise InstallerError(f"{STATE_FILE} has unexpected steps - inspect it.")
    return {
        "projectId": project_id,
        "firstWriteAt": _check_time(data["firstWriteAt"], "firstWriteAt"),
        "steps": {name: _check_time(steps[name], name) for name in STATE_STEPS},
    }


def merge_install_state(state: dict, *, first_write_at: str | None = None,
                        step: str | None = None, at: str | None = None) -> dict:
    """A new state with firstWriteAt and/or one step recorded. A time
    already recorded is kept (the first time wins)."""
    merged = {
        "projectId": state["projectId"],
        "firstWriteAt": state["firstWriteAt"],
        "steps": dict(state["steps"]),
    }
    if first_write_at is not None and merged["firstWriteAt"] is None:
        merged["firstWriteAt"] = _check_time(first_write_at, "firstWriteAt")
    if step is not None:
        if step not in STATE_STEPS:
            raise InstallerError(f"Unknown install step: {step}")
        if merged["steps"][step] is None:
            merged["steps"][step] = _check_time(at, step)
    return merged


def render_install_state(state: dict) -> str:
    ordered = {
        "projectId": state["projectId"],
        "firstWriteAt": state["firstWriteAt"],
        "steps": {name: state["steps"][name] for name in STATE_STEPS},
    }
    return json.dumps(ordered, indent=2) + "\n"


def read_install_state(lab_folder: str | os.PathLike, project_id: str) -> dict | None:
    """The lab folder's install state, or None when the file does not exist."""
    path = Path(lab_folder) / STATE_FILE
    if not path.exists():
        return None
    try:
        text = path.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        raise InstallerError(f"{STATE_FILE} is not readable - inspect it.") from None
    return parse_install_state(text, project_id)


def write_install_state(lab_folder: str | os.PathLike, state: dict) -> Path:
    """Write install-state.json (UTF-8, LF) through a temporary file, so a
    crash never leaves half a file. This is the one file that is replaced."""
    folder = Path(lab_folder)
    path = folder / STATE_FILE
    tmp = folder / (STATE_FILE + ".tmp")
    with open(tmp, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(render_install_state(state))
    os.replace(tmp, path)
    return path


# ---------------------------------------------------- n. seed helper verdict
def _seed_items(data) -> list[dict] | None:
    items = data.get("items") if isinstance(data, dict) else None
    if not isinstance(items, list):
        return None
    out = []
    for it in items:
        if not isinstance(it, dict) or it.get("status") not in SEED_ITEM_STATUSES:
            return None
        out.append({"item": str(it.get("item", "")), "status": it["status"],
                    "detail": str(it.get("detail") or "")})
    return out


def judge_seed(code: int, out: str, err: str, pid: str) -> tuple[bool, str, list[dict]]:
    """(passed, reason, items) for one run of scripts/installer/seedLab.ts.

    Only exit 0 with a readable line for this project, no error and no
    'different' item passes; a write run must also end with every item
    'same'. Exit 4 = something already exists with other values.
    """
    lines = [ln for ln in out.splitlines() if ln.strip().startswith("{")]
    data = None
    if lines:
        try:
            data = json.loads(lines[-1])
        except json.JSONDecodeError:
            data = None
    items = _seed_items(data) or []
    error = data.get("error") if isinstance(data, dict) else None
    error = error.strip() if isinstance(error, str) and error.strip() else None
    if code != 0:
        if code == 4:
            different = [i["item"] for i in items if i["status"] == "different"]
            return False, (
                "Already in the project with other values (nothing written): "
                + (", ".join(different) or (error or "see the helper output"))
            ), items
        return False, error or f"The lab data helper failed (exit {code})", items
    if not isinstance(data, dict) or _seed_items(data) is None:
        return False, f"The lab data helper gave no answer (exit {code}): {first_line(err)}", items
    if error:
        return False, error, items
    if data.get("projectId") != pid:
        return False, f'The lab data helper read project "{data.get("projectId")}", expected "{pid}".', items
    different = [i["item"] for i in items if i["status"] == "different"]
    if different:
        return False, "Already in the project with other values: " + ", ".join(different), items
    if data.get("mode") == "write":
        not_same = [i["item"] for i in items if i["status"] != "same"]
        if not_same:
            return False, "After writing, not the same: " + ", ".join(not_same), items
    summary = ", ".join(f'{i["item"]} {i["status"]}' for i in items)
    return True, summary, items


def first_line(text: str) -> str:
    for line in (text or "").splitlines():
        if line.strip():
            return line.strip()
    return "(no output)"


# ------------------------------------------------------ o. Gmail secret state
def secret_state(stdout: str, project_id: str) -> tuple[bool, str]:
    """(present, detail) from `firebase functions:secrets:get GMAIL_APP_PASSWORD
    --project <id> --json`. Present = at least one ENABLED version. Absent =
    the CLI's HTTP 404 for this secret (firebase-tools lib/responseToError.js:
    'Request to <url> had HTTP Error: 404, ...'). Anything else raises.
    The command lists version numbers and states only, never the value."""
    start = stdout.find("{")
    if start < 0:
        raise InstallerError("The Firebase CLI gave no JSON output for the secret check.")
    try:
        data = json.loads(stdout[start:])
    except json.JSONDecodeError:
        raise InstallerError("The Firebase CLI output for the secret check is not readable JSON.") from None
    if not isinstance(data, dict):
        raise InstallerError("The Firebase CLI output for the secret check is not readable JSON.")
    if data.get("status") == "success":
        result = data.get("result")
        versions = result.get("secrets") if isinstance(result, dict) else None
        if not isinstance(versions, list):
            raise InstallerError("The Firebase CLI did not list the secret's versions.")
        enabled = [v for v in versions if isinstance(v, dict) and v.get("state") == "ENABLED"]
        if enabled:
            return True, f"{SECRET_NAME} present ({len(enabled)} enabled version(s))"
        return False, f"{SECRET_NAME} exists with no enabled version"
    error = str(data.get("error", ""))
    if "HTTP Error: 404" in error and f"/projects/{project_id}/secrets/{SECRET_NAME}" in error:
        return False, f"{SECRET_NAME} absent"
    raise InstallerError(f"Firebase CLI error: {error or 'unknown error'}")


# --------------------------------------------------- p. install record section
def render_install_section(
    *,
    project_id: str,
    company_name: str,
    company_abbreviation: str,
    sender_email: str,
    system_name: str,
    admin_email: str,
    job_org_prefix: str,
    job_type_prefix: str,
    job_start: int,
    yearly_reset: bool,
    items: Sequence[Mapping],
    secret_set_now: bool,
    now: _dt.datetime | None = None,
) -> str:
    """Markdown appended to the lab folder's docs/INSTALL_RECORD.md. Never
    receives the App Password, so it cannot contain it."""
    lines = [
        "",
        INSTALL_SECTION_TITLE,
        "",
        "Written by installer/lims_installer.py (Phase 98B2a: Gmail secret and lab data; no deploy).",
        "",
        f"- Date-time: {now_iso(now)}",
        f"- Firebase project id: {project_id}",
        f"- Company name: {company_name}",
        f"- Company abbreviation: {company_abbreviation}",
        f"- Sender Gmail address: {sender_email}",
        f"- System name: {system_name}",
        f"- First admin e-mail: {admin_email}",
        f"- Job numbers: organization prefix {job_org_prefix}, type prefix {job_type_prefix}, "
        f"starting number {job_start}, yearly reset {'on' if yearly_reset else 'off'}",
        "- Gmail secret " + SECRET_NAME + ": "
        + ("set (value not recorded)" if secret_set_now else "already present, left unchanged"),
        "",
        "### Lab data items (final status)",
        "",
    ]
    for it in items:
        detail = f" - {it.get('detail')}" if it.get("detail") else ""
        lines.append(f"- `{it.get('item')}`: {it.get('status')}{detail}")
    return "\n".join(lines) + "\n"


def install_section_present(record_text: str) -> bool:
    return any(line.strip() == INSTALL_SECTION_TITLE for line in record_text.splitlines())


def append_text_lf(path: Path, text: str) -> None:
    """Append UTF-8 text with LF line ends to an EXISTING file."""
    if not Path(path).is_file():
        raise InstallerError(f"File not found: {path}")
    with open(path, "a", encoding="utf-8", newline="\n") as fh:
        fh.write(text)


# ------------------------------------------------- q. install inputs (window)
# The same rules as scripts/installer/labSeed.ts (validateSeedInput); the
# helper stays the final judge. Field names are the helper's input names.
_CODE_RE = re.compile(r"^[A-Z0-9]{1,10}$")
_CONTROL_RE = re.compile(r"[\x00-\x1f\x7f-\x9f]")
_EMAIL_LOCAL_RE = re.compile(r'^[^\s\x00-\x1f\x7f@,;:<>"()\[\]\\]+$')
_EMAIL_DOMAIN_RE = re.compile(r"^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$")
_SYSTEM_NAME_BAD_RE = re.compile(r'[\x00-\x1f\x7f-\x9f"<>\\]')


def normalize_email(value) -> str | None:
    """Mirror of normalizeSenderEmail (functions/src/emailSettingsRules.ts)."""
    if not isinstance(value, str):
        return None
    email = value.strip().lower()
    if email == "" or len(email) > 254 or email.count("@") != 1:
        return None
    local, domain = email.split("@")
    if local == "" or not _EMAIL_LOCAL_RE.match(local) or not _EMAIL_DOMAIN_RE.match(domain):
        return None
    return email


def _text_problem(label: str, value: str, limit: int) -> str | None:
    if value.strip() == "":
        return f"{label} is empty."
    if len(value.strip()) > limit:
        return f"{label} must be {limit} characters or less."
    if _CONTROL_RE.search(value):
        return f"{label} must not contain control characters."
    return None


def seed_input_from_fields(fields: Mapping[str, object]) -> tuple[dict, list[str]]:
    """(input for seedLab.ts, problems) from the window's fields (strings and
    the yearly-reset bool). Never receives the App Password."""
    get = lambda name: str(fields.get(name, "") or "")  # noqa: E731
    problems: list[str] = []
    for label, name, limit in (("Company name", "companyName", 100),
                               ("Admin first name", "adminFirstName", 50),
                               ("Admin last name", "adminLastName", 50)):
        p = _text_problem(label, get(name), limit)
        if p:
            problems.append(p)
    for label, name in (("Company abbreviation", "companyAbbreviation"),
                        ("Job organization prefix", "jobOrgPrefix"),
                        ("Job type prefix", "jobTypePrefix")):
        if not _CODE_RE.match(get(name)):
            problems.append(f"{label} must be 1-10 characters: capital letters A-Z and digits 0-9 only.")
    for label, name in (("Sender Gmail address", "senderEmail"), ("Admin e-mail", "adminEmail")):
        if normalize_email(get(name)) is None:
            problems.append(f"{label} must be exactly one e-mail address (name@domain.tld).")
    system_name = get("systemName").strip()
    if system_name == "" or len(system_name) > 60 or _SYSTEM_NAME_BAD_RE.search(system_name):
        problems.append('System name must be 1-60 characters, without control characters or any of " < > \\.')
    start_text = get("jobStartNumber").strip()
    start = int(start_text) if re.fullmatch(r"[0-9]{1,3}", start_text) else 0
    if not 1 <= start <= 999:
        problems.append("Job starting number must be a whole number from 1 to 999.")
    yearly = fields.get("yearlyReset")
    if not isinstance(yearly, bool):
        problems.append("Yearly reset must be on or off.")
    seed = {
        "companyName": get("companyName").strip(),
        "companyAbbreviation": get("companyAbbreviation"),
        "senderEmail": normalize_email(get("senderEmail")) or get("senderEmail").strip(),
        "systemName": system_name,
        "jobOrgPrefix": get("jobOrgPrefix"),
        "jobTypePrefix": get("jobTypePrefix"),
        "jobStartNumber": start,
        "yearlyReset": yearly if isinstance(yearly, bool) else True,
        "adminEmail": normalize_email(get("adminEmail")) or get("adminEmail").strip(),
        "adminFirstName": get("adminFirstName").strip(),
        "adminLastName": get("adminLastName").strip(),
    }
    return seed, problems


def scrub_secret(text: str, secret: str | None) -> str:
    """Text with every occurrence of the secret (as typed, without spaces, or
    base64) replaced by ***. Used on error text before it is shown."""
    if not secret:
        return text
    import base64
    joined = "".join(secret.split())
    for form in {secret, joined, base64.b64encode(joined.encode("utf-8")).decode("ascii")}:
        if form:
            text = text.replace(form, "***")
    return text


# =====================================================================
# Phase 98B2b - "Update program files" (owner ruling D1) and "Check
# deploy" / "Deploy" (D2, D3). Pure parts only; the window and the CLI
# calls are in lims_installer.py.
# =====================================================================

UPDATE_SECTION_TITLE = "## Program update (Phase 98B2b)"
UNCOMMITTED_HEADING = "## Copied files not committed at the source HEAD ({n})"  # = render_install_record
DEPLOY_STATE_FILE = "deploy-state.json"
DEPLOY_STEPS = ("npmRoot", "npmFunctions", "functions", "firestore", "storage", "hosting", "door")
FUNCTIONS_REGION = "asia-southeast1"  # every function in functions/src sets this region
DOOR_FUNCTION = "pingFunctions"
# firebase-tools DEFAULT_CLEANUP_DAYS (lib/functions/artifacts.js:23): what the
# CLI itself would set when its cleanup-policy question is answered with Enter.
CLEANUP_POLICY_DAYS = 1
# firebase-tools lib/deploy/functions/prompts.js:186 (and release/index.js:166).
CLEANUP_POLICY_MARK = "could not set up cleanup policy"
DEPLOY_TIMEOUTS = {"npmRoot": 20 * 60, "npmFunctions": 20 * 60, "functions": 30 * 60,
                   "firestore": 10 * 60, "storage": 10 * 60, "hosting": 60 * 60}
DEPLOY_STEP_TITLES = {
    "npmRoot": "npm ci (lab folder)",
    "npmFunctions": "npm ci (lab folder\\functions)",
    "functions": "Cloud Functions",
    "firestore": "Firestore rules + indexes",
    "storage": "Storage rules",
    "hosting": "Hosting (runs the whole test suite, the validation report and the build first)",
    "door": "Function door probe (pingFunctions over HTTP)",
}
# Program files the update never writes: the lab's own files and what npm /
# the build make inside the lab folder. Compared in lower case.
UPDATE_PROTECTED_NAMES = frozenset({".firebaserc", STATE_FILE, DEPLOY_STATE_FILE})
UPDATE_PROTECTED_PATHS = frozenset({"docs/install_record.md"})
UPDATE_PROTECTED_DIRS = ("dist/", "functions/lib/", "docs/validation-reports/")
# Folders the lab-only scan does not walk (made by npm, the build or the CLI).
LAB_SCAN_SKIP_DIRS = frozenset({"dist/", "functions/lib/", "test-results/", ".firebase/"})
_SHA40_RE = re.compile(r"^[0-9a-f]{40}$")
_STAMP_RE = re.compile(r"^[0-9a-f]{40}@\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$")
_DIGITS_RE = re.compile(r"^[0-9]{6,20}$")


class UpdateError(InstallerError):
    """apply_update stopped; `written` lists the files written before it."""

    def __init__(self, message: str, written: list[str]):
        super().__init__(message)
        self.written = written


# ------------------------------------------------------ r. update: the plan
def update_protection_reason(rel: str) -> str | None:
    """Why the update never writes this path (None = a program file)."""
    pure = PurePosixPath(rel.replace("\\", "/"))
    parts = [p.lower() for p in pure.parts]
    if not parts:
        return "empty path"
    low = "/".join(parts)
    name = parts[-1]
    if "node_modules" in parts:
        return "node_modules (made by npm ci in the lab folder)"
    if name.startswith(".env") and name != ".env.example":
        return "the lab's own .env file"
    if name in UPDATE_PROTECTED_NAMES:
        return f"the lab's own {pure.name}"
    if low in UPDATE_PROTECTED_PATHS:
        return "the lab's own install record"
    for folder in UPDATE_PROTECTED_DIRS:
        if (low + "/").startswith(folder):
            return f"{folder} (made in the lab folder)"
    return None


def files_equal(a: Path, b: Path) -> bool:
    """Byte-by-byte comparison of two regular files."""
    if a.stat().st_size != b.stat().st_size:
        return False
    with open(a, "rb") as fa, open(b, "rb") as fb:
        while True:
            ca, cb = fa.read(1 << 20), fb.read(1 << 20)
            if ca != cb:
                return False
            if not ca:
                return True


def lab_files(lab_folder: str | os.PathLike) -> list[str]:
    """Every file in the lab folder (posix relative paths), skipping
    node_modules (any depth), dist, functions/lib, test-results, .firebase."""
    lab = Path(lab_folder)
    out: list[str] = []
    for dirpath, dirnames, filenames in os.walk(lab):
        rel_dir = Path(dirpath).relative_to(lab).as_posix()
        prefix = "" if rel_dir == "." else rel_dir + "/"
        dirnames[:] = sorted(
            d for d in dirnames
            if d.lower() != "node_modules" and (prefix + d + "/").lower() not in LAB_SCAN_SKIP_DIRS
        )
        out.extend(prefix + f for f in filenames)
    return sorted(out)


def plan_update(main_dir: str | os.PathLike, lab_folder: str | os.PathLike, listed_paths: Iterable[str]) -> dict:
    """What "Update program files" would write into an EXISTING lab folder.
    Read only. Uses files_to_copy's rules, then the protected set.

    Returns {new, changed, unchanged, program, protected, excluded,
    credentials, lab_only, lab_own}: `program` = every program file the lab
    now gets from the source (new + changed + unchanged); `lab_only` = files
    in the lab folder that the source does not list (left in place);
    `lab_own` = such files that are the lab's own (.env, install record ...).
    """
    main, lab = Path(main_dir).resolve(), Path(lab_folder).resolve()
    if _is_same_or_inside(lab, main) or _is_same_or_inside(main, lab):
        raise InstallerError(f"The lab folder and the main folder overlap: {lab}")
    listed = list(listed_paths)
    kept, excluded, credentials = files_to_copy(main, listed)
    new: list[str] = []
    changed: list[str] = []
    program: list[str] = []
    protected: list[tuple[str, str]] = []
    unchanged = 0
    for rel in kept:
        reason = update_protection_reason(rel)
        if reason is not None:
            protected.append((rel, reason))
            continue
        program.append(rel)
        dst = _safe_join(lab, rel)
        if os.path.lexists(dst):
            if dst.is_symlink() or not dst.is_file():
                raise InstallerError(f"In the lab folder, {rel} is not a plain file - inspect it. Nothing was written.")
            if files_equal(_safe_join(main, rel), dst):
                unchanged += 1
            else:
                changed.append(rel)
        else:
            new.append(rel)
    source_names = {os.path.normcase(p.replace("\\", "/").rstrip("/")) for p in listed}
    lab_only: list[str] = []
    lab_own: list[str] = []
    for rel in lab_files(lab):
        if os.path.normcase(rel) in source_names:
            continue
        (lab_own if update_protection_reason(rel) is not None else lab_only).append(rel)
    return {
        "new": new, "changed": changed, "unchanged": unchanged, "program": program,
        "protected": protected, "excluded": excluded, "credentials": credentials,
        "lab_only": lab_only, "lab_own": lab_own,
    }


# ----------------------------------------------------- s. update: writing
def apply_update(main_dir: str | os.PathLike, lab_folder: str | os.PathLike, plan: Mapping) -> list[str]:
    """Write the plan's new and changed files, each through <file>.tmp and
    os.replace. Never deletes. Stops at the first error and names the file;
    files already written stay written, so a re-run (Check update again)
    continues with what is left."""
    main, lab = Path(main_dir), Path(lab_folder)
    written: list[str] = []
    for rel in list(plan["new"]) + list(plan["changed"]):
        try:
            reason = update_protection_reason(rel)
            if reason is not None:
                raise InstallerError(f"refused - {reason}")
            src = _safe_join(main, rel)
            dst = _safe_join(lab, rel)
            tmp = dst.with_name(dst.name + ".tmp")
            if os.path.lexists(tmp):
                raise InstallerError(f"{tmp} is in the way (perhaps left by an earlier stop) - "
                                     "inspect it and move it away yourself")
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, tmp)
            os.replace(tmp, dst)
        except Exception as exc:  # noqa: BLE001 - reported with the file name
            raise UpdateError(
                f"Update stopped at {rel}: {exc}. {len(written)} file(s) written before it stay written; "
                "press Check update, then Update program files again to continue.",
                written,
            ) from exc
        written.append(rel)
    return written


# ------------------------------------------------ t. update: the record
def render_update_section(
    *,
    source_folder: str,
    source_branch: str,
    source_head: str,
    written_new: Sequence[str],
    written_changed: Sequence[str],
    unchanged: int,
    uncommitted: Sequence[str],
    lab_only: Sequence[str],
    now: _dt.datetime | None = None,
) -> str:
    """Markdown appended to the lab's docs/INSTALL_RECORD.md after every file
    of an update was written. Its "- Source branch: " / "- Source HEAD: "
    lines and its last heading have the exact form of render_install_record,
    so the LAST ones name the program now in the lab folder
    (scripts/platformValidationSource.ts, program_stamp)."""
    if not isinstance(source_head, str) or not _SHA40_RE.match(source_head):
        raise InstallerError(f"The source HEAD is not a 40-character commit id: {source_head!r}")
    if not isinstance(source_branch, str) or source_branch.strip() == "":
        raise InstallerError("The source branch is empty.")
    lines = [
        "",
        UPDATE_SECTION_TITLE,
        "",
        "Written by installer/lims_installer.py (Phase 98B2b: Update program files - program files",
        "copied from the source folder; nothing was deleted and nothing was deployed).",
        "",
        f"- Date-time: {now_iso(now)}",
        f"- Source folder: `{source_folder}`",
        f"- Source branch: {source_branch}",
        f"- Source HEAD: {source_head}",
        f"- New files written: {len(written_new)}",
        f"- Changed files written: {len(written_changed)}",
        f"- Unchanged files: {unchanged}",
        f"- Files only in the lab folder (left in place, not deleted): {len(lab_only)}",
        "",
        f"### New files written ({len(written_new)})",
        "",
        *_md_list(list(written_new)),
        "",
        f"### Changed files written ({len(written_changed)})",
        "",
        *_md_list(list(written_changed)),
        "",
        f"### Files only in the lab folder - not deleted ({len(lab_only)})",
        "",
        *_md_list(list(lab_only)),
        "",
        UNCOMMITTED_HEADING.format(n=len(uncommitted)),
        "",
        "Modified or untracked in the source folder when this update was made (every program file",
        "now in the lab folder, not only the ones written now).",
        "",
        *_md_list(list(uncommitted)),
    ]
    return "\n".join(lines) + "\n"


# ------------------------------------------------------- u. program stamp
def program_stamp(record_text: str) -> str:
    """<last "- Source HEAD: " value>@<the Date-time of the section it is in>.
    A program update appends a new section, so the stamp changes with it."""
    current_dt: str | None = None
    found: tuple[str, str | None] | None = None
    for line in record_text.splitlines():
        if line.startswith("#"):
            current_dt = None
        elif line.startswith("- Date-time: "):
            current_dt = line[len("- Date-time: "):].strip()
        elif line.startswith("- Source HEAD: "):
            found = (line[len("- Source HEAD: "):].strip(), current_dt)
    if found is None:
        raise InstallerError(f"{INSTALL_RECORD_PATH} has no '- Source HEAD: ' line.")
    sha, stamp_time = found
    if not _SHA40_RE.match(sha):
        raise InstallerError(f"{INSTALL_RECORD_PATH}: the last Source HEAD is not a 40-character commit id: {sha!r}")
    if stamp_time is None or not _ISO_RE.match(stamp_time):
        raise InstallerError(f"{INSTALL_RECORD_PATH}: the section of the last Source HEAD has no valid Date-time.")
    return f"{sha}@{stamp_time}"


INSTALL_RECORD_PATH = "docs/INSTALL_RECORD.md"


def read_program_stamp(lab_folder: str | os.PathLike) -> str:
    path = Path(lab_folder) / INSTALL_RECORD_PATH
    try:
        text = path.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        raise InstallerError(f"{INSTALL_RECORD_PATH} of the lab folder is not readable.") from None
    return program_stamp(text)


# --------------------------------------------------------- v. deploy state
def new_deploy_state(project_id: str, stamp: str) -> dict:
    if not isinstance(stamp, str) or not _STAMP_RE.match(stamp):
        raise InstallerError(f"Not a program stamp: {stamp!r}")
    return {
        "projectId": validate_project_id_format(project_id),
        "programStamp": stamp,
        "steps": {name: None for name in DEPLOY_STEPS},
    }


def _deploy_time(value, label: str):
    if value is None:
        return None
    if not isinstance(value, str) or not _ISO_RE.match(value):
        raise InstallerError(f"{DEPLOY_STATE_FILE}: {label} is not a date-time.")
    return value


def parse_deploy_state(text: str, project_id: str) -> dict:
    """The state from deploy-state.json text; refuses unknown keys and
    another project's state (same rules as parse_install_state)."""
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        raise InstallerError(f"{DEPLOY_STATE_FILE} is not readable JSON - inspect it.") from None
    if not isinstance(data, dict) or set(data) != {"projectId", "programStamp", "steps"}:
        raise InstallerError(f"{DEPLOY_STATE_FILE} has unexpected contents - inspect it.")
    if data["projectId"] != project_id:
        raise InstallerError(
            f'{DEPLOY_STATE_FILE} belongs to project "{data["projectId"]}", not to this lab folder\'s '
            f'project "{project_id}".'
        )
    if not isinstance(data["programStamp"], str) or not _STAMP_RE.match(data["programStamp"]):
        raise InstallerError(f"{DEPLOY_STATE_FILE}: programStamp is not a program stamp - inspect it.")
    steps = data["steps"]
    if not isinstance(steps, dict) or set(steps) != set(DEPLOY_STEPS):
        raise InstallerError(f"{DEPLOY_STATE_FILE} has unexpected steps - inspect it.")
    return {
        "projectId": project_id,
        "programStamp": data["programStamp"],
        "steps": {name: _deploy_time(steps[name], name) for name in DEPLOY_STEPS},
    }


def render_deploy_state(state: dict) -> str:
    ordered = {
        "projectId": state["projectId"],
        "programStamp": state["programStamp"],
        "steps": {name: state["steps"][name] for name in DEPLOY_STEPS},
    }
    return json.dumps(ordered, indent=2) + "\n"


def read_deploy_state(lab_folder: str | os.PathLike, project_id: str) -> dict | None:
    path = Path(lab_folder) / DEPLOY_STATE_FILE
    if not path.exists():
        return None
    try:
        text = path.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        raise InstallerError(f"{DEPLOY_STATE_FILE} is not readable - inspect it.") from None
    return parse_deploy_state(text, project_id)


def write_deploy_state(lab_folder: str | os.PathLike, state: dict) -> Path:
    """Same writing as write_install_state: <file>.tmp, then os.replace."""
    folder = Path(lab_folder)
    path = folder / DEPLOY_STATE_FILE
    tmp = folder / (DEPLOY_STATE_FILE + ".tmp")
    with open(tmp, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(render_deploy_state(state))
    os.replace(tmp, path)
    return path


def reconcile_deploy_state(existing: dict | None, project_id: str, stamp: str) -> tuple[dict, str]:
    """(state, how): how = "new" (no file yet), "same" (same program) or
    "reset" (the program changed since: every step is pending again)."""
    if existing is None:
        return new_deploy_state(project_id, stamp), "new"
    if existing["programStamp"] != stamp:
        return new_deploy_state(project_id, stamp), "reset"
    return existing, "same"


def mark_deploy_step(state: dict, step: str, at: str) -> dict:
    if step not in DEPLOY_STEPS:
        raise InstallerError(f"Unknown deploy step: {step}")
    steps = dict(state["steps"])
    steps[step] = _deploy_time(at, step)
    return {"projectId": state["projectId"], "programStamp": state["programStamp"], "steps": steps}


def pending_steps(state: dict) -> list[str]:
    return [name for name in DEPLOY_STEPS if not state["steps"][name]]


# ------------------------------------------------------ w. deploy commands
def deploy_command(step: str, project_id: str) -> dict:
    """{args, cwd, timeout, env} for one CLI step. args[0] is the tool name
    (npm / firebase); cwd is relative to the lab folder. Never --force, never
    --debug, always --project <id> for the Firebase CLI."""
    pid = validate_project_id_format(project_id)  # refuses REFUSED_PROJECT
    deploy = ["firebase", "deploy", "--only"]
    tail = ["--project", pid, "--non-interactive"]
    table = {
        "npmRoot": (["npm", "ci"], ""),
        "npmFunctions": (["npm", "ci"], "functions"),
        "functions": (deploy + ["functions"] + tail, ""),
        "firestore": (deploy + ["firestore:rules,firestore:indexes"] + tail, ""),
        "storage": (deploy + ["storage"] + tail, ""),
        "hosting": (deploy + ["hosting"] + tail, ""),
    }
    if step not in table:
        raise InstallerError(f"No command for deploy step {step}")
    args, cwd = table[step]
    env = {"DEPLOY_TARGET_LABEL": f"live: {pid} (LIMS installer)"} if step == "hosting" else {}
    return {"args": list(args), "cwd": cwd, "timeout": DEPLOY_TIMEOUTS[step], "env": env}


def cleanup_policy_command(project_id: str) -> list[str]:
    """Answers the functions deploy's container-image cleanup question the way
    the CLI's own default would (delete images older than 1 day), without
    --force: under --non-interactive the command's confirm() takes its
    default "yes" (firebase-tools lib/prompt.js:25-31, lib/commands/
    functions-artifacts-setpolicy.js:110-115)."""
    pid = validate_project_id_format(project_id)
    return ["firebase", "functions:artifacts:setpolicy", "--location", FUNCTIONS_REGION,
            "--days", str(CLEANUP_POLICY_DAYS), "--project", pid, "--non-interactive"]


def storage_dry_run_command(project_id: str) -> list[str]:
    """Read-only Storage check: the storage deploy's own prepare step (default
    bucket lookup + rules compile), with nothing deployed (--dry-run)."""
    pid = validate_project_id_format(project_id)
    return ["firebase", "deploy", "--only", "storage", "--dry-run", "--project", pid, "--non-interactive"]


def hosting_sites_command(project_id: str) -> list[str]:
    pid = validate_project_id_format(project_id)
    return ["firebase", "hosting:sites:list", "--project", pid, "--non-interactive", "--json"]


def storage_console_steps(project_id: str) -> str:
    return (f"Firebase Storage is not set up in project {project_id}. In the Firebase console "
            f"(https://console.firebase.google.com/project/{project_id}/storage): Build > Storage > "
            "Get started, keep the suggested location and production rules, press Done. "
            "Then press Check deploy again.")


def hosting_console_steps(project_id: str) -> str:
    return (f"The project {project_id} has no default Hosting site, and the Firebase CLI does not create "
            "one without asking (firebase-tools lib/commands/deploy.js:108-109). In the Firebase console "
            f"(https://console.firebase.google.com/project/{project_id}/hosting): Build > Hosting > "
            "Get started, click through the steps (nothing needs to be run), then press Check deploy again.")


def has_default_hosting_site(result) -> bool:
    """From `hosting:sites:list --json`'s result: {"sites": [{..., "type": "DEFAULT_SITE"}]}."""
    sites = result.get("sites") if isinstance(result, dict) else None
    return isinstance(sites, list) and any(
        isinstance(s, dict) and s.get("type") == "DEFAULT_SITE" for s in sites)


def deploy_failure_hint(step: str, project_id: str, output: str) -> str:
    """What to click when a deploy step fails, from the CLI's own text."""
    text = output or ""
    if "has not been set up on project" in text:  # firebase-tools lib/gcp/storage.js:56
        return storage_console_steps(project_id)
    if "there is no Hosting site" in text:  # lib/commands/deploy.js:109
        return hosting_console_steps(project_id)
    if "Blaze" in text or "pay-as-you-go" in text:
        return (f"The project {project_id} must be on the Blaze (pay-as-you-go) plan: Firebase console > "
                "the plan name at the bottom left > Upgrade. Then press Deploy again.")
    if step in ("npmRoot", "npmFunctions"):
        return ("npm ci needs the internet and the package-lock.json of the program. Check the lines above, "
                "then press Deploy again.")
    return "Fix the cause shown above, then press Check deploy and Deploy again: finished steps are not repeated."


# ------------------------------------------------------- x. door and IAM
def door_url(project_id: str) -> str:
    pid = validate_project_id_format(project_id)
    return f"https://{FUNCTIONS_REGION}-{pid}.cloudfunctions.net/{DOOR_FUNCTION}"


def door_verdict(status_code: int, body: str) -> tuple[bool, str]:
    """(passed, text) for an unsigned POST {"data":{}} to pingFunctions.
    401 / UNAUTHENTICATED = the request reached the function, which refused
    the unsigned call: the door is open (docs/completed/PHASE_35C_RESULT.md
    section 2). 403 = Google Frontend refused it before the function: the
    public-invoker binding is missing (section 8.5-8.7)."""
    text = body if isinstance(body, str) else ""
    status = None
    try:
        data = json.loads(text)
        error = data.get("error") if isinstance(data, dict) else None
        status = error.get("status") if isinstance(error, dict) else None
    except (json.JSONDecodeError, ValueError):
        pass
    if status_code == 401 or status == "UNAUTHENTICATED":
        return True, (f"door open - HTTP {status_code}, the function itself refused the unsigned call "
                      "(UNAUTHENTICATED), as it should")
    if status_code == 403:
        return False, "door closed - HTTP 403 from Google before the function (public invoker binding missing)"
    snippet = " ".join(text[:200].split())
    return False, f"unexpected answer - HTTP {status_code}: {snippet or '(empty body)'}"


def door_closed_steps(project_id: str) -> str:
    return (
        "To open the door (the same fix as Phase 35C section 8.7, by clicks): "
        "1. https://console.cloud.google.com/ - select the project " + project_id + ". "
        "2. Menu > Cloud Run > Services. 3. Click the service pingfunctions (region " + FUNCTIONS_REGION + "). "
        "4. Tab Security: Authentication = Allow public access (or: tab Permissions > Add principal > "
        "New principals: allUsers > Role: Cloud Run Invoker > Save). "
        "5. Do the same for every other LIMS function service listed there whose security is not public. "
        "Then press Deploy again (only the door probe runs)."
    )


def default_compute_service_account(project_number: str) -> str:
    """The functions' runtime account: 2nd-gen functions without their own
    serviceAccount run as the Compute Engine default account
    (firebase-tools lib/deploy/functions/ensure.js:33-34 -> lib/gcp/
    computeEngine.js; its fallback form at computeEngine.js:19)."""
    if not isinstance(project_number, str) or not _DIGITS_RE.match(project_number):
        raise InstallerError(f"Not a project number: {project_number!r}")
    return f"{project_number}-compute@developer.gserviceaccount.com"


def project_number_from_projects(result, project_id: str) -> str | None:
    """projectNumber of the project in `projects:list --json`'s result."""
    if not isinstance(result, list):
        return None
    for p in result:
        if isinstance(p, dict) and p.get("projectId") == project_id:
            number = str(p.get("projectNumber") or "")
            return number if _DIGITS_RE.match(number) else None
    return None


def project_number_from_app_id(app_id: str) -> str | None:
    """The middle number of a Web app id 1:<project number>:web:<hex>."""
    if not isinstance(app_id, str) or not _WEB_APP_ID_RE.match(app_id):
        return None
    number = app_id.split(":")[1]
    return number if _DIGITS_RE.match(number) else None


def read_env_file(path: str | os.PathLike) -> dict[str, str]:
    """KEY=VALUE lines of a .env file (comments and blank lines skipped)."""
    values: dict[str, str] = {}
    try:
        text = Path(path).read_text(encoding="utf-8-sig")
    except (OSError, UnicodeDecodeError):
        raise InstallerError(f"{Path(path).name} of the lab folder is not readable.") from None
    for line in text.splitlines():
        line = line.strip()
        if line == "" or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip()
    return values


def token_creator_steps(project_id: str, service_account: str) -> str:
    """Click-by-click Cloud Console steps for e-mail-code sign-in: the
    functions' runtime account may sign tokens as itself (Service Account
    Token Creator on itself; the same scope as the gcloud command in
    docs/completed/PHASE_75_RESULT.md:300). Proof = the owner's real sign-in."""
    sa = service_account
    return "\n".join([
        f"Sign-in by e-mail code - one-time setting in project {project_id}:",
        "  1. Open https://console.cloud.google.com/ (signed in as the project owner).",
        f"  2. At the top, select the project {project_id}.",
        "  3. Menu (three lines) > IAM & Admin > Service Accounts.",
        f"  4. Click {sa}.",
        '  5. Open the tab "Principals with access".',
        '  6. Click "Grant access".',
        f"  7. New principals: {sa}",
        '  8. Role: "Service Account Token Creator".',
        "  9. Click Save.",
        "  Then sign in on the site with the first admin's e-mail. If sign-in still says",
        "  auth/insufficient-permission: APIs & Services > Library > \"IAM Service Account Credentials API\" > Enable,",
        "  wait a minute and try again.",
    ])
