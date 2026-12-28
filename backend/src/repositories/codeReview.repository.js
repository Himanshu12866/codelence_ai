
import { query } from "../config/db.js";

export const createCodeReviewFindings = async (repositoryId, findings) => {
  if (!findings.length) return [];

  const values = [];
  const placeholders = findings.map((finding, index) => {
    const offset = index * 9;

    values.push(
      repositoryId,
      finding.category,
      finding.severity,
      finding.title,
      finding.description,
      finding.recommendation,
      finding.filePath,
      finding.startLine,
      finding.endLine
    );

    return `(
      $${offset + 1},
      $${offset + 2},
      $${offset + 3},
      $${offset + 4},
      $${offset + 5},
      $${offset + 6},
      $${offset + 7},
      $${offset + 8},
      $${offset + 9}
    )`;
  });

  const result = await query(
    `INSERT INTO code_reviews (
      repository_id,
      category,
      severity,
      title,
      description,
      recommendation,
      file_path,
      start_line,
      end_line
    )
    VALUES ${placeholders.join(",")}
    RETURNING *`,
    values
  );

  return result.rows;
};

export const findCodeReviews = async (
  repositoryId,
  { category, severity, limit = 100, offset = 0 } = {}
) => {
  const values = [repositoryId];
  const conditions = ["repository_id = $1"];

  if (category) {
    values.push(category);
    conditions.push(`category = $${values.length}`);
  }

  if (severity) {
    values.push(severity);
    conditions.push(`severity = $${values.length}`);
  }

  values.push(limit);
  const limitPosition = values.length;

  values.push(offset);
  const offsetPosition = values.length;

  const result = await query(
    `SELECT *
     FROM code_reviews
     WHERE ${conditions.join(" AND ")}
     ORDER BY
       CASE severity
         WHEN 'critical' THEN 1
         WHEN 'high' THEN 2
         WHEN 'medium' THEN 3
         WHEN 'low' THEN 4
         ELSE 5
       END,
       created_at DESC
     LIMIT $${limitPosition}
     OFFSET $${offsetPosition}`,
    values
  );

  return result.rows;
};

export const findCodeReviewById = async (repositoryId, reviewId) => {
  const result = await query(
    `SELECT *
     FROM code_reviews
     WHERE repository_id = $1 AND id = $2
     LIMIT 1`,
    [repositoryId, reviewId]
  );

  return result.rows[0] || null;
};

export const deleteRepositoryCodeReviews = async (repositoryId) => {
  const result = await query(
    `DELETE FROM code_reviews
     WHERE repository_id = $1`,
    [repositoryId]
  );

  return result.rowCount;
};
