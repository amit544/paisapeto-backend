const { DataTypes } = require('sequelize');
const sequelize = require('../db');
const User = require('./User');
const Brand = require('./Brand');

const Coupon = sequelize.define('Coupon', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  code: {
    type: DataTypes.STRING,
    allowNull: false
  },
  brand: {
    type: DataTypes.STRING,
    allowNull: false
  },
  brand_id: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  logo: {
    type: DataTypes.STRING,
    allowNull: true
  },
  affiliateUrl: {
    type: DataTypes.STRING,
    allowNull: true
  },
  public: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  exclusive: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  expiry: {
    type: DataTypes.STRING,
    allowNull: true
  },
  used: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  tableName: 'coupons',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

Coupon.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(Coupon, { foreignKey: 'user_id' });
Coupon.belongsTo(Brand, { foreignKey: 'brand_id' });
Brand.hasMany(Coupon, { foreignKey: 'brand_id' });

module.exports = Coupon;
