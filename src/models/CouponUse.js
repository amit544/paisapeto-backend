const { DataTypes } = require('sequelize');
const sequelize = require('../db');
const User = require('./User');
const Coupon = require('./Coupon');

const CouponUse = sequelize.define('CouponUse', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  used_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'coupon_uses',
  timestamps: false
});

CouponUse.belongsTo(Coupon, { foreignKey: 'coupon_id' });
CouponUse.belongsTo(User, { foreignKey: 'user_id' });
Coupon.hasMany(CouponUse, { foreignKey: 'coupon_id' });
User.hasMany(CouponUse, { foreignKey: 'user_id' });

module.exports = CouponUse;
