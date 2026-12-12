import { generateKeyBetween, generateNKeysBetween } from 'fractional-indexing';
import { AppError } from '../middlewares/error.middleware';

/**
 * Tinh vi tri (position) moi nam giua prevPosition va nextPosition trong O(1).
 * VD: giua "a0" va "a1" -> "a0V". Chi can UPDATE dung 1 dong trong PostgreSQL.
 */
export function getPositionBetween(
  prevPosition?: string | null,
  nextPosition?: string | null,
): string {
  try {
    return generateKeyBetween(prevPosition ?? null, nextPosition ?? null);
  } catch {
    throw new AppError(
      'Thứ tự vị trí kéo thả không hợp lệ (prevPosition phải nhỏ hơn nextPosition).',
      400,
    );
  }
}

/**
 * Sinh N vi tri tang dan lien tiep (dung khi khoi tao cac cot mac dinh cho du an moi).
 */
export function getInitialPositions(count: number): string[] {
  return generateNKeysBetween(null, null, count);
}
