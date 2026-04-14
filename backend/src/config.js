require('dotenv').config();

const config = {
  port: process.env.PORT || 4000,
  jwtSecret: process.env.JWT_SECRET || 'campus-dining-secret',
  jwtExpiresIn: '12h',
  defaultBalance: Number(process.env.DEFAULT_BALANCE || 0),
};

module.exports = config;





