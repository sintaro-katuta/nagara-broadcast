"""Connect the local ACE-Step checkout to its locked Apple Silicon environment."""

import base64
import csv
import hashlib
import io
import os
import sys
import sysconfig
import tempfile
from pathlib import Path


COEFFICIENTS = "pytorch_wavelets/dtcwt/coeffs.py"
ORIGINAL = "7ee292015dba19eb6f5a1c632494135b20547727dd84c6ead1466a1e3eb02a4d"
UPDATED = "d2f618d3fd30a7f1293a5a2ca8d553e68596455ee352e21e360d234dc79a5f02"


def replace_file(path: Path, data: bytes) -> None:
    """Replace one regular file without modifying hard-linked package caches."""
    if path.is_symlink():
        raise ValueError(f"Unexpected symbolic link at {path}")
    if path.is_file() and path.read_bytes() == data:
        return
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        temp.write(data)
    try:
        os.replace(temp.name, path)
    finally:
        Path(temp.name).unlink(missing_ok=True)


def prepare(site: Path, checkout: Path) -> None:
    """Migrate the exact 1.3.0 wheel and link only this local checkout."""
    module = site / COEFFICIENTS
    record = site / "pytorch_wavelets-1.3.0.dist-info" / "RECORD"
    if not (checkout / "acestep" / "handler.py").is_file():
        raise ValueError("Missing local ACE-Step checkout")
    for path in (module, record):
        if path.is_symlink() or not path.resolve().is_relative_to(site.resolve()):
            raise ValueError(f"Unexpected path at {path}")

    data = module.read_bytes()
    if hashlib.sha256(data).hexdigest() not in (ORIGINAL, UPDATED):
        raise ValueError("Unexpected pytorch-wavelets release or local edits")
    # setuptools removed pkg_resources. Keep the binary stream interface.
    data = data.replace(b"from pkg_resources import resource_stream",
                        b"from importlib.resources import files").replace(
        b"with resource_stream('pytorch_wavelets.dtcwt.data', basename + '.npz') as f:",
        b"with files('pytorch_wavelets.dtcwt.data').joinpath(basename + '.npz').open('rb') as f:",
    )
    digest = hashlib.sha256(data)
    if digest.hexdigest() != UPDATED:
        raise ValueError("Unexpected result of the resource loader update")
    rows = list(csv.reader(io.StringIO(record.read_text())))
    entries = [row for row in rows if row and row[0] == COEFFICIENTS]
    if len(entries) != 1:
        raise ValueError("Unexpected pytorch-wavelets RECORD")
    encoded = base64.urlsafe_b64encode(digest.digest()).rstrip(b"=").decode("ascii")
    entries[0][1:] = [f"sha256={encoded}", str(len(data))]
    result = io.StringIO()
    csv.writer(result, lineterminator="\n").writerows(rows)
    replace_file(module, data)
    replace_file(record, result.getvalue().encode())
    relative = os.path.relpath(checkout, site)
    replace_file(site / "nagara_ace.pth", (relative + "\n").encode())


if __name__ == "__main__":
    source = Path(__file__).resolve().parents[2] / "data" / "ace-step"
    venv = source / ".venv"
    site_packages = Path(sysconfig.get_path("purelib"))
    if (Path(sys.prefix).resolve() != venv.resolve() or sys.prefix == sys.base_prefix
            or not site_packages.resolve().is_relative_to(venv.resolve())):
        raise SystemExit("Run with data/ace-step/.venv/bin/python")
    prepare(site_packages, source)
