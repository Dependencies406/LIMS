"""LIMS lab installer - Phase 98B1: pre-flight checks and the per-lab folder copy.

Launch from the main folder:
    python installer\\lims_installer.py

What it does:
  * "Check" runs read-only checks, one line each, and stops at the first FAIL.
  * "Create lab folder" (enabled only after every check passed for the current
    inputs) copies the main folder into <parent>\\LIMS-<lab> and writes .env,
    .firebaserc and docs\\INSTALL_RECORD.md INSIDE THE COPY ONLY.

What it never does: write to the main folder, write to any Firebase project,
run firebase login/use/deploy/apps:create, commit, or delete anything.
The project "scs-lims" is always refused.

Phase 98B2a adds the section "Install into an existing lab folder":
  * "Check install" runs read-only checks on a lab folder made by Create lab
    folder (one line each, stop at the first FAIL). Note: the Firebase CLI's
    secret check turns on the Secret Manager API in the project if it is off.
  * "Install" (enabled only after Check install passed for the current inputs)
    writes, in order: <lab>\\install-state.json; if the secret GMAIL_APP_PASSWORD
    is absent, ONE test e-mail and then the secret; the lab data
    (scripts/installer/seedLab.ts --write: create() only, never overwrite); a
    section at the end of <lab>\\docs\\INSTALL_RECORD.md. A failed Install
    resumes from the step it stopped at.
  * The Gmail App Password stays in its Entry widget and in the memory of the
    Install run: it reaches the Firebase CLI on stdin only, the CLI's debug log
    goes to the null device, and no file, log line or message holds it.

Phase 98B2b: the window has three tabs - "Create lab folder", "Install" and
"Update & Deploy". The last one adds:
  * "Check update" (read only) and "Update program files": copy the program
    from the main folder into an existing lab folder - never its .env*,
    .firebaserc, install-state.json, deploy-state.json, docs/INSTALL_RECORD.md
    (a section is appended at its end), docs/validation-reports, node_modules,
    dist or functions/lib; files only in the lab folder are listed, never
    deleted.
  * "Check deploy" (read only apart from APIs the Firebase CLI turns on) and
    "Deploy": npm ci (lab root, lab functions), functions, Firestore rules +
    indexes, Storage rules, hosting, then an HTTP probe of the function door;
    each step is recorded in <lab>\\deploy-state.json and a finished step is
    not repeated until the program in the lab folder changes.
"""

from __future__ import annotations

import sys

sys.dont_write_bytecode = True  # no __pycache__ folder in the main folder

import json  # noqa: E402
import os  # noqa: E402
import queue  # noqa: E402
import re  # noqa: E402
import shutil  # noqa: E402
import smtplib  # noqa: E402
import ssl  # noqa: E402
import subprocess  # noqa: E402
import tempfile  # noqa: E402
import threading  # noqa: E402
import tkinter as tk  # noqa: E402
from email.headerregistry import Address  # noqa: E402
from email.message import EmailMessage  # noqa: E402
from pathlib import Path  # noqa: E402
from tkinter import filedialog, messagebox, ttk  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent))
import installer_core as core  # noqa: E402

MAIN_DIR = Path(__file__).resolve().parent.parent
HELPER = "scripts/installer/checkTargetProject.ts"
INSTALL_RECORD = "docs/INSTALL_RECORD.md"
IS_WINDOWS = os.name == "nt"
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)
# Variables that would make the Firebase CLI or firebase-admin pick another
# account or project than the ones this installer checks.
CLI_ENV_DROP = ("GOOGLE_APPLICATION_CREDENTIALS", "GOOGLE_CLOUD_PROJECT", "GCLOUD_PROJECT", "FIREBASE_TOKEN")
# Phase 98B2a - the Install section.
SEED_HELPER = "scripts/installer/seedLab.ts"
SMTP_HOST, SMTP_PORT = "smtp.gmail.com", 465
# The Firebase CLI always writes a debug log (firebase-tools lib/logger.js,
# default <cwd>/firebase-debug.log) and functions:secrets:set logs its request
# body, i.e. the secret in base64 (lib/gcp/secretManager.js addVersion, no
# skipLog). FIREBASE_DEBUG_PATH (lib/logger.js resolveLogTarget) sends that log
# to the null device for every CLI call of the Install section, so the value
# never reaches a file.
DEBUG_LOG_SINK = r"\\.\NUL" if IS_WINDOWS else os.devnull

CONSOLE_STEPS = {
    "login": "Firebase CLI is not logged in. In a terminal run:  firebase login  (then press Check again).",
    "member": (
        "Your Google account (the one the Firebase CLI is logged in with) cannot see this project. "
        "Add it in the Firebase console: Project settings > Users and permissions."
    ),
}


class CheckFailed(Exception):
    pass


# ------------------------------------------------------------ subprocess
def tool_path(name: str) -> str | None:
    """Full path of a command; on Windows the .cmd shim for npm/npx/firebase."""
    if IS_WINDOWS and name in ("npm", "npx", "firebase"):
        return shutil.which(name + ".cmd")
    return shutil.which(name)


def run(args: list[str], cwd: Path, env: dict | None = None, timeout: int = 180,
        input_text: str | None = None):
    """(exit code, stdout, stderr). Never raises for a non-zero exit.

    input_text (Phase 98B2a) is written to the program's stdin, which is then
    closed; it never appears in the command line or in any message here.
    """
    try:
        proc = subprocess.run(
            args, cwd=str(cwd), env=env, capture_output=True, text=True,
            encoding="utf-8", errors="replace", timeout=timeout, creationflags=NO_WINDOW,
            input=input_text,
        )
    except subprocess.TimeoutExpired:
        raise CheckFailed(f"{Path(args[0]).name} {' '.join(args[1:3])} took longer than {timeout} s.")
    except OSError as exc:
        raise CheckFailed(f"Could not run {Path(args[0]).name}: {exc}")
    return proc.returncode, proc.stdout, proc.stderr


def cli_env() -> dict:
    env = dict(os.environ)
    for name in CLI_ENV_DROP:
        env.pop(name, None)
    return env


def first_line(text: str) -> str:
    for line in text.splitlines():
        if line.strip():
            return line.strip()
    return "(no output)"


def judge_helper(code: int, out: str, err: str, pid: str) -> tuple[bool, str]:
    """(passed, reason) for one run of checkTargetProject.ts.

    A non-zero exit code is always a FAIL: the reason is the helper's own
    error text when its JSON line has one, else "The project check failed
    (exit <n>)". Only exit 0 goes on to the verdict.
    """
    lines = [ln for ln in out.splitlines() if ln.strip().startswith("{")]
    if code != 0:
        error = None
        if lines:
            try:
                data = json.loads(lines[-1])
            except json.JSONDecodeError:
                data = None
            if isinstance(data, dict) and isinstance(data.get("error"), str) and data["error"].strip():
                error = data["error"].strip()
        return False, error or f"The project check failed (exit {code})"
    if not lines:
        return False, f"The project check gave no answer (exit {code}): {first_line(err)}"
    return core.verdict(lines[-1], pid)


