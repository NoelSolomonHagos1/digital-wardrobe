"""Package the final working tree using a manifest of reviewed source paths."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import re

root = Path(__file__).resolve().parents[1]
manifest = root / "scripts/submission-files.txt"
files = [Path(line) for line in manifest.read_text().splitlines() if line]
patterns = [rb"AIza[\w-]{35}", rb"-----BEGIN (?:RSA |EC )?PRIVATE KEY-----",
            rb"postgres(?:ql)?://[^\s/:]+:[^\s@]+@", rb"\bsbp_[a-f0-9]{40}\b"]
for path in files:
    target = root / path
    if (not target.resolve().is_relative_to(root) or target.is_symlink()
            or path.is_absolute() or ".." in path.parts or
            any(p in {".git","node_modules",".vercel","dist"} for p in path.parts)
            or (path.name.startswith(".env") and path.name != ".env.example")):
        raise SystemExit(f"Unsafe archive path: {path}")
    if any(re.search(pattern,target.read_bytes()) for pattern in patterns):
        raise SystemExit(f"Possible credential in {path}. Review before packaging.")
with ZipFile(root / "Drobe-Final.zip","w",ZIP_DEFLATED) as archive:
    for path in files:
        archive.write(root / path, path.as_posix())
print(f"Created Drobe-Final.zip with {len(files)} reviewed files")
