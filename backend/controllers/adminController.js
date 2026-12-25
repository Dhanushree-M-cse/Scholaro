const { pool } = require('../config/db');
const { success, error } = require('../utils/responseHelper');
const { isValidUrl } = require('../utils/urlSanitizer');

const ALLOWED_SCHOLARSHIP_COLS = [
  'name', 'provider', 'category', 'student_type', 'description',
  'education_level', 'benefits', 'required_documents', 'guidelines',
  'official_url', 'application_url', 'application_start', 'application_end', 'is_active'
];

const ALLOWED_CRITERIA_COLS = [
  'min_age', 'max_age', 'gender', 'religion', 'community',
  'tn_resident_required', 'state', 'district', 'education_level',
  'study_mode', 'course_type', 'course', 'branch',
  'min_tenth_pct', 'min_twelfth_pct', 'min_cgpa', 'backlog_allowed',
  'max_annual_income', 'first_gen_required', 'disability_required',
  'bank_account_required', 'dbt_required'
];

const pickAllowed = (obj, allowed) => {
  const clean = {};
  if (!obj || typeof obj !== 'object') return clean;
  for (const [k, v] of Object.entries(obj)) {
    if (allowed.includes(k) && v !== undefined) {
      clean[k] = v === '' ? null : v;
    }
  }
  return clean;
};

const getDashboard = async (req, res, next) => {
  try {
    const [[{ total_scholarships }]] = await pool.query('SELECT COUNT(*) as total_scholarships FROM scholarships');
    const [[{ active_scholarships }]] = await pool.query('SELECT COUNT(*) as active_scholarships FROM scholarships WHERE is_active = 1');
    const [[{ total_students }]] = await pool.query("SELECT COUNT(*) as total_students FROM users WHERE role = 'student'");
    const [recent_scholarships] = await pool.query('SELECT * FROM scholarships ORDER BY id DESC LIMIT 5');

    return success(res, {
      total_scholarships,
      active_scholarships,
      total_students,
      recent_scholarships
    }, 'Admin dashboard fetched');
  } catch (err) {
    next(err);
  }
};

const listScholarships = async (req, res, next) => {
  try {
    const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const offset = (pageNum - 1) * limitNum;
    const { search, category } = req.query;
    
    let query = 'SELECT * FROM scholarships WHERE 1=1';
    const params = [];
    
    if (search) {
      query += ' AND name LIKE ?';
      params.push(`%${search}%`);
    }
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    
    query += ' LIMIT ? OFFSET ?';
    params.push(limitNum, offset);
    
    const [scholarships] = await pool.query(query, params);
    
    return success(res, scholarships, 'Scholarships fetched');
  } catch (err) {
    next(err);
  }
};