# ---------------------------------------------------------------- checks
class Checker:
    """Runs the six checks for one set of inputs (in a worker thread)."""

    def __init__(self, lab: str, parent: str, key: str, report):
        self.lab, self.parent, self.key = lab, parent, key
        self.report = report  # report(status, title, detail)
        self.work_dir = Path(tempfile.mkdtemp(prefix="lims-installer-"))
        self.result: dict = {}

    def firebase(self, *args: str, timeout: int = 180):
        fb = tool_path("firebase")
        return run([fb, *args], cwd=self.work_dir, env=cli_env(), timeout=timeout)

    def firebase_json(self, *args: str):
        code, out, err = self.firebase(*args, "--json")
        try:
            return core.parse_cli_json(out)
        except core.InstallerError as exc:
            log = self.work_dir / "firebase-debug.log"
            hint = f" Details: {log}" if log.exists() else ""
            raise CheckFailed(f"{exc}{hint}") from None

    def step(self, title: str, fn):
        try:
            detail = fn()
        except (core.InstallerError, CheckFailed) as exc:
            self.report("FAIL", title, str(exc))
            return False
        except Exception as exc:  # noqa: BLE001 - shown to the owner
            self.report("FAIL", title, f"Unexpected error: {exc!r}")
            return False
        self.report("PASS", title, detail or "")
        return True

    # 1
    def lab_name(self):
        core.validate_lab_name(self.lab)
        return f"LIMS-{self.lab}"

    # 2
    def key_file(self):
        if self.key.strip() == "":
            raise core.InstallerError("Choose the service-account key file (Firebase console > "
                                      "Project settings > Service accounts > Generate new private key).")
        pid = core.read_key_file(self.key)
        pid = core.validate_project_id_format(pid)  # refuses scs-lims
        self.result["project_id"] = pid
        return f"project {pid}"

    # 3
    def target(self):
        target = core.target_folder(MAIN_DIR, self.parent, self.lab)
        self.result["target"] = target
        return str(target)

    # 4
    def tools(self):
        missing = [n for n in ("node", "npm", "npx", "firebase", "git") if tool_path(n) is None]
        if missing:
            raise CheckFailed("Not found on this PC: " + ", ".join(missing))
        versions = {"python": sys.version.split()[0] + f" ({sys.executable})"}
        for name, args in (("node", ["--version"]), ("npm", ["--version"]),
                           ("firebase CLI", ["--version"]), ("git", ["--version"])):
            exe = tool_path({"firebase CLI": "firebase"}.get(name, name))
            code, out, err = run([exe, *args], cwd=self.work_dir, env=cli_env(), timeout=60)
            if code != 0:
                raise CheckFailed(f"{name} --version failed: {first_line(err or out)}")
            versions[name] = first_line(out)
        self.result["versions"] = versions
        code, out, err = self.firebase("login:list", timeout=60)
        if code != 0 or "Logged in as" not in out:
            raise CheckFailed(CONSOLE_STEPS["login"])
        pid = self.result["project_id"]
        projects = self.firebase_json("projects:list")
        self.result["projects"] = projects  # Phase 98B2b: the project number comes from here
        if not core.project_in_list(projects, pid):
            raise CheckFailed(CONSOLE_STEPS["member"])
        return "node {node} · npm {npm} · firebase {fb} · CLI logged in · project listed".format(
            node=versions["node"], npm=versions["npm"], fb=versions["firebase CLI"])

    # 5
    def web_app(self):
        pid = self.result["project_id"]
        apps = self.firebase_json("apps:list", "WEB", "--project", pid)
        app_id = core.single_web_app_id(apps)
        config = self.firebase_json("apps:sdkconfig", "WEB", app_id, "--project", pid)
        sdk = core.sdk_config_from_result(config)
        self.result["env_text"] = core.render_env(sdk, pid)  # refuses missing keys / other project
        return f"Web app {app_id}, SDK config read"

    # 6
    def project_empty(self):
        pid = self.result["project_id"]
        npx = tool_path("npx")
        env = dict(os.environ)
        env.pop("GOOGLE_CLOUD_PROJECT", None)
        env.pop("GCLOUD_PROJECT", None)
        env["GOOGLE_APPLICATION_CREDENTIALS"] = str(Path(self.key).resolve())  # path only
        code, out, err = run([npx, "tsx", HELPER], cwd=MAIN_DIR, env=env, timeout=240)
        ok, reason = judge_helper(code, out, err, pid)
        if not ok:
            raise CheckFailed(reason)
        return reason

    def run_all(self) -> bool:
        steps = [
            ("1. Lab short name", self.lab_name),
            ("2. Service-account key file", self.key_file),
            ("3. Target folder", self.target),
            ("4. Node, npm, Firebase CLI, login, project access", self.tools),
            ("5. One Web app and its SDK config", self.web_app),
            ("6. Project is empty (no users, no data)", self.project_empty),
        ]
        try:
            for title, fn in steps:
                if not self.step(title, fn):
                    return False
            return True
        finally:
            try:
                self.work_dir.rmdir()  # only when empty: a firebase-debug.log stays for the owner
            except OSError:
                pass


# ----------------------------------------------------------- folder copy
def git(*args: str) -> str:
    exe = tool_path("git")
    if exe is None:
        raise CheckFailed("git not found.")
    code, out, err = run([exe, "--no-optional-locks", *args], cwd=MAIN_DIR, timeout=120)
    if code != 0:
        raise CheckFailed(f"git {args[0]} failed: {first_line(err)}")
    return out


def plan_copy(inputs: dict, result: dict) -> dict:
    """Everything Create needs, computed read-only from the main folder."""
    top = Path(git("rev-parse", "--show-toplevel").strip()).resolve()
    if os.path.normcase(str(top)) != os.path.normcase(str(MAIN_DIR)):
        raise CheckFailed(f"The installer is not in the git root folder ({top}).")
    branch = git("rev-parse", "--abbrev-ref", "HEAD").strip()
    head = git("rev-parse", "HEAD").strip()
    listed = core.parse_z_list(git("ls-files", "-c", "-o", "--exclude-standard", "-z"))
    kept, excluded, creds = core.files_to_copy(MAIN_DIR, listed)
    if INSTALL_RECORD in kept:
        kept.remove(INSTALL_RECORD)
        excluded.append((INSTALL_RECORD, "replaced by this install's record"))
    changed_all = core.parse_porcelain_z(git("status", "--porcelain", "-z", "-uall"))
    kept_set = set(kept)
    changed = sorted(p for p in changed_all if p in kept_set)
    pid = result["project_id"]
    target: Path = result["target"]
    record = core.render_install_record(
        lab=inputs["lab"], project_id=pid, copy_folder=str(target), source_folder=str(MAIN_DIR),
        source_branch=branch, source_head=head, changed_paths=changed, excluded=excluded,
        versions=result["versions"], key_file_path=str(Path(inputs["key"]).resolve()),
    )
    return {
        "target": target, "kept": kept, "creds": creds,
        "extra": {
            ".env": result["env_text"],
            ".firebaserc": core.render_firebaserc(pid),
            INSTALL_RECORD: record,
        },
    }


# ================================================= Phase 98B2a: Install
def secret_cli_env() -> dict:
    """cli_env() plus the debug log sent to the null device (DEBUG_LOG_SINK)."""
    env = cli_env()
    env.pop("DEBUG", None)  # DEBUG makes the CLI keep its log file
    env["FIREBASE_DEBUG_PATH"] = DEBUG_LOG_SINK
    return env


def firebase_secret(work_dir: Path, *args: str, input_text: str | None = None, timeout: int = 180):
    """One Firebase CLI call of the Install section: JSON output, never a
    prompt, never a debug log file. Run in a temporary folder."""
    fb = tool_path("firebase")
    if fb is None:
        raise CheckFailed("Firebase CLI not found.")
    return run([fb, *args, "--non-interactive", "--json"], cwd=work_dir, env=secret_cli_env(),
               timeout=timeout, input_text=input_text)


def read_secret_state(work_dir: Path, pid: str) -> tuple[bool, str]:
    """(present, detail). Lists version numbers and states only, never the value."""
    _code, out, _err = firebase_secret(work_dir, "functions:secrets:get", core.SECRET_NAME, "--project", pid)
    return core.secret_state(out, pid)


def set_secret(work_dir: Path, pid: str, password: str) -> None:
    """Store the App Password as a new version of GMAIL_APP_PASSWORD. The value
    goes to the CLI on stdin only (--data-file -: firebase-tools reads fd 0
    when stdin is not a terminal; lib/utils.js readSecretValue)."""
    code, out, _err = firebase_secret(
        work_dir, "functions:secrets:set", core.SECRET_NAME, "--project", pid, "--data-file", "-",
        input_text=password)
    try:
        core.parse_cli_json(out)
    except core.InstallerError as exc:
        raise CheckFailed(core.scrub_secret(str(exc), password)) from None
    if code != 0:
        raise CheckFailed(f"firebase functions:secrets:set failed (exit {code}).")


def run_seed(key: str, pid: str, seed_input: dict, write: bool):
    """One run of seedLab.ts. Inputs go on stdin (no secrets among them)."""
    npx = tool_path("npx")
    if npx is None:
        raise CheckFailed("npx not found.")
    env = dict(os.environ)
    env.pop("GOOGLE_CLOUD_PROJECT", None)
    env.pop("GCLOUD_PROJECT", None)
    env["GOOGLE_APPLICATION_CREDENTIALS"] = str(Path(key).resolve())  # path only
    args = [npx, "tsx", SEED_HELPER, "--project", pid] + (["--write"] if write else [])
    return run(args, cwd=MAIN_DIR, env=env, timeout=300, input_text=json.dumps(seed_input))


def send_test_email(sender: str, password: str, system_name: str, to: str) -> None:
    """ONE plain-text test e-mail through Gmail (owner ruling R6). Errors are
    reported without the password."""
    msg = EmailMessage()
    msg["From"] = Address(display_name=system_name, addr_spec=sender)
    msg["To"] = to
    msg["Subject"] = f"{system_name} - LIMS installer test e-mail"
    msg.set_content(
        "This is the one test e-mail sent by the LIMS installer.\n\n"
        f"It was sent from {sender} to the first administrator ({to}) to check the Gmail "
        "App Password before the installer stores it for the LIMS.\n\n"
        "If you received it, the sender address works. No reply is needed.\n"
    )
    try:
        with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, timeout=30, context=ssl.create_default_context()) as smtp:
            smtp.login(sender, password)
            smtp.send_message(msg)
    except smtplib.SMTPAuthenticationError:
        raise CheckFailed(
            "Gmail did not accept the sender address and App Password. Check both (an App Password "
            "is made in the sender's Google Account > Security > App passwords). Nothing was stored."
        ) from None
    except (smtplib.SMTPException, OSError) as exc:
        detail = core.scrub_secret(f"{type(exc).__name__}: {exc}", password)
        raise CheckFailed(f"The test e-mail could not be sent ({detail}). Nothing was stored.") from None


