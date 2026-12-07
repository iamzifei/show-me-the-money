/**
 * Safe installer / upgrader / uninstaller for the money-* skills.
 *
 * Replaces the v2 behaviour ("delete each skill dir, copy the new one, and if
 * anything fails halfway you are left half-installed"). Install flow:
 *
 *   1. Lock        — refuse to run if another install holds the lock.
 *   2. Detect      — compare installed files against the sha256 recorded in the
 *                    manifest at the last install. A changed, deleted-from-
 *                    manifest or newly added file = the user edited the skill;
 *                    refuse unless `force` is set.
 *   3. Stage       — copy the new version into a staging dir next to the
 *                    destination (same filesystem, so the final rename is atomic).
 *   4. Swap        — for each skill: copy the old dir to the backup folder,
 *                    remove it, rename the staged dir into place. Skills that the
 *                    new version no longer ships are backed up and removed too.
 *   5. Manifest    — written to a temp file, then renamed into place.
 *   6. Rollback    — if any of 4–5 throws, every touched skill is restored from
 *                    the backup, so the install is exactly as before.
 *
 * Skill dirs that are symlinks (a developer linking to a git checkout) are
 * never replaced or deleted — doing so would write into the user's repo.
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

function isSymlink(p) {
  try {
    return fs.lstatSync(p).isSymbolicLink();
  } catch {
    return false;
  }
}

function readManifest(destDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(destDir, MANIFEST), "utf8"));
  } catch {
    return null; // first install, or a v2 install that never wrote one
  }
}

// Atomic manifest write: temp file + rename, so a crash never leaves half a file.
function writeManifest(destDir, data) {
  const tmp = path.join(destDir, `${MANIFEST}.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, path.join(destDir, MANIFEST));
}

// Known limitation: two processes that both find a stale lock at the same
// instant can race; acceptable for an interactive installer.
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

// Skill names recorded in a manifest.
function manifestSkills(manifest) {
  return [...new Set(Object.keys((manifest && manifest.files) || {}).map((r) => r.split("/")[0]))];
}

/**
 * Files the user changed since the last install, as "skill/relative/path":
 * edited files, plus files that exist on disk but were not installed by us.
 * Without a manifest (v2 installs) nothing can be judged; the backup is the net.
 */
function findModified(destDir, manifest, skills) {
  if (!manifest) return [];
  const files = manifest.files || {};
  const modified = [];
  for (const skill of skills) {
    const dir = path.join(destDir, skill);
    if (!fs.existsSync(dir) || isSymlink(dir)) continue;
    if (!manifestSkills(manifest).includes(skill)) continue; // not installed by us before
    for (const rel of listFiles(dir)) {
      const key = `${skill}/${rel}`;
      if (!(key in files) || sha256(path.join(dir, ...rel.split("/"))) !== files[key]) modified.push(key);
    }
  }
  return modified.sort();
}

/**
 * Replace (or remove) a set of skill dirs transactionally.
 * plan: [{ skill, from: stagedDir|null }] — from=null means remove.
 * Returns the list of journal entries; throws after rolling back on failure.
 */
function applyPlan(plan, destDir, backupDir, hooks = {}) {
  const journal = [];
  try {
    for (const step of plan) {
      if (hooks._failAfterSwaps !== undefined && journal.length >= hooks._failAfterSwaps) {
        throw new Error("injected failure (test hook)");
      }
      const live = path.join(destDir, step.skill);
      const entry = { skill: step.skill, hadOld: fs.existsSync(live), backedUp: false, touched: false };
      journal.push(entry);
      if (entry.hadOld) {
        fs.mkdirSync(backupDir, { recursive: true });
        // Copy rather than rename: backupDir may be on another filesystem.
        copyDir(live, path.join(backupDir, step.skill));
        entry.backedUp = true;
        entry.touched = true; // from here on, live may be partly gone
        if (hooks._failDuringRemove) {
          fs.rmSync(path.join(live, fs.readdirSync(live)[0]), { force: true });
          throw new Error("injected failure during remove (test hook)");
        }
        fs.rmSync(live, { recursive: true, force: true });
      }
      if (step.from) {
        entry.touched = true;
        fs.renameSync(step.from, live);
      }
    }
    if (hooks.afterSwap) hooks.afterSwap();
    return journal;
  } catch (e) {
    const problems = rollback(journal, destDir, backupDir);
    e.rollbackProblems = problems;
    throw e;
  }
}

// Undo applyPlan in reverse order. Returns a list of skills it could not restore.
function rollback(journal, destDir, backupDir) {
  const problems = [];
  for (const entry of [...journal].reverse()) {
    if (!entry.touched) continue;
    const live = path.join(destDir, entry.skill);
    try {
      fs.rmSync(live, { recursive: true, force: true });
      if (entry.hadOld && entry.backedUp) copyDir(path.join(backupDir, entry.skill), live);
    } catch (e) {
      problems.push(`${entry.skill}: ${e.message}`);
    }
  }
  return problems;
}

