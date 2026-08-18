const mongoose = require("mongoose");

const shopkeeperSchema = new mongoose.Schema(
  {
    // Shop ka naam
    shopName: {
      type: String,
      required: true,
      trim: true,
    },

    // Shop owner ka naam
    ownerName: {
      type: String,
      required: true,
      trim: true,
    },

    // Login email
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    // Hashed password store hoga
    password: {
      type: String,
      required: true,
    },

    // Email verify hua ya nahi
    isVerified: {
      type: Boolean,
      default: false,
    },

    // 6-digit OTP
    otp: {
      type: String,
      default: null,
    },

    // OTP kab expire hoga
    otpExpiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Shopkeeper = mongoose.model(
  "Shopkeeper",
  shopkeeperSchema
);

module.exports = Shopkeeper;