INSTALL_FIELDS = (
    # (field name, label, default) - field names are seedLab.ts input names
    ("companyName", "Company name", ""),
    ("companyAbbreviation", "Company abbreviation", ""),
    ("systemName", "System name", ""),
    ("senderEmail", "Sender Gmail address", ""),
    ("adminEmail", "Admin e-mail", ""),
    ("adminFirstName", "Admin first name", ""),
    ("adminLastName", "Admin last name", ""),
    ("jobOrgPrefix", "Job organization prefix", ""),
    ("jobTypePrefix", "Job type prefix", "CAL"),
    ("jobStartNumber", "Job starting number", "1"),
)


class InstallChecker:
    """Check install: read-only checks, one line each, stop at the first FAIL.

    Holds no password: only whether the App Password field is filled.
    """

    def __init__(self, inputs: dict, report):
        self.inputs = inputs
        self.report = report  # report(status, title, detail)
        self.work_dir = Path(tempfile.mkdtemp(prefix="lims-install-"))
        self.result: dict = {}

    def step(self, title: str, fn) -> bool:
        return Checker.step(self, title, fn)  # same PASS/FAIL reporting

    # 1
    def lab_folder(self):
        pid = core.read_lab_folder(self.inputs["lab"], MAIN_DIR)
        if self.inputs["key"].strip() == "":
            raise core.InstallerError("Choose the service-account key file of this lab's project.")
        key_pid = core.validate_project_id_format(core.read_key_file(self.inputs["key"]))
        if key_pid != pid:
            raise core.InstallerError(
                f'The key file is for project "{key_pid}", but the lab folder is for "{pid}".')
        self.result["project_id"] = pid
        self.result["lab"] = Path(self.inputs["lab"]).resolve()
        return f"{self.result['lab']} - project {pid}"

    # 2
    def input_values(self):
        seed, problems = core.seed_input_from_fields(self.inputs["fields"])
        if problems:
            raise core.InstallerError(" ".join(problems))
        self.result["seed"] = seed
        return "all fields valid (the lab data helper checks them again in step 6)"

    # 3
    def cli(self):
        checker = Checker("", "", self.inputs["key"], self.report)
        checker.result["project_id"] = self.result["project_id"]
        try:
            return checker.tools()
        finally:
            try:
                checker.work_dir.rmdir()
            except OSError:
                pass

    # 4
    def state(self):
        state = core.read_install_state(self.result["lab"], self.result["project_id"])
        self.result["state"] = state
        if state is not None and state["firstWriteAt"]:
            done = [k for k, v in state["steps"].items() if v]
            return (f"resuming - first write at {state['firstWriteAt']}; "
                    f"steps done: {', '.join(done) or 'none'}. The empty-project check is skipped.")
        checker = Checker("", "", self.inputs["key"], self.report)
        checker.result["project_id"] = self.result["project_id"]
        try:
            return "no install yet - " + checker.project_empty()
        finally:
            try:
                checker.work_dir.rmdir()
            except OSError:
                pass

    # 5
    def secret(self):
        present, detail = read_secret_state(self.work_dir, self.result["project_id"])
        self.result["secret_present"] = present
        state = self.result.get("state")
        if present and not (state and state["steps"]["secret"]):
            return f"{detail} - already present - will be left unchanged"
        if present:
            return f"{detail} - set earlier by this installer"
        return f"{detail} - Install will send one test e-mail, then store the App Password"

    # 6
    def plan(self):
        code, out, err = run_seed(self.inputs["key"], self.result["project_id"], self.result["seed"], write=False)
        ok, reason, items = core.judge_seed(code, out, err, self.result["project_id"])
        if not ok:
            raise CheckFailed(reason)
        self.result["items"] = items
        return reason

    # 7
    def password(self):
        if self.result["secret_present"]:
            return "not needed (the secret is present); the field is ignored"
        if not self.inputs["password_given"]:
            raise core.InstallerError("Type the sender's Gmail App Password (the secret is not set yet).")
        return "filled in (it is used only by Install, and never shown or saved)"

    def run_all(self) -> bool:
        steps = [
            ("1. Lab folder and key file", self.lab_folder),
            ("2. Input values", self.input_values),
            ("3. Node, npm, Firebase CLI, login, project access", self.cli),
            ("4. Install state", self.state),
            ("5. Gmail secret GMAIL_APP_PASSWORD (the Firebase CLI turns on the Secret Manager API "
             "if it is off)", self.secret),
            ("6. Lab data plan (nothing written)", self.plan),
            ("7. Gmail App Password field", self.password),
        ]
        try:
            for title, fn in steps:
                if not self.step(title, fn):
                    return False
            return True
        finally:
            try:
                self.work_dir.rmdir()
            except OSError:
                pass


def install_plan_text(inputs: dict, result: dict) -> str:
    """The confirmation text: exactly what Install will write."""
    pid = result["project_id"]
    state = result.get("state")
    lines = [f"Install into project {pid} (lab folder {result['lab']}):", ""]
    if not (state and state["firstWriteAt"]):
        lines.append(f"- {core.STATE_FILE} in the lab folder (install progress; never a password)")
    if not result["secret_present"]:
        seed = result["seed"]
        lines.append(f"- ONE test e-mail from {seed['senderEmail']} to {seed['adminEmail']}")
        lines.append(f"- then, only if it was sent: the secret {core.SECRET_NAME} (one new version)")
    missing = [i["item"] for i in result["items"] if i["status"] == "missing"]
    if missing:
        lines.append("- created (never overwritten): " + ", ".join(missing))
    else:
        lines.append("- lab data: all items already present - nothing written")
    lines.append(f"- a section '{core.INSTALL_SECTION_TITLE[3:]}' at the end of {INSTALL_RECORD} "
                 "(if not there yet)")
    lines += ["", "Nothing is written to the main folder. No deploy. Continue?"]
    return "\n".join(lines)


def run_install(inputs: dict, result: dict, password: str | None, report) -> bool:
    """Install steps a-e, each one PASS/FAIL line; stops at the first FAIL.
    `password` lives only in this call (and the Entry widget)."""
    pid = result["project_id"]
    lab: Path = result["lab"]
    seed = result["seed"]
    work_dir = Path(tempfile.mkdtemp(prefix="lims-install-"))
    state_box = {"state": None}

    def save(state: dict) -> None:
        if state != state_box["state"]:
            core.write_install_state(lab, state)
            state_box["state"] = state

    def step(title, fn) -> bool:
        try:
            detail = fn()
        except (core.InstallerError, CheckFailed) as exc:
            report("FAIL", title, core.scrub_secret(str(exc), password))
            return False
        except Exception as exc:  # noqa: BLE001 - shown to the owner, password removed
            report("FAIL", title, core.scrub_secret(f"Unexpected error: {type(exc).__name__}: {exc}", password))
            return False
        report("PASS", title, detail or "")
        return True

    def a_state():
        # cheap re-checks: nothing changed since Check install
        if core.read_lab_folder(lab, MAIN_DIR) != pid:
            raise core.InstallerError("The lab folder changed since Check install - press Check install again.")
        if core.read_key_file(inputs["key"]) != pid:
            raise core.InstallerError("The key file changed since Check install - press Check install again.")
        state = core.read_install_state(lab, pid)
        state_box["state"] = state
        if state is not None and state["firstWriteAt"]:
            return f"already recorded - first write at {state['firstWriteAt']}"
        state = core.merge_install_state(state or core.new_install_state(pid), first_write_at=core.now_iso())
        save(state)
        return f"{core.STATE_FILE} written - first write at {state['firstWriteAt']}"

    secret_box = {"present": None}

    def b_email():
        present, detail = read_secret_state(work_dir, pid)
        secret_box["present"] = present
        if present:
            return f"skipped - {detail}"
        if not password:
            raise core.InstallerError("Type the sender's Gmail App Password (the secret is not set yet).")
        send_test_email(seed["senderEmail"], password, seed["systemName"], seed["adminEmail"])
        save(core.merge_install_state(state_box["state"], step="emailTest", at=core.now_iso()))
        return f"sent from {seed['senderEmail']} to {seed['adminEmail']} - check that inbox"

    def c_secret():
        if secret_box["present"]:
            done = state_box["state"]["steps"]["secret"]
            return ("already done - set by this installer at " + done) if done else \
                "already present - left unchanged (no new version)"
        set_secret(work_dir, pid, password)
        present, detail = read_secret_state(work_dir, pid)
        if not present:
            raise CheckFailed(f"The secret was set, but the check after it says: {detail}")
        save(core.merge_install_state(state_box["state"], step="secret", at=core.now_iso()))
        return f"set - {detail} (value not shown or recorded)"

    items_box = {"items": []}

    def d_data():
        code, out, err = run_seed(inputs["key"], pid, seed, write=True)
        ok, reason, items = core.judge_seed(code, out, err, pid)
        items_box["items"] = items
        if not ok:
            raise CheckFailed(reason)
        save(core.merge_install_state(state_box["state"], step="data", at=core.now_iso()))
        written = [i["item"] for i in items if i["detail"] == "written now"]
        return ("written: " + ", ".join(written)) if written else "already done - every item already present"

    def e_record():
        record = lab / INSTALL_RECORD
        if core.install_section_present(record.read_text(encoding="utf-8")):
            return f"already done - {INSTALL_RECORD} has the Install section"
        state = state_box["state"]
        text = core.render_install_section(
            project_id=pid, company_name=seed["companyName"], company_abbreviation=seed["companyAbbreviation"],
            sender_email=seed["senderEmail"], system_name=seed["systemName"], admin_email=seed["adminEmail"],
            job_org_prefix=seed["jobOrgPrefix"], job_type_prefix=seed["jobTypePrefix"],
            job_start=seed["jobStartNumber"], yearly_reset=seed["yearlyReset"], items=items_box["items"],
            secret_set_now=bool(state and state["steps"]["secret"]))
        core.append_text_lf(record, text)
        return f"section added to {record}"

    steps = [
        ("a) Install state file", a_state),
        ("b) Test e-mail", b_email),
        ("c) Gmail secret", c_secret),
        ("d) Lab data (roles, company, Job numbers, e-mail settings, first admin)", d_data),
        ("e) Install record", e_record),
    ]
    try:
        for title, fn in steps:
            if not step(title, fn):
                return False
        return True
    finally:
        try:
            work_dir.rmdir()
        except OSError:
            pass


