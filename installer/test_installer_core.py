"""Unit tests for installer_core (Phase 98B1). Temp folders only.

Run from the main folder:
    python -m unittest discover -s installer -p "test_*.py" -v
"""

from __future__ import annotations

import datetime as dt
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))

import installer_core as core  # noqa: E402
from installer_core import CopyError, InstallerError  # noqa: E402

BOM = bytes([0xEF, 0xBB, 0xBF])
DUMMY_PRIVATE_KEY = "-----BEGIN PRIVATE KEY-----\nDUMMY-NOT-A-KEY\n-----END PRIVATE KEY-----\n"

GOOD_SDK = {
    "projectId": "lims-test-lab",
    "appId": "1:123456789012:web:abcdef0123456789",
    "storageBucket": "lims-test-lab.firebasestorage.app",
    "apiKey": "AIzaFAKEFAKEFAKEFAKEFAKEFAKEFAKEFAKE12",
    "authDomain": "lims-test-lab.firebaseapp.com",
    "messagingSenderId": "123456789012",
}


def write_key(folder: Path, **fields) -> Path:
    data = {
        "type": "service_account",
        "project_id": "lims-test-lab",
        "client_email": "installer@lims-test-lab.iam.gserviceaccount.com",
        "private_key": DUMMY_PRIVATE_KEY,
    }
    data.update(fields)
    data = {k: v for k, v in data.items() if v is not None}
    path = folder / "key.json"
    path.write_text(json.dumps(data), encoding="utf-8")
    return path


