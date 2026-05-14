type BumpType = 'patch' | 'minor' | 'major';

const SEMVER_PATTERN = /^[0-9]+\.[0-9]+\.[0-9]+$/;

function parseVersion(version: string): [number, number, number] {
  if (!isValidSemver(version)) {
    throw new Error(`Invalid semver: ${version}`);
  }
  const [major, minor, patch] = version.split('.').map((part) => Number.parseInt(part, 10));
  return [major, minor, patch];
}

export function bumpVersion(current: string, type: BumpType): string {
  const [major, minor, patch] = parseVersion(current);
  if (type === 'major') {
    return `${major + 1}.0.0`;
  }
  if (type === 'minor') {
    return `${major}.${minor + 1}.0`;
  }
  return `${major}.${minor}.${patch + 1}`;
}

export function isValidSemver(version: string): boolean {
  return SEMVER_PATTERN.test(version);
}

export function compareVersions(a: string, b: string): -1 | 0 | 1 {
  const left = parseVersion(a);
  const right = parseVersion(b);
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] < right[index]) {
      return -1;
    }
    if (left[index] > right[index]) {
      return 1;
    }
  }
  return 0;
}