# ========================================= Phase 98B2b: Update & Deploy
# The two scripts the hosting predeploy runs in a lab folder without .git.
DEPLOY_SCRIPTS = ("scripts/writePlatformValidationReport.ts", "scripts/platformValidationSource.ts")
TAIL_LINES = 30
SHOW_LIST_MAX = 40
_ANSI_RE = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")


def source_listing() -> dict:
    """Read only: the main folder's branch, HEAD, git-listed files and the
    files that are not committed at HEAD (the same git calls as plan_copy)."""
    top = Path(git("rev-parse", "--show-toplevel").strip()).resolve()
    if os.path.normcase(str(top)) != os.path.normcase(str(MAIN_DIR)):
        raise CheckFailed(f"The installer is not in the git root folder ({top}).")
    return {
        "branch": git("rev-parse", "--abbrev-ref", "HEAD").strip(),
        "head": git("rev-parse", "HEAD").strip(),
        "listed": core.parse_z_list(git("ls-files", "-c", "-o", "--exclude-standard", "-z")),
        "changed_all": core.parse_porcelain_z(git("status", "--porcelain", "-z", "-uall")),
    }


def check_update(lab_text: str) -> dict:
    """Check update: read only. The lab folder must be one made by Create lab
    folder (read_lab_folder refuses the main folder and the production project)."""
    pid = core.read_lab_folder(lab_text, MAIN_DIR)
    lab = Path(lab_text).resolve()
    src = source_listing()
    plan = core.plan_update(MAIN_DIR, lab, src["listed"])
    program = set(plan["program"])
    uncommitted = sorted(p for p in src["changed_all"] if p in program)
    return {"lab": lab, "project_id": pid, "branch": src["branch"], "head": src["head"],
            "plan": plan, "uncommitted": uncommitted}


def _show_list(items, limit: int = SHOW_LIST_MAX) -> list[str]:
    items = list(items)
    lines = [f"    {p}" for p in items[:limit]]
    if len(items) > limit:
        lines.append(f"    ... and {len(items) - limit} more")
    return lines


def update_summary(info: dict) -> list[str]:
    plan = info["plan"]
    lines = [
        f"Source: {MAIN_DIR} - branch {info['branch']}, HEAD {info['head'][:12]}",
        f"New files to write: {len(plan['new'])}",
        f"Changed files to write: {len(plan['changed'])}",
        f"Unchanged files: {plan['unchanged']}",
        f"Never written (the lab's own files, npm / build output): {len(plan['protected'])} listed in the "
        f"source, {len(plan['lab_own'])} in the lab folder",
        f"Files only in the lab folder (listed here, never deleted): {len(plan['lab_only'])}",
    ]
    lines += _show_list(plan["lab_only"])
    if plan["credentials"]:
        lines.append("Not copied (look like key files): " + ", ".join(plan["credentials"]))
    return lines


def update_question(info: dict) -> str:
    plan = info["plan"]
    return "\n".join([
        f"Update the program in {info['lab']} (project {info['project_id']})",
        "",
        f"- {len(plan['new'])} new and {len(plan['changed'])} changed files are copied from {MAIN_DIR}",
        f"- {len(plan['lab_only'])} files only in the lab folder stay as they are (nothing is deleted)",
        f"- never written: .env*, .firebaserc, {core.STATE_FILE}, {core.DEPLOY_STATE_FILE}, docs/validation-reports, "
        "node_modules, dist, functions/lib",
        f"- then a section '{core.UPDATE_SECTION_TITLE[3:]}' is added at the end of {INSTALL_RECORD}",
        "",
        "After the update every deploy step is pending again. Nothing is deployed now. Continue?",
    ])


def run_update(info: dict, report) -> bool:
    """Update program files: write, then append the record section. One
    PASS/FAIL line per step; stops at the first FAIL."""
    lab: Path = info["lab"]
    pid = info["project_id"]
    box: dict = {}

    def a_recheck():
        if core.read_lab_folder(lab, MAIN_DIR) != pid:
            raise core.InstallerError("The lab folder changed since Check update - press Check update again.")
        again = check_update(str(lab))
        if (again["plan"]["new"], again["plan"]["changed"], again["head"]) != (
                info["plan"]["new"], info["plan"]["changed"], info["head"]):
            raise core.InstallerError("The files changed since Check update - press Check update again.")
        box["info"] = again
        return f"{len(again['plan']['new'])} new, {len(again['plan']['changed'])} changed - same as Check update"

    def b_write():
        written = core.apply_update(MAIN_DIR, lab, box["info"]["plan"])
        box["written"] = written
        return f"{len(written)} file(s) written into {lab} (nothing deleted)"

    def c_record():
        now = box["info"]
        plan = now["plan"]
        new_set = set(plan["new"])
        text = core.render_update_section(
            source_folder=str(MAIN_DIR), source_branch=now["branch"], source_head=now["head"],
            written_new=[p for p in box["written"] if p in new_set],
            written_changed=[p for p in box["written"] if p not in new_set],
            unchanged=plan["unchanged"], uncommitted=now["uncommitted"], lab_only=plan["lab_only"])
        core.append_text_lf(lab / INSTALL_RECORD, text)
        return (f"section '{core.UPDATE_SECTION_TITLE[3:]}' added to {lab / INSTALL_RECORD} "
                f"(Source HEAD {now['head'][:12]}); every deploy step is pending again")

    for title, fn in (("a) Re-check the plan", a_recheck), ("b) Write program files", b_write),
                      ("c) Install record", c_record)):
        try:
            detail = fn()
        except (core.InstallerError, CheckFailed) as exc:
            report("FAIL", title, str(exc))
            return False
        except Exception as exc:  # noqa: BLE001 - shown to the owner
            report("FAIL", title, f"Unexpected error: {type(exc).__name__}: {exc}")
            return False
        report("PASS", title, detail)
    return True


def run_cli(args: list[str], cwd: Path, timeout: int, extra_env: dict | None = None) -> tuple[int, str]:
    """One npm / Firebase CLI call of Check deploy / Deploy: env =
    secret_cli_env() (no CLI_ENV_DROP variables, no DEBUG, debug log to the
    null device). Returns (exit code, stdout + stderr without colour codes)."""
    exe = tool_path(args[0])
    if exe is None:
        raise CheckFailed(f"{args[0]} not found on this PC.")
    env = secret_cli_env()
    env.update(extra_env or {})
    code, out, err = run([exe, *args[1:]], cwd=cwd, env=env, timeout=timeout)
    return code, _ANSI_RE.sub("", out + (("\n" + err) if err else ""))


def tail(text: str, n: int = TAIL_LINES) -> str:
    lines = [ln for ln in text.splitlines() if ln.strip()]
    return "\n".join(lines[-n:]) or "(no output)"


