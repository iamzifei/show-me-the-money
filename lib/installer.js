/**
 * Safe installer / upgrader for the money-* skills.
 *
 * Replaces the v2 behaviour ("delete each skill dir, copy the new one, and if
 * anything fails halfway you are left half-installed"). Flow:
 *
 *   1. Lock        — refuse to run if another install holds the lock.
 *   2. Detect      — compare installed files against the hashes recorded in the
 *                    manifest at the last install. Any difference = the user
 *                    edited a file; refuse unless `force` is set.
 *   3. Stage       — copy the new version into a staging dir next to the
 *                    destination (same filesystem, so renames are atomic).
 *   4. Backup+swap — for each skill: move the old dir into the backup folder,
 *                    then rename the staged dir into place.
 *   5. Rollback    — if any step of 4 throws, put every old dir back and remove
 *                    the new ones, so the install is exactly as before.
 *   6. Manifest    — record the version and the sha256 of every installed file.
 *
 * Skill dirs that are symlinks (a developer linking to a git checkout) are
 * never replaced — overwriting them would write into the user's repo.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const MANIFEST = ".smtm-manifest.json";
const LOCK = ".smtm-install.lock";
const LOCK_STALE_MS = 10 * 60 * 1000; // a lock older than this is from a crashed run

// Only directories named money or money-* belong to this package.
const isOurSkill = (name) => /^money(-|$)/.test(name);

function sha256(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

// List files under dir as paths relative to base, using "/" separators.
function listFiles(dir, base = dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listFiles(p, base));
    else out.push(path.relative(base, p).split(path.sep).join("/"));
  }
  return out;
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function readManifest(destDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(destDir, MANIFEST), "utf8"));
  } catch {
    return null; // first install, or a v2 install that never wrote one
  }
}

function acquireLock(destDir) {
  const lock = path.join(destDir, LOCK);
  try {
    const age = Date.now() - Number(fs.readFileSync(lock, "utf8"));
    if (age < LOCK_STALE_MS) return null;
    fs.rmSync(lock, { force: true }); // stale lock from a crashed run
  } catch {
    /* no lock present */
  }
  try {
    fs.writeFileSync(lock, String(Date.now()), { flag: "wx" }); // wx = fail if it exists
    return lock;
  } catch {
    return null;
  }
}

/**
 * Files the user changed since the last install, as "skill/relative/path".
 * Only files recorded in the manifest can be judged; without a manifest
 * (v2 installs) nothing is reported, and the backup is the safety net.
 */
function findModified(destDir, manifest, skills) {
  if (!manifest) return [];
  const modified = [];
  for (const [rel, hash] of Object.entries(manifest.files || {})) {
    const skill = rel.split("/")[0];
    if (!skills.includes(skill)) continue;
    const file = path.join(destDir, ...rel.split("/"));
    if (fs.existsSync(file) && sha256(file) !== hash) modified.push(rel);
  }
  return modified.sort();
}

/**
 * Install or upgrade the skills found in srcDir into destDir.
 *
 * @param {object} o
 * @param {string} o.srcDir      package's skills/ folder
 * @param {string} o.destDir     e.g. ~/.claude/skills
 * @param {string} o.version     version being installed
 * @param {string} o.backupRoot  where old versions are kept, e.g. ~/.smtm/backups
 * @param {boolean} [o.force]    replace even if the user edited installed files
 * @param {number} [o._failAfterSwaps] test hook: throw after N successful swaps
 * @returns {{status: "installed"|"conflict"|"locked"|"rolled_back", ...}}
 */
function installSkills(o) {
  const { srcDir, destDir, version, backupRoot, force = false } = o;
  fs.mkdirSync(destDir, { recursive: true });

  const lock = acquireLock(destDir);
  if (!lock) return { status: "locked" };

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const staging = path.join(destDir, `.smtm-staging-${stamp}`);
  try {
    const skills = fs
      .readdirSync(srcDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && isOurSkill(d.name))
      .map((d) => d.name)
      .sort();

    // Leave developer symlinks alone.
    const skippedSymlinks = skills.filter((s) => {
      try {
        return fs.lstatSync(path.join(destDir, s)).isSymbolicLink();
      } catch {
        return false;
      }
    });
    const targets = skills.filter((s) => !skippedSymlinks.includes(s));

    const manifest = readManifest(destDir);
    const modified = findModified(destDir, manifest, targets);
    if (modified.length && !force) return { status: "conflict", modified, skippedSymlinks };

    // Stage the full new version first; nothing in destDir changes yet.
    for (const s of targets) copyDir(path.join(srcDir, s), path.join(staging, s));

    const backupDir = path.join(backupRoot, stamp);
    const swapped = []; // { skill, hadOld }
    try {
      for (const s of targets) {
        if (o._failAfterSwaps !== undefined && swapped.length >= o._failAfterSwaps) {
          throw new Error("injected failure (test hook)");
        }
        const live = path.join(destDir, s);
        const hadOld = fs.existsSync(live);
        if (hadOld) {
          fs.mkdirSync(backupDir, { recursive: true });
          // Copy-then-remove instead of rename: backupRoot may be on another filesystem.
          copyDir(live, path.join(backupDir, s));
          fs.rmSync(live, { recursive: true, force: true });
        }
        swapped.push({ skill: s, hadOld });
        fs.renameSync(path.join(staging, s), live);
      }
    } catch (e) {
      // Roll back in reverse order: drop the new dir, restore the old one.
      for (const { skill, hadOld } of swapped.reverse()) {
        const live = path.join(destDir, skill);
        fs.rmSync(live, { recursive: true, force: true });
        if (hadOld) copyDir(path.join(backupDir, skill), live);
      }
      return { status: "rolled_back", error: e.message, backupDir };
    }

    // Record what is now installed so the next upgrade can spot user edits.
    const files = {};
    const prior = (manifest && manifest.files) || {};
    for (const [rel, h] of Object.entries(prior)) {
      if (skippedSymlinks.includes(rel.split("/")[0])) files[rel] = h;
    }
    for (const s of targets) {
      for (const rel of listFiles(path.join(destDir, s))) {
        files[`${s}/${rel}`] = sha256(path.join(destDir, s, ...rel.split("/")));
      }
    }
    fs.writeFileSync(
      path.join(destDir, MANIFEST),
      JSON.stringify({ version, installedAt: new Date().toISOString(), files }, null, 2)
    );
    return {
      status: "installed",
      installed: targets,
      skippedSymlinks,
      backupDir: fs.existsSync(backupDir) ? backupDir : null,
      overwrittenEdits: modified,
    };
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
    fs.rmSync(lock, { force: true });
  }
}

module.exports = { installSkills, MANIFEST };