function failure(e, backupDir) {
  if (e.rollbackProblems && e.rollbackProblems.length) {
    return { status: "rollback_failed", error: e.message, problems: e.rollbackProblems, backupDir };
  }
  return { status: "rolled_back", error: e.message, backupDir };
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
 * Test hooks: _failAfterSwaps (number), _failDuringRemove, _failManifest.
 * @returns {{status: "installed"|"conflict"|"locked"|"rolled_back"|"rollback_failed", ...}}
 */
function installSkills(o) {
  const { srcDir, destDir, version, backupRoot, force = false } = o;
  fs.mkdirSync(destDir, { recursive: true });

  const lock = acquireLock(destDir);
  if (!lock) return { status: "locked" };

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const staging = path.join(destDir, `.smtm-staging-${stamp}`);
  const backupDir = path.join(backupRoot, stamp);
  try {
    const skills = fs
      .readdirSync(srcDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && isOurSkill(d.name))
      .map((d) => d.name)
      .sort();
    const manifest = readManifest(destDir);

    const skippedSymlinks = skills.filter((s) => isSymlink(path.join(destDir, s)));
    const targets = skills.filter((s) => !skippedSymlinks.includes(s));
    // Skills we installed before that this version no longer ships.
    const dropped = manifestSkills(manifest).filter(
      (s) => !skills.includes(s) && fs.existsSync(path.join(destDir, s)) && !isSymlink(path.join(destDir, s))
    );

    const modified = findModified(destDir, manifest, [...targets, ...dropped]);
    if (modified.length && !force) return { status: "conflict", modified, skippedSymlinks };

    // Stage the full new version first; nothing in destDir changes yet.
    for (const s of targets) copyDir(path.join(srcDir, s), path.join(staging, s));

    const plan = [
      ...targets.map((s) => ({ skill: s, from: path.join(staging, s) })),
      ...dropped.map((s) => ({ skill: s, from: null })),
    ];
    try {
      applyPlan(plan, destDir, backupDir, {
        ...o,
        // The manifest is part of the transaction: if it can't be written, roll back.
        afterSwap: () => {
          if (o._failManifest) throw new Error("injected manifest failure (test hook)");
          const files = {};
          for (const [rel, h] of Object.entries((manifest && manifest.files) || {})) {
            if (skippedSymlinks.includes(rel.split("/")[0])) files[rel] = h;
          }
          for (const s of targets) {
            for (const rel of listFiles(path.join(destDir, s))) {
              files[`${s}/${rel}`] = sha256(path.join(destDir, s, ...rel.split("/")));
            }
          }
          writeManifest(destDir, { version, installedAt: new Date().toISOString(), files });
        },
      });
    } catch (e) {
      return failure(e, backupDir);
    }
    return {
      status: "installed",
      installed: targets,
      removed: dropped,
      skippedSymlinks,
      backupDir: fs.existsSync(backupDir) ? backupDir : null,
      overwrittenEdits: modified,
    };
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
    fs.rmSync(path.join(destDir, `${MANIFEST}.tmp`), { force: true });
    fs.rmSync(lock, { force: true });
  }
}

/**
 * Remove installed money-* skills (those in the manifest, plus any money*
 * dir when there is no manifest). Same safety rules as install: lock,
 * refuse user edits unless force, back up first, never delete symlinks.
 */
function uninstallSkills({ destDir, backupRoot, force = false }) {
  if (!fs.existsSync(destDir)) return { status: "removed", removed: [], skippedSymlinks: [], backupDir: null };
  const lock = acquireLock(destDir);
  if (!lock) return { status: "locked" };
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupDir = path.join(backupRoot, stamp);
  try {
    const manifest = readManifest(destDir);
    const candidates = manifest
      ? manifestSkills(manifest)
      : fs.readdirSync(destDir).filter(isOurSkill);
    const present = candidates.filter((s) => fs.existsSync(path.join(destDir, s)) || isSymlink(path.join(destDir, s)));
    const skippedSymlinks = fs.readdirSync(destDir).filter((s) => isOurSkill(s) && isSymlink(path.join(destDir, s)));
    const targets = present.filter((s) => !skippedSymlinks.includes(s)).sort();

    const modified = findModified(destDir, manifest, targets);
    if (modified.length && !force) return { status: "conflict", modified, skippedSymlinks };

    try {
      applyPlan(targets.map((s) => ({ skill: s, from: null })), destDir, backupDir, {
        afterSwap: () => {
          // Keep manifest entries only for symlinked skills we did not touch.
          const keep = {};
          for (const [rel, h] of Object.entries((manifest && manifest.files) || {})) {
            if (skippedSymlinks.includes(rel.split("/")[0])) keep[rel] = h;
          }
          if (Object.keys(keep).length) writeManifest(destDir, { ...manifest, files: keep });
          else fs.rmSync(path.join(destDir, MANIFEST), { force: true });
        },
      });
    } catch (e) {
      return failure(e, backupDir);
    }
    return { status: "removed", removed: targets, skippedSymlinks, backupDir: fs.existsSync(backupDir) ? backupDir : null };
  } finally {
    fs.rmSync(lock, { force: true });
  }
}

/** Version of the skills currently installed in destDir, or null. */
function installedVersion(destDir) {
  try {
    return fs.readFileSync(path.join(destDir, "money", "VERSION"), "utf8").trim();
  } catch {
    const m = readManifest(destDir);
    return m ? m.version : null;
  }
}

/** True when semver a is strictly greater than b (pre-release tags compare as lower). */
function semverGt(a, b) {
  const parse = (v) => {
    const [core, pre] = String(v).replace(/^v/, "").split("-");
    return { nums: core.split(".").map((n) => Number(n) || 0), pre: pre || null };
  };
  const x = parse(a);
  const y = parse(b);
  for (let i = 0; i < 3; i++) {
    if ((x.nums[i] || 0) !== (y.nums[i] || 0)) return (x.nums[i] || 0) > (y.nums[i] || 0);
  }
  if (x.pre === y.pre) return false;
  if (!x.pre) return true; // release > pre-release
  if (!y.pre) return false;
  return x.pre > y.pre;
}

module.exports = { installSkills, uninstallSkills, installedVersion, semverGt, MANIFEST };