def probe_door(pid: str) -> tuple[int, str]:
    """Unsigned POST {"data":{}} to pingFunctions (30 s). (status, body)."""
    import urllib.error
    import urllib.request
    url = core.door_url(pid)
    req = urllib.request.Request(url, data=b'{"data":{}}', method="POST",
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.status, resp.read(4096).decode("utf-8", "replace")
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read(4096).decode("utf-8", "replace")
    except (urllib.error.URLError, OSError) as exc:
        raise CheckFailed(f"The door probe could not reach {url}: {exc}") from None


class DeployChecker:
    """Check deploy: read only (apart from APIs the Firebase CLI turns on),
    one line each, stop at the first FAIL."""

    def __init__(self, inputs: dict, report):
        self.inputs = inputs  # {"lab", "key"}
        self.report = report
        self.work_dir = Path(tempfile.mkdtemp(prefix="lims-deploy-"))
        self.result: dict = {}

    def step(self, title: str, fn) -> bool:
        return Checker.step(self, title, fn)

    # 1
    def lab_folder(self):
        pid = core.read_lab_folder(self.inputs["lab"], MAIN_DIR)  # refuses REFUSED_PROJECT and the main folder
        if self.inputs["key"].strip() == "":
            raise core.InstallerError("Choose the service-account key file of this lab's project.")
        key_pid = core.validate_project_id_format(core.read_key_file(self.inputs["key"]))
        if key_pid != pid:
            raise core.InstallerError(f'The key file is for project "{key_pid}", but the lab folder is for "{pid}".')
        self.result["project_id"] = pid
        self.result["lab"] = Path(self.inputs["lab"]).resolve()
        return f"{self.result['lab']} - project {pid}"

    # 2
    def install_done(self):
        pid, lab = self.result["project_id"], self.result["lab"]
        state = core.read_install_state(lab, pid)
        if not (state and state["steps"]["data"]):
            raise core.InstallerError("Install is not finished in this lab folder (no lab data recorded in "
                                      f"{core.STATE_FILE}) - use the Install tab first.")
        present, detail = read_secret_state(self.work_dir, pid)
        if not present:
            raise CheckFailed(f"{detail} - the functions need it; use the Install tab first.")
        return f"lab data recorded at {state['steps']['data']}; {detail}"

    # 3
    def cli(self):
        checker = Checker("", "", self.inputs["key"], self.report)
        checker.result["project_id"] = self.result["project_id"]
        try:
            detail = checker.tools()
        finally:
            try:
                checker.work_dir.rmdir()
            except OSError:
                pass
        pid = self.result["project_id"]
        from_list = core.project_number_from_projects(checker.result.get("projects"), pid)
        env = core.read_env_file(self.result["lab"] / ".env")
        from_app = core.project_number_from_app_id(env.get("VITE_FIREBASE_APP_ID", ""))
        if from_list and from_app and from_list != from_app:
            raise CheckFailed(f"Project number {from_list} (projects:list) differs from {from_app} "
                              "(the lab .env Web app id) - inspect the lab .env.")
        number = from_list or from_app
        if not number:
            raise CheckFailed("The project number could not be read (projects:list, lab .env Web app id).")
        self.result["project_number"] = number
        self.result["service_account"] = core.default_compute_service_account(number)
        source = "projects:list" + (" = lab .env Web app id" if from_app == number else "")
        return f"{detail} · project number {number} ({source})"

    # 4
    def scripts(self):
        different = []
        for rel in DEPLOY_SCRIPTS:
            lab_file = self.result["lab"] / rel
            if not lab_file.is_file() or not core.files_equal(MAIN_DIR / rel, lab_file):
                different.append(rel)
        if different:
            raise core.InstallerError("Not the same as the main folder: " + ", ".join(different)
                                      + " - run Update program files first.")
        return "both report scripts are the same as in the main folder"

    # 5
    def stamp(self):
        self.result["stamp"] = core.read_program_stamp(self.result["lab"])
        return f"program stamp {self.result['stamp']}"

    # 6
    def storage(self):
        pid = self.result["project_id"]
        code, out = run_cli(core.storage_dry_run_command(pid), self.result["lab"], 300)
        if code == 0 and "Dry run complete" in out:
            return "default bucket found and storage.rules compiled (firebase deploy --only storage --dry-run)"
        if "has not been set up on project" in out:
            raise CheckFailed(core.storage_console_steps(pid))
        raise CheckFailed(f"storage dry run failed (exit {code}):\n{tail(out, 10)}")

    # 7
    def hosting_site(self):
        pid = self.result["project_id"]
        code, out = run_cli(core.hosting_sites_command(pid), self.work_dir, 180)
        try:
            result = core.parse_cli_json(out)
        except core.InstallerError as exc:
            raise CheckFailed(f"{exc} (exit {code})") from None
        if not core.has_default_hosting_site(result):
            raise CheckFailed(core.hosting_console_steps(pid))
        return f"default site found - the site will be https://{pid}.web.app"

    # 8
    def deploy_state(self):
        pid, lab = self.result["project_id"], self.result["lab"]
        existing = core.read_deploy_state(lab, pid)
        state, how = core.reconcile_deploy_state(existing, pid, self.result["stamp"])
        self.result["deploy_how"] = how
        self.result["pending"] = core.pending_steps(state)
        done = [s for s in core.DEPLOY_STEPS if s not in self.result["pending"]]
        head = {"new": "no deploy yet", "same": "same program as the last deploy",
                "reset": "the program changed since the last deploy - every step is pending again"}[how]
        return (f"{head}; done: {', '.join(done) or 'none'}; pending: "
                f"{', '.join(self.result['pending']) or 'none (Deploy will only print the steps below)'}")

    def run_all(self) -> bool:
        steps = [
            ("1. Lab folder and key file (same project, never the production project)", self.lab_folder),
            ("2. Install done and Gmail secret present", self.install_done),
            ("3. Node, npm, Firebase CLI, login, project access", self.cli),
            ("4. Report scripts in the lab folder = main folder", self.scripts),
            ("5. Program stamp from the lab's install record", self.stamp),
            ("6. Storage set up (dry run; the CLI may turn on APIs)", self.storage),
            ("7. Hosting default site", self.hosting_site),
            ("8. Deploy state", self.deploy_state),
        ]
        try:
            for title, fn in steps:
                if not self.step(title, fn):
                    return False
            return True
        finally:
            try:
                self.work_dir.rmdir()
            except OSError:
                pass


def deploy_question(result: dict) -> str:
    pid = result["project_id"]
    pending = result["pending"]
    lines = [f"Deploy the lab folder {result['lab']} to Firebase project {pid}.", ""]
    if pending:
        lines.append("Steps to run, in this order (each one is recorded when it succeeds):")
        lines += [f"  - {s}: {core.DEPLOY_STEP_TITLES[s]}" for s in pending]
    else:
        lines.append("Every step is already done - nothing will run.")
    if "functions" in pending:
        lines += ["", "If the CLI's first functions deploy asks for a container-image cleanup policy, the "
                      f"installer answers with the CLI's default (delete images older than {core.CLEANUP_POLICY_DAYS} "
                      "day) and deploys the functions once more."]
    lines += ["", "npm ci can take several minutes; hosting runs the whole test suite first (up to an hour).",
              "Continue?"]
    return "\n".join(lines)


def run_deploy(inputs: dict, result: dict, report) -> bool:
    """Deploy: only the pending steps, in order; each success is recorded in
    deploy-state.json; stops at the first failure (nothing recorded for it).
    Always ends with the Token Creator steps and the site URL."""
    pid: str = core.validate_project_id_format(result["project_id"])
    lab: Path = result["lab"]
    ok = True
    try:
        if core.read_lab_folder(lab, MAIN_DIR) != pid or core.read_key_file(inputs["key"]) != pid:
            raise core.InstallerError("The lab folder or key file changed since Check deploy - press Check deploy again.")
        stamp = core.read_program_stamp(lab)
        if stamp != result["stamp"]:
            raise core.InstallerError("The program in the lab folder changed since Check deploy - press Check deploy again.")
        state, how = core.reconcile_deploy_state(core.read_deploy_state(lab, pid), pid, stamp)
        if how == "reset":
            report("INFO", f"The program changed since the last deploy ({stamp}): every step is pending again.", "")
        if how != "same":
            core.write_deploy_state(lab, state)
    except (core.InstallerError, CheckFailed) as exc:
        report("FAIL", "Deploy", str(exc))
        return False

    def cli_step(step: str) -> str:
        cmd = core.deploy_command(step, pid)
        cwd = lab / cmd["cwd"] if cmd["cwd"] else lab
        code, out = run_cli(cmd["args"], cwd, cmd["timeout"], cmd["env"])
        if code != 0 and step == "functions" and core.CLEANUP_POLICY_MARK in out:
            report("INFO", "  functions deployed; the CLI asks for a container-image cleanup policy - setting the "
                           f"CLI's default ({core.CLEANUP_POLICY_DAYS} day) and deploying the functions once more", "")
            c2, o2 = run_cli(core.cleanup_policy_command(pid), lab, 600)
            if c2 != 0:
                raise CheckFailed(f"functions:artifacts:setpolicy failed (exit {c2}). Last lines:\n{tail(o2)}")
            code, out = run_cli(cmd["args"], cwd, cmd["timeout"], cmd["env"])
        if code != 0:
            raise CheckFailed(f"exit {code}. Last {TAIL_LINES} lines:\n{tail(out)}\n\n"
                              + core.deploy_failure_hint(step, pid, out))
        return "done - " + " ".join(cmd["args"]) + (f" (in {cmd['cwd']})" if cmd["cwd"] else "")

    def door_step() -> str:
        status, body = probe_door(pid)
        passed, text = core.door_verdict(status, body)
        if not passed:
            raise CheckFailed(text + ("\n" + core.door_closed_steps(pid) if status == 403 else ""))
        return text

    for n, step in enumerate(core.DEPLOY_STEPS, start=1):
        title = f"{n}. {step} - {core.DEPLOY_STEP_TITLES[step]}"
        done_at = state["steps"][step]
        if done_at:
            report("PASS", title, f"already done at {done_at}")
            continue
        report("INFO", f"running {step} (started {core.now_iso()[11:16]}) ...", "")
        try:
            detail = door_step() if step == "door" else cli_step(step)
        except (core.InstallerError, CheckFailed) as exc:
            report("FAIL", title, str(exc))
            ok = False
            break
        except Exception as exc:  # noqa: BLE001 - shown to the owner
            report("FAIL", title, f"Unexpected error: {type(exc).__name__}: {exc}")
            ok = False
            break
        state = core.mark_deploy_step(state, step, core.now_iso())
        core.write_deploy_state(lab, state)
        report("PASS", title, detail)

    report("INFO", core.token_creator_steps(pid, result["service_account"]), "")
    report("INFO", f"Site: https://{pid}.web.app", "")
    return ok


# ---------------------------------------------------------------- window
class InstallerWindow:
    def __init__(self, root: tk.Tk):
        self.root = root
        root.title("LIMS lab installer - create, install, update and deploy")
        root.minsize(860, 600)
        self.events: queue.Queue = queue.Queue()
        self.passed: dict | None = None  # {"inputs":..., "result":...} after all PASS
        self.busy = False

        self.lab = tk.StringVar()
        self.parent = tk.StringVar(value=str(MAIN_DIR.parent))
        self.key = tk.StringVar()

        outer = ttk.Frame(root, padding=12)
        outer.grid(sticky="nsew")
        root.columnconfigure(0, weight=1)
        root.rowconfigure(0, weight=1)
        outer.columnconfigure(0, weight=1)
        outer.rowconfigure(1, weight=1)
        ttk.Label(outer, text=f"Main folder (copied, never changed): {MAIN_DIR}").grid(
            row=0, column=0, sticky="w", pady=(0, 8))
        # Phase 98B2b layout: three tabs; the first two hold the earlier sections unchanged.
        self.tabs = ttk.Notebook(outer)
        self.tabs.grid(row=1, column=0, sticky="nsew")
        frm = ttk.Frame(self.tabs, padding=10)
        install_tab = ttk.Frame(self.tabs, padding=10)
        deploy_tab = ttk.Frame(self.tabs, padding=10)
        self.tabs.add(frm, text="Create lab folder")
        self.tabs.add(install_tab, text="Install")
        self.tabs.add(deploy_tab, text="Update & Deploy")
        frm.columnconfigure(1, weight=1)

        ttk.Label(frm, text="Lab short name").grid(row=1, column=0, sticky="w")
        ttk.Entry(frm, textvariable=self.lab, width=30).grid(row=1, column=1, sticky="w", pady=2)
        ttk.Label(frm, text="Parent folder").grid(row=2, column=0, sticky="w")
        ttk.Entry(frm, textvariable=self.parent).grid(row=2, column=1, sticky="ew", pady=2)
        ttk.Button(frm, text="Browse...", command=self.browse_parent).grid(row=2, column=2, padx=(6, 0))
        ttk.Label(frm, text="Service-account key file").grid(row=3, column=0, sticky="w")
        ttk.Entry(frm, textvariable=self.key).grid(row=3, column=1, sticky="ew", pady=2)
        ttk.Button(frm, text="Browse...", command=self.browse_key).grid(row=3, column=2, padx=(6, 0))

        buttons = ttk.Frame(frm)
        buttons.grid(row=4, column=0, columnspan=3, sticky="w", pady=10)
        self.check_btn = ttk.Button(buttons, text="Check", command=self.start_check)
        self.check_btn.pack(side="left")
        self.create_btn = ttk.Button(buttons, text="Create lab folder", command=self.start_create,
                                     state="disabled")
        self.create_btn.pack(side="left", padx=8)

        self.out = tk.Text(frm, height=6, wrap="word", state="disabled")
        self.out.grid(row=5, column=0, columnspan=3, sticky="nsew")
        frm.rowconfigure(5, weight=1)
        self.out.tag_configure("PASS", foreground="#11702a")
        self.out.tag_configure("FAIL", foreground="#b00020")
        self.out.tag_configure("INFO", foreground="#333333")

        for var in (self.lab, self.parent, self.key):
            var.trace_add("write", self.inputs_changed)
        self.say("INFO", "Fill in the three fields, then press Check. "
                         "Nothing is written anywhere until you press Create lab folder.")
        install_tab.columnconfigure(0, weight=1)
        install_tab.rowconfigure(0, weight=1)
        self.build_install_section(install_tab, row=0)
        self.build_deploy_section(deploy_tab)
        root.after(100, self.pump)

    # ======================================= Phase 98B2b: Update & Deploy
    def build_deploy_section(self, tab):
        self.upassed: dict | None = None  # check_update() result for the current lab folder
        self.dpassed: dict | None = None  # {"inputs":..., "result":...} after Check deploy passed
        tab.columnconfigure(1, weight=1)
        self.d_lab = tk.StringVar()
        self.d_key = tk.StringVar()
        ttk.Label(tab, text="Lab folder").grid(row=0, column=0, sticky="w")
        ttk.Entry(tab, textvariable=self.d_lab).grid(row=0, column=1, sticky="ew", pady=2)
        ttk.Button(tab, text="Browse...", command=lambda: self.browse_folder_into(self.d_lab)).grid(
            row=0, column=2, sticky="w", padx=(6, 0))
        ttk.Label(tab, text="Service-account key file").grid(row=1, column=0, sticky="w")
        ttk.Entry(tab, textvariable=self.d_key).grid(row=1, column=1, sticky="ew", pady=2)
        ttk.Button(tab, text="Browse...", command=lambda: self.browse_key_into(self.d_key)).grid(
            row=1, column=2, sticky="w", padx=(6, 0))
        ttk.Label(tab, text="(the key file is used by Check deploy only)").grid(row=2, column=1, sticky="w")

        buttons = ttk.Frame(tab)
        buttons.grid(row=3, column=0, columnspan=3, sticky="w", pady=8)
        self.ucheck_btn = ttk.Button(buttons, text="Check update", command=self.start_update_check)
        self.ucheck_btn.pack(side="left")
        self.update_btn = ttk.Button(buttons, text="Update program files", command=self.start_update,
                                     state="disabled")
        self.update_btn.pack(side="left", padx=(8, 24))
        self.dcheck_btn = ttk.Button(buttons, text="Check deploy", command=self.start_deploy_check)
        self.dcheck_btn.pack(side="left")
        self.deploy_btn = ttk.Button(buttons, text="Deploy", command=self.start_deploy, state="disabled")
        self.deploy_btn.pack(side="left", padx=8)

        self.dout = tk.Text(tab, height=18, wrap="word", state="disabled")
        self.dout.grid(row=4, column=0, columnspan=3, sticky="nsew")
        scroll = ttk.Scrollbar(tab, orient="vertical", command=self.dout.yview)
        scroll.grid(row=4, column=3, sticky="ns")
        self.dout.configure(yscrollcommand=scroll.set)
        tab.rowconfigure(4, weight=1)
        for tag, color in (("PASS", "#11702a"), ("FAIL", "#b00020"), ("INFO", "#333333")):
            self.dout.tag_configure(tag, foreground=color)
        self.d_lab.trace_add("write", self.deploy_inputs_changed)
        self.d_key.trace_add("write", self.deploy_inputs_changed)
        self.dsay("INFO", "1) Check update, then Update program files: copies the program from the main folder "
                          "into the lab folder (nothing is deleted). 2) Check deploy, then Deploy: step by step, "
                          "a finished step is not repeated. Nothing is written until you press Update program "
                          "files or Deploy.")

    def dsay(self, status: str, text: str):
        self.dout.configure(state="normal")
        self.dout.insert("end", f"{status:<5} {text}\n" if status != "INFO" else f"{text}\n", status)
        self.dout.see("end")
        self.dout.configure(state="disabled")

    def dclear(self):
        self.dout.configure(state="normal")
        self.dout.delete("1.0", "end")
        self.dout.configure(state="disabled")

    def deploy_inputs(self) -> dict:
        return {"lab": self.d_lab.get(), "key": self.d_key.get()}

    def deploy_inputs_changed(self, *_):
        if self.upassed is not None or self.dpassed is not None:
            self.dsay("INFO", "Inputs changed - press Check update / Check deploy again.")
        self.upassed = None
        self.dpassed = None
        self.update_btn.configure(state="disabled")
        self.deploy_btn.configure(state="disabled")

    def browse_folder_into(self, var: tk.StringVar):
        chosen = filedialog.askdirectory(initialdir=var.get() or str(MAIN_DIR.parent))
        if chosen:
            var.set(str(Path(chosen)))

    def browse_key_into(self, var: tk.StringVar):
        chosen = filedialog.askopenfilename(
            title="Service-account key file", filetypes=[("JSON key file", "*.json"), ("All files", "*.*")])
        if chosen:
            var.set(str(Path(chosen)))

    def _dline(self):
        return lambda s, t, d: self.events.put(("dline", (s, t, d)))

    # ---- Check update / Update program files
    def start_update_check(self):
        if self.busy:
            return
        self.upassed = None
        self.dclear()
        self.set_busy(True)
        lab_text = self.d_lab.get()
        self.dsay("INFO", "Check update (read only)...")

        def work():
            try:
                info = check_update(lab_text)
            except (core.InstallerError, CheckFailed) as exc:
                self.events.put(("ucheck_done", (False, lab_text, str(exc))))
                return
            except Exception as exc:  # noqa: BLE001 - shown to the owner
                self.events.put(("ucheck_done", (False, lab_text, f"Unexpected error: {exc!r}")))
                return
            self.events.put(("ucheck_done", (True, lab_text, info)))

        threading.Thread(target=work, daemon=True).start()

    def update_check_done(self, ok: bool, lab_text: str, payload):
        self.set_busy(False)
        if not ok:
            self.dsay("FAIL", f"Check update - {payload}")
            return
        info = payload
        self.dsay("PASS", f"Check update - {info['lab']} (project {info['project_id']})")
        for line in update_summary(info):
            self.dsay("INFO", "  " + line)
        if lab_text != self.d_lab.get():
            self.dsay("INFO", "The lab folder changed while checking - press Check update again.")
            return
        if not (info["plan"]["new"] or info["plan"]["changed"]):
            self.dsay("INFO", "Nothing to update: the lab folder already has this program. "
                              "The install record is not changed.")
            return
        self.upassed = info
        self.update_btn.configure(state="normal")
        self.dsay("INFO", "Press Update program files to write.")

    def start_update(self):
        info = self.upassed
        if self.busy or info is None or Path(self.d_lab.get()).resolve() != info["lab"]:
            self.update_btn.configure(state="disabled")
            self.upassed = None
            return
        if not messagebox.askyesno("Update program files", update_question(info), parent=self.root):
            return
        self.set_busy(True)
        self.dpassed = None
        self.dsay("INFO", "Updating...")

        def work():
            ok = run_update(info, self._dline())
            self.events.put(("update_done", (ok,)))

        threading.Thread(target=work, daemon=True).start()

    def update_done(self, ok: bool):
        self.set_busy(False)
        self.upassed = None
        self.update_btn.configure(state="disabled")
        if ok:
            self.dsay("PASS", "Update finished. Next: Check deploy.")
        else:
            self.dsay("INFO", "Update stopped at the first FAIL. Nothing was deleted; files already written stay "
                              "written. Press Check update, then Update program files again to continue.")

    # ---- Check deploy / Deploy
    def start_deploy_check(self):
        if self.busy:
            return
        self.dpassed = None
        self.dclear()
        self.set_busy(True)
        inputs = self.deploy_inputs()
        self.dsay("INFO", "Check deploy (read only; the Firebase steps can take a few minutes)...")

        def work():
            checker = DeployChecker(inputs, self._dline())
            ok = checker.run_all()
            self.events.put(("dcheck_done", (ok, inputs, checker.result)))

        threading.Thread(target=work, daemon=True).start()

    def deploy_check_done(self, ok: bool, inputs: dict, result: dict):
        self.set_busy(False)
        if not ok:
            self.dsay("INFO", "Stopped at the first FAIL. Fix it and press Check deploy again.")
            return
        if inputs != self.deploy_inputs():
            self.dsay("INFO", "Inputs changed while checking - press Check deploy again.")
            return
        self.dpassed = {"inputs": inputs, "result": result}
        self.deploy_btn.configure(state="normal")
        self.dsay("INFO", "All checks passed. Press Deploy to run the pending steps.")

    def start_deploy(self):
        if self.busy or self.dpassed is None or self.dpassed["inputs"] != self.deploy_inputs():
            self.deploy_btn.configure(state="disabled")
            self.dpassed = None
            return
        inputs, result = self.dpassed["inputs"], self.dpassed["result"]
        if not messagebox.askyesno("Deploy", deploy_question(result), parent=self.root):
            return
        self.set_busy(True)
        self.dsay("INFO", f"Deploying to {result['project_id']} - keep this window open.")

        def work():
            ok = run_deploy(inputs, result, self._dline())
            self.events.put(("deploy_done", (ok,)))

        threading.Thread(target=work, daemon=True).start()

    def deploy_done(self, ok: bool):
        self.set_busy(False)
        self.dpassed = None
        self.deploy_btn.configure(state="disabled")
        if ok:
            self.dsay("PASS", "Deploy finished. Set the Token Creator role as shown above, then sign in on the site.")
        else:
            self.dsay("INFO", "Deploy stopped at the first FAIL; that step was not recorded. Fix it, press Check "
                              "deploy, then Deploy again: finished steps are not repeated.")

    # ================================================ Phase 98B2a: Install
    def build_install_section(self, parent, row: int):
        self.ipassed: dict | None = None  # {"inputs":..., "result":...} after Check install passed
        box = ttk.LabelFrame(parent, text="Install into an existing lab folder", padding=8)
        box.grid(row=row, column=0, columnspan=3, sticky="nsew", pady=(12, 0))
        box.columnconfigure(1, weight=1)
        box.columnconfigure(3, weight=1)

        self.i_lab = tk.StringVar()
        self.i_key = tk.StringVar()
        ttk.Label(box, text="Lab folder").grid(row=0, column=0, sticky="w")
        ttk.Entry(box, textvariable=self.i_lab).grid(row=0, column=1, columnspan=2, sticky="ew", pady=2)
        ttk.Button(box, text="Browse...", command=self.browse_lab).grid(row=0, column=3, sticky="w", padx=(6, 0))
        ttk.Label(box, text="Service-account key file").grid(row=1, column=0, sticky="w")
        ttk.Entry(box, textvariable=self.i_key).grid(row=1, column=1, columnspan=2, sticky="ew", pady=2)
        ttk.Button(box, text="Browse...", command=self.browse_install_key).grid(
            row=1, column=3, sticky="w", padx=(6, 0))

        self.i_fields: dict[str, tk.StringVar] = {}
        for n, (name, label, default) in enumerate(INSTALL_FIELDS):
            r, c = 2 + n // 2, (n % 2) * 2
            var = tk.StringVar(value=default)
            self.i_fields[name] = var
            ttk.Label(box, text=label).grid(row=r, column=c, sticky="w", padx=(0 if c == 0 else 12, 4))
            ttk.Entry(box, textvariable=var, width=28).grid(row=r, column=c + 1, sticky="ew", pady=2)
        r = 2 + (len(INSTALL_FIELDS) + 1) // 2
        ttk.Label(box, text="Gmail App Password").grid(row=r, column=0, sticky="w")
        # No textvariable: the value stays in this widget and is read only by Install.
        self.pw_entry = ttk.Entry(box, show="*", width=28)
        self.pw_entry.grid(row=r, column=1, sticky="ew", pady=2)
        self.i_yearly = tk.BooleanVar(value=True)
        ttk.Checkbutton(box, text="Yearly reset of Job numbers", variable=self.i_yearly).grid(
            row=r, column=2, columnspan=2, sticky="w", padx=(12, 0))

        buttons = ttk.Frame(box)
        buttons.grid(row=r + 1, column=0, columnspan=4, sticky="w", pady=8)
        self.icheck_btn = ttk.Button(buttons, text="Check install", command=self.start_install_check)
        self.icheck_btn.pack(side="left")
        self.install_btn = ttk.Button(buttons, text="Install", command=self.start_install, state="disabled")
        self.install_btn.pack(side="left", padx=8)

        self.iout = tk.Text(box, height=8, wrap="word", state="disabled")
        self.iout.grid(row=r + 2, column=0, columnspan=4, sticky="nsew")
        box.rowconfigure(r + 2, weight=1)
        for tag, color in (("PASS", "#11702a"), ("FAIL", "#b00020"), ("INFO", "#333333")):
            self.iout.tag_configure(tag, foreground=color)

        for var in (self.i_lab, self.i_key, self.i_yearly, *self.i_fields.values()):
            var.trace_add("write", self.install_inputs_changed)
        self.isay("INFO", "Choose a lab folder made by 'Create lab folder', fill in the fields, then press "
                          "Check install. Nothing is written until you press Install.")

    def install_inputs(self) -> dict:
        fields = {name: var.get() for name, var in self.i_fields.items()}
        fields["yearlyReset"] = bool(self.i_yearly.get())
        return {
            "lab": self.i_lab.get(), "key": self.i_key.get(), "fields": fields,
            "password_given": self.pw_entry.get().strip() != "",  # never the value itself
        }

    def isay(self, status: str, text: str):
        self.iout.configure(state="normal")
        self.iout.insert("end", f"{status:<5} {text}\n" if status != "INFO" else f"{text}\n", status)
        self.iout.see("end")
        self.iout.configure(state="disabled")

    def iclear(self):
        self.iout.configure(state="normal")
        self.iout.delete("1.0", "end")
        self.iout.configure(state="disabled")

    def install_inputs_changed(self, *_):
        if self.ipassed is not None:
            self.isay("INFO", "Inputs changed - press Check install again.")
        self.ipassed = None
        self.install_btn.configure(state="disabled")

    def browse_lab(self):
        chosen = filedialog.askdirectory(initialdir=self.i_lab.get() or str(MAIN_DIR.parent))
        if chosen:
            self.i_lab.set(str(Path(chosen)))

    def browse_install_key(self):
        chosen = filedialog.askopenfilename(
            title="Service-account key file", filetypes=[("JSON key file", "*.json"), ("All files", "*.*")])
        if chosen:
            self.i_key.set(str(Path(chosen)))

    def start_install_check(self):
        if self.busy:
            return
        self.ipassed = None
        self.iclear()
        self.set_busy(True)
        inputs = self.install_inputs()
        self.isay("INFO", "Checking... (the Firebase steps can take a minute or two)")

        def work():
            checker = InstallChecker(inputs, lambda s, t, d: self.events.put(("iline", (s, t, d))))
            ok = checker.run_all()
            self.events.put(("icheck_done", (ok, inputs, checker.result)))

        threading.Thread(target=work, daemon=True).start()

    def install_check_done(self, ok: bool, inputs: dict, result: dict):
        self.set_busy(False)
        if not ok:
            self.isay("INFO", "Stopped at the first FAIL. Fix it and press Check install again.")
            return
        if inputs != self.install_inputs():
            self.isay("INFO", "Inputs changed while checking - press Check install again.")
            return
        self.ipassed = {"inputs": inputs, "result": result}
        self.install_btn.configure(state="normal")
        self.isay("INFO", "All checks passed. Press Install to write.")

    def start_install(self):
        if self.busy or self.ipassed is None or self.ipassed["inputs"] != self.install_inputs():
            self.install_btn.configure(state="disabled")
            if self.ipassed is not None:
                self.isay("INFO", "Inputs changed since Check install - press Check install again.")
            self.ipassed = None
            return
        inputs, result = self.ipassed["inputs"], self.ipassed["result"]
        if not messagebox.askyesno("Install", install_plan_text(inputs, result), parent=self.root):
            return
        password = None
        if not result["secret_present"]:
            try:
                password = core.normalize_app_password(self.pw_entry.get())
            except core.InstallerError as exc:
                self.isay("FAIL", f"Install - {exc}")
                return
        self.set_busy(True)
        self.isay("INFO", "Installing...")

        def work(pw=password):
            ok = run_install(inputs, result, pw, lambda s, t, d: self.events.put(("iline", (s, t, d))))
            pw = None  # noqa: F841 - drop the reference as soon as the steps are done
            self.events.put(("install_done", (ok,)))

        password = None
        threading.Thread(target=work, daemon=True).start()

    def install_done(self, ok: bool):
        self.set_busy(False)
        self.ipassed = None
        self.install_btn.configure(state="disabled")
        if ok:
            self.pw_entry.delete(0, "end")
            self.isay("PASS", "Install finished. Next: the Update & Deploy tab. Sign-in by e-mail code works "
                              "only after the deploy.")
        else:
            self.isay("INFO", "Install stopped at the first FAIL. Nothing after it was written. Fix it, "
                              "press Check install, then Install again: finished steps are not repeated.")

    # ---- helpers
    def inputs(self) -> dict:
        return {"lab": self.lab.get(), "parent": self.parent.get(), "key": self.key.get()}

    def say(self, status: str, text: str):
        self.out.configure(state="normal")
        self.out.insert("end", f"{status:<5} {text}\n" if status != "INFO" else f"{text}\n", status)
        self.out.see("end")
        self.out.configure(state="disabled")

    def clear(self):
        self.out.configure(state="normal")
        self.out.delete("1.0", "end")
        self.out.configure(state="disabled")

    def inputs_changed(self, *_):
        if self.passed is not None:
            self.say("INFO", "Inputs changed - press Check again.")
        self.passed = None
        self.create_btn.configure(state="disabled")

    def browse_parent(self):
        chosen = filedialog.askdirectory(initialdir=self.parent.get() or str(MAIN_DIR.parent))
        if chosen:
            self.parent.set(str(Path(chosen)))

    def browse_key(self):
        chosen = filedialog.askopenfilename(
            title="Service-account key file", filetypes=[("JSON key file", "*.json"), ("All files", "*.*")])
        if chosen:
            self.key.set(str(Path(chosen)))

    def pump(self):
        try:
            while True:
                kind, payload = self.events.get_nowait()
                if kind == "line":
                    status, title, detail = payload
                    self.say(status, f"{title}" + (f" - {detail}" if detail else ""))
                elif kind == "check_done":
                    self.check_done(*payload)
                elif kind == "create_done":
                    self.create_done(*payload)
                elif kind == "iline":
                    status, title, detail = payload
                    self.isay(status, f"{title}" + (f" - {detail}" if detail else ""))
                elif kind == "icheck_done":
                    self.install_check_done(*payload)
                elif kind == "install_done":
                    self.install_done(*payload)
                elif kind == "dline":
                    status, title, detail = payload
                    self.dsay(status, f"{title}" + (f" - {detail}" if detail else ""))
                elif kind == "ucheck_done":
                    self.update_check_done(*payload)
                elif kind == "update_done":
                    self.update_done(*payload)
                elif kind == "dcheck_done":
                    self.deploy_check_done(*payload)
                elif kind == "deploy_done":
                    self.deploy_done(*payload)
        except queue.Empty:
            pass
        self.root.after(100, self.pump)

    def set_busy(self, busy: bool):
        self.busy = busy
        self.check_btn.configure(state="disabled" if busy else "normal")
        self.icheck_btn.configure(state="disabled" if busy else "normal")
        self.ucheck_btn.configure(state="disabled" if busy else "normal")
        self.dcheck_btn.configure(state="disabled" if busy else "normal")
        if busy:
            self.create_btn.configure(state="disabled")
            self.install_btn.configure(state="disabled")
            self.update_btn.configure(state="disabled")
            self.deploy_btn.configure(state="disabled")
        else:  # the other section's button comes back if its check still holds
            if self.passed is not None:
                self.create_btn.configure(state="normal")
            if self.ipassed is not None:
                self.install_btn.configure(state="normal")
            if self.upassed is not None:
                self.update_btn.configure(state="normal")
            if self.dpassed is not None:
                self.deploy_btn.configure(state="normal")

    # ---- Check
    def start_check(self):
        if self.busy:
            return
        self.passed = None
        self.clear()
        self.set_busy(True)
        inputs = self.inputs()
        self.say("INFO", "Checking... (the Firebase steps can take up to a minute)")

        def work():
            checker = Checker(inputs["lab"], inputs["parent"], inputs["key"],
                              lambda s, t, d: self.events.put(("line", (s, t, d))))
            ok = checker.run_all()
            self.events.put(("check_done", (ok, inputs, checker.result)))

        threading.Thread(target=work, daemon=True).start()

    def check_done(self, ok: bool, inputs: dict, result: dict):
        self.set_busy(False)
        if not ok:
            self.say("INFO", "Stopped at the first FAIL. Fix it and press Check again.")
            return
        if inputs != self.inputs():
            self.say("INFO", "Inputs changed while checking - press Check again.")
            return
        self.passed = {"inputs": inputs, "result": result}
        self.create_btn.configure(state="normal")
        self.say("INFO", f"All checks passed. Create lab folder will make {result['target']}")

    # ---- Create
    def start_create(self):
        if self.busy or self.passed is None or self.passed["inputs"] != self.inputs():
            self.create_btn.configure(state="disabled")
            return
        inputs, result = self.passed["inputs"], self.passed["result"]
        try:
            # re-check the cheap local rules: nothing changed since Check
            if core.read_key_file(inputs["key"]) != result["project_id"]:
                raise core.InstallerError("The key file changed since Check - press Check again.")
            core.refuse_project(result["project_id"])
            core.target_folder(MAIN_DIR, inputs["parent"], inputs["lab"])
            plan = plan_copy(inputs, result)
        except (core.InstallerError, CheckFailed) as exc:
            self.say("FAIL", f"Create - {exc}")
            self.passed = None
            self.create_btn.configure(state="disabled")
            return
        question = (
            f"Create {plan['target']}\n\n"
            f"{len(plan['kept'])} files will be copied from {MAIN_DIR},\n"
            f"then .env, .firebaserc and {INSTALL_RECORD} are written inside the copy\n"
            f"for Firebase project {result['project_id']}.\n\n"
            "Nothing is written to the main folder or to Firebase. Continue?"
        )
        if not messagebox.askyesno("Create lab folder", question, parent=self.root):
            return
        self.set_busy(True)
        self.say("INFO", f"Copying {len(plan['kept'])} files...")

        def work():
            try:
                target = core.copy_tree(MAIN_DIR, plan["target"], plan["kept"], plan["extra"])
                self.events.put(("create_done", (True, str(target), plan["creds"])))
            except core.InstallerError as exc:
                self.events.put(("create_done", (False, str(exc), plan["creds"])))

        threading.Thread(target=work, daemon=True).start()

    def create_done(self, ok: bool, message: str, creds: list[str]):
        self.set_busy(False)
        self.passed = None
        self.create_btn.configure(state="disabled")
        if creds:
            self.say("INFO", "Not copied (look like key files): " + ", ".join(creds))
        if ok:
            self.say("PASS", f"Lab folder created: {message}")
            self.say("INFO", "Next: choose this folder in the Install tab.")
        else:
            self.say("FAIL", f"Create - {message}")


def main():
    root = tk.Tk()
    InstallerWindow(root)
    root.mainloop()


if __name__ == "__main__":
    main()