class TempCase(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory(prefix="lims98b1-")
        self.tmp = Path(self._tmp.name).resolve()

    def tearDown(self):
        self._tmp.cleanup()


# ------------------------------------------------------------------- a
class LabNameTests(unittest.TestCase):
    def test_accepts_valid(self):
        for name in ("ab", "Lab1", "abc-lab", "A" * 20, "9lab"):
            self.assertEqual(core.validate_lab_name(name), name)

    def test_refuses_invalid(self):
        for name in ("", "a", "A" * 21, "-lab", "lab name", "lab_1", "lab.1", "lab/1", " lab", "ล็อบ"):
            with self.subTest(name=name), self.assertRaises(InstallerError):
                core.validate_lab_name(name)

    def test_refuses_new_any_case(self):
        for name in ("new", "New", "NEW", "nEw"):
            with self.subTest(name=name), self.assertRaises(InstallerError):
                core.validate_lab_name(name)


# ------------------------------------------------------------------- b
class ProjectRefusalTests(unittest.TestCase):
    def test_refuses_scs_lims_any_case_and_spaces(self):
        for pid in ("scs-lims", "SCS-LIMS", " scs-lims ", "Scs-Lims", "\tscs-lims\n"):
            with self.subTest(pid=pid), self.assertRaises(InstallerError) as ctx:
                core.refuse_project(pid)
            self.assertIn("never touches", str(ctx.exception))

    def test_refuses_empty(self):
        for pid in ("", "   ", None):
            with self.subTest(pid=pid), self.assertRaises(InstallerError):
                core.refuse_project(pid)

    def test_accepts_other_and_trims(self):
        self.assertEqual(core.refuse_project(" lims-test-lab "), "lims-test-lab")
        self.assertEqual(core.refuse_project("scs-lims-2"), "scs-lims-2")

    def test_format(self):
        self.assertEqual(core.validate_project_id_format("lims-test-lab"), "lims-test-lab")
        for pid in ("abc", "Lims-Test", "lims test", "lims&calc", "a" * 31, "lims-"):
            with self.subTest(pid=pid), self.assertRaises(InstallerError):
                core.validate_project_id_format(pid)
        with self.assertRaises(InstallerError):
            core.validate_project_id_format("SCS-LIMS")

    def test_web_app_id(self):
        self.assertEqual(core.validate_web_app_id(GOOD_SDK["appId"]), GOOD_SDK["appId"])
        for app_id in ("", None, "1:2:ios:abc", "1:2:web:abc & calc", "x"):
            with self.subTest(app_id=app_id), self.assertRaises(InstallerError):
                core.validate_web_app_id(app_id)


# ------------------------------------------------------------------- c
class KeyFileTests(TempCase):
    def test_returns_project_id_only(self):
        result = core.read_key_file(write_key(self.tmp))
        self.assertEqual(result, "lims-test-lab")
        self.assertNotIn("PRIVATE", result)

    def test_accepts_bom(self):
        path = self.tmp / "bom.json"
        path.write_bytes(BOM + json.dumps({
            "type": "service_account", "project_id": "lims-test-lab",
            "client_email": "a@b.c", "private_key": DUMMY_PRIVATE_KEY}).encode("utf-8"))
        self.assertEqual(core.read_key_file(path), "lims-test-lab")

    def test_scs_lims_key_is_read_then_refused(self):
        pid = core.read_key_file(write_key(self.tmp, project_id="scs-lims"))
        with self.assertRaises(InstallerError):
            core.refuse_project(pid)
        pid = core.read_key_file(write_key(self.tmp, project_id=" SCS-LIMS "))
        with self.assertRaises(InstallerError):
            core.refuse_project(pid)

    def test_refusals(self):
        cases = {
            "wrong type": dict(type="authorized_user"),
            "no type": dict(type=None),
            "no project": dict(project_id=None),
            "empty project": dict(project_id="  "),
            "no email": dict(client_email=None),
            "empty email": dict(client_email=""),
        }
        for label, fields in cases.items():
            with self.subTest(label), self.assertRaises(InstallerError) as ctx:
                core.read_key_file(write_key(self.tmp, **fields))
            self.assertNotIn("DUMMY-NOT-A-KEY", str(ctx.exception))

    def test_not_json_missing_and_array(self):
        bad = self.tmp / "bad.json"
        bad.write_text('{"private_key": "DUMMY-NOT-A-KEY", ', encoding="utf-8")
        with self.assertRaises(InstallerError) as ctx:
            core.read_key_file(bad)
        self.assertNotIn("DUMMY-NOT-A-KEY", str(ctx.exception))
        with self.assertRaises(InstallerError):
            core.read_key_file(self.tmp / "missing.json")
        arr = self.tmp / "arr.json"
        arr.write_text("[]", encoding="utf-8")
        with self.assertRaises(InstallerError):
            core.read_key_file(arr)


# ------------------------------------------------------------------- d
class TargetFolderTests(TempCase):
    def setUp(self):
        super().setUp()
        self.main = self.tmp / "LIMS-New"
        self.main.mkdir()

    def test_ok(self):
        self.assertEqual(core.target_folder(self.main, self.tmp, "lab1"), self.tmp / "LIMS-lab1")

    def test_refuses_existing(self):
        (self.tmp / "LIMS-lab1").mkdir()
        with self.assertRaises(InstallerError):
            core.target_folder(self.main, self.tmp, "lab1")

    def test_refuses_existing_file(self):
        (self.tmp / "LIMS-lab1").write_text("x", encoding="utf-8")
        with self.assertRaises(InstallerError):
            core.target_folder(self.main, self.tmp, "lab1")

    def test_refuses_incomplete(self):
        (self.tmp / "LIMS-lab1.incomplete").mkdir()
        with self.assertRaises(InstallerError) as ctx:
            core.target_folder(self.main, self.tmp, "lab1")
        self.assertIn("unfinished", str(ctx.exception))

    def test_refuses_inside_main(self):
        with self.assertRaises(InstallerError):
            core.target_folder(self.main, self.main, "lab1")
        sub = self.main / "sub"
        sub.mkdir()
        with self.assertRaises(InstallerError):
            core.target_folder(self.main, sub, "lab1")

    def test_refuses_main_inside_target(self):
        main = self.tmp / "LIMS-lab2" / "LIMS-New"
        # The main folder lives inside <tmp>/LIMS-lab2, which is also the target.
        # The target exists then, so use a parent where the target does not exist
        # yet but contains main: only possible through the path rule itself.
        with mock.patch("os.path.lexists", return_value=False), \
                mock.patch.object(Path, "is_dir", return_value=True):
            with self.assertRaises(InstallerError) as ctx:
                core.target_folder(main, self.tmp, "lab2")
        self.assertIn("main folder would be inside", str(ctx.exception))

    def test_refuses_new_and_bad_lab(self):
        for lab in ("new", "NEW", "bad name"):
            with self.subTest(lab=lab), self.assertRaises(InstallerError):
                core.target_folder(self.main, self.tmp, lab)

    def test_refuses_missing_parent(self):
        with self.assertRaises(InstallerError):
            core.target_folder(self.main, self.tmp / "nope", "lab1")
        with self.assertRaises(InstallerError):
            core.target_folder(self.main, "", "lab1")


# ------------------------------------------------------------------- e
class FilesToCopyTests(TempCase):
    LISTED = [
        "package.json", "src/a.ts", "docs/x.md", ".env.example",
        ".env", ".env.local", "functions/.env", "functions/.env.scs-lims",
        ".firebaserc", "LIMS-Note.txt",
        "serial-bracket-fix-backup-2026-11-04T02-15-56-880Z.json",
        ".github/workflows/firebase-hosting-merge.yml",
        ".claude/settings.json", ".claude/worktrees/phase-75/",
        ".agents/x.md", "Claude outputs/y.txt", "installer/installer_core.py",
        "scripts/my-service-account.json", "client_secret_123.json",
        "Backup/Service-Account-Key.json", "data/plain.json", "data/hidden-key.json",
        "src/deleted.ts", "../outside.txt",
    ]

    def setUp(self):
        super().setUp()
        for rel in self.LISTED:
            if rel in ("src/deleted.ts", "../outside.txt") or rel.endswith("/"):
                continue
            p = self.tmp / rel
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text("x", encoding="utf-8")
        (self.tmp / "data/plain.json").write_text('{"a": 1}', encoding="utf-8")
        (self.tmp / "data/hidden-key.json").write_text(json.dumps(
            {"type": "service_account", "client_email": "a@b.c", "private_key": DUMMY_PRIVATE_KEY}),
            encoding="utf-8")

    def test_rules(self):
        kept, excluded, creds = core.files_to_copy(self.tmp, self.LISTED)
        self.assertEqual(sorted(kept), sorted(
            ["package.json", "src/a.ts", "docs/x.md", ".env.example", "data/plain.json"]))
        dropped = {p for p, _ in excluded}
        self.assertEqual(dropped, set(self.LISTED) - set(kept))
        self.assertEqual(sorted(creds), sorted([
            "scripts/my-service-account.json", "client_secret_123.json",
            "Backup/Service-Account-Key.json", "data/hidden-key.json"]))
        reasons = dict(excluded)
        self.assertEqual(reasons["src/deleted.ts"], "not an existing file")
        self.assertEqual(reasons["functions/.env"], ".env file")
        self.assertIn("not a relative path", reasons["../outside.txt"])

    def test_nested_installer_folder_is_kept(self):
        p = self.tmp / "docs" / "installer" / "note.md"
        p.parent.mkdir(parents=True)
        p.write_text("x", encoding="utf-8")
        kept, _, _ = core.files_to_copy(self.tmp, ["docs/installer/note.md"])
        self.assertEqual(kept, ["docs/installer/note.md"])

    def test_parse_z_lists(self):
        self.assertEqual(core.parse_z_list("a\0b c\0\0"), ["a", "b c"])
        porcelain = " M src/a.ts\0?? new file.txt\0R  new.ts\0old.ts\0A  added.ts\0"
        self.assertEqual(core.parse_porcelain_z(porcelain),
                         ["src/a.ts", "new file.txt", "new.ts", "added.ts"])


# ------------------------------------------------------------------- f / g
class EnvTests(unittest.TestCase):
    def test_required_only(self):
        text = core.render_env(GOOD_SDK, "lims-test-lab")
        self.assertIn("VITE_FIREBASE_API_KEY=" + GOOD_SDK["apiKey"] + "\n", text)
        self.assertIn("VITE_FIREBASE_PROJECT_ID=lims-test-lab\n", text)
        self.assertIn("VITE_APP_URL=https://lims-test-lab.web.app\n", text)
        self.assertNotIn("MEASUREMENT_ID", text)
        self.assertNotIn("DATABASE_URL", text)
        self.assertNotIn("\r", text)
        self.assertTrue(text.endswith("\n"))
        keys = [line.split("=")[0] for line in text.splitlines() if not line.startswith("#")]
        self.assertEqual(len(keys), 7)

    def test_optional_present_and_empty(self):
        sdk = dict(GOOD_SDK, measurementId="G-ABC123", databaseURL="")
        text = core.render_env(sdk, "lims-test-lab")
        self.assertIn("VITE_FIREBASE_MEASUREMENT_ID=G-ABC123\n", text)
        self.assertNotIn("DATABASE_URL", text)
        sdk = dict(GOOD_SDK, measurementId="  ", databaseURL="https://x-default-rtdb.firebaseio.com")
        text = core.render_env(sdk, "lims-test-lab")
        self.assertNotIn("MEASUREMENT_ID", text)
        self.assertIn("VITE_FIREBASE_DATABASE_URL=https://x-default-rtdb.firebaseio.com\n", text)

    def test_refusals(self):
        for field, _ in core.REQUIRED_SDK_KEYS:
            for bad in (None, "", "   "):
                sdk = dict(GOOD_SDK)
                if bad is None:
                    sdk.pop(field)
                else:
                    sdk[field] = bad
                with self.subTest(field=field, bad=bad), self.assertRaises(InstallerError):
                    core.render_env(sdk, "lims-test-lab")
        with self.assertRaises(InstallerError):
            core.render_env(dict(GOOD_SDK, projectId="other-project"), "lims-test-lab")
        with self.assertRaises(InstallerError):
            core.render_env(dict(GOOD_SDK, projectId="scs-lims"), "scs-lims")
        with self.assertRaises(InstallerError):
            core.render_env(dict(GOOD_SDK, apiKey="abc\nVITE_X=1"), "lims-test-lab")
        with self.assertRaises(InstallerError):
            core.render_env(None, "lims-test-lab")

    def test_written_file_has_no_bom_and_lf(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / ".env"
            core.write_text_lf(path, core.render_env(GOOD_SDK, "lims-test-lab"))
            raw = path.read_bytes()
        self.assertFalse(raw.startswith(BOM))
        self.assertNotIn(b"\r", raw)
        self.assertTrue(raw.endswith(b"\n"))

    def test_firebaserc(self):
        text = core.render_firebaserc(" lims-test-lab ")
        self.assertEqual(text, '{\n  "projects": {\n    "default": "lims-test-lab"\n  }\n}\n')
        for pid in ("scs-lims", " SCS-LIMS ", ""):
            with self.subTest(pid=pid), self.assertRaises(InstallerError):
                core.render_firebaserc(pid)


# ------------------------------------------------------------------- h
class VerdictTests(unittest.TestCase):
    OK = {"projectId": "lims-test-lab", "authHasUsers": False, "firestore": "ok",
          "firestoreError": None, "topCollections": []}

    def test_pass(self):
        ok, reason = core.verdict(self.OK, "lims-test-lab")
        self.assertTrue(ok, reason)
        ok, _ = core.verdict(json.dumps(self.OK))
        self.assertTrue(ok)

    def test_failures(self):
        cases = {
            "users": (dict(self.OK, authHasUsers=True), "already has users"),
            "users unknown": (dict(self.OK, authHasUsers=None), "could not tell"),
            "data": (dict(self.OK, topCollections=["users", "jobs"]), "already has data: users, jobs"),
            "no db": (dict(self.OK, firestore="error", firestoreError="5 NOT_FOUND: x"),
                      "asia-southeast1"),
            "helper error": ({"error": "refused: scs-lims"}, "refused: scs-lims"),
            "wrong project": (dict(self.OK, projectId="other"), "expected"),
            "no list": (dict(self.OK, topCollections=None), "no collection list"),
        }
        for label, (data, expect) in cases.items():
            ok, reason = core.verdict(data, "lims-test-lab")
            with self.subTest(label):
                self.assertFalse(ok)
                self.assertIn(expect, reason)
        self.assertFalse(core.verdict("not json")[0])
        self.assertFalse(core.verdict([])[0])


# ------------------------------------------------------------ CLI parsing
class CliParsingTests(unittest.TestCase):
    def test_parse_cli_json(self):
        self.assertEqual(core.parse_cli_json('{"status":"success","result":[1]}'), [1])
        with self.assertRaises(InstallerError) as ctx:
            core.parse_cli_json('{\n  "status": "error",\n  "error": "Failed to list"\n}')
        self.assertIn("Failed to list", str(ctx.exception))
        for bad in ("", "Logged in", "{oops"):
            with self.subTest(bad=bad), self.assertRaises(InstallerError):
                core.parse_cli_json(bad)

    def test_project_in_list(self):
        result = [{"projectId": "a-project"}, {"projectId": "lims-test-lab"}]
        self.assertTrue(core.project_in_list(result, "lims-test-lab"))
        self.assertFalse(core.project_in_list(result, "lims-other"))
        self.assertFalse(core.project_in_list(None, "lims-test-lab"))

    def test_single_web_app(self):
        app = {"appId": GOOD_SDK["appId"], "platform": "WEB"}
        self.assertEqual(core.single_web_app_id([app]), GOOD_SDK["appId"])
        with self.assertRaises(InstallerError) as ctx:
            core.single_web_app_id([])
        self.assertIn("register a Web app", str(ctx.exception))
        with self.assertRaises(InstallerError):
            core.single_web_app_id([app, dict(app, appId="1:2:web:ff")])
        with self.assertRaises(InstallerError):
            core.single_web_app_id([{"appId": "bad id", "platform": "WEB"}])

    def test_sdk_config_from_result(self):
        self.assertEqual(core.sdk_config_from_result({"sdkConfig": GOOD_SDK}), GOOD_SDK)
        self.assertEqual(core.sdk_config_from_result(
            {"fileName": "firebase-js-config.json", "fileContents": json.dumps(GOOD_SDK)}), GOOD_SDK)
        for bad in (None, [], {"fileContents": "x"}):
            with self.subTest(bad=bad), self.assertRaises(InstallerError):
                core.sdk_config_from_result(bad)


# ------------------------------------------------------------------- i
class InstallRecordTests(unittest.TestCase):
    def test_record(self):
        text = core.render_install_record(
            lab="lab1", project_id="lims-test-lab", copy_folder="C:/x/LIMS-lab1",
            source_folder="C:/x/LIMS-New", source_branch="feature/trace-ui", source_head="53b74df",
            changed_paths=["src/a.ts"], excluded=[(".github/w.yml", "folder .github/")],
            versions={"python": "3.13", "node": "v22"}, key_file_path="C:/keys/key.json",
            now=dt.datetime(2026, 12, 14, 8, 0, tzinfo=dt.timezone.utc))
        self.assertIn("2026-12-14T15:00:00+07:00", text)
        for expect in ("lims-test-lab", "C:/x/LIMS-lab1", "C:/x/LIMS-New", "feature/trace-ui",
                       "53b74df", "`src/a.ts`", "`.github/w.yml` - folder .github/",
                       "- node: v22", "`C:/keys/key.json`"):
            self.assertIn(expect, text)
        self.assertNotIn("PRIVATE", text)


# ------------------------------------------------------------------- j
class CopyTreeTests(TempCase):
    def setUp(self):
        super().setUp()
        self.main = self.tmp / "LIMS-New"
        (self.main / "src").mkdir(parents=True)
        (self.main / "package.json").write_text("{}", encoding="utf-8")
        (self.main / "src" / "a.ts").write_text("export {}\n", encoding="utf-8")
        self.target = self.tmp / "LIMS-lab1"

    def test_success(self):
        result = core.copy_tree(self.main, self.target, ["package.json", "src/a.ts"],
                                {".env": "A=1\n", "docs/INSTALL_RECORD.md": "# r\n"})
        self.assertEqual(result, self.target)
        self.assertTrue((self.target / "src" / "a.ts").is_file())
        self.assertEqual((self.target / ".env").read_bytes(), b"A=1\n")
        self.assertTrue((self.target / "docs" / "INSTALL_RECORD.md").is_file())
        self.assertFalse(Path(str(self.target) + ".incomplete").exists())
        # source untouched
        self.assertEqual(sorted(p.name for p in self.main.rglob("*")), ["a.ts", "package.json", "src"])

    def test_failure_leaves_incomplete(self):
        with self.assertRaises(CopyError) as ctx:
            core.copy_tree(self.main, self.target, ["package.json", "src/missing.ts", "src/a.ts"])
        staging = Path(str(self.target) + ".incomplete")
        self.assertEqual(ctx.exception.incomplete, staging)
        self.assertTrue(staging.is_dir())
        self.assertTrue((staging / "package.json").is_file())
        self.assertFalse(self.target.exists())
        self.assertIn("src/missing.ts", str(ctx.exception))
        # a second attempt is refused while the unfinished copy is there
        with self.assertRaises(InstallerError):
            core.copy_tree(self.main, self.target, ["package.json"])
        self.assertTrue(staging.is_dir())

    def test_refuses_existing_target_and_escape(self):
        self.target.mkdir()
        with self.assertRaises(InstallerError):
            core.copy_tree(self.main, self.target, ["package.json"])
        other = self.tmp / "LIMS-lab2"
        with self.assertRaises(CopyError):
            core.copy_tree(self.main, other, ["../outside.txt"])
        self.assertTrue(Path(str(other) + ".incomplete").is_dir())

    def test_refuses_clash(self):
        with self.assertRaises(InstallerError):
            core.copy_tree(self.main, self.target, ["package.json"], {"package.json": "{}"})
        self.assertFalse(Path(str(self.target) + ".incomplete").exists())


# ------------------------------------- correction: helper exit code (no window)
class HelperExitCodeTests(unittest.TestCase):
    """lims_installer.judge_helper: only exit 0 can pass. Imports the module
    (which imports tkinter) but never creates a window."""

    OK_LINE = json.dumps({"projectId": "lims-test-lab", "authHasUsers": False, "firestore": "ok",
                          "firestoreError": None, "topCollections": []})

    @classmethod
    def setUpClass(cls):
        import lims_installer
        cls.judge = staticmethod(lims_installer.judge_helper)

    def test_exit_zero_uses_verdict(self):
        self.assertEqual(self.judge(0, self.OK_LINE + "\n", "", "lims-test-lab"),
                         (True, "No users and no data - the project is empty."))
        ok, reason = self.judge(0, "", "boom", "lims-test-lab")
        self.assertFalse(ok)
        self.assertIn("gave no answer", reason)

    def test_non_zero_exit_fails_with_helper_error_text(self):
        self.assertEqual(self.judge(1, '{"error":"refused: scs-lims"}\n', "", "lims-test-lab"),
                         (False, "refused: scs-lims"))
        ok, reason = self.judge(3, '{"error":"Authentication could not be read: x"}\n', "", "lims-test-lab")
        self.assertEqual((ok, reason), (False, "Authentication could not be read: x"))

    def test_non_zero_exit_without_error_text(self):
        for code, out in ((2, ""), (3, "not json\n"), (1, "{oops\n"), (3, '{"error":"  "}\n')):
            with self.subTest(code=code, out=out):
                self.assertEqual(self.judge(code, out, "Usage: ...", "lims-test-lab"),
                                 (False, f"The project check failed (exit {code})"))

    def test_non_zero_exit_never_passes_on_a_passing_line(self):
        # the race the correction removes: a passing line printed after an error exit
        out = '{"error":"Authentication could not be read: x"}\n' + self.OK_LINE + "\n"
        for code in (1, 3, 137):
            with self.subTest(code=code):
                ok, _ = self.judge(code, out, "", "lims-test-lab")
                self.assertFalse(ok)
        ok, reason = self.judge(3, self.OK_LINE + "\n", "", "lims-test-lab")
        self.assertEqual((ok, reason), (False, "The project check failed (exit 3)"))



# =================================================== Phase 98B2a additions
FAKE_PASSWORD = "abcd efgh ijkl mnop"
FAKE_PASSWORD_JOINED = "abcdefghijklmnop"


def make_lab_folder(parent: Path, name: str = "LIMS-testlab", project: str = "lims-test-lab") -> Path:
    lab = parent / name
    (lab / "docs").mkdir(parents=True)
    (lab / "firebase.json").write_text("{}", encoding="utf-8")
    (lab / "docs" / "INSTALL_RECORD.md").write_text("# Install record - LIMS-testlab\n", encoding="utf-8")
    (lab / ".firebaserc").write_text(core.render_firebaserc(project), encoding="utf-8")
    return lab


class NestedParentTests(TempCase):
    """R8: check 3 fails when the parent folder is itself a lab folder."""

    def setUp(self):
        super().setUp()
        self.main = self.tmp / "LIMS-New"
        self.main.mkdir()

    def test_parent_named_lims_is_refused(self):
        # distinct names: Windows folder names are case-insensitive
        for name in ("LIMS-testlab", "lims-second", "Lims-Other"):
            parent = self.tmp / name
            parent.mkdir()
            with self.subTest(name=name), self.assertRaises(InstallerError) as ctx:
                core.target_folder(self.main, parent, "lab1")
            self.assertIn("CONTAIN the lab folder", str(ctx.exception))

    def test_parent_with_firebaserc_or_install_record_is_refused(self):
        a = self.tmp / "plain-a"
        a.mkdir()
        (a / ".firebaserc").write_text("{}", encoding="utf-8")
        b = self.tmp / "plain-b"
        (b / "docs").mkdir(parents=True)
        (b / "docs" / "INSTALL_RECORD.md").write_text("# r\n", encoding="utf-8")
        for parent in (a, b):
            with self.subTest(parent=parent.name), self.assertRaises(InstallerError):
                core.target_folder(self.main, parent, "lab1")

    def test_plain_parent_still_ok(self):
        parent = self.tmp / "Desktop"
        parent.mkdir()
        self.assertEqual(core.target_folder(self.main, parent, "lab1"), parent / "LIMS-lab1")


class ReadLabFolderTests(TempCase):
    def setUp(self):
        super().setUp()
        self.main = self.tmp / "LIMS-New"
        self.main.mkdir()

    def test_ok_returns_project(self):
        lab = make_lab_folder(self.tmp)
        self.assertEqual(core.read_lab_folder(lab, self.main), "lims-test-lab")

    def test_nested_lab_folder_layout_is_readable(self):
        # the owner's existing test folder: Desktop\LIMS-testlab\LIMS-testlab
        outer = self.tmp / "LIMS-testlab"
        outer.mkdir()
        lab = make_lab_folder(outer)
        self.assertEqual(core.read_lab_folder(lab, self.main), "lims-test-lab")

    def test_refusals(self):
        cases = {}
        cases["empty"] = ""
        cases["missing"] = self.tmp / "LIMS-nope"
        cases["main"] = self.main
        sub = self.main / "LIMS-sub"
        (sub / "docs").mkdir(parents=True)
        cases["inside main"] = sub
        wrong = self.tmp / "lab-x"
        wrong.mkdir()
        cases["wrong name"] = wrong
        inc = self.tmp / "LIMS-x.incomplete"
        inc.mkdir()
        cases["incomplete"] = inc
        for label, path in cases.items():
            with self.subTest(label), self.assertRaises(InstallerError):
                core.read_lab_folder(path, self.main)

    def test_refuses_main_inside_folder(self):
        outer = make_lab_folder(self.tmp, "LIMS-outer")
        main = outer / "LIMS-New"
        main.mkdir()
        with self.assertRaises(InstallerError):
            core.read_lab_folder(outer, main)

    def test_refuses_missing_files_and_bad_firebaserc(self):
        for rel in ("firebase.json", "docs/INSTALL_RECORD.md", ".firebaserc"):
            lab = make_lab_folder(self.tmp, "LIMS-" + rel.replace("/", "-").replace(".", "x"))
            (lab / rel).unlink()
            with self.subTest(rel=rel), self.assertRaises(InstallerError) as ctx:
                core.read_lab_folder(lab, self.main)
            self.assertIn(rel, str(ctx.exception))
        for label, text in {"not json": "{oops", "no default": '{"projects": {}}',
                            "scs-lims": core.json.dumps({"projects": {"default": "scs-lims"}}),
                            "bad id": core.json.dumps({"projects": {"default": "Bad Id"}})}.items():
            lab = make_lab_folder(self.tmp, "LIMS-rc-" + label.replace(" ", ""))
            (lab / ".firebaserc").write_text(text, encoding="utf-8")
            with self.subTest(label), self.assertRaises(InstallerError):
                core.read_lab_folder(lab, self.main)


class AppPasswordTests(unittest.TestCase):
    def test_removes_whitespace(self):
        self.assertEqual(core.normalize_app_password(FAKE_PASSWORD), FAKE_PASSWORD_JOINED)
        self.assertEqual(core.normalize_app_password("\tabcd\nefgh  ijkl mnop "), FAKE_PASSWORD_JOINED)

    def test_empty_refused_without_value(self):
        for bad in ("", "   ", "\n\t", None):
            with self.subTest(bad=bad), self.assertRaises(InstallerError) as ctx:
                core.normalize_app_password(bad)
            self.assertNotIn("abcd", str(ctx.exception))


class InstallStateTests(TempCase):
    T1 = "2026-12-14T15:00:00+07:00"
    T2 = "2026-12-14T15:05:00+07:00"

    def test_new_render_parse_round_trip(self):
        state = core.new_install_state("lims-test-lab")
        self.assertEqual(state, {"projectId": "lims-test-lab", "firstWriteAt": None,
                                 "steps": {"emailTest": None, "secret": None, "data": None}})
        text = core.render_install_state(state)
        self.assertTrue(text.endswith("\n"))
        self.assertNotIn("\r", text)
        self.assertEqual(core.parse_install_state(text, "lims-test-lab"), state)
        with self.assertRaises(InstallerError):
            core.new_install_state("scs-lims")

    def test_merge_keeps_first_time(self):
        state = core.new_install_state("lims-test-lab")
        s1 = core.merge_install_state(state, first_write_at=self.T1)
        s2 = core.merge_install_state(s1, first_write_at=self.T2, step="emailTest", at=self.T1)
        s3 = core.merge_install_state(s2, step="emailTest", at=self.T2)
        self.assertEqual(s3["firstWriteAt"], self.T1)
        self.assertEqual(s3["steps"]["emailTest"], self.T1)
        self.assertIsNone(state["firstWriteAt"])  # inputs not changed
        with self.assertRaises(InstallerError):
            core.merge_install_state(state, step="password", at=self.T1)
        with self.assertRaises(InstallerError):
            core.merge_install_state(state, step="data", at="yesterday")

    def test_other_project_refused(self):
        text = core.render_install_state(core.new_install_state("lims-other-lab"))
        with self.assertRaises(InstallerError) as ctx:
            core.parse_install_state(text, "lims-test-lab")
        self.assertIn("lims-other-lab", str(ctx.exception))

    def test_unexpected_contents_refused(self):
        good = core.new_install_state("lims-test-lab")
        with_password = dict(good, appPassword=FAKE_PASSWORD_JOINED)
        extra_step = dict(good, steps=dict(good["steps"], password=None))
        bad_time = dict(good, firstWriteAt="soon")
        for label, data in {"extra field": with_password, "extra step": extra_step,
                            "bad time": bad_time}.items():
            with self.subTest(label), self.assertRaises(InstallerError) as ctx:
                core.parse_install_state(json.dumps(data), "lims-test-lab")
            self.assertNotIn(FAKE_PASSWORD_JOINED, str(ctx.exception))
        for text in ("{oops", "[]"):
            with self.assertRaises(InstallerError):
                core.parse_install_state(text, "lims-test-lab")

    def test_read_write_file(self):
        lab = make_lab_folder(self.tmp)
        self.assertIsNone(core.read_install_state(lab, "lims-test-lab"))
        state = core.merge_install_state(core.new_install_state("lims-test-lab"), first_write_at=self.T1)
        path = core.write_install_state(lab, state)
        self.assertEqual(path, lab / core.STATE_FILE)
        raw = path.read_bytes()
        self.assertFalse(raw.startswith(BOM))
        self.assertNotIn(b"\r", raw)
        self.assertEqual(core.read_install_state(lab, "lims-test-lab"), state)
        state2 = core.merge_install_state(state, step="data", at=self.T2)
        core.write_install_state(lab, state2)
        self.assertEqual(core.read_install_state(lab, "lims-test-lab")["steps"]["data"], self.T2)
        self.assertFalse((lab / (core.STATE_FILE + ".tmp")).exists())
        with self.assertRaises(InstallerError):
            core.read_install_state(lab, "lims-other-lab")


class JudgeSeedTests(unittest.TestCase):
    PID = "lims-test-lab"

    def line(self, mode="plan", statuses=("missing",) * 7, error=None, pid=PID):
        names = ["roles/admin", "roles/staff", "system/companyInfo", "system/jobIdSettings",
                 "system/emailSettings", "Auth user", "users/<uid>"]
        items = [{"item": n, "status": s, "detail": ""} for n, s in zip(names, statuses)]
        return json.dumps({"projectId": pid, "mode": mode, "items": items, "error": error}) + "\n"

    def test_plan_pass(self):
        ok, reason, items = core.judge_seed(0, self.line(), "", self.PID)
        self.assertTrue(ok, reason)
        self.assertEqual(len(items), 7)
        self.assertIn("roles/admin missing", reason)

    def test_plan_different_fails(self):
        ok, reason, _ = core.judge_seed(0, self.line(statuses=("same",) * 6 + ("different",)), "", self.PID)
        self.assertFalse(ok)
        self.assertIn("users/<uid>", reason)

    def test_exit_4_lists_different(self):
        out = self.line(mode="write", statuses=("different",) + ("missing",) * 6,
                        error="different found, nothing written: roles/admin")
        ok, reason, items = core.judge_seed(4, out, "", self.PID)
        self.assertFalse(ok)
        self.assertIn("roles/admin", reason)
        self.assertIn("nothing written", reason)
        self.assertEqual(items[0]["status"], "different")

    def test_write_must_end_same(self):
        self.assertTrue(core.judge_seed(0, self.line(mode="write", statuses=("same",) * 7), "", self.PID)[0])
        ok, reason, _ = core.judge_seed(0, self.line(mode="write", statuses=("same",) * 6 + ("missing",)),
                                        "", self.PID)
        self.assertFalse(ok)
        self.assertIn("not the same", reason)

    def test_non_zero_and_garbage(self):
        self.assertEqual(core.judge_seed(1, '{"projectId":null,"mode":"plan","items":[],"error":"refused: scs-lims"}\n',
                                         "", self.PID)[:2], (False, "refused: scs-lims"))
        self.assertEqual(core.judge_seed(3, "", "boom", self.PID)[:2],
                         (False, "The lab data helper failed (exit 3)"))
        for out in ("", "not json\n", '{"items": "x"}\n'):
            with self.subTest(out=out):
                self.assertFalse(core.judge_seed(0, out, "", self.PID)[0])
        self.assertFalse(core.judge_seed(0, self.line(pid="lims-other-lab"), "", self.PID)[0])
        self.assertFalse(core.judge_seed(0, self.line(error="plan failed: x"), "", self.PID)[0])
        self.assertFalse(core.judge_seed(3, self.line(mode="write", statuses=("same",) * 7), "", self.PID)[0])


class SecretStateTests(unittest.TestCase):
    PID = "lims-test-lab"

    def test_present(self):
        out = json.dumps({"status": "success", "result": {"secrets": [
            {"versionId": "1", "state": "ENABLED"}]}}, indent=2)
        self.assertEqual(core.secret_state(out, self.PID)[0], True)

    def test_exists_without_enabled_version(self):
        out = json.dumps({"status": "success", "result": {"secrets": [
            {"versionId": "1", "state": "DESTROYED"}]}})
        present, detail = core.secret_state(out, self.PID)
        self.assertFalse(present)
        self.assertIn("no enabled version", detail)

    def test_absent_is_the_404_for_this_secret(self):
        err = ("Request to https://secretmanager.googleapis.com/v1/projects/lims-test-lab/secrets/"
               "GMAIL_APP_PASSWORD/versions had HTTP Error: 404, Secret not found")
        out = json.dumps({"status": "error", "error": err})
        self.assertEqual(core.secret_state(out, self.PID), (False, "GMAIL_APP_PASSWORD absent"))

    def test_other_errors_raise(self):
        cases = [
            "Request to https://secretmanager.googleapis.com/v1/projects/lims-test-lab/secrets/"
            "GMAIL_APP_PASSWORD/versions had HTTP Error: 403, Permission denied",
            "Request to https://secretmanager.googleapis.com/v1/projects/other/secrets/"
            "GMAIL_APP_PASSWORD/versions had HTTP Error: 404, Not Found",
            "Your project lims-test-lab must be on the Blaze (pay-as-you-go) plan",
        ]
        for err in cases:
            with self.subTest(err=err[:40]), self.assertRaises(InstallerError):
                core.secret_state(json.dumps({"status": "error", "error": err}), self.PID)
        for bad in ("", "plain text", "{oops", '{"status":"success","result":{}}'):
            with self.subTest(bad=bad), self.assertRaises(InstallerError):
                core.secret_state(bad, self.PID)


class InstallSectionTests(TempCase):
    ITEMS = [{"item": "roles/admin", "status": "same", "detail": "written now"},
             {"item": "users/abc123", "status": "same", "detail": ""}]

    def render(self, secret_set_now=True):
        return core.render_install_section(
            project_id="lims-test-lab", company_name="Acme Calibration", company_abbreviation="ACM",
            sender_email="lab@gmail.com", system_name="Acme LIMS", admin_email="admin@acme.co.th",
            job_org_prefix="ACM", job_type_prefix="CAL", job_start=1, yearly_reset=True,
            items=self.ITEMS, secret_set_now=secret_set_now,
            now=dt.datetime(2026, 12, 14, 8, 0, tzinfo=dt.timezone.utc))

    def test_contents(self):
        text = self.render()
        for expect in ("## Install (Phase 98B2a)", "2026-12-14T15:00:00+07:00", "lims-test-lab",
                       "Acme Calibration", "ACM", "lab@gmail.com", "Acme LIMS", "admin@acme.co.th",
                       "type prefix CAL", "starting number 1", "yearly reset on",
                       "GMAIL_APP_PASSWORD: set (value not recorded)",
                       "`roles/admin`: same - written now", "`users/abc123`: same"):
            self.assertIn(expect, text)
        self.assertIn("already present, left unchanged", self.render(secret_set_now=False))
        self.assertTrue(core.install_section_present("# r\n" + text))
        self.assertFalse(core.install_section_present("# r\n## Tool versions\n"))

    def test_append(self):
        lab = make_lab_folder(self.tmp)
        record = lab / "docs" / "INSTALL_RECORD.md"
        before = record.read_bytes()
        core.append_text_lf(record, self.render())
        after = record.read_bytes()
        self.assertTrue(after.startswith(before))
        self.assertEqual(after[len(before):], self.render().encode("utf-8"))
        self.assertNotIn(b"\r", after[len(before):])
        with self.assertRaises(InstallerError):
            core.append_text_lf(lab / "docs" / "missing.md", "x")


class PasswordNeverShownTests(TempCase):
    """A password never appears in any InstallerError text or rendered output."""

    def test_password_absent_everywhere(self):
        secrets = (FAKE_PASSWORD, FAKE_PASSWORD_JOINED)
        texts = [
            core.render_install_section(
                project_id="lims-test-lab", company_name="Acme", company_abbreviation="ACM",
                sender_email="lab@gmail.com", system_name="Acme LIMS", admin_email="a@acme.co.th",
                job_org_prefix="ACM", job_type_prefix="CAL", job_start=1, yearly_reset=False,
                items=[], secret_set_now=True),
            core.render_install_state(core.merge_install_state(
                core.new_install_state("lims-test-lab"), first_write_at="2026-12-14T15:00:00+07:00",
                step="secret", at="2026-12-14T15:01:00+07:00")),
        ]
        errors = []
        for call in (
            lambda: core.normalize_app_password("   "),
            lambda: core.parse_install_state(json.dumps({"projectId": "lims-test-lab", "firstWriteAt": None,
                                                         "steps": {}, "pw": FAKE_PASSWORD}), "lims-test-lab"),
            lambda: core.secret_state(json.dumps({"status": "error", "error": "HTTP Error: 500"}), "lims-test-lab"),
            lambda: core.read_lab_folder(self.tmp / "LIMS-nope", self.tmp / "LIMS-New"),
        ):
            with self.assertRaises(InstallerError) as ctx:
                call()
            errors.append(str(ctx.exception))
        for text in texts + errors:
            for secret in secrets:
                self.assertNotIn(secret, text)
                self.assertNotIn("abcd", text)



class InstallInputTests(unittest.TestCase):
    GOOD = {"companyName": " Acme Calibration ", "companyAbbreviation": "ACM",
            "senderEmail": " Lab@Gmail.com ", "systemName": " Acme LIMS ", "jobOrgPrefix": "ACM",
            "jobTypePrefix": "CAL", "jobStartNumber": " 25 ", "yearlyReset": True,
            "adminEmail": "Admin@Acme.co.th", "adminFirstName": " Somchai ", "adminLastName": "Jaidee"}

    def test_good(self):
        seed, problems = core.seed_input_from_fields(self.GOOD)
        self.assertEqual(problems, [])
        self.assertEqual(seed, {
            "companyName": "Acme Calibration", "companyAbbreviation": "ACM", "senderEmail": "lab@gmail.com",
            "systemName": "Acme LIMS", "jobOrgPrefix": "ACM", "jobTypePrefix": "CAL", "jobStartNumber": 25,
            "yearlyReset": True, "adminEmail": "admin@acme.co.th", "adminFirstName": "Somchai",
            "adminLastName": "Jaidee"})
        self.assertNotIn("appPassword", seed)

    def test_edge_cases(self):
        cases = {
            "empty name": {"companyName": "  "},
            "long name": {"companyName": "x" * 101},
            "lower prefix": {"jobTypePrefix": "cal"},
            "long abbreviation": {"companyAbbreviation": "ABCDEFGHIJK"},
            "start 0": {"jobStartNumber": "0"},
            "start 1000": {"jobStartNumber": "1000"},
            "start text": {"jobStartNumber": "1.5"},
            "two addresses": {"adminEmail": "a@b.com, c@d.com"},
            "bad sender": {"senderEmail": "lab@gmail"},
            "system name quote": {"systemName": 'a"b'},
            "long last name": {"adminLastName": "x" * 51},
            "control char": {"adminFirstName": "a\nb"},
            "yearly not bool": {"yearlyReset": "yes"},
        }
        for label, change in cases.items():
            _, problems = core.seed_input_from_fields(dict(self.GOOD, **change))
            with self.subTest(label):
                self.assertEqual(len(problems), 1, problems)

    def test_normalize_email(self):
        self.assertEqual(core.normalize_email(" A.B@Example.CO.TH "), "a.b@example.co.th")
        for bad in ("", "a@b", "a b@c.com", "a@b.com;c@d.com", "@b.com", "a@@b.com", None, "a@-b.com"):
            with self.subTest(bad=bad):
                self.assertIsNone(core.normalize_email(bad))

    def test_scrub_secret(self):
        import base64
        b64 = base64.b64encode(FAKE_PASSWORD_JOINED.encode()).decode()
        text = f"x {FAKE_PASSWORD} y {FAKE_PASSWORD_JOINED} z {b64}"
        scrubbed = core.scrub_secret(text, FAKE_PASSWORD)
        self.assertNotIn(FAKE_PASSWORD_JOINED, scrubbed)
        self.assertNotIn(b64, scrubbed)
        self.assertEqual(scrubbed.count("***"), 3)
        self.assertEqual(core.scrub_secret("plain", None), "plain")



class InstallFlowTests(TempCase):
    """lims_installer.run_install with the network parts replaced (no Firebase,
    no e-mail): order, resume, a second Install writes nothing new, and the
    password reaches only the test e-mail and the secret-set call."""

    PID = "lims-test-lab"
    SEED = {"companyName": "Acme", "companyAbbreviation": "ACM", "senderEmail": "lab@gmail.com",
            "systemName": "Acme LIMS", "jobOrgPrefix": "ACM", "jobTypePrefix": "CAL", "jobStartNumber": 1,
            "yearlyReset": True, "adminEmail": "admin@acme.co.th", "adminFirstName": "Somchai",
            "adminLastName": "Jaidee"}
    NAMES = ["roles/admin", "roles/staff", "system/companyInfo", "system/jobIdSettings",
             "system/emailSettings", "Auth user", "users/u1"]

    @classmethod
    def setUpClass(cls):
        import lims_installer
        cls.li = lims_installer

    def setUp(self):
        super().setUp()
        self.main = self.tmp / "LIMS-New"
        self.main.mkdir()
        self.lab = make_lab_folder(self.tmp, project=self.PID)
        self.key = write_key(self.tmp, project_id=self.PID)
        self.secret = {"present": False, "versions": 0}
        self.calls = []
        self.lines = []

    def seed_out(self, written: bool):
        detail = "written now" if written else "already present"
        items = [{"item": n, "status": "same", "detail": detail} for n in self.NAMES]
        return json.dumps({"projectId": self.PID, "mode": "write", "items": items, "error": None}) + "\n"

    def install(self, password, email_error=None):
        li = self.li

        def fake_read_secret(_work, pid):
            return (True, "present") if self.secret["present"] else (False, "GMAIL_APP_PASSWORD absent")

        def fake_set_secret(_work, pid, pw):
            self.calls.append(("set_secret", pw))
            self.secret = {"present": True, "versions": self.secret["versions"] + 1}

        def fake_email(sender, pw, name, to):
            self.calls.append(("email", pw))
            if email_error:
                raise li.CheckFailed(email_error)

        def fake_seed(key, pid, seed, write):
            first = not any(c[0] == "seed" for c in self.calls)
            self.calls.append(("seed", write))
            return 0, self.seed_out(written=first), ""

        result = {"project_id": self.PID, "lab": self.lab, "seed": dict(self.SEED)}
        inputs = {"key": str(self.key)}
        with mock.patch.object(li, "MAIN_DIR", self.main), \
                mock.patch.object(li, "read_secret_state", fake_read_secret), \
                mock.patch.object(li, "set_secret", fake_set_secret), \
                mock.patch.object(li, "send_test_email", fake_email), \
                mock.patch.object(li, "run_seed", fake_seed):
            return li.run_install(inputs, result, password,
                                  lambda s, t, d: self.lines.append((s, t, d)))

    def all_text_on_disk(self) -> str:
        return "".join(p.read_text(encoding="utf-8") for p in self.lab.rglob("*") if p.is_file())

    def test_first_install_then_second_writes_nothing(self):
        self.assertTrue(self.install(FAKE_PASSWORD_JOINED), self.lines)
        self.assertEqual([c[0] for c in self.calls], ["email", "set_secret", "seed"])
        state = core.read_install_state(self.lab, self.PID)
        self.assertTrue(state["firstWriteAt"] and all(state["steps"].values()))
        record = (self.lab / "docs" / "INSTALL_RECORD.md").read_text(encoding="utf-8")
        self.assertEqual(record.count(core.INSTALL_SECTION_TITLE), 1)
        self.assertIn("set (value not recorded)", record)
        snapshot = {p: p.read_bytes() for p in self.lab.rglob("*") if p.is_file()}

        self.lines.clear()
        self.assertTrue(self.install(None), self.lines)
        self.assertEqual(self.secret["versions"], 1)  # no second version
        self.assertEqual([c[0] for c in self.calls], ["email", "set_secret", "seed", "seed"])
        self.assertEqual({p: p.read_bytes() for p in self.lab.rglob("*") if p.is_file()}, snapshot)
        details = [d for _, _, d in self.lines]
        self.assertTrue(all(s == "PASS" for s, _, _ in self.lines))
        self.assertIn("already recorded", details[0])
        self.assertTrue(details[1].startswith("skipped"))
        self.assertIn("already done", details[2])
        self.assertIn("already done", details[3])
        self.assertIn("already done", details[4])
        for text in [self.all_text_on_disk()] + [f"{t} {d}" for _, t, d in self.lines]:
            self.assertNotIn(FAKE_PASSWORD_JOINED, text)

    def test_failed_email_stores_nothing_and_resumes(self):
        self.assertFalse(self.install(FAKE_PASSWORD_JOINED, email_error=f"auth failed {FAKE_PASSWORD_JOINED}"))
        self.assertEqual([c[0] for c in self.calls], ["email"])
        self.assertFalse(self.secret["present"])
        state = core.read_install_state(self.lab, self.PID)
        self.assertTrue(state["firstWriteAt"])
        self.assertEqual(state["steps"], {"emailTest": None, "secret": None, "data": None})
        self.assertEqual(self.lines[-1][0], "FAIL")
        self.assertNotIn(FAKE_PASSWORD_JOINED, self.lines[-1][2])  # scrubbed
        self.assertNotIn(core.INSTALL_SECTION_TITLE,
                         (self.lab / "docs" / "INSTALL_RECORD.md").read_text(encoding="utf-8"))
        first = state["firstWriteAt"]
        self.lines.clear()
        self.assertTrue(self.install(FAKE_PASSWORD_JOINED), self.lines)
        self.assertEqual(core.read_install_state(self.lab, self.PID)["firstWriteAt"], first)
        self.assertNotIn(FAKE_PASSWORD_JOINED, self.all_text_on_disk())

    def test_secret_already_present_is_left_unchanged(self):
        self.secret = {"present": True, "versions": 1}
        self.assertTrue(self.install(None), self.lines)
        self.assertEqual([c[0] for c in self.calls], ["seed"])
        self.assertEqual(self.secret["versions"], 1)
        record = (self.lab / "docs" / "INSTALL_RECORD.md").read_text(encoding="utf-8")
        self.assertIn("already present, left unchanged", record)

    def test_absent_secret_without_password_fails_before_writing_secret(self):
        self.assertFalse(self.install(None))
        self.assertEqual(self.calls, [])
        self.assertEqual(self.lines[-1][0], "FAIL")
        self.assertIn("App Password", self.lines[-1][2])



# =====================================================================
# Phase 98B2b - Update program files, deploy state, deploy commands,
# door verdict, Token Creator steps, the Deploy flow. Appended classes only.
# =====================================================================

SHA_OLD = "53b74df8b49ac9da46fb5eb6b2c28d16173e2f76"
SHA_NEW = "0123456789abcdef0123456789abcdef01234567"
T0 = dt.datetime(2026, 12, 14, 11, 51, 54, tzinfo=core.THAI_TZ)
T1 = dt.datetime(2026, 12, 20, 9, 0, 0, tzinfo=core.THAI_TZ)


def first_record(sha: str = SHA_OLD, changed=("src/a.ts",)) -> str:
    return core.render_install_record(
        lab="testlab", project_id="lims-test-lab", copy_folder="C:/x/LIMS-testlab",
        source_folder="C:/x/LIMS-New", source_branch="feature/trace-ui", source_head=sha,
        changed_paths=list(changed), excluded=[], versions={"node": "v22"},
        key_file_path="C:/keys/key.json", now=T0)


def update_section(**kw) -> str:
    args = dict(source_folder="C:/x/LIMS-New", source_branch="master", source_head=SHA_NEW,
                written_new=["src/c.ts"], written_changed=["src/b.ts"], unchanged=7,
                uncommitted=["src/b.ts", "src/c.ts", "scripts/x.ts"], lab_only=["docs/old.md"], now=T1)
    args.update(kw)
    return core.render_update_section(**args)


def last_record_values(text: str):
    """The Task 1 parser rules (scripts/platformValidationSource.ts) in Python:
    the LAST Source HEAD / Source branch line and the LAST uncommitted heading."""
    import re as _re
    sha = branch = count = None
    for line in text.splitlines():
        if line.startswith("- Source HEAD: "):
            sha = line[len("- Source HEAD: "):].strip()
        elif line.startswith("- Source branch: "):
            branch = line[len("- Source branch: "):].strip()
        else:
            m = _re.match(r"^## Copied files not committed at the source HEAD \((\d+)\)\s*$", line)
            if m:
                count = int(m.group(1))
    return sha, branch, count


PROTECTED_SOURCE_FILES = (
    ".env", ".env.local", "functions/.env.test-installer-53592", ".firebaserc", "install-state.json",
    "deploy-state.json", "docs/INSTALL_RECORD.md", "node_modules/pkg/index.js",
    "functions/node_modules/m/index.js", "functions/lib/index.js", "dist/index.html",
    "docs/validation-reports/platform-validation-local-x.md",
)


class UpdateLayout(TempCase):
    """A main folder and a lab folder made by Create lab folder, in temp."""

    def setUp(self):
        super().setUp()
        self.main = self.tmp / "LIMS-New"
        self.main.mkdir()
        self.program = {
            "src/a.ts": "same\n", "src/b.ts": "main-b\n", "src/c.ts": "new file\n",
            "scripts/platformValidationSource.ts": "export {};\n", "functions/src/f.ts": "f\n",
            ".env.example": "X=\n", "package.json": "{}\n", "firebase.json": "{}",
        }
        for rel, body in self.program.items():
            self.put(self.main, rel, body)
        for rel in PROTECTED_SOURCE_FILES:
            self.put(self.main, rel, "MAIN COPY - must never reach the lab\n")
        self.lab = make_lab_folder(self.tmp, project="lims-test-lab")
        self.put(self.lab, "docs/INSTALL_RECORD.md", first_record())  # LF, as write_text_lf writes it
        self.put(self.lab, "src/a.ts", "same\n")
        self.put(self.lab, "src/b.ts", "lab-b\n")
        self.put(self.lab, "package.json", "{}\n")
        self.put(self.lab, "docs/old-moved.md", "only in the lab\n")
        self.lab_own = {".env": "LAB ENV\n", "install-state.json": "{}\n", "deploy-state.json": "{}\n",
                        "node_modules/x/index.js": "npm\n", "test-results/vitest-report.json": "{}\n",
                        ".firebase/hosting.cache": "c\n", "dist/index.html": "built\n",
                        "functions/lib/index.js": "tsc\n", "docs/validation-reports/lab-report.md": "LAB\n"}
        for rel, body in self.lab_own.items():
            self.put(self.lab, rel, body)
        self.listed = sorted(self.program) + list(PROTECTED_SOURCE_FILES)

    @staticmethod
    def put(base: Path, rel: str, body: str):
        path = base / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(body.encode("utf-8"))

    @staticmethod
    def snapshot(folder: Path) -> dict:
        return {p.relative_to(folder).as_posix(): p.read_bytes() for p in folder.rglob("*") if p.is_file()}


class UpdatePlanTests(UpdateLayout):
    def test_protected_names_never_in_the_plan(self):
        plan = core.plan_update(self.main, self.lab, self.listed)
        writable = set(plan["new"]) | set(plan["changed"]) | set(plan["program"])
        for rel in PROTECTED_SOURCE_FILES:
            self.assertNotIn(rel, writable, rel)
        dropped = {rel for rel, _ in plan["protected"]} | {rel for rel, _ in plan["excluded"]}
        for rel in PROTECTED_SOURCE_FILES:
            self.assertIn(rel, dropped, rel)

    def test_protection_reason_table(self):
        for rel in PROTECTED_SOURCE_FILES + (".ENV", "a/b/node_modules/c.js", "Docs/Install_Record.md",
                                            "sub/deploy-state.json"):
            self.assertIsNotNone(core.update_protection_reason(rel), rel)
        for rel in ("src/a.ts", ".env.example", "docs/INSTALL_GUIDE.md", "functions/src/lib/x.ts",
                    "scripts/writePlatformValidationReport.ts", "distribution/x.md"):
            self.assertIsNone(core.update_protection_reason(rel), rel)

    def test_content_compare_byte_by_byte(self):
        lab_b = self.lab / "src" / "b.ts"
        stat = (self.main / "src" / "b.ts").stat()
        os.utime(lab_b, ns=(stat.st_atime_ns, stat.st_mtime_ns))  # same size and time, other bytes
        plan = core.plan_update(self.main, self.lab, self.listed)
        self.assertEqual(plan["changed"], ["src/b.ts"])
        self.assertIn("src/c.ts", plan["new"])
        self.assertNotIn("src/a.ts", plan["new"] + plan["changed"])
        self.assertEqual(plan["unchanged"], 3)  # src/a.ts, package.json, firebase.json

    def test_lab_only_listed_never_deleted(self):
        before = self.snapshot(self.lab)
        plan = core.plan_update(self.main, self.lab, self.listed)
        self.assertEqual(plan["lab_only"], ["docs/old-moved.md"])
        # the lab's own files the source does not list are reported apart, never as "only in the lab"
        self.assertEqual(plan["lab_own"], ["docs/validation-reports/lab-report.md"])
        for skipped in ("node_modules/x/index.js", "test-results/vitest-report.json", ".firebase/hosting.cache",
                        "dist/index.html", "functions/lib/index.js"):
            self.assertNotIn(skipped, plan["lab_only"] + plan["lab_own"])
        written = core.apply_update(self.main, self.lab, plan)
        self.assertEqual(sorted(written), sorted(plan["new"] + plan["changed"]))
        after = self.snapshot(self.lab)
        for rel, body in before.items():
            self.assertIn(rel, after, f"{rel} was deleted")
            if rel not in written:
                self.assertEqual(after[rel], body, f"{rel} was changed")
        for rel in written:
            self.assertEqual(after[rel], (self.main / rel).read_bytes())
        self.assertFalse([p for p in after if p.endswith(".tmp")])
        again = core.plan_update(self.main, self.lab, self.listed)
        self.assertEqual((again["new"], again["changed"]), ([], []))

    def test_rerun_after_a_midway_stop(self):
        plan = core.plan_update(self.main, self.lab, self.listed)
        targets = plan["new"] + plan["changed"]
        self.assertGreaterEqual(len(targets), 3)
        real_copy = core.shutil.copy2
        calls = {"n": 0}

        def failing_copy(src, dst, *a, **k):
            calls["n"] += 1
            if calls["n"] == 2:
                raise OSError("disk full (test)")
            return real_copy(src, dst, *a, **k)

        with mock.patch.object(core.shutil, "copy2", failing_copy):
            with self.assertRaises(core.UpdateError) as ctx:
                core.apply_update(self.main, self.lab, plan)
        self.assertIn(f"Update stopped at {targets[1]}", str(ctx.exception))
        self.assertEqual(ctx.exception.written, [targets[0]])
        self.assertEqual((self.lab / targets[0]).read_bytes(), (self.main / targets[0]).read_bytes())
        second = self.lab / targets[1]
        self.assertNotEqual(second.read_bytes() if second.exists() else b"", (self.main / targets[1]).read_bytes())
        resumed = core.plan_update(self.main, self.lab, self.listed)
        self.assertEqual(resumed["new"] + resumed["changed"], targets[1:])
        core.apply_update(self.main, self.lab, resumed)
        final = core.plan_update(self.main, self.lab, self.listed)
        self.assertEqual((final["new"], final["changed"]), ([], []))

    def test_tmp_file_in_the_way_is_not_overwritten(self):
        (self.lab / "src" / "b.ts.tmp").write_text("lab's own file", encoding="utf-8")
        with self.assertRaises(core.UpdateError) as ctx:
            core.apply_update(self.main, self.lab, {"new": [], "changed": ["src/b.ts"]})
        self.assertIn("in the way", str(ctx.exception))
        self.assertEqual((self.lab / "src" / "b.ts.tmp").read_text(encoding="utf-8"), "lab's own file")
        self.assertEqual((self.lab / "src" / "b.ts").read_text(encoding="utf-8"), "lab-b\n")

    def test_apply_refuses_a_protected_path_even_if_planned(self):
        with self.assertRaises(core.UpdateError):
            core.apply_update(self.main, self.lab, {"new": [], "changed": [".env"]})
        self.assertEqual((self.lab / ".env").read_text(encoding="utf-8"), "LAB ENV\n")

    def test_overlapping_folders_refused(self):
        with self.assertRaises(InstallerError):
            core.plan_update(self.main, self.main / "sub", self.listed)
        with self.assertRaises(InstallerError):
            core.plan_update(self.main, self.main, self.listed)


class UpdateRecordTests(unittest.TestCase):
    def test_section_format_and_last_values_win(self):
        install = core.render_install_section(
            project_id="lims-test-lab", company_name="Acme", company_abbreviation="ACM",
            sender_email="lab@gmail.com", system_name="LIMS", admin_email="a@acme.co.th",
            job_org_prefix="ACM", job_type_prefix="CAL", job_start=1, yearly_reset=True, items=[],
            secret_set_now=True, now=T0)
        record = first_record(SHA_OLD, changed=["src/a.ts", "src/z.ts"]) + install
        self.assertEqual(last_record_values(record), (SHA_OLD, "feature/trace-ui", 2))
        section = update_section()
        record += section
        self.assertEqual(last_record_values(record), (SHA_NEW, "master", 3))
        self.assertIn("\n" + core.UPDATE_SECTION_TITLE + "\n", section)
        for line in ("- Date-time: 2026-12-20T09:00:00+07:00", "- Source branch: master",
                     f"- Source HEAD: {SHA_NEW}", "- New files written: 1", "- Changed files written: 1",
                     "- Unchanged files: 7", "- Files only in the lab folder (left in place, not deleted): 1",
                     "- `docs/old.md`"):
            self.assertIn(line + "\n", section)
        # the heading text is exactly the one render_install_record writes
        self.assertIn("## Copied files not committed at the source HEAD (2)\n", first_record(changed=["a", "b"]))
        self.assertIn(core.UNCOMMITTED_HEADING.format(n=3) + "\n", section)
        self.assertEqual(section.count(core.UPDATE_SECTION_TITLE), 1)
        # one more update: the last one wins again
        record += update_section(source_head=SHA_OLD, source_branch="feature/x", uncommitted=[])
        self.assertEqual(last_record_values(record), (SHA_OLD, "feature/x", 0))

    def test_bad_sha_or_branch_refused(self):
        for bad in ("53b74df", SHA_NEW.upper(), SHA_NEW + "0", ""):
            with self.subTest(sha=bad), self.assertRaises(InstallerError):
                update_section(source_head=bad)
        with self.assertRaises(InstallerError):
            update_section(source_branch=" ")


class ProgramStampTests(unittest.TestCase):
    def test_stamp_follows_the_last_source_head(self):
        record = first_record()
        self.assertEqual(core.program_stamp(record), f"{SHA_OLD}@2026-12-14T11:51:54+07:00")
        record += core.render_install_section(
            project_id="lims-test-lab", company_name="A", company_abbreviation="A", sender_email="l@gmail.com",
            system_name="L", admin_email="a@b.co", job_org_prefix="A", job_type_prefix="C", job_start=1,
            yearly_reset=True, items=[], secret_set_now=False, now=T1)
        self.assertEqual(core.program_stamp(record), f"{SHA_OLD}@2026-12-14T11:51:54+07:00")  # Install: same program
        record += update_section()
        self.assertEqual(core.program_stamp(record), f"{SHA_NEW}@2026-12-20T09:00:00+07:00")

    def test_same_sha_new_update_gives_a_new_stamp(self):
        record = first_record() + update_section(source_head=SHA_OLD)
        self.assertEqual(core.program_stamp(record), f"{SHA_OLD}@2026-12-20T09:00:00+07:00")

    def test_refusals(self):
        for text in ("# empty\n", "# R\n\n- Date-time: 2026-12-14T11:51:54+07:00\n- Source HEAD: 53b74df\n",
                     f"# R\n\n- Source HEAD: {SHA_OLD}\n", f"# R\n- Date-time: x\n- Source HEAD: {SHA_OLD}\n",
                     f"# R\n- Date-time: 2026-12-14T11:51:54+07:00\n## next\n- Source HEAD: {SHA_OLD}\n"):
            with self.subTest(text=text), self.assertRaises(InstallerError):
                core.program_stamp(text)


class DeployStateTests(TempCase):
    PID = "lims-test-lab"
    STAMP = f"{SHA_OLD}@2026-12-14T11:51:54+07:00"

    def test_round_trip_and_write(self):
        state = core.new_deploy_state(self.PID, self.STAMP)
        self.assertEqual(list(state["steps"]), list(core.DEPLOY_STEPS))
        state = core.mark_deploy_step(state, "npmRoot", "2026-12-14T15:00:00+07:00")
        path = core.write_deploy_state(self.tmp, state)
        self.assertEqual(path.name, "deploy-state.json")
        self.assertFalse((self.tmp / "deploy-state.json.tmp").exists())
        self.assertNotIn(b"\r", path.read_bytes())
        self.assertEqual(core.read_deploy_state(self.tmp, self.PID), state)
        self.assertIsNone(core.read_deploy_state(self.tmp / "nothing", self.PID))
        self.assertEqual(core.pending_steps(state), list(core.DEPLOY_STEPS[1:]))

    def test_strict_parse(self):
        good = json.loads(core.render_deploy_state(core.new_deploy_state(self.PID, self.STAMP)))
        bad_cases = [
            "not json", "[]",
            json.dumps({**good, "extra": 1}),
            json.dumps({**good, "projectId": "other-project"}),
            json.dumps({**good, "programStamp": "53b74df"}),
            json.dumps({**good, "steps": {**good["steps"], "gcloud": None}}),
            json.dumps({**good, "steps": {k: v for k, v in good["steps"].items() if k != "door"}}),
            json.dumps({**good, "steps": {**good["steps"], "door": "yesterday"}}),
        ]
        for text in bad_cases:
            with self.subTest(text=text[:60]), self.assertRaises(InstallerError):
                core.parse_deploy_state(text, self.PID)
        with self.assertRaises(InstallerError):
            core.new_deploy_state("scs-lims", self.STAMP)
        with self.assertRaises(InstallerError):
            core.mark_deploy_step(core.new_deploy_state(self.PID, self.STAMP), "gcloud", "2026-12-14T15:00:00+07:00")

    def test_reconcile(self):
        state, how = core.reconcile_deploy_state(None, self.PID, self.STAMP)
        self.assertEqual(how, "new")
        done = state
        for step in core.DEPLOY_STEPS:
            done = core.mark_deploy_step(done, step, "2026-12-14T15:00:00+07:00")
        same, how = core.reconcile_deploy_state(done, self.PID, self.STAMP)
        self.assertEqual((how, core.pending_steps(same)), ("same", []))
        other = f"{SHA_NEW}@2026-12-20T09:00:00+07:00"
        reset, how = core.reconcile_deploy_state(done, self.PID, other)
        self.assertEqual(how, "reset")
        self.assertEqual(reset["programStamp"], other)
        self.assertEqual(core.pending_steps(reset), list(core.DEPLOY_STEPS))

    def test_install_state_file_is_not_touched(self):
        install = core.new_install_state(self.PID)
        core.write_install_state(self.tmp, install)
        core.write_deploy_state(self.tmp, core.new_deploy_state(self.PID, self.STAMP))
        self.assertEqual(core.read_install_state(self.tmp, self.PID), install)


class DeployCommandTests(unittest.TestCase):
    PID = "lims-test-lab"

    def all_commands(self):
        cmds = [core.deploy_command(s, self.PID)["args"] for s in core.DEPLOY_STEPS if s != "door"]
        return cmds + [core.cleanup_policy_command(self.PID), core.storage_dry_run_command(self.PID),
                       core.hosting_sites_command(self.PID)]

    def test_step_order(self):
        self.assertEqual(core.DEPLOY_STEPS, ("npmRoot", "npmFunctions", "functions", "firestore", "storage",
                                             "hosting", "door"))
        self.assertEqual(core.deploy_command("npmRoot", self.PID)["args"], ["npm", "ci"])
        self.assertEqual(core.deploy_command("npmFunctions", self.PID)["cwd"], "functions")
        only = {s: core.deploy_command(s, self.PID)["args"][3] for s in ("functions", "firestore", "storage", "hosting")}
        self.assertEqual(only, {"functions": "functions", "firestore": "firestore:rules,firestore:indexes",
                                "storage": "storage", "hosting": "hosting"})
        with self.assertRaises(InstallerError):
            core.deploy_command("door", self.PID)

    def test_firebase_commands_name_the_project_and_never_force_or_debug(self):
        for args in self.all_commands():
            joined = " ".join(args)
            with self.subTest(cmd=joined):
                self.assertNotIn("--force", args)
                self.assertNotIn("--debug", args)
                self.assertNotIn("scs-lims", joined)
                if args[0] == "firebase":
                    i = args.index("--project")
                    self.assertEqual(args[i + 1], self.PID)
                    self.assertIn("--non-interactive", args)

    def test_scs_lims_refused_everywhere(self):
        for fn in (lambda p: core.deploy_command("functions", p), core.cleanup_policy_command,
                   core.storage_dry_run_command, core.hosting_sites_command, core.door_url):
            for pid in ("scs-lims", " SCS-LIMS "):
                with self.subTest(fn=fn, pid=pid), self.assertRaises(InstallerError):
                    fn(pid)

    def test_timeouts_env_and_dry_run(self):
        minutes = {s: core.deploy_command(s, self.PID)["timeout"] // 60 for s in core.DEPLOY_TIMEOUTS}
        self.assertEqual(minutes, {"npmRoot": 20, "npmFunctions": 20, "functions": 30, "firestore": 10,
                                   "storage": 10, "hosting": 60})
        self.assertEqual(core.deploy_command("hosting", self.PID)["env"],
                         {"DEPLOY_TARGET_LABEL": "live: lims-test-lab (LIMS installer)"})
        self.assertEqual(core.deploy_command("functions", self.PID)["env"], {})
        self.assertIn("--dry-run", core.storage_dry_run_command(self.PID))
        self.assertEqual(core.cleanup_policy_command(self.PID)[1:7],
                         ["functions:artifacts:setpolicy", "--location", "asia-southeast1", "--days", "1", "--project"])

    def test_failure_hints(self):
        pid = self.PID
        storage = f"Error: Firebase Storage has not been set up on project '{pid}'. Go to ..."
        self.assertIn("Build > Storage > Get started", core.deploy_failure_hint("storage", pid, storage))
        hosting = "Error: Unable to deploy to Hosting as there is no Hosting site. Use firebase hosting:sites:create"
        self.assertIn("Build > Hosting", core.deploy_failure_hint("hosting", pid, hosting))
        self.assertIn("Deploy again", core.deploy_failure_hint("firestore", pid, "Error: boom"))
        self.assertTrue(core.has_default_hosting_site({"sites": [{"name": "projects/x/sites/x", "type": "DEFAULT_SITE"}]}))
        self.assertFalse(core.has_default_hosting_site({"sites": [{"type": "USER_SITE"}]}))
        self.assertFalse(core.has_default_hosting_site(None))


class DoorVerdictTests(unittest.TestCase):
    def test_verdicts(self):
        body401 = '{"error":{"message":"You must be logged in to call this function.","status":"UNAUTHENTICATED"}}'
        ok, text = core.door_verdict(401, body401)
        self.assertTrue(ok)
        self.assertIn("door open", text)
        self.assertTrue(core.door_verdict(401, "")[0])
        self.assertTrue(core.door_verdict(400, '{"error":{"status":"UNAUTHENTICATED"}}')[0])
        ok, text = core.door_verdict(403, "<html><title>403 Forbidden</title></html>")
        self.assertFalse(ok)
        self.assertIn("door closed", text)
        ok, text = core.door_verdict(500, "x" * 500)
        self.assertFalse(ok)
        self.assertIn("unexpected", text)
        self.assertIn("HTTP 500", text)
        self.assertIn("x" * 200, text)
        self.assertNotIn("x" * 201, text)
        self.assertFalse(core.door_verdict(404, "Not Found")[0])
        self.assertFalse(core.door_verdict(200, '{"result":{"ok":true}}')[0])

    def test_url_and_closed_steps(self):
        self.assertEqual(core.door_url("lims-test-lab"),
                         "https://asia-southeast1-lims-test-lab.cloudfunctions.net/pingFunctions")
        steps = core.door_closed_steps("lims-test-lab")
        for part in ("lims-test-lab", "Cloud Run", "pingfunctions", "allUsers", "Cloud Run Invoker"):
            self.assertIn(part, steps)


class TokenCreatorTests(unittest.TestCase):
    def test_steps_text(self):
        sa = core.default_compute_service_account("123456789012")
        self.assertEqual(sa, "123456789012-compute@developer.gserviceaccount.com")
        text = core.token_creator_steps("lims-test-lab", sa)
        for part in ("console.cloud.google.com", "lims-test-lab", "IAM & Admin > Service Accounts",
                     f"Click {sa}", "Principals with access", "Grant access", f"New principals: {sa}",
                     "Service Account Token Creator", "Save", "auth/insufficient-permission",
                     "IAM Service Account Credentials API"):
            self.assertIn(part, text)
        order = [text.index(p) for p in ("Service Accounts", "Principals with access", "Grant access",
                                         "New principals", "Token Creator", "Click Save")]
        self.assertEqual(order, sorted(order))

    def test_project_number_sources(self):
        projects = [{"projectId": "other", "projectNumber": "1"},
                    {"projectId": "lims-test-lab", "projectNumber": "123456789012"}]
        self.assertEqual(core.project_number_from_projects(projects, "lims-test-lab"), "123456789012")
        self.assertIsNone(core.project_number_from_projects(projects, "missing"))
        self.assertIsNone(core.project_number_from_projects(None, "lims-test-lab"))
        self.assertEqual(core.project_number_from_app_id(GOOD_SDK["appId"]), "123456789012")
        self.assertIsNone(core.project_number_from_app_id("nonsense"))
        for bad in ("", "12a", "123-compute"):
            with self.subTest(bad=bad), self.assertRaises(InstallerError):
                core.default_compute_service_account(bad)


class LiveModule:
    """Mixin: the window module (tkinter is imported, no window is made)."""

    @classmethod
    def setUpClass(cls):
        import lims_installer
        cls.li = lims_installer


class RunCliEnvTests(LiveModule, unittest.TestCase):
    def test_cli_env_has_no_debug_log_and_no_credentials_variables(self):
        seen = {}

        def fake_run(args, cwd, env=None, timeout=180, input_text=None):
            seen.update(args=args, env=env, timeout=timeout)
            return 0, "\x1b[1mok\x1b[22m", ""

        dirty = {"GOOGLE_APPLICATION_CREDENTIALS": "C:/k.json", "DEBUG": "1", "FIREBASE_TOKEN": "t",
                 "GOOGLE_CLOUD_PROJECT": "scs-lims", "GCLOUD_PROJECT": "scs-lims"}
        with mock.patch.dict(os.environ, dirty), mock.patch.object(self.li, "run", fake_run), \
                mock.patch.object(self.li, "tool_path", lambda name: f"C:/bin/{name}.cmd"):
            code, out = self.li.run_cli(["firebase", "deploy"], Path("."), 60, {"DEPLOY_TARGET_LABEL": "L"})
        self.assertEqual((code, out), (0, "ok"))
        env = seen["env"]
        for name in dirty:
            self.assertNotIn(name, env)
        self.assertEqual(env["FIREBASE_DEBUG_PATH"], self.li.DEBUG_LOG_SINK)
        self.assertEqual(env["DEPLOY_TARGET_LABEL"], "L")
        self.assertEqual(seen["args"], ["C:/bin/firebase.cmd", "deploy"])
        self.assertEqual(seen["timeout"], 60)


class UpdateFlowTests(LiveModule, UpdateLayout):
    """lims_installer.check_update / run_update with git replaced."""

    def listing(self):
        return {"branch": "master", "head": SHA_NEW, "listed": list(self.listed),
                "changed_all": ["src/c.ts", ".env", "docs/elsewhere.md"]}

    def test_update_writes_files_then_one_record_section(self):
        li = self.li
        before = self.snapshot(self.lab)
        lines = []
        with mock.patch.object(li, "MAIN_DIR", self.main), mock.patch.object(li, "source_listing", self.listing):
            info = li.check_update(str(self.lab))
            ok = li.run_update(info, lambda s, t, d: lines.append((s, t, d)))
            again = li.check_update(str(self.lab))
        self.assertTrue(ok, lines)
        self.assertEqual(info["uncommitted"], ["src/c.ts"])  # program files only
        record = (self.lab / "docs" / "INSTALL_RECORD.md").read_text(encoding="utf-8")
        self.assertTrue(record.startswith(before["docs/INSTALL_RECORD.md"].decode("utf-8")))  # appended only
        self.assertEqual(record.count(core.UPDATE_SECTION_TITLE), 1)
        self.assertEqual(last_record_values(record), (SHA_NEW, "master", 1))
        self.assertTrue(core.program_stamp(record).startswith(SHA_NEW + "@"))
        after = self.snapshot(self.lab)
        for rel in (".env", "install-state.json", "deploy-state.json", ".firebaserc", "docs/old-moved.md",
                    "docs/validation-reports/lab-report.md"):
            self.assertEqual(after[rel], before[rel], rel)
        self.assertEqual((again["plan"]["new"], again["plan"]["changed"]), ([], []))

    def test_update_refuses_main_folder_and_scs_lims(self):
        li = self.li
        with mock.patch.object(li, "MAIN_DIR", self.main), mock.patch.object(li, "source_listing", self.listing):
            with self.assertRaises(InstallerError):
                li.check_update(str(self.main))
            (self.lab / ".firebaserc").write_text(json.dumps({"projects": {"default": "scs-lims"}}),
                                                  encoding="utf-8")
            with self.assertRaises(InstallerError):
                li.check_update(str(self.lab))

    def test_files_changed_since_check_stops_before_writing(self):
        li = self.li
        lines = []
        with mock.patch.object(li, "MAIN_DIR", self.main), mock.patch.object(li, "source_listing", self.listing):
            info = li.check_update(str(self.lab))
            self.put(self.main, "src/d.ts", "another\n")
            self.listed.append("src/d.ts")
            before = self.snapshot(self.lab)
            self.assertFalse(li.run_update(info, lambda s, t, d: lines.append((s, t, d))))
        self.assertEqual(lines[-1][0], "FAIL")
        self.assertEqual(self.snapshot(self.lab), before)


class DeployFlowTests(LiveModule, TempCase):
    """lims_installer.run_deploy with the CLI and the HTTP probe replaced."""

    PID = "lims-test-lab"
    SA = "123456789012-compute@developer.gserviceaccount.com"
    DOOR_OPEN = (401, '{"error":{"message":"You must be logged in to call this function.","status":"UNAUTHENTICATED"}}')

    def setUp(self):
        super().setUp()
        self.main = self.tmp / "LIMS-New"
        self.main.mkdir()
        self.lab = make_lab_folder(self.tmp, project=self.PID)
        (self.lab / "docs" / "INSTALL_RECORD.md").write_text(first_record(), encoding="utf-8")
        self.key = write_key(self.tmp, project_id=self.PID)
        self.calls = []
        self.lines = []
        self.fail = {}  # "functions" / "storage" / ... -> (code, output) or a list of them
        self.door = self.DOOR_OPEN

    def deploy(self, stamp=None):
        li = self.li

        def fake_cli(args, cwd, timeout, extra_env=None):
            self.calls.append((list(args), Path(cwd), timeout, dict(extra_env or {})))
            key = args[3] if args[:2] == ["firebase", "deploy"] else " ".join(args[:2])
            answer = self.fail.get(key)
            if isinstance(answer, list):
                return answer.pop(0)
            return answer or (0, "Deploy complete!")

        def fake_probe(pid):
            self.calls.append((["probe", core.door_url(pid)], None, 30, {}))
            return self.door

        result = {"project_id": self.PID, "lab": self.lab, "service_account": self.SA,
                  "stamp": stamp or core.read_program_stamp(self.lab)}
        with mock.patch.object(li, "MAIN_DIR", self.main), mock.patch.object(li, "run_cli", fake_cli), \
                mock.patch.object(li, "probe_door", fake_probe):
            return li.run_deploy({"key": str(self.key)}, result, lambda s, t, d: self.lines.append((s, t, d)))

    def state(self):
        return core.read_deploy_state(self.lab, self.PID)

    def test_order_records_every_step_then_prints_token_steps(self):
        self.assertTrue(self.deploy(), self.lines)
        args = [c[0] for c in self.calls]
        self.assertEqual(len(args), 7)
        self.assertEqual((args[0], self.calls[0][1]), (["npm", "ci"], self.lab))
        self.assertEqual((args[1], self.calls[1][1]), (["npm", "ci"], self.lab / "functions"))
        self.assertEqual([a[3] for a in args[2:6]],
                         ["functions", "firestore:rules,firestore:indexes", "storage", "hosting"])
        self.assertEqual(args[6][0], "probe")
        self.assertTrue(all(c[1] == self.lab for c in self.calls[2:6]))
        self.assertEqual(self.calls[5][3], {"DEPLOY_TARGET_LABEL": f"live: {self.PID} (LIMS installer)"})
        self.assertEqual([c[2] for c in self.calls[:6]], [1200, 1200, 1800, 600, 600, 3600])
        self.assertEqual(core.pending_steps(self.state()), [])
        self.assertIn("Service Account Token Creator", self.lines[-2][1])
        self.assertIn(self.SA, self.lines[-2][1])
        self.assertEqual(self.lines[-1][1], f"Site: https://{self.PID}.web.app")
        for a in args:
            self.assertNotIn("--force", a)
            self.assertNotIn("--debug", a)
            self.assertNotIn("scs-lims", " ".join(a))

    def test_second_deploy_runs_nothing(self):
        self.assertTrue(self.deploy())
        snapshot = (self.lab / core.DEPLOY_STATE_FILE).read_bytes()
        self.calls.clear()
        self.lines.clear()
        self.assertTrue(self.deploy())
        self.assertEqual(self.calls, [])
        passes = [d for s, t, d in self.lines if s == "PASS"]
        self.assertEqual(len(passes), len(core.DEPLOY_STEPS))
        self.assertTrue(all(d.startswith("already done") for d in passes))
        self.assertEqual((self.lab / core.DEPLOY_STATE_FILE).read_bytes(), snapshot)
        self.assertIn("Token Creator", self.lines[-2][1])  # always printed

    def test_failure_stops_records_nothing_for_it_and_resumes(self):
        self.fail["storage"] = (1, "i  deploying storage\nError: Firebase Storage has not been set up on project "
                                   f"'{self.PID}'. Go to https://console.firebase.google.com/project/{self.PID}/storage")
        self.assertFalse(self.deploy())
        steps = self.state()["steps"]
        self.assertTrue(all(steps[s] for s in ("npmRoot", "npmFunctions", "functions", "firestore")))
        self.assertEqual((steps["storage"], steps["hosting"], steps["door"]), (None, None, None))
        fail = [line for line in self.lines if line[0] == "FAIL"]
        self.assertEqual(len(fail), 1)
        self.assertIn("storage", fail[0][1])
        self.assertIn("exit 1", fail[0][2])
        self.assertIn("Build > Storage > Get started", fail[0][2])
        self.assertFalse(any(c[0][:4] == ["firebase", "deploy", "--only", "hosting"] for c in self.calls))
        del self.fail["storage"]
        self.calls.clear()
        self.assertTrue(self.deploy())
        self.assertEqual([c[0][3] if c[0][0] == "firebase" else c[0][0] for c in self.calls],
                         ["storage", "hosting", "probe"])

    def test_program_change_makes_every_step_pending_again(self):
        self.assertTrue(self.deploy())
        core.append_text_lf(self.lab / "docs" / "INSTALL_RECORD.md",
                            update_section(written_changed=[], uncommitted=[], lab_only=[]))
        self.calls.clear()
        self.lines.clear()
        self.assertTrue(self.deploy())
        self.assertEqual(len(self.calls), 7)
        self.assertTrue(any("every step is pending again" in t for s, t, d in self.lines if s == "INFO"))
        self.assertEqual(self.state()["programStamp"], f"{SHA_NEW}@2026-12-20T09:00:00+07:00")

    def test_stale_check_is_refused_before_anything_runs(self):
        self.assertFalse(self.deploy(stamp=f"{SHA_NEW}@2026-12-20T09:00:00+07:00"))
        self.assertEqual(self.calls, [])
        self.assertIn("changed since Check deploy", self.lines[-1][2])
        self.assertFalse((self.lab / core.DEPLOY_STATE_FILE).exists())

    def test_cleanup_policy_question_answered_without_force(self):
        question = (1, "Error: Functions successfully deployed but could not set up cleanup policy in location "
                       "asia-southeast1. Pass the --force option to automatically set up a cleanup policy or run "
                       "'firebase functions:artifacts:setpolicy' to manually set up a cleanup policy.")
        self.fail["functions"] = [question, (0, "Deploy complete!")]
        self.assertTrue(self.deploy(), self.lines)
        args = [c[0] for c in self.calls]
        self.assertEqual(args[2][3], "functions")
        self.assertEqual(args[3][:2], ["firebase", "functions:artifacts:setpolicy"])
        self.assertNotIn("--force", args[3])
        self.assertEqual(args[4][3], "functions")
        self.assertEqual(args[5][3], "firestore:rules,firestore:indexes")
        self.assertTrue(self.state()["steps"]["functions"])

    def test_other_functions_failure_is_not_retried(self):
        self.fail["functions"] = (1, "Error: There was an error deploying functions")
        self.assertFalse(self.deploy())
        self.assertEqual([c[0][3] if c[0][0] == "firebase" else c[0][0] for c in self.calls],
                         ["npm", "npm", "functions"])
        self.assertIsNone(self.state()["steps"]["functions"])

    def test_door_closed_fails_with_steps_and_is_not_recorded(self):
        self.door = (403, "<html><title>403 Forbidden</title></html>")
        self.assertFalse(self.deploy())
        self.assertIsNone(self.state()["steps"]["door"])
        fail = [line for line in self.lines if line[0] == "FAIL"][0]
        self.assertIn("door closed", fail[2])
        self.assertIn("allUsers", fail[2])
        self.assertIn("Token Creator", self.lines[-2][1])  # still printed
        self.door = self.DOOR_OPEN
        self.calls.clear()
        self.assertTrue(self.deploy())
        self.assertEqual([c[0][0] for c in self.calls], ["probe"])


class DeployCheckScriptsTests(LiveModule, TempCase):
    def test_scripts_must_match_the_main_folder(self):
        li = self.li
        main = self.tmp / "LIMS-New"
        lab = make_lab_folder(self.tmp)
        for base in (main, lab):
            for rel in li.DEPLOY_SCRIPTS:
                (base / rel).parent.mkdir(parents=True, exist_ok=True)
                (base / rel).write_text("same\n", encoding="utf-8")
        checker = li.DeployChecker({"lab": str(lab), "key": ""}, lambda *a: None)
        checker.work_dir.rmdir()
        checker.result["lab"] = lab
        with mock.patch.object(li, "MAIN_DIR", main):
            self.assertIn("same", checker.scripts())
            (lab / li.DEPLOY_SCRIPTS[1]).write_text("old\n", encoding="utf-8")
            with self.assertRaises(InstallerError) as ctx:
                checker.scripts()
        self.assertIn("run Update program files first", str(ctx.exception))


if __name__ == "__main__":
    unittest.main()
