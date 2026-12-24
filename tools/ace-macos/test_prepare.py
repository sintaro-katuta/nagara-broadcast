"""Verify installation and failure modes without starting ACE-Step."""

import hashlib
import sysconfig
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from prepare import COEFFICIENTS, ORIGINAL, UPDATED, prepare


class PrepareTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.checkout = Path(temp.name)
        (self.checkout / "acestep").mkdir()
        (self.checkout / "acestep" / "handler.py").touch()
        self.site = self.checkout / ".venv" / "lib" / "python3.12" / "site-packages"
        self.module = self.site / COEFFICIENTS
        self.module.parent.mkdir(parents=True)
        self.record = self.site / "pytorch_wavelets-1.3.0.dist-info" / "RECORD"
        self.record.parent.mkdir()
        self.record.write_text(f"{COEFFICIENTS},,\nother.py,,\n")

    def test_exact_wheel_update_is_idempotent(self):
        installed = Path(sysconfig.get_path("purelib")) / COEFFICIENTS
        original = installed.read_bytes().replace(
            b"from importlib.resources import files", b"from pkg_resources import resource_stream"
        ).replace(
            b"files('pytorch_wavelets.dtcwt.data').joinpath(basename + '.npz').open('rb')",
            b"resource_stream('pytorch_wavelets.dtcwt.data', basename + '.npz')",
        )
        self.assertEqual(hashlib.sha256(original).hexdigest(), ORIGINAL)
        self.module.write_bytes(original)
        prepare(self.site, self.checkout)
        record = self.record.read_bytes()
        prepare(self.site, self.checkout)
        self.assertEqual(hashlib.sha256(self.module.read_bytes()).hexdigest(), UPDATED)
        self.assertEqual(record, self.record.read_bytes())
        self.assertIn(b"other.py,,", record)
        relative = (self.site / "nagara_ace.pth").read_text().strip()
        self.assertEqual((self.site / relative).resolve(), self.checkout.resolve())

    def test_unknown_file_is_preserved(self):
        self.module.write_bytes(b"local edits")
        with self.assertRaisesRegex(ValueError, "local edits"):
            prepare(self.site, self.checkout)
        self.assertEqual(self.module.read_bytes(), b"local edits")
        self.assertFalse((self.site / "nagara_ace.pth").exists())

    def test_external_path_is_rejected(self):
        self.module.symlink_to(self.checkout / "acestep" / "handler.py")
        with self.assertRaisesRegex(ValueError, "Unexpected path"):
            prepare(self.site, self.checkout)

    def test_coefficient_resource_can_be_opened(self):
        from pytorch_wavelets.dtcwt.coeffs import biort

        self.assertEqual(len(biort("near_sym_a")), 4)
