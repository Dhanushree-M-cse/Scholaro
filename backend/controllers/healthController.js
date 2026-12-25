/**
 * Health Controller
 * GET /api/health
 */
const getHealth = (req, res) => {
  res.status(200).json({
    ok: true,
    message: "SCHOLARO backend is running",
    env: {
      dbConfigured: Boolean(process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME),
      jwtConfigured: Boolean(process.env.JWT_SECRET),
      isVercel: Boolean(process.env.VERCEL)
    }
  });
};

module.exports = {
  getHealth
};
