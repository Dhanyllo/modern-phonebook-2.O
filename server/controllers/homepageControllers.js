const db = require("../config/config.js");

const validatePagination = (query) => {
  const page = query.page === undefined ? 1 : Number(query.page);

  const limit = query.limit === undefined ? 15 : Number(query.limit);

  if (!Number.isSafeInteger(page) || page < 1) {
    return {
      valid: false,
      message: "Page must be a positive integer.",
    };
  }

  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    return {
      valid: false,
      message: "Limit must be an integer between 1 and 100.",
    };
  }

  const offset = (page - 1) * limit;

  if (!Number.isSafeInteger(offset)) {
    return {
      valid: false,
      message: "Pagination offset is too large.",
    };
  }

  return {
    valid: true,
    page,
    limit,
    offset,
  };
};

const getAllContacts = async (req, res) => {
  try {
    const userId = req.user?.id; // Taken directly from JWT middleware

    const pagination = validatePagination(req.query);

    if (!pagination.valid) {
      return res.status(400).json({
        success: false,
        message: pagination.message,
      });
    }

    const { page, limit, offset } = pagination;

    // Fetch paginated contacts for the logged-in user
    const [results] = await db.query(
      `SELECT id, first_name, other_names, phone_number, image_url, favourite_status
       FROM contact_profiles
       WHERE user_id = ?
       LIMIT ? OFFSET ?`,
      [userId, limit, offset],
    );

    // Count total contacts for this user
    const [countResult] = await db.query(
      `SELECT COUNT(*) AS total
       FROM contact_profiles
       WHERE user_id = ?`,
      [userId],
    );

    const totalContacts = countResult[0].total;
    const totalPages = Math.ceil(totalContacts / limit);

    res.status(200).json({ data: results, totalPages });
  } catch (err) {
    console.error("Database query error:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

const searchContacts = async (req, res) => {
  try {
    const userId = req.user.id; // logged-in user from JWT

    const pagination = validatePagination(req.query);

    if (!pagination.valid) {
      return res.status(400).json({
        success: false,
        message: pagination.message,
      });
    }

    const { page, limit, offset } = pagination;

    const searchTerm = decodeURIComponent(
      req.query.search ? req.query.search.toLowerCase() : "",
    );

    const likeTerm = `%${searchTerm}%`;

    // Values for main search query (with pagination)
    const values = [
      userId,
      likeTerm,
      likeTerm,
      searchTerm,
      searchTerm,
      likeTerm,
      searchTerm,
      limit,
      offset,
    ];

    // Values for count query (without pagination)
    const values2 = [
      userId,
      likeTerm,
      likeTerm,
      searchTerm,
      searchTerm,
      likeTerm,
      searchTerm,
    ];

    const query = `
      SELECT id, first_name, other_names, phone_number, image_url, favourite_status
      FROM contact_profiles
      WHERE user_id = ?
        AND (
          LOWER(first_name) LIKE ?
          OR LOWER(other_names) LIKE ?
          OR SOUNDEX(LOWER(first_name)) = SOUNDEX(?)
          OR SOUNDEX(LOWER(other_names)) = SOUNDEX(?)
          OR LOWER(CONCAT(first_name, ' ', other_names)) LIKE ?
          OR SOUNDEX(LOWER(CONCAT(first_name, ' ', other_names))) = SOUNDEX(?)
        )
      LIMIT ? OFFSET ?;
    `;

    const [results] = await db.query(query, values);

    const countQuery = `
      SELECT COUNT(*) AS total
      FROM contact_profiles
      WHERE user_id = ?
        AND (
          LOWER(first_name) LIKE ?
          OR LOWER(other_names) LIKE ?
          OR SOUNDEX(LOWER(first_name)) = SOUNDEX(?)
          OR SOUNDEX(LOWER(other_names)) = SOUNDEX(?)
          OR LOWER(CONCAT(first_name, ' ', other_names)) LIKE ?
          OR SOUNDEX(LOWER(CONCAT(first_name, ' ', other_names))) = SOUNDEX(?)
        );
    `;

    const [countResult] = await db.query(countQuery, values2);

    const totalContacts = countResult?.[0]?.total || 0;
    const totalPages = Math.ceil(totalContacts / limit);

    res.status(200).json({ data: results, totalPages });
  } catch (err) {
    console.error("Database query error:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

module.exports = { getAllContacts, searchContacts };
