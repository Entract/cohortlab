const compactPattern = /^[A-Z]\d{7}$/;
const archivePattern = /^[A-Z]\d{5}\.\d{2}$/;

export function compactToArchiveRnum(value: string): string {
  const compact = value.trim().toUpperCase();
  if (!compactPattern.test(compact)) throw new Error(`Invalid compact NLSY79 RNUM: ${value}`);
  return `${compact.slice(0, -2)}.${compact.slice(-2)}`;
}

export function archiveToCompactRnum(value: string): string {
  const archive = value.trim().toUpperCase();
  if (!archivePattern.test(archive)) throw new Error(`Invalid archive NLSY79 RNUM: ${value}`);
  return archive.replace('.', '');
}

export function isArchiveRnum(value: string): boolean {
  return archivePattern.test(value.trim().toUpperCase());
}

export function isCompactRnum(value: string): boolean {
  return compactPattern.test(value.trim().toUpperCase());
}
