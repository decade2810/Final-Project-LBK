import { generateKeyBetween } from 'fractional-indexing';

/**
 * Tính toán chuỗi vị trí mới (Fractional Indexing / LexoRank) với độ phức tạp O(1).
 *
 * Khi kéo thẻ vào giữa thẻ đứng trước (prevPosition) và thẻ đứng sau (nextPosition):
 * - Kéo lên đầu cột: prevPosition = null, nextPosition = 'a0' -> sinh ra 'Zz'
 * - Kéo xuống cuối cột: prevPosition = 'a3', nextPosition = null -> sinh ra 'a4'
 * - Kéo vào giữa 'a0' và 'a1': sinh ra 'a0V'
 *
 * Ưu điểm khi trình bày trước hội đồng:
 * Chỉ cần UPDATE đúng 1 dòng Task duy nhất trong Database, không phải đánh lại số thứ tự cả cột!
 */
export function computeNewPosition(prevPosition: string | null, nextPosition: string | null): string {
  return generateKeyBetween(prevPosition, nextPosition);
}

/**
 * So sánh chuỗi position theo mã ASCII (chuẩn của thư viện fractional-indexing, không dùng localeCompare)
 */
export function comparePosition(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}