const createScholarship = async (req, res, next) => {
  try {
    const { name, provider, category, description, education_level, benefits, required_documents, guidelines, official_url, application_url, application_start, application_end, is_active, criteria } = req.body;
    
    if (!name || !provider || !category) {
      return error(res, 'Name, provider, and category are required');
    }
    
    const finalOfficialUrl = (official_url || application_url || '').trim() || null;
    const finalApplicationUrl = (application_url || official_url || '').trim() || null;

    if (finalOfficialUrl && !isValidUrl(finalOfficialUrl)) {
      return error(res, 'Official Website URL must be a valid HTTP or HTTPS URL');
    }
    if (finalApplicationUrl && !isValidUrl(finalApplicationUrl)) {
      return error(res, 'Application URL must be a valid HTTP or HTTPS URL');
    }
    
    const [result] = await pool.query(
      `INSERT INTO scholarships 
      (name, provider, category, description, education_level, benefits, required_documents, guidelines, official_url, application_url, application_start, application_end, is_active) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        provider.trim(),
        category,
        description || null,
        education_level || 'undergraduate',
        benefits || null,
        required_documents || null,
        guidelines || null,
        finalOfficialUrl,
        finalApplicationUrl,
        application_start || null,
        application_end || null,
        is_active ?? 1
      ]
    );
    
    const scholarshipId = result.insertId;
    const cleanCriteria = pickAllowed(criteria, ALLOWED_CRITERIA_COLS);
    
    if (Object.keys(cleanCriteria).length > 0) {
      const keys = Object.keys(cleanCriteria);
      const placeholders = keys.map(() => '?').join(',');
      const values = [scholarshipId, ...Object.values(cleanCriteria)];
      await pool.query(
        `INSERT INTO scholarship_criteria (scholarship_id, ${keys.join(',')}) VALUES (?, ${placeholders})`,
        values
      );
    }
    
    return success(res, { id: scholarshipId }, 'Scholarship created successfully', 201);
  } catch (err) {
    next(err);
  }
};

const getScholarship = async (req, res, next) => {
  try {
    const scholarshipId = req.params.id;
    const [rows] = await pool.query('SELECT * FROM scholarships WHERE id = ?', [scholarshipId]);
    
    if (!rows.length) return error(res, 'Scholarship not found', 404);
    
    const scholarship = rows[0];
    const [criteriaRows] = await pool.query('SELECT * FROM scholarship_criteria WHERE scholarship_id = ?', [scholarshipId]);
    scholarship.criteria = criteriaRows.length ? criteriaRows[0] : null;
    
    return success(res, scholarship, 'Scholarship details fetched');
  } catch (err) {
    next(err);
  }
};

const updateScholarship = async (req, res, next) => {
  try {
    const scholarshipId = req.params.id;
    const { criteria, ...rawScholarshipData } = req.body;
    const scholarshipData = pickAllowed(rawScholarshipData, ALLOWED_SCHOLARSHIP_COLS);
    const cleanCriteria = pickAllowed(criteria, ALLOWED_CRITERIA_COLS);
    
    if (scholarshipData.official_url && !isValidUrl(scholarshipData.official_url)) {
      return error(res, 'Official Website URL must be a valid HTTP or HTTPS URL');
    }
    if (scholarshipData.application_url && !isValidUrl(scholarshipData.application_url)) {
      return error(res, 'Application URL must be a valid HTTP or HTTPS URL');
    }

    if (Object.keys(scholarshipData).length > 0) {
      const keys = Object.keys(scholarshipData);
      const updateStr = keys.map(k => `${k}=?`).join(',');
      const values = [...Object.values(scholarshipData), scholarshipId];
      await pool.query(`UPDATE scholarships SET ${updateStr} WHERE id = ?`, values);
    }
    
    if (Object.keys(cleanCriteria).length > 0) {
      const [existingCriteria] = await pool.query('SELECT id FROM scholarship_criteria WHERE scholarship_id = ?', [scholarshipId]);
      const keys = Object.keys(cleanCriteria);
      if (existingCriteria.length > 0) {
        const updateStr = keys.map(k => `${k}=?`).join(',');
        await pool.query(
          `UPDATE scholarship_criteria SET ${updateStr} WHERE scholarship_id = ?`,
          [...Object.values(cleanCriteria), scholarshipId]
        );
      } else {
        const placeholders = keys.map(() => '?').join(',');
        await pool.query(
          `INSERT INTO scholarship_criteria (scholarship_id, ${keys.join(',')}) VALUES (?, ${placeholders})`,
          [scholarshipId, ...Object.values(cleanCriteria)]
        );
      }
    }
    
    return success(res, null, 'Scholarship updated successfully');
  } catch (err) {
    next(err);
  }
};

const deleteScholarship = async (req, res, next) => {
  try {
    const scholarshipId = req.params.id;
    await pool.query('UPDATE scholarships SET is_active = 0 WHERE id = ?', [scholarshipId]);
    return success(res, null, 'Scholarship soft deleted (deactivated)');
  } catch (err) {
    next(err);
  }
};

const listStudents = async (req, res, next) => {
  try {
    const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const offset = (pageNum - 1) * limitNum;
    const { search } = req.query;
    
    let query = "SELECT id, full_name, email, mobile, is_active, created_at FROM users WHERE role = 'student'";
    const params = [];
    
    if (search) {
      query += ' AND (full_name LIKE ? OR email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    
    query += ' LIMIT ? OFFSET ?';
    params.push(limitNum, offset);
    
    const [students] = await pool.query(query, params);
    
    return success(res, students, 'Students fetched');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDashboard,
  listScholarships,
  createScholarship,
  getScholarship,
  updateScholarship,
  deleteScholarship,
  listStudents
};
